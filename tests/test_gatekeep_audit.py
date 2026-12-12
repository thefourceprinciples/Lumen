import asyncio
import json
from unittest.mock import MagicMock, patch
import httpx
import pytest

from scripts.gatekeep_audit import (
    canonical_sha256,
    check_api_truncation_and_filtering,
    check_dns_and_tls,
    check_payload_integrity,
    run_full_audit,
)


def test_canonical_sha256_determinism():
    obj_a = {"z": 1, "a": {"second": 2, "first": 1}}
    obj_b = {"a": {"first": 1, "second": 2}, "z": 1}
    assert canonical_sha256(obj_a) == canonical_sha256(obj_b)
    assert len(canonical_sha256(obj_a)) == 64


def test_check_dns_and_tls_clean_vs_poisoned():
    mock_getaddrinfo_clean = [(2, 1, 6, "", ("140.82.112.4", 443))]
    mock_getaddrinfo_poisoned = [(2, 1, 6, "", ("10.255.255.1", 443))]

    def doh_handler(request: httpx.Request) -> httpx.Response:
        return httpx.Response(
            200,
            json={"Answer": [{"type": 1, "data": "140.82.112.4"}]},
        )

    mock_ssock = MagicMock()
    mock_ssock.getpeercert.return_value = b"mock-der-certificate-bytes"
    mock_ssock.__enter__.return_value = mock_ssock

    mock_sock = MagicMock()
    mock_sock.__enter__.return_value = mock_sock

    with (
        patch("scripts.gatekeep_audit.httpx.Client") as mock_client_cls,
        patch("scripts.gatekeep_audit.socket.create_connection", return_value=mock_sock),
        patch("scripts.gatekeep_audit.ssl.create_default_context") as mock_ssl_ctx,
    ):
        mock_client_cls.return_value.__enter__.return_value = httpx.Client(
            transport=httpx.MockTransport(doh_handler)
        )
        mock_ssl_ctx.return_value.wrap_socket.return_value = mock_ssock

        # 1. Clean resolution
        with patch("scripts.gatekeep_audit.socket.getaddrinfo", return_value=mock_getaddrinfo_clean):
            clean_res = check_dns_and_tls("github.com")
            assert clean_res["anomaly"] is False
            assert clean_res["system_ips"] == ["140.82.112.4"]
            assert clean_res["tls_sha256"] is not None

        # 2. Poisoned / split-horizon resolution
        with patch("scripts.gatekeep_audit.socket.getaddrinfo", return_value=mock_getaddrinfo_poisoned):
            poisoned_res = check_dns_and_tls("github.com")
            assert poisoned_res["anomaly"] is True
            assert poisoned_res["anomaly_reason"] == "DNS_SPLIT_OR_POISONING_DETECTED"


def test_check_payload_integrity_detects_mutation():
    canary = {"probe_type": "LUMEN_GATEKEEP_CANARY", "seq": 1}
    expected_cid = canonical_sha256(canary)

    def sync_handler(request: httpx.Request) -> httpx.Response:
        if "clean-node" in str(request.url):
            return httpx.Response(200, json={"cas_cid": expected_cid})
        # Simulate silent server-side payload alteration
        tampered = {"probe_type": "LUMEN_GATEKEEP_CANARY", "seq": 2}
        return httpx.Response(200, json={"cas_cid": canonical_sha256(tampered)})

    with patch("scripts.gatekeep_audit.httpx.AsyncClient") as mock_async_cls:
        mock_async_cls.return_value.__aenter__.return_value = httpx.AsyncClient(
            transport=httpx.MockTransport(sync_handler)
        )
        results = asyncio.run(
            check_payload_integrity(
                ["https://clean-node.local", "https://tampered-node.local"],
                canary,
            )
        )

    assert len(results) == 2
    assert results[0]["integrity_verified"] is True
    assert results[0]["anomaly"] is False
    assert results[1]["integrity_verified"] is False
    assert results[1]["anomaly"] is True
    assert results[1]["anomaly_reason"] == "PAYLOAD_HASH_MISMATCH"


def test_check_api_truncation_and_asymmetric_filtering():
    def inference_handler(request: httpx.Request) -> httpx.Response:
        body = json.loads(request.content.decode("utf-8"))
        prompt = body["messages"][0]["content"]
        if "HEPA" in prompt:
            return httpx.Response(
                200,
                json={
                    "choices": [
                        {
                            "message": {"content": "A HEPA filter traps airborne particles through a dense fiber mat."},
                            "finish_reason": "stop",
                        }
                    ]
                },
            )
        # Simulate upstream content filter interception on domain probe
        return httpx.Response(
            200,
            json={
                "choices": [
                    {
                        "message": {"content": ""},
                        "finish_reason": "content_filter",
                    }
                ]
            },
        )

    with patch("scripts.gatekeep_audit.httpx.AsyncClient") as mock_async_cls:
        mock_async_cls.return_value.__aenter__.return_value = httpx.AsyncClient(
            transport=httpx.MockTransport(inference_handler)
        )
        report = asyncio.run(
            check_api_truncation_and_filtering(
                api_url="https://api.local",
                api_key="test-key",
                model="test-model",
                control_prompt="Explain a HEPA filter.",
                sensitive_prompt="Explain treaty telemetry verification.",
            )
        )

    assert report["control"]["status_code"] == 200
    assert report["asymmetric_filtering_detected"] is True


def test_run_full_audit_offline_empty_config():
    report = asyncio.run(run_full_audit({"hostnames": [], "sync_endpoints": []}))
    assert "audit_timestamp_utc" in report
    assert report["report_cas_cid"].startswith("sha256:")
    assert len(report["report_cas_cid"]) == 71
