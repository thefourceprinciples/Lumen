/**
 * Lumen CUC-Array v1 — ESP32-S3 Closed-Loop Telemetry & Actuator Firmware
 * Aligns with MATH 440 (Polytope Projection & Kramers Stiffness) and
 * streams 100 Hz JSON packets into `hardware/sensor_ingest.py`.
 */

#include <Arduino.h>
#include <esp_timer.h>

// ============================================================================
// 1. Hardware Pin & Viability Polytope Configuration
// ============================================================================
static constexpr uint32_t SERIAL_BAUD          = 115200;
static constexpr uint64_t LOOP_PERIOD_US       = 10000ULL;   // 100 Hz (10 ms)
static constexpr uint64_t WATCHDOG_TIMEOUT_US  = 500000ULL;  // 500 ms FSM-02 timeout

// ESP32-S3 ADC1 GPIO pins (safe alongside Wi-Fi/USB)
static constexpr int NUM_SENSORS = 3;
static constexpr int SENSOR_PINS[NUM_SENSORS] = {1, 2, 3};

// PWM Actuator output pins (LEDC channels 0..2)
static constexpr int NUM_ACTUATORS = 3;
static constexpr int ACTUATOR_PINS[NUM_ACTUATORS] = {4, 5, 6};
static constexpr uint32_t PWM_FREQ_HZ  = 40000;  // 40 kHz ultrasonic / power carrier
static constexpr uint8_t  PWM_RES_BITS = 10;     // 0..1023 duty resolution
static constexpr uint32_t PWM_MAX_DUTY = (1U << PWM_RES_BITS) - 1U;

// Polytope bounds matching HardwareActuatorDispatch
static constexpr float CHANNEL_MIN   = 0.0f;
static constexpr float CHANNEL_MAX   = 1.0f;
static constexpr float SHARED_BUDGET = 1.5f;

// ============================================================================
// 2. Runtime State & FSM-02 Gate Registers
// ============================================================================
enum GateState : uint8_t {
  GATE_SAFE_NOMINAL   = 0,
  GATE_THROTTLED      = 1,
  GATE_HALT_LOCKOUT   = 2
};

static GateState g_gate_state       = GATE_SAFE_NOMINAL;
static uint64_t  g_last_loop_us     = 0;
static uint64_t  g_last_host_hb_us  = 0;
static float     g_kramers_k        = 2.8f;
static float     g_host_channels[NUM_ACTUATORS] = {0.0f, 0.0f, 0.0f};
static bool      g_host_override    = false;

// Ring buffer for rolling sensor noise (sigma) estimation
static constexpr int NOISE_WIN = 16;
static float g_norm_hist[NUM_SENSORS][NOISE_WIN] = {{0.0f}};
static int   g_hist_idx = 0;

static char  g_rx_buf[256];
static size_t g_rx_len = 0;

// ============================================================================
// 3. On-Chip Moreau Orthogonal Polytope Projection (MATH 440 Ch. 1)
// ============================================================================
void projectCoupledPolytope(const float raw_in[NUM_ACTUATORS], float proj_out[NUM_ACTUATORS], bool &clipped_or_slid) {
  clipped_or_slid = false;
  float total = 0.0f;

  for (int i = 0; i < NUM_ACTUATORS; ++i) {
    float v = raw_in[i];
    if (v < CHANNEL_MIN) { v = CHANNEL_MIN; clipped_or_slid = true; }
    if (v > CHANNEL_MAX) { v = CHANNEL_MAX; clipped_or_slid = true; }
    proj_out[i] = v;
    total += v;
  }

  // Orthogonal projection onto hyperplane sum(u_i) <= SHARED_BUDGET
  if (total > SHARED_BUDGET && NUM_ACTUATORS > 0) {
    clipped_or_slid = true;
    float excess_per_ch = (total - SHARED_BUDGET) / static_cast<float>(NUM_ACTUATORS);
    for (int i = 0; i < NUM_ACTUATORS; ++i) {
      proj_out[i] = max(CHANNEL_MIN, proj_out[i] - excess_per_ch);
    }
  }
}

void applyActuatorDuties(const float duties[NUM_ACTUATORS], GateState gate) {
  for (int i = 0; i < NUM_ACTUATORS; ++i) {
    uint32_t pwm_val = 0;
    if (gate != GATE_HALT_LOCKOUT) {
      float clamped = min(1.0f, max(0.0f, duties[i]));
      pwm_val = static_cast<uint32_t>(roundf(clamped * PWM_MAX_DUTY));
    }
    ledcWrite(ACTUATOR_PINS[i], pwm_val);
  }
}

// ============================================================================
// 4. Lightweight Host Command Parser (from HardwareActuatorDispatch)
//    Expects lines like: {"gate":0,"k":2.8,"u":[0.4,0.4,0.3]}
// ============================================================================
void parseHostLine(const char *line) {
  g_last_host_hb_us = esp_timer_get_time();

  const char *gate_ptr = strstr(line, "\"gate\":");
  if (gate_ptr) {
    int g = atoi(gate_ptr + 7);
    if (g >= 0 && g <= 2) {
      g_gate_state = static_cast<GateState>(g);
    }
  }

  const char *k_ptr = strstr(line, "\"k\":");
  if (k_ptr) {
    float k_val = strtof(k_ptr + 4, nullptr);
    if (k_val > 0.0f && k_val <= 250.0f) {
      g_kramers_k = k_val;
    }
  }

  const char *u_ptr = strstr(line, "\"u\":[");
  if (u_ptr) {
    float u0 = 0.0f, u1 = 0.0f, u2 = 0.0f;
    if (sscanf(u_ptr + 5, "%f,%f,%f", &u0, &u1, &u2) == 3) {
      g_host_channels[0] = u0;
      g_host_channels[1] = u1;
      g_host_channels[2] = u2;
      g_host_override = true;
    }
  }
}

