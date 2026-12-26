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
    <p>Camera preview and capture stay in this page; no image analysis or upload in v1.</p>
  </details>`;
  document.body.appendChild(panel);
  const q = s => panel.querySelector(s);
  const status = q("[data-status]"), video = q("video"), canvas = q("canvas");
  const button = a => q('[data-action="' + a + '"]');
  const say = s => { status.textContent = s; };
  let recognition = null, stream = null, utterance = null, cameraRequest = 0;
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
    ctx.drawImage(video, 0, 0); canvas.hidden = false; say("Preview captured locally.");
  };
  button("clear").onclick = () => {
    canvas.width = 0; canvas.height = 0; canvas.hidden = true; say("Captured preview cleared.");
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
