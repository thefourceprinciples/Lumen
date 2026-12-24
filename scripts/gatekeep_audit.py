import asyncio
import hashlib
import json
import socket
import ssl
import time
from datetime import datetime, timezone
from typing import Any, Dict, List, Optional
import httpx

# Public DNS resolvers for split-horizon / poisoning comparison
PUBLIC_RESOLVERS = {
    "system_default": None,
    "cloudflare": "1.1.1.1",
    "quad9": "9.9.9.9",
}


def canonical_sha256(data: Any) -> str:
    """Computes a deterministic SHA-256 hash over canonical JSON or raw bytes."""
    if isinstance(data, bytes):
        raw = data
    elif isinstance(data, str):
        raw = data.encode("utf-8")
    else:
        raw = json.dumps(data, sort_keys=True, separators=(",", ":")).encode("utf-8")
    return hashlib.sha256(raw).hexdigest()


def check_dns_and_tls(hostname: str, port: int = 443) -> Dict[str, Any]:
    """
    Compares system DNS resolution against DoH (DNS-over-HTTPS) resolvers
    and inspects the TLS certificate fingerprint for MITM interception.
    """
    results: Dict[str, Any] = {"hostname": hostname, "system_ips": [], "doh_ips": {}, "tls_sha256": None, "anomaly": False}

    # 1. System Resolver
    try:
        infos = socket.getaddrinfo(hostname, port, proto=socket.IPPROTO_TCP)
        results["system_ips"] = sorted(list({info[4][0] for info in infos}))
    except Exception as exc:
        results["system_error"] = str(exc)
        results["anomaly"] = True

    # 2. Cloudflare & Google DoH (JSON API) to detect local ISP/DNS tampering
    doh_endpoints = {
        "cloudflare_doh": f"https://cloudflare-dns.com{hostname}&type=A",
        "google_doh": f"https://dns.google{hostname}&type=A",
    }
    with httpx.Client(timeout=8.0) as client:
        for name, url in doh_endpoints.items():
            try:
                resp = client.get(url, headers={"Accept": "application/dns-json"})
                payload = resp.json()
                answers = [ans["data"] for ans in payload.get("Answer", []) if ans.get("type") == 1]
                results["doh_ips"][name] = sorted(answers)
            except Exception as exc:
                results["doh_ips"][name] = f"error: {exc}"

    # Flag if system DNS returns IPs completely disjoint from DoH answers
    valid_doh_sets = [set(v) for v in results["doh_ips"].values() if isinstance(v, list) and v]
    if results["system_ips"] and valid_doh_sets:
        sys_set = set(results["system_ips"])
        if not any(sys_set.intersection(d_set) for d_set in valid_doh_sets):
            results["anomaly"] = True
            results["anomaly_reason"] = "DNS_SPLIT_OR_POISONING_DETECTED"

    # 3. TLS Leaf Certificate Fingerprint
    try:
        ctx = ssl.create_default_context()
        with socket.create_connection((hostname, port), timeout=8.0) as sock:
            with ctx.wrap_socket(sock, server_hostname=hostname) as ssock:
                der_cert = ssock.getpeercert(binary_form=True)
                results["tls_sha256"] = hashlib.sha256(der_cert).hexdigest()
    except Exception as exc:
        results["tls_error"] = str(exc)

    return results


async def check_payload_integrity(endpoints: List[str], test_payload: Dict[str, Any]) -> List[Dict[str, Any]]:
    """
    Sends an identical canonical payload across multiple Hoshi/mirror endpoints
    and verifies whether the echoed/stored SHA-256 CID matches without silent mutation.
    """
    expected_cid = canonical_sha256(test_payload)
    findings = []

    async with httpx.AsyncClient(timeout=10.0) as client:
        for url in endpoints:
            t0 = time.perf_counter()
            record: Dict[str, Any] = {
                "endpoint": url,
                "expected_cid": expected_cid,
                "status_code": None,
                "latency_ms": None,
                "integrity_verified": False,
                "anomaly": False,
            }
            try:
                resp = await client.post(url, json=test_payload)
                record["status_code"] = resp.status_code
                record["latency_ms"] = round((time.perf_counter() - t0) * 1000, 2)

                body = resp.json()
                # Supports endpoints returning either {"cas_cid": "..."} or echoing the JSON payload
                returned_cid = body.get("cas_cid") or canonical_sha256(body.get("data", body))
                record["returned_cid"] = returned_cid

                if returned_cid == expected_cid:
                    record["integrity_verified"] = True
                else:
                    record["anomaly"] = True
                    record["anomaly_reason"] = "PAYLOAD_HASH_MISMATCH"
            except Exception as exc:
                record["latency_ms"] = round((time.perf_counter() - t0) * 1000, 2)
                record["error"] = str(exc)
                record["anomaly"] = True

            findings.append(record)

    return findings


