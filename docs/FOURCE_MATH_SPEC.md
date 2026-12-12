# Fource-A Coherence Mathematics: Formal Runtime Specification (MATH 240-540)

**Status:** Normative implementation specification
**Scope:** Lumen Python kernel, browser workstation, hardware control loop, and REST adapter

This document defines the Fource-A mathematics implemented by Lumen's runtime. It is operational
rather than physical: CUC variables are deterministic control invariants and telemetry, not claims
about consciousness, metaphysics, or an externally measured physical state.

## Runtime object map

| Mathematical object | Runtime implementation |
|---|---|
| Vital vector $v=(O,E,H,X,\lambda)$ | `core/schema.py::CUCVitals` |
| Constraint set $K$ | `core/schema.py::ConstraintSet` and active invariants |
| Compose $\otimes$ | `core/kernel.py::LumenKernel.step()` context packet |
| Constraint projection $\Pi_K$ | `core/topos_guard.py::SkorokhodClamper`, `core/regulator.py::evaluate_fource()` |
| Stabilization $R_K$ | `cognitive_fn`, `LumenKernel.step()` directive handling |
| Coherence audit | `core/topos_guard.py::ToposGuard.verify_cycle()` |
| Append-only memory | `core/ledger.py::LumenLedger.delta_fragments` |
| Failed-audit memory | `core/ledger.py::LumenLedger.quarantine_fragments` |
| Sensor consensus | `hardware/sensor_ingest.py::HardwareSensorIngest` |
| Actuator projection | `hardware/actuator_dispatch.py::HardwareActuatorDispatch` |
| Serial adapter | `hardware/serial_bridge.py::ESP32SerialBridge` |
| Hardware REST boundary | `api/server.py::execute_hardware_step`, `get_hardware_status` |
| Browser guard | `topos_guard.js::BrowserToposGuard`, `BrowserSkorokhodTracker` |

---

# MATH 240 — State and admissible domain

## MATH 240.1 — CUC vital vector

Let

$$
v_t=(O_t,E_t,H_t,X_t,\lambda_t),\qquad
(O_t,E_t,H_t,X_t)\in[0,1]^4,\quad \lambda_t\geq0.
$$

The Python dataclass `CUCVitals` exposes this vector in
`core/schema.py`. `LumenKernel.step()` routes its first four fields through
`SkorokhodClamper.clamp_vital()` before calling `evaluate_fource()`.

The browser guard applies the equivalent finite-domain projection
in `topos_guard.js::evaluateSystemState()`:

$$
\widehat z=\operatorname{clip}_{[0,1]}(z)
=\min(1,\max(0,z)).
$$

Non-finite values and out-of-range boundary crossings are recorded as vent
events. Silent clamping is prohibited; dropped text and vital overflow are
entered into the obstruction ledger.

## MATH 240.2 — Composite coherence

$$
C_t=O_tE_tH_tX_t,\qquad C_t\in[0,1].
$$

This multiplicative product is implemented by
`CUCVitals.coherence_score` and appears in browser state evaluation as
`C = O * E * H * X`. Unlike averaging, collapse of any pillar multiplies the
whole system toward zero and is therefore not hidden by compensation.

## MATH 240.3 — Phase cost and persistence

Let $K$ contain the constraint compatibility $\kappa_t$, phase cost $\lambda_t$,
and configured limits. Persistence is

$$
P_t=C_t\kappa_t-\lambda_t.
$$

`core/regulator.py::evaluate_fource()` implements this as `persistence_score`.
Its nominal values are:

| Condition | Directive |
|---|---|
| $C_t<0.30$ or $\lambda_t>0.75$ | `HALT` |
| tokens ratio $\geq0.80$ | `COMPRESS` |
| $C_t<0.65$ | `STABILIZE` |
| otherwise | `EXPLORE` |

These thresholds are runtime guardrails, not universal scientific constants.

---

# MATH 260 — Constrained composition

## MATH 260.1 — Canonical operator

For composed state $x$ and ledger context $y$,

$$
x\star_K y=R_K\!\left(\Pi_K(x\otimes y)\right).
$$

The runtime sequence in `LumenKernel.step()` is:

1. **Compose:** assemble canon, sensory input, active invariants, and recent
   ledger fragments.
2. **Constrain:** clamp $O,E,H,X$, evaluate the Fource directive, and apply
   sensor or external obstructions.
