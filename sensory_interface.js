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
    <p>Voice text is placed in the prompt for review, never sent automatically.</p>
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
  let captureVersion = 0, visionBusy = false;
  let primaryRecord = null, primaryRecordSha = null, derivedRecord = null, derivedRecordSha = null;
  const reviews = [];
  const result = q("[data-result]");
  const evidence = q("[data-evidence]");
  const history = q("[data-history]");
  const visionUrl = "http://127.0.0.1:5001";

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
  button("stop").onclick = () => { stopMic(); stopCamera(); stopSpeech(); say("All sensors stopped."); };
  window.addEventListener("pagehide", () => { stopMic(); stopCamera(); stopSpeech(); });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) { stopMic(); stopCamera(); stopSpeech(); say("Sensors stopped while page is hidden."); }
  });
  updateEvidence();
})();