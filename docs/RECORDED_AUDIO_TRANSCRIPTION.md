# Lumen Recorded Audio Transcription Contract

**Status:** Initial server-side transcription adapter. Browser recording UI is a separate follow-on step.

## Scope

The runtime accepts one completed, user-recorded audio clip for transcription. The caller must obtain explicit consent before submission. The endpoint returns unverified text; it does not send that text to the chat, write the ledger, create evidence records, promote claims, or actuate hardware.

## Bounds and accepted formats

- Maximum audio payload: 10 MiB.
- Supported containers: WebM, MP4/M4A, Ogg, WAV, MP3, and FLAC.
- The declared media type must match the container signature.
- SHA-256 is computed over the exact submitted bytes and compared with the caller's digest.
- The configured model is read from `LUMEN_AUDIO_MODEL`; the provider credential is `OPENAI_API_KEY`.
- Provider disclosure is available through protected `GET /audio/config`.
- Submission uses protected `POST /audio/transcribe`, requires strict boolean consent, and returns `TRANSCRIBED_UNVERIFIED`.

## Privacy and authority

1. The Lumen runtime does not write the audio to disk or retain it in an application database.
2. The audio is transmitted to the configured provider only after a separate explicit submission action by the user.
3. Application-level non-retention is not a promise about provider-side processing or retention; users must review the provider's current data controls and policies.
4. Do not place credentials in browser code. Provider credentials remain server-side.
5. The transcript is unverified input. It must be placed in the prompt for user review, never auto-submitted.
6. No transcript or recording becomes WITNESS_PRIMARY evidence automatically.
7. Hashes establish byte identity, not speaker identity, authenticity, or truth.
8. The endpoint has no ledger, kernel, or actuator access.

## Future browser integration

The browser UI may capture audio from the explicitly selected microphone with MediaRecorder, enforce a short duration and size bound, stop capture before submission, and offer discard or explicit provider submission. Browser/OS permissions remain authoritative. Native desktop/mobile adapters can implement the same conceptual contract behind platform-specific permission APIs.
