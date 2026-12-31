from __future__ import annotations
import math
import base64
import binascii
import hmac
import os
import tempfile
from pathlib import Path
from typing import Any, Dict, List, Literal
from fastapi import FastAPI, HTTPException, Request
from fastapi.responses import JSONResponse
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field, StrictBool

from core.schema import ConstraintSet
from core.ledger import LumenLedger
from core.kernel import LumenKernel
from core.model_provider import build_model_cognizer
from core.vision_observation import interpret_openai, MAX_IMAGE_BYTES
from core.audio_transcription import (
    MAX_AUDIO_BYTES, get_audio_provider_config, transcribe_with_provider,
)
from core.vitals_evaluator import compute_vitals
from hardware.actuator_dispatch import HardwareActuatorDispatch
from core.file_ingest import IngestError, MAX_UPLOAD_BYTES, process_file_path
from research.veyra.atelier import (
    assess_conformance as assess_veyra_conformance,
    review_conformance as review_veyra_conformance,
    example as veyra_example,
    run_design as run_veyra_design,
)
from research.veyra.visual_observatory import build_veyra_scene

app = FastAPI(
    title="Lumen Homeostatic Runtime API",
    version="0.2.0",
    description="Coherence-Under-Constraint (CUC) autonomous agent service.",
)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["null", "https://thefourceprinciples.github.io"],
    allow_origin_regex=r"https?://(localhost|127\.0\.0\.1)(:\d+)?",
    allow_methods=["GET", "POST"],
    allow_headers=["Content-Type", "X-Filename", "Authorization"],
)

DB_PATH = os.environ.get("LUMEN_DB_PATH", "lumen_ledger.sqlite")

# Runtime operations are local-only by default. Remote deployments must set a
# dedicated bearer token; CORS is not an authentication boundary.
_RUNTIME_PROTECTED_PATHS = {"/ledger", "/cycle", "/vision/interpret", "/vision/config", "/audio/transcribe", "/audio/config", "/hardware/step", "/hardware/status", "/atelier/veyra/example", "/atelier/veyra/evaluate", "/atelier/veyra/scene", "/atelier/veyra/conformance", "/atelier/veyra/review", "/atelier/veyra/review/commit", "/atelier/veyra/review/revoke", "/atelier/veyra/review/history"}


@app.middleware("http")
async def enforce_runtime_api_auth(request: Request, call_next):
    if request.method == "OPTIONS" or request.url.path not in _RUNTIME_PROTECTED_PATHS:
        return await call_next(request)

    configured_token = os.environ.get("LUMEN_API_TOKEN")
    client_host = request.client.host if request.client else ""
    if configured_token:
        supplied_token = request.headers.get("Authorization", "").removeprefix("Bearer ").strip()
        if not hmac.compare_digest(supplied_token, configured_token):
            return JSONResponse(
                status_code=401,
                content={"detail": "Valid Lumen runtime bearer token required."},
            )
    elif client_host not in {"127.0.0.1", "::1"}:
        return JSONResponse(
            status_code=403,
            content={"detail": "Runtime API is local-only until LUMEN_API_TOKEN is configured."},
        )

    return await call_next(request)
GATE_LABELS = {
    0: "SAFE_NOMINAL",
    1: "THROTTLED_SLIDE",
    2: "HALT_LOCKOUT",
}
HARDWARE_STATUS: Dict[str, Any] = {
    "gate_state": 0,
    "gate_label": GATE_LABELS[0],
    "kramers_k": None,
    "estimated_mtbf_s": None,
    "dispatched_channels": [],
    "vented_normal": False,
    "directive": "IDLE",
    "reason": "No hardware cycle received.",
}


class CycleRequest(BaseModel):
    sensory_input: str = Field(..., min_length=1)
    tokens_used_ratio: float = Field(default=0.10, ge=0.0, le=1.0)
    consecutive_errors: int = Field(default=0, ge=0)


class HardwareStepRequest(BaseModel):
    sensors: Dict[str, float]
    raw_drive: List[float]
    noise_sigma: float = Field(default=0.05, ge=0.0, allow_inf_nan=False)
    fault_injection: Literal["polytope_surge"] | None = None


def _get_kernel() -> tuple[LumenLedger, LumenKernel]:
    ledger = LumenLedger(DB_PATH)
    cognizer = build_model_cognizer()
    kernel = LumenKernel(
        ledger=ledger,
        constraints=ConstraintSet(),
        cognitive_fn=cognizer,
    )
    return ledger, kernel


