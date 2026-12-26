/* Lumen sensory interface v1: explicit, local UI controls; no autonomous actions. */
(() => {
  "use strict";
  const panel = document.createElement("section");
  panel.id = "lumen-sensory";
  panel.setAttribute("aria-label", "Lumen sensory interface");
  panel.style.cssText = "position:fixed;bottom:12px;right:12px;z-index:1000;max-width:min(360px,92vw);max-height:75vh;overflow:auto;background:#18202b;color:#fff;border:1px solid #64748b;border-radius:12px;padding:12px;font:14px/1.4 system-ui;box-shadow:0 4px 18px #0005";
  panel.innerHTML = `<details><summary style="cursor:pointer;font-weight:600">Lumen · Sensory console</summary>
    <p>Microphone and camera are off until activated. Speech recognition may use a browser-operated online service. Do not dictate sensitive information.</p>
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
  </details>`;
  document.body.appendChild(panel);
  const q = s => panel.querySelector(s);
  const status = q("[data-status]"), video = q("video"), canvas = q("canvas");
  const button = a => q('[data-action="' + a + '"]');
  const say = s => { status.textContent = s; };
  let recognition = null, stream = null, utterance = null, cameraRequest = 0;
  let captureVersion = 0, visionBusy = false;
  const result = q("[data-result]");
  const visionUrl = "http://127.0.0.1:5001";
  function invalidateVision() {
    captureVersion++;
    button("interpret").disabled = true;
    result.textContent = "";
  }
  const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  const synth = window.speechSynthesis;
  button("listen").disabled = !Recognition;
  button("speak").disabled = !synth;
  button("camera").disabled = !navigator.mediaDevices?.getUserMedia;
  button("capture").disabled = true;
  if (!Recognition) say("Dictation unavailable in this browser.");
  function stopMic() {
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
    if (stream) stream.getTracks().forEach(t => t.stop());
    stream = null; video.srcObject = null; video.hidden = true;
    button("camera").disabled = !navigator.mediaDevices?.getUserMedia;
    button("capture").disabled = true;
  }
  function stopSpeech() { if (synth) synth.cancel(); utterance = null; }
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
    try { r.start(); button("listen").disabled = true; say("Microphone listening…"); }
    catch (e) { stopMic(); say("Could not start dictation: " + e.message); }
  };
  button("camera").onclick = async () => {
    if (!navigator.mediaDevices?.getUserMedia || stream) return;
    const request = ++cameraRequest;
    button("camera").disabled = true;
    try {
      const s = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
      if (request !== cameraRequest) { s.getTracks().forEach(t => t.stop()); return; }
      stream = s; video.srcObject = s; video.hidden = false;
      await video.play();
      if (request !== cameraRequest) return;
      button("capture").disabled = false; say("Camera active. Preview only.");
      s.getVideoTracks().forEach(t => t.addEventListener("ended", () => {
        if (stream === s) { stopCamera(); say("Camera ended."); }
      }));
    } catch (e) {
      if (request === cameraRequest) { stopCamera(); say("Camera unavailable: " + e.message); }
    }
  };
  button("capture").onclick = () => {
    if (!stream || !video.videoWidth || !video.videoHeight) { say("Camera not ready."); return; }
    canvas.width = video.videoWidth; canvas.height = video.videoHeight;
    const ctx = canvas.getContext("2d");
    if (!ctx) { say("Capture unavailable."); return; }
    invalidateVision();
    ctx.drawImage(video, 0, 0); canvas.hidden = false;
    button("interpret").disabled = visionBusy; say("Preview captured locally.");
  };
  button("clear").onclick = () => {
    invalidateVision();
    canvas.width = 0; canvas.height = 0; canvas.hidden = true; say("Captured preview cleared.");
  };
  button("interpret").onclick = async () => {
    if (visionBusy || canvas.hidden || !canvas.width) return;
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
      result.textContent = "UNVERIFIED interpretation\nSHA-256: " + hex + "\n" + data.interpretation;
      say("Interpretation received. Not verified evidence.");
    } catch (e) {
      if (version === captureVersion) say("Vision unavailable: " + e.message);
    } finally {
      visionBusy = false;
      button("interpret").disabled = canvas.hidden || !canvas.width;
    }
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
})();