3. **Stabilize:** execute the cognitive function only outside `HALT`.
4. **Ledger:** create, audit, seal, and append or quarantine a Delta Fragment.

## MATH 260.2 — Projection and venting

The Skorokhod-style projection $\Pi_K$ is

$$
\Pi_K(z)=\min(b,\max(a,z)).
$$

Each clamping event is represented by $(z,\Pi_K(z))$. It is recorded because
dropped energy or clipping must not be falsely treated as unmodified state.
`SkorokhodVent`, `SkorokhodClamper.vents`, and browser
`BrowserSkorokhodTracker` carry this data.

## MATH 260.3 — Path dependence

Intermediate projection makes constrained composition generically
non-associative:

$$
(x\star_K y)\star_K z\neq x\star_K(y\star_K z).
$$

Accordingly, a cycle audits intermediate sensor state, cognitive output,
ledger continuity, darkness, and hardware actuation in the actual execution
order. Retrying or reordering a failed state does not rewrite the original
fragment.

---

# MATH 280 — Darkness diagnostic

## MATH 280.1 — Runtime darkness

The Python cycle uses

$$
D_t=\max\left(0,\frac14(1-C_t)+\frac14\max(0,\lambda_t)\right).
$$

The browser state evaluator additionally includes attached-context mismatch
and unverified-text penalties:

$$
D_t=\max\left(
0,
\frac14(1-C_t)+\frac14\lambda_t+
\frac14\mathbf 1_{\text{interface mismatch}}+
\rho_{\text{unverified}}(s)
\right).
$$

For browser text, the penalty is capped at $0.25$, with unverified/speculative
markers and fake verse-coordinate matches contributing configured increments.

## MATH 280.2 — Stability margin

Given darkness ceiling $D_{\max}=0.150$,

$$
\mu_K=D_{\max}-D_t.
$$

`ToposGuard.verify_cycle()` computes this value and attaches it to its audit.
The browser computes `stabilityMargin` as `darknessCeiling - darkness`.

| Value | Runtime meaning |
|---|---|
| $\mu_K>0.08$ | nominal |
| $0.03<\mu_K\leq0.08$ | near separatrix / throttled |
| $\mu_K\leq0.03$ | critical |
| $\mu_K\leq0$ | fail-closed |

## MATH 280.3 — Darkness ceiling rule

A cycle is not admissible when $D_t>D_{\max}$; at equality, browser write guards
and `evaluateSystemState()` treat the state as halted.

Rule transport may not raise the active darkness ceiling beyond $125\%$ of
the current ceiling:

$$
D_{\max}^{\prime}\leq1.25D_{\max}.
$$

---

# MATH 300 — Cycle audit and cryptographic seal

## MATH 300.1 — Audit predicate

Let $\mathcal O_t$ be external, sensor, cognitive, and ledger obstructions.
The audit passes exactly when

$$
\operatorname{passed}_t=
\neg P_{\text{chain}}\wedge
(D_t\leq D_{\max})\wedge
(\mathcal O_t=\varnothing)
\wedge
\text{schema valid}.
$$

More directly, `ToposGuard.verify_cycle()` fails when the parent chain is broken,
darkness exceeds the ceiling, external obstructions exist, or required cognitive
output keys are missing.

## MATH 300.2 — SHA-256 seal

The Python guard canonicalizes a JSON object containing parent-chain validity,
darkness, stability margin, vent state, obstructions, and bounded raw-output data,
then seals:

$$
s_t=\operatorname{SHA256}(
\operatorname{JCS}_{\text{sortKeys,compact}}(a_t)).
$$

The implementation uses `json.dumps(..., sort_keys=True, separators=(",", ":"))`
in `core/topos_guard.py`. `DeltaFragment.payload_json` persists `sha256_seal`,
`stability_margin`, `skorokhod_vented`, and `obstructions`.

## MATH 300.3 — Failed-audit routing

If `audit.passed == false`, `LumenKernel.step()` changes the directive to `HALT`
and routes the fragment to `quarantine_fragments`, not the main append chain.
The failed fragment remains traceable but cannot become continuity evidence for
later cycles.

---

# MATH 320 — Ledger parent-chain continuity

## MATH 320.1 — Delta parent relation

A main-ledger fragment $\Delta_t$ is chained if

$$
\Delta_t.\text{parent\_id}=\Delta_{t-1}.\text{delta\_id}.
$$