def _kramers_estimate(stability_margin: float, noise_sigma: float) -> tuple[float, float]:
    """Estimate dimensionless barrier k and MTBF using exp(margin / 2σ²)."""
    sigma = max(abs(float(noise_sigma)), 1e-6)
    kramers_k = max(0.0, float(stability_margin)) / (2.0 * sigma * sigma)
    estimated_mtbf_s = math.exp(min(kramers_k, math.log(1e12)))
    return kramers_k, estimated_mtbf_s


@app.post("/files/parse")
async def parse_uploaded_file(request: Request) -> Dict[str, Any]:
    """Stream a raw file body to temporary disk, then parse it in quarantine."""
    configured_token = os.environ.get("LUMEN_INGEST_TOKEN")
    client_host = request.client.host if request.client else ""
    if configured_token:
        supplied_token = request.headers.get("Authorization", "").removeprefix("Bearer ").strip()
        if not hmac.compare_digest(supplied_token, configured_token):
            raise HTTPException(status_code=401, detail="Valid Lumen ingest bearer token required.")
    elif client_host not in {"127.0.0.1", "::1"}:
        raise HTTPException(status_code=403, detail="File ingestion is local-only until LUMEN_INGEST_TOKEN is configured.")
    filename = request.headers.get("X-Filename", "")
    if not filename.strip():
        raise HTTPException(status_code=400, detail="X-Filename header is required.")
    declared_length = request.headers.get("content-length")
    if declared_length:
        try:
            if int(declared_length) > MAX_UPLOAD_BYTES:
                raise HTTPException(status_code=413, detail="Upload exceeds the 2 GiB file-size limit.")
        except ValueError:
            raise HTTPException(status_code=400, detail="Invalid Content-Length header.")
    total = 0
    try:
        with tempfile.TemporaryDirectory(prefix="lumen-upload-") as temporary:
            staged = Path(temporary) / "upload"
            with staged.open("xb") as destination:
                async for chunk in request.stream():
                    total += len(chunk)
                    if total > MAX_UPLOAD_BYTES:
                        raise HTTPException(status_code=413, detail="Upload exceeds the 2 GiB file-size limit.")
                    destination.write(chunk)
            return process_file_path(staged, filename)
    except IngestError as exc:
        status = 413 if "2 GiB file-size limit" in str(exc) else 422
        raise HTTPException(status_code=status, detail=str(exc)) from exc


@app.get("/health")
def health_check() -> Dict[str, Any]:
    ledger = LumenLedger(DB_PATH)
    ledger_valid = ledger.verify_parent_chain()
    steward_history_valid = ledger.verify_steward_review_history()
    latest = ledger.latest() if ledger_valid else None
    overall_valid = ledger_valid and steward_history_valid
    return {
        "status": "OK" if overall_valid else "DEGRADED",
        "ledger_integrity": "VERIFIED" if ledger_valid else "FAILED",
        "steward_review_history_integrity": "VERIFIED" if steward_history_valid else "FAILED",
        "latest_delta_id": latest.delta_id if latest else None,
        "latest_coherence": round(latest.vitals.coherence_score, 4) if latest else None,
    }


@app.get("/ledger")
def get_recent_ledger(limit: int = 10) -> List[Dict[str, Any]]:
    ledger = LumenLedger(DB_PATH)
    if not ledger.verify_parent_chain():
        raise HTTPException(status_code=409, detail="Ledger integrity verification failed.")
    return [d.to_dict() for d in ledger.recent(limit=limit)]


@app.post("/cycle")
def execute_cycle(req: CycleRequest) -> Dict[str, Any]:
    ledger, kernel = _get_kernel()
    ledger_valid = ledger.verify_parent_chain()
    recent_deltas = ledger.recent(limit=5) if ledger_valid else []
    vitals = compute_vitals(
        recent_deltas=recent_deltas,
        has_verified_input=ledger_valid,
        tokens_used_ratio=req.tokens_used_ratio,
        consecutive_errors=req.consecutive_errors,
    )
    report = kernel.step(
        sensory_input=req.sensory_input,
        vitals=vitals,
        tokens_used_ratio=req.tokens_used_ratio,
    )
    return {
        "mode": report.directive.mode,
        "persistence": report.directive.persistence_score,
        "delta_fragment": report.fragment.to_dict(),
        "output": report.output,
    }


