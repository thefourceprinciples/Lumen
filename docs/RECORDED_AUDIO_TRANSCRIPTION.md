# Lumen Recorded Audio Transcription Contract

**Status:** Provider-neutral dispatch contract with one implemented adapter: OpenAI.

## Scope

The runtime accepts one completed, user-recorded audio clip for transcription. The caller must obtain explicit consent before submission. The endpoint returns unverified text; it does not send that text to the chat, write the ledger, create evidence records, promote claims, or actuate hardware.

## Provider interface

- AudioTranscriptionProvider defines the server-side adapter contract: provider name, model disclosure, configuration check, and transcription.
- LUMEN_AUDIO_PROVIDER selects the active adapter; it defaults to openai.
- GET /audio/config discloses the selected provider, model, configuration state, and registered provider names without returning credentials.
- The registry currently contains only OpenAI. This is an interface seam, not a claim that other providers are implemented or tested.
- An unknown provider, mismatched request provider, or unconfigured adapter fails closed. There is no automatic provider fallback.
- OpenAI uses LUMEN_AUDIO_MODEL and the server-side OPENAI_API_KEY.

## Bounds and accepted formats

- Maximum audio payload: 10 MiB.
- Supported containers: WebM, MP4/M4A, Ogg, WAV, MP3, and FLAC.
- The declared media type must match the container signature.
- SHA-256 is computed over the exact submitted bytes and compared with the caller's digest.
- Submission uses protected POST /audio/transcribe, requires strict boolean consent, and returns TRANSCRIBED_UNVERIFIED.

## Privacy and authority

1. The Lumen runtime does not write the audio to disk or retain it in an application database.
2. The audio is transmitted to the configured provider only after a separate explicit submission action by the user.
3. Application-level non-retention is not a promise about provider-side processing or retention; users must review the provider's current data controls and policies.
4. Do not place credentials in browser code. Provider credentials remain server-side.
5. The transcript is unverified input. It must be placed in the prompt for user review, never auto-submitted.
6. No transcript or recording becomes WITNESS_PRIMARY evidence automatically.
7. Hashes establish byte identity, not speaker identity, authenticity, or truth.
8. The endpoint has no ledger, kernel, or actuator access.

## Adding another provider

A future adapter must implement the protocol, be explicitly registered, disclose its model/configuration accurately, and have mocked unit and API tests for errors, empty transcripts, and credential isolation. Do not add an adapter until its API behavior and data-handling policy have been reviewed. Provider selection must remain explicit; no silent fallback is permitted.