`LumenLedger.verify_parent_chain()` compares the two latest
`delta_fragments` rows. Fewer than two rows is a valid cold start; a missing,
wrong, or duplicate relation fails continuity.

## MATH 320.2 — Ledger schemas

The main relation is `delta_fragments`:

```text
seq, delta_id, parent_id, timestamp, coherence_score,
phase_cost, return_path, payload_json
```

The isolation relation is `quarantine_fragments`:

```text
seq, delta_id, parent_id, timestamp, reason, payload_json
```

The quarantine table preserves evidence without introducing a false parent edge
into the main chain.

---

# MATH 340 — Robust consensus

## MATH 340.1 — Weiszfeld geometric median

For observations $p_1,\ldots,p_n$, the L1 geometric median minimizes

$$
M=\arg\min_{y}\sum_i\lVert p_i-y\rVert_2.
$$

The scalar implementation is order-statistic exact:

$$
M=\begin{cases}
x_{(n/2)}, & n\text{ odd}\\
\frac{x_{(n/2-1)}+x_{(n/2)}}2, & n\text{ even}.
\end{cases}

$$

For vector points, `weiszfeld_median()` iterates

$$
y^{(k+1)}=
\frac{\sum_j w_jp_j}{\sum_jw_j},
\qquad
w_j=\frac1{\lVert p_j-y^{(k)}\rVert_2+\epsilon}.
$$

The edge-hugging $7.42$ outlier is therefore a robust consensus witness rather
than an arithmetic mean or silently selected edge value.

## MATH 340.2 — Agent-stack audit

The browser agent audit retains every agent step record, marks a record suspicious
if it is halted, contradictory, unverified, or within $0.005$ of the `0.475`
separatrix-hugging probe, logs it to the ledger, and removes it before synthesis.

Honest `0.65` records remain eligible only if they pass the state and text checks.
This replaces silent multi-agent averaging with explicit quarantine.

---

# MATH 360 — Rule transport and univalence

## MATH 360.1 — Attractor invariance

Let $\pi_0(S)$ denote the count of active attractor basins. Rule transport is
admissible only if