@app.post("/hardware/step")
def execute_hardware_step(req: HardwareStepRequest) -> Dict[str, Any]:
    global HARDWARE_STATUS
    _, kernel = _get_kernel()
    report, command = kernel.step_hardware_cycle(
        raw_sensors=req.sensors,
        raw_drive=req.raw_drive,
        noise_sigma=req.noise_sigma,
    )
    stability_margin = report.audit.stability_margin if report.audit is not None else 0.0
    if req.fault_injection == "polytope_surge" and command.gate_state != 2:
        stability_margin = min(stability_margin, 0.04)
        command = kernel.hardware_actuator_dispatch.dispatch_safe_command(
            raw_drive=req.raw_drive,
            kernel_directive=report.directive,
            stability_margin=stability_margin,
        )
    kramers_k, estimated_mtbf_s = _kramers_estimate(stability_margin, req.noise_sigma)
    HARDWARE_STATUS = {
        "gate_state": command.gate_state,
        "gate_label": GATE_LABELS.get(command.gate_state, "HALT_LOCKOUT"),
        "kramers_k": kramers_k,
        "estimated_mtbf_s": estimated_mtbf_s,
        "dispatched_channels": command.dispatched_channels,
        "vented_normal": bool(report.fragment.payload_json.get("skorokhod_vented", False)),
        "directive": report.directive.mode,
        "reason": report.directive.reason,
    }
    return dict(HARDWARE_STATUS)


@app.get("/hardware/status")
def get_hardware_status() -> Dict[str, Any]:
    return dict(HARDWARE_STATUS)

# Read-only, bounded Architect-Artisan research instrument.
@app.get("/atelier/veyra/example")
def get_veyra_example() -> Dict[str, Any]:
    return veyra_example()


@app.post("/atelier/veyra/evaluate")
def evaluate_veyra_design(design: Dict[str, Any]) -> Dict[str, Any]:
    try:
        return run_veyra_design(design)
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc

@app.post("/atelier/veyra/scene")
def create_veyra_scene(design: Dict[str, Any]) -> Dict[str, Any]:
    """Evaluate a bounded design and return its validated read-only LKI scene."""
    try:
        return build_veyra_scene(design)
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc


@app.post("/atelier/veyra/conformance")
def assess_veyra_protocol(payload: Dict[str, Any]) -> Dict[str, Any]:
    """Run read-only UFAP reference checks; never authorizes execution."""
    try:
        return assess_veyra_conformance(payload)
    except (ValueError, PermissionError) as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc


@app.post("/atelier/veyra/review")
def record_veyra_steward_review(payload: Dict[str, Any]) -> Dict[str, Any]:
    """Validate a human-declared review against a freshly computed assessment."""
    try:
        return review_veyra_conformance(payload)
    except (ValueError, PermissionError) as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc


@app.post("/atelier/veyra/review/commit")
def commit_veyra_steward_review(payload: Dict[str, Any]) -> Dict[str, Any]:
    """Persist a validated human-declared review as an append-only ledger event."""
    try:
        report = review_veyra_conformance(payload)
        ledger = LumenLedger(DB_PATH)
        if not ledger.verify_parent_chain():
            raise HTTPException(status_code=409, detail="Primary ledger integrity verification failed.")
        event = ledger.append_steward_review(
            report["review"], assessment_sha256=report["assessment_sha256"]
        )
        return {
            "review_sha256": report["review_sha256"],
            "event": event,
            "history_integrity_verified": ledger.verify_steward_review_history(),
            "decision_effect": "RECORD_ONLY",
            "institutional_authority_verified": False,
            "execution_authorized": False,
        }
    except ValueError as exc:
        raise HTTPException(status_code=409, detail=str(exc)) from exc


@app.post("/atelier/veyra/review/revoke")
def revoke_veyra_steward_review(payload: Dict[str, Any]) -> Dict[str, Any]:
    """Append a revocation event for an exact review already in durable history."""
    if type(payload) is not dict or set(payload) != {"revocation_record"}:
        raise HTTPException(status_code=422, detail="Request requires exactly revocation_record.")
    try:
        ledger = LumenLedger(DB_PATH)
        event = ledger.append_steward_revocation(payload["revocation_record"])
        history = ledger.steward_review_history()
        return {
            "event": event,
            "history_integrity_verified": history["integrity_verified"],
            "reviews": history["reviews"],
            "decision_effect": "RECORD_ONLY",
            "institutional_authority_verified": False,
            "execution_authorized": False,
        }
    except ValueError as exc:
        raise HTTPException(status_code=409, detail=str(exc)) from exc


