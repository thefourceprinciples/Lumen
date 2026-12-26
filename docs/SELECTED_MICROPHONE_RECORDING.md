# Selected Microphone Recording and Dictation

**Status:** Browser implementation proposal, pending review and browser CI.

## Behavior

- Uses the selected audio input from the device-agnostic media adapter.
- Requests microphone permission only after the user activates **Start recording**.
- Uses the browser's `MediaRecorder` implementation and chooses a supported WebM, MP4, or Ogg audio container.
- Stops automatically at 60 seconds. The browser UI rejects recordings larger than 10 MiB; the server independently enforces the same byte ceiling.
- Provides local playback for review, plus explicit discard and explicit transcription submission.
- The recording is held in page memory and a temporary object URL only. It is not written to disk, IndexedDB, local storage, the Lumen ledger, or a repository.
- Hiding or leaving the page stops capture and discards any unsubmitted recording.
- The local runtime's `GET /audio/config` is checked before submission. If bearer authentication is enabled, the user supplies the runtime token.
- A separate confirmation identifies the provider and configured model before the recording is transmitted.
- The returned transcript is marked `TRANSCRIBED_UNVERIFIED` and placed in the prompt for human review. It is not submitted automatically.

## Boundaries

- Browser/OS permission prompts remain authoritative. The application cannot access devices hidden by the host.
- Device selection applies to this MediaRecorder path. Browser-native `SpeechRecognition` remains a separate feature and may use the browser/OS default microphone.
- The application does not persist the recording. Provider-side handling and retention are governed by the provider's current policies and account settings; application non-retention is not a provider-retention guarantee.
- The transcript is untrusted input. It is not a witness record, verified statement, authenticated speaker attribution, or command authority.
- No transcription result is connected to autonomous sending, claim promotion, the kernel, or hardware actuators.

## Acceptance checks

1. No microphone permission or capture before explicit activation.
2. The selected microphone is passed to `getUserMedia`.
3. Stop, discard, 60-second timeout, 10 MiB limit, page hide, and page exit release the stream.
4. No request to `/audio/transcribe` occurs before explicit submission and confirmation.
5. The client verifies the response status, audio digest, provider, and model.
6. Transcript text is added to the prompt without triggering send.
7. Browser E2E uses synthetic microphone input and mocked local runtime endpoints only.