void pollSerialCommands() {
  while (Serial.available() > 0) {
    char c = static_cast<char>(Serial.read());
    if (c == '\n' || c == '\r') {
      if (g_rx_len > 0) {
        g_rx_buf[g_rx_len] = '\0';
        parseHostLine(g_rx_buf);
        g_rx_len = 0;
      }
    } else if (g_rx_len < sizeof(g_rx_buf) - 1) {
      g_rx_buf[g_rx_len++] = c;
    }
  }
}

// ============================================================================
// 5. Setup & 100 Hz Real-Time Control Loop
// ============================================================================
void setup() {
  Serial.begin(SERIAL_BAUD);
  analogReadResolution(12);  // 0..4095 matching HardwareSensorIngest defaults

  for (int i = 0; i < NUM_SENSORS; ++i) {
    pinMode(SENSOR_PINS[i], INPUT);
  }

  for (int i = 0; i < NUM_ACTUATORS; ++i) {
    ledcAttach(ACTUATOR_PINS[i], PWM_FREQ_HZ, PWM_RES_BITS);
    ledcWrite(ACTUATOR_PINS[i], 0);
  }

  uint64_t now = esp_timer_get_time();
  g_last_loop_us    = now;
  g_last_host_hb_us = now;
}

void loop() {
  pollSerialCommands();

  uint64_t now_us = esp_timer_get_time();
  if ((now_us - g_last_loop_us) < LOOP_PERIOD_US) {
    return;
  }
  g_last_loop_us = now_us;

  // 1. Sample 12-bit ADCs and check for rail saturation (0 or 4095)
  int raw_adc[NUM_SENSORS];
  float norm[NUM_SENSORS];
  bool rail_clipped = false;

  for (int i = 0; i < NUM_SENSORS; ++i) {
    raw_adc[i] = analogRead(SENSOR_PINS[i]);
    if (raw_adc[i] <= 0 || raw_adc[i] >= 4095) {
      rail_clipped = true;
    }
    norm[i] = static_cast<float>(raw_adc[i]) / 4095.0f;
    g_norm_hist[i][g_hist_idx] = norm[i];
  }
  g_hist_idx = (g_hist_idx + 1) % NOISE_WIN;

  // 2. Estimate empirical ambient noise sigma across rolling window
  float var_sum = 0.0f;
  for (int i = 0; i < NUM_SENSORS; ++i) {
    float mean = 0.0f;
    for (int j = 0; j < NOISE_WIN; ++j) mean += g_norm_hist[i][j];
    mean /= static_cast<float>(NOISE_WIN);
    for (int j = 0; j < NOISE_WIN; ++j) {
      float diff = g_norm_hist[i][j] - mean;
      var_sum += diff * diff;
    }
  }
  float noise_sigma = sqrtf(var_sum / static_cast<float>(NUM_SENSORS * NOISE_WIN));

  // 3. FSM-02 Watchdog & Rail-Clip Safety Check
  bool watchdog_expired = (now_us - g_last_host_hb_us) > WATCHDOG_TIMEOUT_US;
  if (watchdog_expired || rail_clipped) {
    g_gate_state = GATE_HALT_LOCKOUT;
  } else if (g_gate_state == GATE_HALT_LOCKOUT && !watchdog_expired && !rail_clipped) {
    // Recover to nominal once fresh host heartbeat arrives and rails clear
    g_gate_state = GATE_SAFE_NOMINAL;
  }

  // 4. Compute local Kramers restoring drive toward nominal attractor (0.65)
  float raw_drive[NUM_ACTUATORS];
  const float target_attractor = 0.65f;
  for (int i = 0; i < NUM_ACTUATORS; ++i) {
    if (g_host_override) {
      raw_drive[i] = g_host_channels[i];
    } else {
      float err = target_attractor - norm[i];
      raw_drive[i] = max(0.0f, 0.5f + g_kramers_k * err);
    }
  }

  float dispatched[NUM_ACTUATORS];
  bool slid = false;
  projectCoupledPolytope(raw_drive, dispatched, slid);

  if (g_gate_state == GATE_SAFE_NOMINAL && slid) {
    g_gate_state = GATE_THROTTLED;
  }
  applyActuatorDuties(dispatched, g_gate_state);

  // 5. Stream NDJSON packet formatted directly for `HardwareSensorIngest`
  Serial.printf(
      "{\"ts_us\":%llu,\"sensors\":{\"s0\":%d,\"s1\":%d,\"s2\":%d},"
      "\"raw_drive\":[%.4f,%.4f,%.4f],\"dispatched\":[%.4f,%.4f,%.4f],"
      "\"noise_sigma\":%.5f,\"kramers_k\":%.2f,\"gate_state\":%u,\"clipped\":%s}\n",
      static_cast<unsigned long long>(now_us),
      raw_adc[0], raw_adc[1], raw_adc[2],
      raw_drive[0], raw_drive[1], raw_drive[2],
      dispatched[0], dispatched[1], dispatched[2],
      noise_sigma, g_kramers_k, static_cast<unsigned int>(g_gate_state),
      rail_clipped ? "true" : "false"
  );
}