@app.get("/atelier/veyra/review/history")
def get_veyra_steward_review_history() -> Dict[str, Any]:
    """Return the verified append-only review and revocation history."""
    history = LumenLedger(DB_PATH).steward_review_history()
    if not history["integrity_verified"]:
        raise HTTPException(status_code=409, detail="Steward review history integrity verification failed.")
    return history


@app.get("/vision/config")
def vision_config() -> Dict[str, Any]:
    """Provider disclosure only; never return credentials."""
    model = os.environ.get("LUMEN_VISION_MODEL", "").strip()
    return {"provider": "openai", "model": model,
            "configured": bool(model and os.environ.get("OPENAI_API_KEY"))}


class VisionRequest(BaseModel):
    image_base64: str = Field(..., min_length=1, max_length=4 * ((MAX_IMAGE_BYTES + 2) // 3))
    image_sha256: str = Field(..., pattern=r"^[a-f0-9]{64}$")
    question: str = Field(default="", max_length=1000)
    consent: StrictBool = False
    provider: Literal["openai"]


@app.post("/vision/interpret")
def interpret_vision(req: VisionRequest) -> Dict[str, Any]:
    """Explicit single-image submission; never invokes the kernel or ledger."""
    import hashlib
    if not req.consent:
        raise HTTPException(status_code=400, detail="Explicit image submission consent required.")
    try:
        image = base64.b64decode(req.image_base64, validate=True)
    except (ValueError, binascii.Error) as exc:
        raise HTTPException(status_code=422, detail="Invalid image encoding.") from exc
    if not hmac.compare_digest(hashlib.sha256(image).hexdigest(), req.image_sha256):
        raise HTTPException(status_code=422, detail="Image digest mismatch.")
    try:
        return interpret_openai(image, req.question)
    except ValueError as exc:
        raise HTTPException(status_code=422, detail="Invalid or unsupported image.") from exc
    except Exception as exc:
        # Provider errors may contain sensitive request or credential information.
        raise HTTPException(status_code=503, detail="Vision provider unavailable or request failed.") from exc


@app.get("/audio/config")
def audio_config() -> Dict[str, Any]:
    """Provider disclosure only; never return credentials."""
    return get_audio_provider_config()


class AudioTranscriptionRequest(BaseModel):
    audio_base64: str = Field(
        ..., min_length=1, max_length=4 * ((MAX_AUDIO_BYTES + 2) // 3)
    )
    audio_sha256: str = Field(..., pattern=r"^[a-f0-9]{64}$")
    media_type: Literal[
        "audio/webm", "audio/mp4", "audio/ogg", "audio/wav",
        "audio/mpeg", "audio/flac"
    ]
    consent: StrictBool = False
    provider: str = Field(..., min_length=1, max_length=64,
                          pattern=r"^[a-z][a-z0-9_-]*$")


@app.post("/audio/transcribe")
def transcribe_audio(req: AudioTranscriptionRequest) -> Dict[str, Any]:
    """Explicit bounded audio submission; never writes to the ledger."""
    import hashlib
    if not req.consent:
        raise HTTPException(status_code=400, detail="Explicit audio submission consent required.")
    try:
        audio = base64.b64decode(req.audio_base64, validate=True)
    except (ValueError, binascii.Error) as exc:
        raise HTTPException(status_code=422, detail="Invalid audio encoding.") from exc
    if len(audio) > MAX_AUDIO_BYTES:
        raise HTTPException(status_code=413, detail="Audio exceeds the 10 MiB limit.")
    if not hmac.compare_digest(hashlib.sha256(audio).hexdigest(), req.audio_sha256):
        raise HTTPException(status_code=422, detail="Audio digest mismatch.")
    try:
        return transcribe_with_provider(audio, req.media_type, provider=req.provider)
    except ValueError as exc:
        raise HTTPException(status_code=422, detail="Invalid or unsupported audio.") from exc
    except Exception as exc:
        # Provider errors may contain sensitive request or credential information.
        raise HTTPException(status_code=503, detail="Transcription provider unavailable or request failed.") from exc