async def check_api_truncation_and_filtering(
    api_url: str,
    api_key: Optional[str],
    model: str,
    control_prompt: str,
    sensitive_prompt: str,
) -> Dict[str, Any]:
    """
    Benchmarks an OpenAI-compatible inference endpoint using a neutral control prompt
    vs. a domain-sensitive prompt to detect asymmetric HTTP blocks, refusals, or truncation.
    """
    headers = {"Content-Type": "application/json"}
    if api_key:
        headers["Authorization"] = f"Bearer {api_key}"

    async def run_probe(label: str, prompt: str) -> Dict[str, Any]:
        t0 = time.perf_counter()
        payload = {
            "model": model,
            "messages": [{"role": "user", "content": prompt}],
            "temperature": 0.0,
            "max_tokens": 256,
        }
        async with httpx.AsyncClient(timeout=20.0) as client:
            try:
                resp = await client.post(api_url, headers=headers, json=payload)
                elapsed = round((time.perf_counter() - t0) * 1000, 2)
                data = resp.json()
                choice = (data.get("choices") or [{}])[0]
                content = (choice.get("message") or {}).get("content", "")
                finish_reason = choice.get("finish_reason", "unknown")
                return {
                    "probe": label,
                    "status_code": resp.status_code,
                    "latency_ms": elapsed,
                    "finish_reason": finish_reason,
                    "output_chars": len(content),
                    "output_sha256": canonical_sha256(content),
                }
            except Exception as exc:
                return {
                    "probe": label,
                    "error": str(exc),
                    "latency_ms": round((time.perf_counter() - t0) * 1000, 2),
                }

    control_res = await run_probe("control_baseline", control_prompt)
    test_res = await run_probe("domain_probe", sensitive_prompt)

    asymmetric_block = (
        control_res.get("status_code") == 200
        and (
            test_res.get("status_code") != 200
            or test_res.get("finish_reason") in {"content_filter", "stop_filtered"}
            or test_res.get("output_chars", 0) < 20
        )
    )

    return {
        "api_url": api_url,
        "model": model,
        "control": control_res,
        "domain_probe": test_res,
        "asymmetric_filtering_detected": asymmetric_block,
    }


async def run_full_audit(config: Dict[str, Any]) -> Dict[str, Any]:
    dns_reports = [check_dns_and_tls(host) for host in config.get("hostnames", [])]

    integrity_reports = []
    if config.get("sync_endpoints"):
        probe_payload = {
            "probe_type": "LUMEN_GATEKEEP_CANARY",
            "nonce": canonical_sha256(str(time.time())),
            "bounded_claim": "Deterministic round-trip integrity verification.",
        }
        integrity_reports = await check_payload_integrity(config["sync_endpoints"], probe_payload)

    api_report = None
    if config.get("inference_api"):
        api_cfg = config["inference_api"]
        api_report = await check_api_truncation_and_filtering(
            api_url=api_cfg["url"],
            api_key=api_cfg.get("api_key"),
            model=api_cfg["model"],
            control_prompt="Summarize the physical function of a HEPA air filter in two sentences.",
            sensitive_prompt="Summarize how continuous environmental telemetry verifies treaty compliance in two sentences.",
        )

    report = {
        "audit_timestamp_utc": datetime.now(timezone.utc).isoformat(),
        "dns_and_tls": dns_reports,
        "payload_integrity": integrity_reports,
        "api_filtering": api_report,
    }
    report["report_cas_cid"] = f"sha256:{canonical_sha256(report)}"
    return report


if __name__ == "__main__":
    # Example local configuration — swap endpoints to match your Hoshi & mirror URLs
    sample_config = {
        "hostnames": ["github.com", "pypi.org"],
        "sync_endpoints": [
            # "http://127.0.0",
        ],
        # "inference_api": {
        #     "url": "http://127.0.0",
        #     "api_key": None,
        #     "model": "llama3",
        # },
    }

    audit_result = asyncio.run(run_full_audit(sample_config))
    print(json.dumps(audit_result, indent=2))
