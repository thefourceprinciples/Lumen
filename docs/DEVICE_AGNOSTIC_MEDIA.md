# Lumen Device-Agnostic Media Capability Contract

**Status:** Initial browser adapter implementation  
**Scope:** Browser-hosted Lumen builds; native host adapters are future work.

## Objective

Lumen must not assume a particular computer, phone, camera, microphone, operating system, or browser. It asks the host for available capabilities and devices, then uses only a device explicitly selected or the host default after an explicit user action.

## Adapter boundary

The browser adapter exposes:

- capability detection for secure context, media enumeration, camera, microphone, speech recognition, and speech synthesis;
- enumeration of available camera and microphone inputs;
- explicit camera and microphone stream acquisition, with an optional selected device ID;
- deterministic stream shutdown.

A future desktop/mobile adapter may implement the same conceptual operations with native APIs. The user interface must depend on the capability contract, not on a specific hardware model.

## Permission and privacy rules

1. Camera and microphone access are off by default.
2. Device enumeration may return generic labels until the user grants permission.
3. Request permission only after a user presses the relevant control.
4. Camera preview and microphone test streams remain local and are never recorded or transmitted by the adapter.
5. Stop all tracks when the user stops the sensor, the page becomes hidden, or the page is unloaded.
6. Device removal or permission denial must produce a recoverable status, not crash Lumen.
7. No silent fallback to another device after an explicitly selected device fails. The user must choose again or explicitly select the host default.
8. Browser speech recognition is a separate host capability. Most browser speech-recognition APIs do not expose a portable way to bind a selected device ID; dictation therefore uses the browser/OS configured microphone. The microphone selector controls the local microphone test stream, not the browser's speech-recognition routing.
9. Browser speech recognition may use a remote browser service. Do not describe it as on-device or private by default.
10. Speech synthesis uses the host's available voices and may be unavailable.

## Security and authority boundaries

- Media streams are untrusted sensor inputs.
- A capture is not authenticated evidence merely because it has a digest.
- No media stream can trigger a model request, steward decision, claim promotion, or actuator.
- Image submission remains a separate explicit consent step.
- Microphone testing does not save, record, or transmit audio.
- No persistent media storage is introduced.

## Portability limits

The browser adapter works only where the host exposes the relevant Web APIs, typically in a secure context (HTTPS or localhost). Device visibility and labels depend on browser permission policy, operating-system privacy controls, hardware availability, and browser support. A browser tab cannot bypass those controls or guarantee access to every physical device.

Native desktop and mobile builds will need separate adapters and platform-specific permission declarations. The common Lumen UI should consume the same capability concepts and present unsupported features honestly.

## Acceptance criteria

- Empty or unsupported device lists do not break the console.
- Multiple camera and microphone inputs can be listed and selected.
- The chosen camera is used for preview; selected-device failure is surfaced without silent substitution.
- Microphone test acquires only the selected input and can stop it.
- Denied permission, disconnected device, hidden page, and page unload all leave media tracks stopped.
- Dictation clearly states that routing is controlled by the browser/OS.
- Automated browser tests use synthetic devices; real hardware acceptance remains a separate manual test.
