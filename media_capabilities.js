/* Lumen device-agnostic browser media capability adapter.
 * Browser permissions remain user-controlled. This module never records or transmits media.
 */
(() => {
  "use strict";
  const mediaDevices = navigator.mediaDevices;
  const api = {
    supported() {
      return {
        secure_context: window.isSecureContext === true,
        enumerate_devices: Boolean(mediaDevices?.enumerateDevices),
        camera: Boolean(mediaDevices?.getUserMedia),
        microphone: Boolean(mediaDevices?.getUserMedia),
        speech_recognition: Boolean(window.SpeechRecognition || window.webkitSpeechRecognition),
        speech_synthesis: Boolean(window.speechSynthesis && window.SpeechSynthesisUtterance)
      };
    },
    async enumerate() {
      if (!mediaDevices?.enumerateDevices) return [];
      const devices = await mediaDevices.enumerateDevices();
      return devices.filter(device =>
        device.kind === "videoinput" || device.kind === "audioinput"
      ).map((device, index) => ({
        kind: device.kind,
        device_id: device.deviceId,
        group_id: device.groupId,
        label: device.label || (device.kind === "videoinput" ? "Camera " : "Microphone ") + (index + 1)
      }));
    },
    async openCamera(deviceId) {
      if (!mediaDevices?.getUserMedia) throw new Error("Camera access is not supported by this host.");
      const video = deviceId ? { deviceId: { exact: deviceId } } : true;
      return mediaDevices.getUserMedia({ video, audio: false });
    },
    async openMicrophone(deviceId) {
      if (!mediaDevices?.getUserMedia) throw new Error("Microphone access is not supported by this host.");
      const audio = deviceId ? { deviceId: { exact: deviceId } } : true;
      return mediaDevices.getUserMedia({ audio, video: false });
    },
    stop(stream) {
      if (stream && typeof stream.getTracks === "function")
        stream.getTracks().forEach(track => track.stop());
    }
  };
  Object.defineProperty(window, "LumenMediaCapabilities", {
    configurable: false, enumerable: false, writable: false, value: api
  });
})();
