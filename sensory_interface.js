/* Lumen sensory interface v2: explicit controls and session-only visual review. */
(() => {
  "use strict";
  const panel = document.createElement("section");
  panel.id = "lumen-sensory";
  panel.setAttribute("aria-label", "Lumen sensory interface");
  panel.style.cssText = "position:fixed;bottom:12px;right:12px;z-index:1000;max-width:min(390px,92vw);max-height:78vh;overflow:auto;background:#18202b;color:#fff;border:1px solid #64748b;border-radius:12px;padding:12px;font:14px/1.4 system-ui;box-shadow:0 4px 18px #0005";
  panel.innerHTML = `<details><summary style="cursor:pointer;font-weight:600">Lumen · Sensory console</summary>
    <p>Microphone and camera are off until activated. Speech recognition may use a browser-operated online service. Dictation uses the browser/OS default microphone; the selector below is for a separate local microphone test. Do not dictate sensitive information.</p>
    <p data-capabilities>Checking host media capabilities…</p>
    <label>Camera input<select data-camera-device style="width:100%"></select></label>
    <label>Microphone input<select data-microphone-device style="width:100%"></select></label>
    <button type="button" data-action="mic-test">Test microphone</button>
    <hr style="border-color:#64748b;margin:10px 0">
    <h3 style="font-size:14px">Recorded dictation · selected microphone</h3>
    <p>Recording stays in this page's memory until discarded or explicitly submitted. Maximum 60 seconds and 10 MiB. Submission sends audio to the configured transcription provider.</p>
    <p data-audio-config>Checking transcription provider…</p>
    <button type="button" data-action="record-start">Start recording</button>
    <button type="button" data-action="record-stop" disabled>Stop recording</button>
    <button type="button" data-action="record-discard" disabled>Discard recording</button>
    <button type="button" data-action="record-submit" disabled>Submit audio for transcription</button>
    <p data-recording-status role="status" aria-live="polite">No recording.</p>
    <audio data-audio-preview controls hidden style="width:100%"></audio>
    <pre data-transcript aria-live="polite" style="white-space:pre-wrap;overflow-wrap:anywhere"></pre>
    <p>Transcription is unverified. The returned text is placed in the prompt for your review, never sent automatically.</p>
    <p>Voice text from browser-native speech recognition is a separate feature and may use the browser/OS default microphone.</p>
    <button type="button" data-action="listen">Start dictation</button>
    <button type="button" data-action="stop">Stop all</button>
    <button type="button" data-action="speak">Read latest Lumen reply</button>
    <button type="button" data-action="mute">Stop speech</button>
    <button type="button" data-action="camera">Start camera</button>
    <button type="button" data-action="capture">Capture preview</button>
    <button type="button" data-action="clear">Clear preview</button>
    <p data-status role="status" aria-live="polite">Sensors off.</p>
    <video playsinline muted hidden style="width:100%;max-height:180px"></video>
    <canvas hidden style="width:100%;max-height:180px"></canvas>
    <p>Captures stay local unless you explicitly submit one for interpretation.</p>
    <label>Vision question (optional)<textarea data-question maxlength="1000" rows="2" style="width:100%"></textarea></label>
    <button type="button" data-action="interpret" disabled>Review &amp; submit still</button>
    <pre data-result style="white-space:pre-wrap;overflow-wrap:anywhere" aria-live="polite"></pre>
    <hr style="border-color:#64748b;margin:10px 0">
    <h3 style="font-size:14px">Visual evidence review</h3>
    <p><strong>Session-only workspace.</strong> Nothing here is saved. A typed actor ID is attribution text, not authenticated identity. Reviews do not promote claims.</p>
    <pre data-evidence style="white-space:pre-wrap;overflow-wrap:anywhere">No captured primary observation.</pre>
    <label>Steward attribution ID<input data-actor maxlength="200" style="width:100%"></label>
    <label>Decision<select data-decision style="width:100%"><option>HOLD</option><option>APPROVE</option><option>REJECT</option></select></label>
    <label>Rationale<textarea data-rationale maxlength="4000" rows="2" style="width:100%"></textarea></label>
    <button type="button" data-action="review" disabled>Create session review</button>
    <button type="button" data-action="revoke" disabled>Revoke latest session review</button>
    <pre data-history style="white-space:pre-wrap;overflow-wrap:anywhere" aria-live="polite">No reviews in this session.</pre>
  </details>`;
  document.body.appendChild(panel);
  const q = s => panel.querySelector(s);
  const status = q("[data-status]"), video = q("video"), canvas = q("canvas");
  const button = a => q('[data-action="' + a + '"]');
  const say = s => { status.textContent = s; };
  let recognition = null, stream = null, micStream = null, utterance = null, cameraRequest = 0;
  let recorder = null, recordingStream = null, recordingChunks = [], recordingBlob = null;
  let recordingMime = "", recordingStartedAt = 0, recordingTimer = null, recordingUrl = null;
  let recordingDiscardRequested = false, recordingLimitExceeded = false;
  let recordingBusy = false;
  let captureVersion = 0, visionBusy = false;
  let primaryRecord = null, primaryRecordSha = null, derivedRecord = null, derivedRecordSha = null;
  const reviews = [];
  const result = q("[data-result]");
  const evidence = q("[data-evidence]");
  const history = q("[data-history]");
  const visionUrl = "http://127.0.0.1:5001";
  const audioPreview = q("[data-audio-preview]");
  const recordingStatus = q("[data-recording-status]");
  const transcriptOutput = q("[data-transcript]");
  const audioConfigText = q("[data-audio-config]");
  const MAX_RECORDING_MS = 60000;
  const MAX_RECORDING_BYTES = 10 * 1024 * 1024;

  function canonical(value) {
    if (Array.isArray(value)) return value.map(canonical);
    if (value && typeof value === "object") {
      const out = {};
      Object.keys(value).sort().forEach(key => { out[key] = canonical(value[key]); });
      return out;
    }
    return value;
  }
  async function digestRecord(record) {
    const serialized = JSON.stringify(canonical(record)).replace(/[^\x00-\x7F]/g, ch => "\\u" + ch.charCodeAt(0).toString(16).padStart(4, "0"));
    const bytes = new TextEncoder().encode(serialized);
    const hash = await crypto.subtle.digest("SHA-256", bytes);
    return Array.from(new Uint8Array(hash), x => x.toString(16).padStart(2, "0")).join("");
  }
  function updateEvidence() {
    const lines = [];
    if (primaryRecord) {
      lines.push("WITNESS_PRIMARY · VISUAL_PRIMARY_V1");
      lines.push("Record SHA-256: " + primaryRecordSha);
      lines.push("Image SHA-256: " + primaryRecord.image_sha256);
      lines.push("Dimensions: " + primaryRecord.width + " × " + primaryRecord.height);
      lines.push("Acquired: " + primaryRecord.acquired_at);
      lines.push("Provenance: " + primaryRecord.provenance);
    } else lines.push("No captured primary observation.");
    lines.push("");
    if (derivedRecord) {
      lines.push("SYNTHESIS_DERIVED · INTERPRETED_UNVERIFIED");
      lines.push("Record SHA-256: " + derivedRecordSha);
      lines.push("References primary: " + derivedRecord.primary_sha256);
      lines.push("Provider/model: " + derivedRecord.provider + " / " + derivedRecord.model);
      lines.push("Interpretation: " + derivedRecord.interpretation);
    } else lines.push("No model interpretation linked to this capture.");
    lines.push("");
    lines.push("Authority boundary: no persistence, authentication, claim promotion, or actuator authority.");
    evidence.textContent = lines.join("\n");
    button("review").disabled = !derivedRecord;
    button("revoke").disabled = !reviews.some(item => !item.revoked);
  }
  function renderHistory() {
    if (!reviews.length) { history.textContent = "No reviews in this session."; return; }
    history.textContent = reviews.map((item, index) =>
      (index + 1) + ". " + item.record.decision + " · " + item.record.actor_id +
      "\n   Review SHA-256: " + item.sha256 +
      (item.revoked ? "\n   REVOKED · " + item.revocation.reason +
        "\n   Revocation SHA-256: " + item.revocationSha : "")).join("\n\n");
    button("revoke").disabled = !reviews.some(item => !item.revoked);
  }
  function invalidateVision() {
    captureVersion++;
    primaryRecord = null; primaryRecordSha = null;
    derivedRecord = null; derivedRecordSha = null;
    button("interpret").disabled = true;
    result.textContent = "";
    updateEvidence();
  }
  const media = window.LumenMediaCapabilities;
  const capabilities = media ? media.supported() : {};
  const capabilityText = q("[data-capabilities]");
  if (capabilityText) capabilityText.textContent = "Host: " +
    (capabilities.secure_context ? "secure context" : "insecure context") +
    " · Camera: " + (capabilities.camera ? "available" : "unavailable") +
    " · Microphone: " + (capabilities.microphone ? "available" : "unavailable") +
    " · Dictation: " + (capabilities.speech_recognition ? "available" : "unavailable") +
    " · Speech output: " + (capabilities.speech_synthesis ? "available" : "unavailable");
  async function refreshDevices() {
    if (!media) return;
    try {
      const devices = await media.enumerate();
      for (const [kind, selector, label] of [
        ["videoinput", q("[data-camera-device]"), "Camera"],
        ["audioinput", q("[data-microphone-device]"), "Microphone"]
      ]) {
        const selected = selector.value;
        selector.replaceChildren();
        const defaults = document.createElement("option");
        defaults.value = "";
        defaults.textContent = "System default " + label.toLowerCase();
        selector.appendChild(defaults);
        devices.filter(device => device.kind === kind).forEach((device, index) => {
          const option = document.createElement("option");
          option.value = device.device_id;
          option.textContent = device.label || label + " " + (index + 1);
          selector.appendChild(option);
        });
        if ([...selector.options].some(option => option.value === selected)) selector.value = selected;
      }
    } catch (error) {
      say("Could not enumerate media devices: " + error.message);
    }
  }
  refreshDevices();
  if (navigator.mediaDevices?.addEventListener)
    navigator.mediaDevices.addEventListener("devicechange", refreshDevices);
  const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  const synth = window.speechSynthesis;
  button("listen").disabled = !Recognition;
  button("speak").disabled = !synth;
  button("camera").disabled = !navigator.mediaDevices?.getUserMedia;
  button("capture").disabled = true;
  button("review").disabled = true;
  button("revoke").disabled = true;
  if (!Recognition) say("Dictation unavailable in this browser.");
  function stopMic() {
    if (micStream) { media?.stop(micStream); micStream = null; }
    if (button("mic-test")) button("mic-test").textContent = "Test microphone";
    if (recognition) {
      const r = recognition; recognition = null;
      r.onresult = null; r.onend = null; r.onerror = null;
      try { r.abort(); } catch (_) {}
    }
    button("listen").disabled = !Recognition;
  }
  function stopCamera() {
    cameraRequest++;
    invalidateVision();
    canvas.width = 0; canvas.height = 0; canvas.hidden = true;
    if (stream) (media ? media.stop(stream) : stream.getTracks().forEach(t => t.stop()));
    stream = null; video.srcObject = null; video.hidden = true;
    button("camera").disabled = !navigator.mediaDevices?.getUserMedia;
    button("capture").disabled = true;
  }
  function stopSpeech() { if (synth) synth.cancel(); utterance = null; }
  function setRecordingStatus(message) {
    if (recordingStatus) recordingStatus.textContent = message;
  }
  function releaseRecordingStream() {
    if (recordingStream) {
      if (media) media.stop(recordingStream);
      else recordingStream.getTracks().forEach(track => track.stop());
      recordingStream = null;
    }
  }
  function clearRecordingBlob() {
    recordingBlob = null;
    recordingMime = "";
    if (recordingUrl) URL.revokeObjectURL(recordingUrl);
    recordingUrl = null;
    audioPreview.removeAttribute("src");
    audioPreview.hidden = true;
    button("record-submit").disabled = true;
    button("record-discard").disabled = true;
  }
  function stopRecording(discard = false) {
    recordingDiscardRequested = recordingDiscardRequested || discard;
    if (recordingTimer) { clearTimeout(recordingTimer); recordingTimer = null; }
    if (recorder && recorder.state !== "inactive") {
      recorder.onstop = () => {
        recorder = null;
        releaseRecordingStream();
        if (recordingDiscardRequested || recordingLimitExceeded) {
          const wasDiscardRequested = recordingDiscardRequested;
          const wasLimitExceeded = recordingLimitExceeded;
          recordingChunks = [];
          clearRecordingBlob();
          recordingDiscardRequested = false;
          recordingLimitExceeded = false;
          setRecordingStatus(wasLimitExceeded ? "Recording discarded because the 10 MiB limit was exceeded." :
            (wasDiscardRequested ? "Recording discarded." : "Recording discarded."));
          return;
        }
        const blob = new Blob(recordingChunks, { type: recordingMime });
        recordingChunks = [];
        if (!blob.size || blob.size > MAX_RECORDING_BYTES) {
          clearRecordingBlob();
          setRecordingStatus("Recording rejected: empty audio or size limit exceeded.");
          return;
        }
        recordingBlob = blob;
        recordingUrl = URL.createObjectURL(blob);
        audioPreview.src = recordingUrl;
        audioPreview.hidden = false;
        button("record-discard").disabled = false;
        button("record-submit").disabled = false;
        const seconds = Math.max(1, Math.round((Date.now() - recordingStartedAt) / 1000));
        setRecordingStatus("Recording ready for review · " + seconds + " seconds · " +
          blob.size + " bytes · " + recordingMime + ". Not submitted.");
      };
      recorder.stop();
    } else {
      recorder = null;
      releaseRecordingStream();
      if (recordingDiscardRequested || discard) { recordingChunks = []; clearRecordingBlob(); }
      recordingDiscardRequested = false;
      recordingLimitExceeded = false;
    }
    button("record-start").disabled = false;
    button("record-stop").disabled = true;
  }
  function supportedRecordingType() {
    if (!window.MediaRecorder) return "";
    const candidates = ["audio/webm;codecs=opus", "audio/webm", "audio/mp4", "audio/ogg;codecs=opus", "audio/ogg"];
    return candidates.find(type => MediaRecorder.isTypeSupported(type)) || "";
  }
  button("record-start").disabled = !media || !window.MediaRecorder || !capabilities.microphone;
  button("record-stop").onclick = () => stopRecording(false);
  button("record-discard").onclick = () => {
    stopRecording(true);
    setRecordingStatus("Recording discarded locally.");
  };
  button("record-start").onclick = async () => {
    if (recorder || recordingBusy || !window.MediaRecorder) return;
    const preferredType = supportedRecordingType();
    if (!preferredType) { setRecordingStatus("This browser exposes no supported recording format."); return; }
    recordingBusy = true;
    button("record-start").disabled = true;
    try {
      recordingStream = media
        ? await media.openMicrophone(q("[data-microphone-device]").value)
        : await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
      const options = preferredType ? { mimeType: preferredType } : {};
      recorder = new MediaRecorder(recordingStream, options);
      recordingChunks = [];
      recordingDiscardRequested = false;
      recordingLimitExceeded = false;
      clearRecordingBlob();
      recordingMime = preferredType.split(";")[0];
      recorder.ondataavailable = event => {
        if (!event.data || !event.data.size) return;
        const currentSize = recordingChunks.reduce((sum, chunk) => sum + chunk.size, 0);
        if (currentSize + event.data.size > MAX_RECORDING_BYTES) {
          recordingLimitExceeded = true;
          setRecordingStatus("10 MiB limit reached; discarding recording.");
          stopRecording(false);
          return;
        }
        recordingChunks.push(event.data);
      };
      recorder.onerror = () => {
        stopRecording(true);
        setRecordingStatus("Recording failed; captured audio discarded.");
      };
      recorder.start(500);
      recordingStartedAt = Date.now();
      button("record-stop").disabled = false;
      setRecordingStatus("Recording from selected microphone. Maximum 60 seconds.");
      recordingTimer = setTimeout(() => {
        if (recorder && recorder.state === "recording") {
          setRecordingStatus("60-second limit reached; finalizing recording.");
          stopRecording(false);
        }
      }, MAX_RECORDING_MS);
    } catch (error) {
      releaseRecordingStream();
      recorder = null;
      button("record-start").disabled = false;
      setRecordingStatus("Could not start recording: " + error.message);
    } finally {
      recordingBusy = false;
    }
  };
  button("record-submit").onclick = async () => {
    if (!recordingBlob || recordingBusy) return;
    const mime = recordingMime.toLowerCase();
    const acceptedType = mime.startsWith("audio/webm") ? "audio/webm" :
      mime.startsWith("audio/mp4") ? "audio/mp4" :
      mime.startsWith("audio/ogg") ? "audio/ogg" : "";
    if (!acceptedType) { setRecordingStatus("The recorded format is not accepted by the transcription endpoint."); return; }
    recordingBusy = true;
    button("record-submit").disabled = true;
    try {
      const token = window.prompt("Lumen runtime bearer token (leave blank for local-only runtime):", "");
      if (token === null) return;
      const headers = token ? { Authorization: "Bearer " + token } : {};
      const configResponse = await fetch(visionUrl + "/audio/config", { headers, redirect: "error" });
      if (!configResponse.ok) throw Error("Transcription configuration unavailable.");
      const config = await configResponse.json();
      if (typeof config.provider !== "string" || !/^[a-z][a-z0-9_-]*$/.test(config.provider) ||
          !config.configured || typeof config.model !== "string" || !config.model ||
          !Array.isArray(config.available_providers) ||
          !config.available_providers.includes(config.provider))
        throw Error("The selected transcription provider is unsupported or not configured on the local runtime.");
      if (!window.confirm("Submit this " + recordingBlob.size + "-byte recording to " +
          config.provider + " (" + config.model +
          ") through the Lumen runtime for transcription?")) return;
      const bytes = await recordingBlob.arrayBuffer();
      const hash = await crypto.subtle.digest("SHA-256", bytes);
      const hex = Array.from(new Uint8Array(hash), x => x.toString(16).padStart(2, "0")).join("");
      const encoded = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result).split(",")[1]);
        reader.onerror = reject;
        reader.readAsDataURL(recordingBlob);
      });
      const response = await fetch(visionUrl + "/audio/transcribe", {
        method: "POST", redirect: "error",
        headers: { ...headers, "Content-Type": "application/json" },
        body: JSON.stringify({ audio_base64: encoded, audio_sha256: hex,
          media_type: acceptedType, consent: true, provider: config.provider })
      });
      if (!response.ok) throw Error("Transcription request failed (HTTP " + response.status + ").");
      const data = await response.json();
      if (data.status !== "TRANSCRIBED_UNVERIFIED" || data.audio_sha256 !== hex ||
          data.provider !== config.provider || data.model !== config.model ||
          typeof data.transcript !== "string" || !data.transcript.trim())
        throw Error("Unexpected transcription response.");
      transcriptOutput.textContent = "UNVERIFIED TRANSCRIPT · " + data.model + "\\n" + data.transcript;
      const input = document.getElementById("prompt-input");
      if (!input) throw Error("Prompt input unavailable; transcript remains displayed for copying.");
      input.value += (input.value ? " " : "") + data.transcript.trim();
      input.dispatchEvent(new Event("input", { bubbles: true }));
      setRecordingStatus("Transcription complete. Text added to prompt for review; not sent.");
      clearRecordingBlob();
    } catch (error) {
      setRecordingStatus("Transcription unavailable: " + error.message);
      button("record-submit").disabled = !recordingBlob;
    } finally {
      recordingBusy = false;
    }
  };
  audioConfigText.textContent = "Provider adapter is selected by the local runtime · Availability is checked before submission · Audio is transmitted only after explicit confirmation.";

  button("mic-test").onclick = async () => {
    if (micStream) { stopMic(); say("Microphone test stopped."); return; }
    try {
      micStream = media ? await media.openMicrophone(q("[data-microphone-device]").value) :
        await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
      button("mic-test").textContent = "Stop microphone test";
      await refreshDevices();
      const track = micStream.getAudioTracks()[0];
      if (track) track.addEventListener("ended", () => {
        if (micStream && micStream.getAudioTracks().includes(track)) {
          stopMic();
          say("Microphone disconnected.");
        }
      });
      const settings = track?.getSettings ? track.getSettings() : {};
      say("Microphone stream active locally" +
        (settings.sampleRate ? " · " + settings.sampleRate + " Hz" : "") +
        ". Not recorded or transmitted.");
    } catch (error) {
      stopMic();
      say("Microphone unavailable: " + error.message);
    }
  };
  button("listen").onclick = () => {
    if (!Recognition || recognition) return;
    stopSpeech();
    const r = new Recognition(); recognition = r;
    r.continuous = false; r.interimResults = false; r.lang = "en-US";
    r.onresult = e => {
      if (recognition !== r) return;
      const input = document.getElementById("prompt-input");
      if (!input) { say("Prompt unavailable."); return; }
      let words = "";
      for (let i = e.resultIndex; i < e.results.length; i++)
        if (e.results[i].isFinal) words += e.results[i][0].transcript + " ";
      if (words.trim()) {
        input.value += (input.value ? " " : "") + words.trim();
        input.dispatchEvent(new Event("input", { bubbles: true }));
        say("Dictation added. Review before sending.");
      }
    };
    r.onerror = e => { if (recognition === r) { stopMic(); say("Dictation error: " + e.error); } };
    r.onend = () => { if (recognition === r) { stopMic(); say("Dictation ended. Review prompt."); } };
    try { r.start(); button("listen").disabled = true; say("Dictation listening through the browser/OS default microphone…"); }
    catch (e) { stopMic(); say("Could not start dictation: " + e.message); }
  };
  button("camera").onclick = async () => {
    if (!navigator.mediaDevices?.getUserMedia || stream) return;
    const request = ++cameraRequest;
    button("camera").disabled = true;
    try {
      const s = media ? await media.openCamera(q("[data-camera-device]").value) : await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
      if (request !== cameraRequest) { s.getTracks().forEach(t => t.stop()); return; }
      stream = s; video.srcObject = s; video.hidden = false;
      await video.play();
      if (request !== cameraRequest) return;
      button("capture").disabled = false; await refreshDevices(); say("Camera active. Preview only.");
      s.getVideoTracks().forEach(t => t.addEventListener("ended", () => {
        if (stream === s) { stopCamera(); say("Camera ended."); }
      }));
    } catch (e) {
      if (request === cameraRequest) { stopCamera(); say("Camera unavailable: " + e.message); }
    }
  };
  button("capture").onclick = async () => {
    if (!stream || !video.videoWidth || !video.videoHeight) { say("Camera not ready."); return; }
    canvas.width = video.videoWidth; canvas.height = video.videoHeight;
    const ctx = canvas.getContext("2d");
    if (!ctx) { say("Capture unavailable."); return; }
    invalidateVision();
    ctx.drawImage(video, 0, 0); canvas.hidden = false;
    try {
      const blob = await new Promise(resolve => canvas.toBlob(resolve, "image/png"));
      if (!blob || blob.size > 4194304 || canvas.width * canvas.height > 4000000)
        throw Error("Still exceeds PNG limits.");
      const bytes = await blob.arrayBuffer();
      const hash = await crypto.subtle.digest("SHA-256", bytes);
      const imageSha = Array.from(new Uint8Array(hash), x => x.toString(16).padStart(2, "0")).join("");
      primaryRecord = {
        schema: "VISUAL_PRIMARY_V1", kind: "WITNESS_PRIMARY",
        image_sha256: imageSha, media_type: "image/png",
        width: canvas.width, height: canvas.height,
        acquired_at: new Date().toISOString().replace(/\.\d{3}Z$/, "Z"),
        provenance: "User-initiated browser camera preview; local session only."
      };
      primaryRecordSha = await digestRecord(primaryRecord);
      updateEvidence();
      button("interpret").disabled = visionBusy;
      say("Primary observation captured locally. No image has been retained.");
    } catch (e) {
      invalidateVision(); say("Could not create primary record: " + e.message);
    }
  };
  button("clear").onclick = () => {
    invalidateVision();
    canvas.width = 0; canvas.height = 0; canvas.hidden = true;
    say("Captured preview and linked interpretation cleared.");
  };
  button("interpret").onclick = async () => {
    if (visionBusy || canvas.hidden || !canvas.width || !primaryRecord) return;
    const version = captureVersion;
    visionBusy = true; button("interpret").disabled = true;
    const question = q("[data-question]").value.trim();
    try {
      const token = window.prompt("Lumen runtime bearer token (leave blank for local-only runtime):", "");
      if (token === null) return;
      const headers = token ? { Authorization: "Bearer " + token } : {};
      const configResponse = await fetch(visionUrl + "/vision/config", { headers, redirect: "error" });
      if (!configResponse.ok) throw Error("Runtime configuration unavailable.");
      const config = await configResponse.json();
      if (config.provider !== "openai" || !config.configured || typeof config.model !== "string")
        throw Error("Vision provider is not configured.");
      if (version !== captureVersion || document.hidden) return;
      const blob = await new Promise(resolve => canvas.toBlob(resolve, "image/png"));
      if (!blob || blob.size > 4194304 || canvas.width * canvas.height > 4000000)
        throw Error("Still exceeds PNG limits. Use a lower camera resolution.");
      const bytes = await blob.arrayBuffer();
      const digest = await crypto.subtle.digest("SHA-256", bytes);
      const hex = Array.from(new Uint8Array(digest), x => x.toString(16).padStart(2, "0")).join("");
      if (hex !== primaryRecord.image_sha256) throw Error("Capture changed; create a new primary observation.");
      const encoded = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result).split(",")[1]);
        reader.onerror = reject; reader.readAsDataURL(blob);
      });
      if (version !== captureVersion || document.hidden) return;
      if (!window.confirm("Send this captured image and question to OpenAI (" + config.model +
          ") through the local Lumen runtime for unverified interpretation?")) return;
      const response = await fetch(visionUrl + "/vision/interpret", {
        method: "POST", redirect: "error",
        headers: { ...headers, "Content-Type": "application/json" },
        body: JSON.stringify({ image_base64: encoded, image_sha256: hex, question,
          consent: true, provider: "openai" })
      });
      if (!response.ok) throw Error("Vision request failed (HTTP " + response.status + ").");
      const data = await response.json();
      if (version !== captureVersion || document.hidden) return;
      if (data.status !== "INTERPRETED_UNVERIFIED" || data.image_sha256 !== hex ||
          data.provider !== config.provider || data.model !== config.model)
        throw Error("Unexpected vision response.");
      derivedRecord = {
        schema: "VISUAL_DERIVED_V1", kind: "SYNTHESIS_DERIVED",
        primary_sha256: primaryRecordSha, image_sha256: hex,
        provider: data.provider, model: data.model, question,
        interpreted_at: new Date().toISOString().replace(/\.\d{3}Z$/, "Z"),
        status: "INTERPRETED_UNVERIFIED", interpretation: data.interpretation
      };
      derivedRecordSha = await digestRecord(derivedRecord);
      result.textContent = "UNVERIFIED interpretation\nSHA-256: " + hex + "\n" + data.interpretation;
      updateEvidence();
      say("Interpretation linked to primary observation. Still unverified.");
    } catch (e) {
      if (version === captureVersion) say("Vision unavailable: " + e.message);
    } finally {
      visionBusy = false;
      button("interpret").disabled = canvas.hidden || !canvas.width;
    }
  };
  button("review").onclick = async () => {
    if (!derivedRecord || !derivedRecordSha) return;
    const actor = q("[data-actor]").value.trim();
    const rationale = q("[data-rationale]").value.trim();
    if (!actor || !rationale) { say("Provide attribution ID and rationale."); return; }
    const record = {
      schema: "VISUAL_STEWARD_REVIEW_V1", kind: "STEWARD_REVIEW",
      target_sha256: derivedRecordSha, actor_id: actor,
      decision: q("[data-decision]").value, rationale,
      reviewed_at: new Date().toISOString().replace(/\.\d{3}Z$/, "Z"),
      policy_ref: "VISUAL_EVIDENCE_CONTRACT.md"
    };
    const sha256 = await digestRecord(record);
    reviews.push({ record, sha256, revoked: false });
    renderHistory();
    say("Session review created. Attribution is not authenticated; nothing was saved.");
  };
  button("revoke").onclick = async () => {
    const prior = [...reviews].reverse().find(item => !item.revoked);
    if (!prior) return;
    const actor = q("[data-actor]").value.trim();
    const reason = window.prompt("Reason for revoking this review:");
    if (!actor || !reason || !reason.trim()) { say("Revocation requires attribution ID and reason."); return; }
    const record = {
      schema: "VISUAL_STEWARD_REVOCATION_V1", kind: "STEWARD_REVOCATION",
      prior_review_sha256: prior.sha256, actor_id: actor,
      reason: reason.trim(), revoked_at: new Date().toISOString().replace(/\.\d{3}Z$/, "Z"),
      policy_ref: "VISUAL_EVIDENCE_CONTRACT.md"
    };
    prior.revocation = record;
    prior.revocationSha = await digestRecord(record);
    prior.revoked = true;
    renderHistory();
    say("Separate session revocation created. Original review remains unchanged.");
  };
  button("speak").onclick = () => {
    if (!synth || !window.SpeechSynthesisUtterance) return;
    const messages = document.querySelectorAll("#chat-log .msg.lumen");
    const last = messages[messages.length - 1];
    if (!last) { say("No Lumen reply available."); return; }
    stopMic(); stopSpeech();
    const copy = last.cloneNode(true);
    copy.querySelectorAll(".msg-meta").forEach(n => n.remove());
    const text = copy.textContent.trim();
    if (!text) { say("Reply is empty."); return; }
    const u = new SpeechSynthesisUtterance(text); utterance = u;
    u.onend = () => { if (utterance === u) { utterance = null; say("Speech ended."); } };
    u.onerror = () => { if (utterance === u) { utterance = null; say("Speech unavailable."); } };
    synth.speak(u); say("Reading latest reply.");
  };
  button("mute").onclick = () => { stopSpeech(); say("Speech stopped."); };
  button("stop").onclick = () => { stopRecording(true); stopMic(); stopCamera(); stopSpeech(); say("All sensors stopped."); };
  window.addEventListener("pagehide", () => { stopRecording(true); stopMic(); stopCamera(); stopSpeech(); });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) { stopRecording(true); stopMic(); stopCamera(); stopSpeech(); say("Sensors stopped while page is hidden."); }
  });
  updateEvidence();
})();