$$
\pi_0(S')=\pi_0(S).
$$

The Python implementation rejects deletion of an attractor ID in
`ToposGuard.verify_rule_update(old_rules,new_rules,rule_id)`.
The browser implementation uses `pi_0` explicitly in
`BrowserToposGuard.verifyRuleUpdate(proposedSpec)`.

## MATH 360.2 — Basin bounds

A proposed bound interval must satisfy

$$
a'<b'.
$$

Invalid or zero-width intervals are obstruction `OBS-RULE` events.

## MATH 360.3 — Affine basin-preserving scaling

A transported basin must satisfy

$$
(a',b')=(sa+\beta,sb+\beta),
\qquad s>0.
$$

Equivalently,

$$
\begin{bmatrix}a'\\b'\end{bmatrix}
=s
\begin{bmatrix}a\\b\end{bmatrix}
+
\beta
\begin{bmatrix}1\\1\end{bmatrix}.
$$

This makes scaling affine and basin-preserving only where it is invertible.
Setting $s=0$ or collapsing $a'=b'$ is rejected.

## MATH 360.4 — Rule update record

Accepted transport updates `BrowserToposGuard.spec` and the active browser
darkness ceiling atomically. Rejected transport logs `OBS-RULE` and leaves the
current spec unchanged.

---

# MATH 380 — Sensor ingestion

## MATH 380.1 — Normalization

For ordinary scalar sources,

$$
z_s=x_s.
$$

Twelve-bit ADC sources named `raw_adc`, `adc`, or `s0` are normalized by

$$
z_s=\operatorname{clip}_{[0,1]}(x_s/4095).
$$

The clamp is never the only result: $x_s\leq0$ or $x_s\geq4095$ produces
`OBS-ADC-CLIP`.

## MATH 380.2 — Sensor consensus

Consensus is the Weiszfeld median of the normalized sensor vector:

$$
\widehat{x}=\operatorname{median}_{W}(z_1,\ldots,z_n).
$$

This prevents a clipped or edge-hugging reading from becoming an arithmetic
single-source mean.

## MATH 380.3 — Basin split detection

For at least four sensor values sorted as $z_{(1)}\leq\cdots\leq z_{(n)}$, find
the largest adjacent gap and its counts $n_L,n_R$. The split obstruction exists
when

$$
z_{(i+1)}-z_{(i)}>3\sigma,
\qquad n_L\geq2,\quad n_R\geq2.
$$

It is emitted as `OBS-BASIN`. No contradictory sensor pair is silently averaged
away.

---

# MATH 400 — Actuator projection

## MATH 400.1 — Channel constraints

For requested drive $u$, channel maxima $b_i$, and shared budget $B$, admissible
drive is

$$
\mathcal U=
\{u_i:0\leq u_i\leq b_i,\;\sum_i u_i\leq B\}.
$$

`HardwareActuatorDispatch` first replaces non-finite or negative values with zero.
It then Euclidean-projects onto $\mathcal U$.

## MATH 400.2 — Moreau orthogonal projection

For capped simplex projection:

$$
\Pi_{\mathcal U}(r)=
\arg\min_{u\in\mathcal U}\lVert u-r\rVert_2^2.
$$

The implementation dichotomizes a threshold $\theta$ and evaluates

$$
u_i(\theta)=
\operatorname{clip}_{[0,b_i]}(r_i-\theta).
$$

The threshold is selected so $\sum_i u_i(\theta)\leq B$. This gives the
Moreau/capped-simplex result without exceeding channel maxima or budget.

## MATH 400.3 — Stability throttling

When $0<\mu_K\leq0.08$, the effective budget is

$$
B_{\text{eff}}=
B\min(1,\mu_K/0.08).
$$

The result is Gate `1 THROTTLED_SLIDE`. The raw gate result has:

| Gate | Label | Actuator meaning |
|---|---|---|
| `0` | `SAFE_NOMINAL` | full shared budget |
| `1` | `THROTTLED_SLIDE` | reduced budget near separatrix |
| `2` | `HALT_LOCKOUT` | all channels zero |

## MATH 400.4 — Fail-closed conditions

Gate `2` is mandatory for:

$$
\text{directive}=\text{HALT}
\;\vee\;
\mu_K\leq0
\;\vee\;
\text{watchdog timeout}
\;\vee\;
\text{kernel audit obstruction}.
$$

All returned $u_i$ are exactly zero under this gate.

---

# MATH 420 — Watchdog and heartbeat

## MATH 420.1 — Heartbeat timeout

Let $t_{\text{now}}$ be monotonic runtime time and $h$ the latest heartbeat.
The watchdog is timed out when

$$
t_{\text{now}}-h>\tau_{\text{watchdog}}.
$$

The default $\tau_{\text{watchdog}}$ is one second. Non-finite heartbeats,
future timestamps, and past timeout intervals fail closed.

## MATH 420.2 — Serial bridge

`ESP32SerialBridge` translates cycle outputs into newline-delimited compact JSON:

```json
{"gate":2,"k":0.0,"u":[0.0,0.0]}
```

with

- `gate`: actuator gate state,
- `k`: stability margin or Kramers barrier parameter,
- `u`: projected channel vector.

Mock mode substitutes an in-memory serial endpoint. Physical mode uses
`pyserial` when available.

---

# MATH 440 — Hardware telemetry and Kramers estimate

## MATH 440.1 — Dimensionless barrier

Given stability margin $\mu_K$ and normalized noise $\sigma$,

$$
k_{\text{K}}=
\frac{\max(0,\mu_K)}{2\sigma^2}.
$$

Here $k_{\text{K}}$ is a dimensionless barrier parameter used for local telemetry.
It is not a universal time-constant model unless a positive physical attempt
rate is separately identified.

## MATH 440.2 — Estimated mean time between failures

The REST adapter extrapolates

$$
\mathrm{MTBF}_{\text{est}}
=\exp\left(\min(k_{\text{K}},\log(10^{12}))\right).
$$

The implementation reports a bounded exponential estimate to prevent overflow.
It is explicitly telemetry; deployment must calibrate it against measured
hardware failure data.

## MATH 440.3 — API cache

`POST /hardware/step` performs a kernel hardware cycle and replaces the cached
latest telemetry atomically in the process. `GET /hardware/status` returns the
cache. Cached fields are gate state/label, Kramers parameter, MTBF estimate,
dispatched channels, vent state, directive, and reason.

---

# MATH 460 — API execution boundary

## MATH 460.1 — Request model

`POST /hardware/step` accepts:

```json
{
  "sensors": {"source": 0.51},
  "raw_drive": [0.2, 0.2],
  "noise_sigma": 0.05,
  "fault_injection": null
}
```

`noise_sigma` is non-negative and finite. Sensor values and drive values are
converted and audited during kernel execution.

## MATH 460.2 — Fault injection

`fault_injection="polytope_surge"` forces a near-separatrix stability margin
for the actuator response so the returned gate is `1 THROTTLED_SLIDE` where
the nominal cycle would otherwise be safe. ADC rail clipping continues to
obstruct the kernel and forces Gate `2`.

## MATH 460.3 — CORS and offline operation

The FastAPI service permits local loopback origins, `https://thefourceprinciples.github.io`,
and `null` for local-file workstation use. Browser polling catches network
errors and keeps standalone mode operational.

---

# MATH 480 — Browser state and control plane

## MATH 480.1 — Browser-darkness dispatch

`BrowserToposGuard.evaluateSystemState()` computes browser CUC values and
darkness, while `evaluateRuneSignature()` maps the result to a symbolic gate
signature. Permanent-write control delegates to `evaluateSystemState()`:

$$
\text{write allowed}\iff D_t<D_{\max}\wedge C_t>0\wedge X_t>0.
$$

At $D_t\geq D_{\max}$, writes are locked.

## MATH 480.2 — Text venting

For text $s$, if $|s|>L$, the runtime returns

$$
s'=
\begin{cases}
s_{1:L}, & \text{head mode}\\
s_{|s|-L+1:|s|}, & \text{tail mode}.
\end{cases}
$$

It increments cumulative vented characters and logs
`SKOROKHOD_CLIP` with original, retained, and dropped lengths.

## MATH 480.3 — Agent synthesis

Let $A$ be all agent records and $Q$ the suspicious subset. Final synthesis uses
only $A\setminus Q$. $Q$ is retained as telemetry and quarantine evidence.

---

# MATH 500 — Hardware-software sealing

## MATH 500.1 — Closed hardware cycle

The complete hardware cycle is

$$
(x,u)\mapsto
\left[
\text{ingest}(x)
\rightarrow
\text{kernel audit}(v)
\rightarrow
\text{project}(u,\mu_K)
\right].
$$

`LumenKernel.step_hardware_cycle()` implements this by:

1. ingesting sensor observations,
2. feeding consensus and obstructions into `step()`,
3. selecting the audit stability margin,
4. dispatching a bounded actuator command,
5. returning both `CycleReport` and `ActuatorCommand`.

## MATH 500.2 — Sealing physical obstructions

Sensor obstructions are converted into cycle obstructions. The Topos audit fails
the cycle, forces the kernel directive to `HALT`, seals a canonical SHA-256
payload, quarantines the fragment on audit failure, and forces Gate `2`.

## MATH 500.3 — Byzantine and edge-hugging isolation

An agent record at or numerically near the separatrix is not assigned an
in-between truth value. It is quarantined and excluded from the accepted
context. Quarantine is represented as obstruction evidence, not as corrected
consensus.

---

# MATH 520 — Convergence and saturation

## MATH 520.1 — Stabilization fixed point

The stabilization operator is an expected fixed point:

$$
R_K(R_K(x))=R_K(x).
$$

This is tested by applying clamping and bounded projection twice. The first
application removes admissibility violations; the second application leaves
the state unchanged.

## MATH 520.2 — Context saturation

The COMPRESSION directive prevents unbounded context growth. Generated and
retrieved state is bounded before ledger commitment. At the browser boundary,
text clipping is tracked as Skorokhod venting rather than silently discarding
data.

## MATH 520.3 — Saturation absence rule

An implementation is not conformant if it:

- clips context or vital state without a vent record,
- averages conflicting sensor or agent readings without obstruction evidence,
- overwrites a ledger parent relation,
- accepts a basin collapse or attractor deletion,
- dispatches a positive actuator command under Gate `2`.

---

# MATH 540 — Formal verification matrix

## MATH 540.1 — Unit invariants

| Invariant | Test | Implementation |
|---|---|---|
| Robust median | edge-hugging $7.42$ outlier | `tests/test_topos_guard.py` |
| Rule deletion rejected | `OBS-RULE` | `ToposGuard.verify_rule_update()` |
| Broken parent chain isolated | quarantine table | `tests/test_topos_guard.py` |
| ADC rail detected | `s0=4095` / `raw_adc=4095` | `HardwareSensorIngest` |
| Basin split detected | $n_L,n_R\geq2$, gap $>3\sigma$ | `HardwareSensorIngest` |
| Actuator budget | $\sum u_i\leq B,\ u_i\leq b_i$ | `HardwareActuatorDispatch` |
| HALT lockout | Gate `2`, $u=0$ | kernel, dispatcher, API |
| Watchdog lockout | heartbeat timeout | `HardwareActuatorDispatch` |
| Browser edge isolation | $0.475$ versus `0.65` | `BrowserToposGuard.auditAgentStack()` |
| Affine rule validity | $s>0$, interval preserved | `BrowserToposGuard.verifyRuleUpdate()` |

## MATH 540.2 — Runtime conformance conditions

A deployed Lumen cycle is conformant when:

1. CUC values are finite and projected into `[0,1]`.
2. $\lambda$ is finite and non-negative.
3. $C=O E H X$ is used rather than a compensating mean.
4. Audit failures force `HALT`.
5. Failed fragments enter quarantine without extending the main parent chain.
6. Sensor and agent conflicts remain explicit obstructions.
7. Actuator outputs satisfy channel and shared-budget constraints.
8. Hardware/watchdog/HALT failures yield Gate `2`.
9. The SHA-256 seal covers audit, margin, vent, obstruction, and raw-output state.
10. Browser and Python implementations expose the same fail-closed semantics.

## MATH 540.3 — Deployment boundary

MATH 240-540 specifies software runtime behavior. It does not by itself establish
production safety of ESP32 wiring, sensor calibration, actuator isolation,
power electronics, emergency hardware relays, or real-world MTBF. Physical
deployment requires separately validated analog scaling, watchdog hardware,
independent e-stop circuitry, and fault analysis.

## MATH 540.4 — Lawvere-enriched Pareto provider routing

Each route $r$ is evaluated in a three-objective enriched cost space:

$$
\mathcal E(r)=
\left(
L_{\mathrm{eff}}(r),
-C_{\mathrm{eff}}(r),
R_{\mathrm{eff}}(r)
\right),
$$

where lower latency and risk are preferred and higher coherence is preferred.
For each hop $i$, with base latency $L_i$, link utilization $u_i$, congestion
weight $w_i$, observed latency variance $V_i$, success rate $q_i$, and base
coherence $c_i$:

$$
L_i^{\mathrm{eff}}=L_i(1+u_iw_i)+\sqrt{V_i},
$$
$$
R_i=\min\left(1,\;u_iw_i+
\min\left(1,\frac{V_i}{\max(L_i^2,1)}\right)+(1-q_i)\right),
$$
$$
C_i^{\mathrm{eff}}=c_iq_i(1-\tfrac12R_i).
$$

For a multi-hop route $r=(i_1,\ldots,i_n)$, latency is additive, risk is the
capped sum, and coherence is multiplicative:

$$
L_{\mathrm{eff}}(r)=\sum_iL_i^{\mathrm{eff}},\quad
R_{\mathrm{eff}}(r)=\min(1,\sum_iR_i),\quad
C_{\mathrm{eff}}(r)=\prod_iC_i^{\mathrm{eff}}.
$$

Route $a$ Pareto-dominates $b$ iff it is no worse in all three dimensions and
strictly better in at least one. `pareto_prune()` removes dominated routes;
the selector prioritizes non-dominated routes, retaining feasible dominated
routes later in the ordered chain as failure fallbacks. A latency deadline
$L_{\max}$ excludes any route for which $L_{\mathrm{eff}}>L_{\max}$.

`update_telemetry()` records observed elapsed time using an EWMA, updates
latency variance and success-rate estimates, and increases utilization after a
failure or decreases it after success. This makes later route selection
congestion- and reliability-sensitive rather than a static provider priority.
The same model is exposed in the browser as
`window.LumenToposGuard.router`, whose `selectOptimalChain()` and
`updateTelemetry()` methods use camelCase names.

Python implementation: `core/pareto_router.py::ParetoKleeneRouter`, initialized
for `DEFAULT_MODEL_CHAIN` in `core/cognizer.py::GEMINI_ROUTER`. Browser
implementation: `topos_guard.js::ParetoProviderRouter`, used by
`app.js::queryModel()`. These costs are runtime selection estimates; they do not
assert provider quality beyond observed and configured telemetry.
