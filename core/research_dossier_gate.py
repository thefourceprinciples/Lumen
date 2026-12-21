from __future__ import annotations

from collections import Counter
from typing import Any, Iterable, Mapping


def _normalized_ids(values: Iterable[Any] | None) -> set[str] | None:
    if values is None or isinstance(values, (str, bytes)):
        return None
    try:
        items = list(values)
    except TypeError:
        return None
    if any(not isinstance(item, str) or not item.strip() for item in items):
        return None
    return {item.strip() for item in items}


def verify_research_dossier(
    dossier: Mapping[str, Any],
    *,
    trusted_reviewer_authority_ids: Iterable[str] | None,
    prohibited_authority_ids: Iterable[str] | None,
) -> list[str]:
    """Verify independent-validation references and authority separation.

    The caller supplies a trusted reviewer registry and the authorities
    prohibited from reviewing this dossier. This checks membership and
    separation; it does not independently establish registry legitimacy.
    """
    if not isinstance(dossier, Mapping):
        return ["DOSSIER-INVALID"]

    trusted = _normalized_ids(trusted_reviewer_authority_ids)
    prohibited = _normalized_ids(prohibited_authority_ids)
    if trusted is None or prohibited is None or not trusted or not prohibited:
        return ["DOSSIER-TRUST-CONTEXT-MISSING"]
    if trusted.intersection(prohibited):
        return ["DOSSIER-TRUST-CONTEXT-CONFLICT"]

    binding = dossier.get("claim_ledger_binding")
    if not isinstance(binding, Mapping) or not isinstance(binding.get("claim_references"), list):
        return ["DOSSIER-CLAIM-REFERENCES-MISSING"]
    claims = binding["claim_references"]

    review_status = dossier.get("review_status")
    if not isinstance(review_status, Mapping) or not isinstance(review_status.get("review_records"), list):
        return ["DOSSIER-REVIEW-RECORDS-MISSING"]
    reviews = review_status["review_records"]

    codes: list[str] = []
    claim_ids = [c.get("claim_id") for c in claims if isinstance(c, Mapping)]
    review_ids = [r.get("review_id") for r in reviews if isinstance(r, Mapping)]
    if any(not isinstance(v, str) or not v.strip() for v in claim_ids):
        codes.append("DOSSIER-CLAIM-ID-INVALID")
    if any(not isinstance(v, str) or not v.strip() for v in review_ids):
        codes.append("DOSSIER-REVIEW-ID-INVALID")
    if any(not isinstance(c, Mapping) for c in claims):
        codes.append("DOSSIER-CLAIM-REFERENCE-INVALID")

    valid_claim_ids = [v for v in claim_ids if isinstance(v, str)]
    valid_review_ids = [v for v in review_ids if isinstance(v, str)]
    if any(n > 1 for n in Counter(valid_claim_ids).values()):
        codes.append("DOSSIER-CLAIM-ID-DUPLICATE")
    if any(n > 1 for n in Counter(valid_review_ids).values()):
        codes.append("DOSSIER-REVIEW-ID-DUPLICATE")

    review_index: dict[str, list[Mapping[str, Any]]] = {}
    for review in reviews:
        if isinstance(review, Mapping) and isinstance(review.get("review_id"), str):
            review_index.setdefault(review["review_id"], []).append(review)

    for claim in claims:
        if not isinstance(claim, Mapping) or claim.get("evidence_status") != "independently_validated":
            continue
        claim_id = claim.get("claim_id")
        review_id = claim.get("independent_validation_review_id")
        if not isinstance(claim_id, str) or not claim_id.strip():
            codes.append("DOSSIER-CLAIM-ID-INVALID")
            continue
        if not isinstance(review_id, str) or not review_id.strip():
            codes.append("DOSSIER-INDEPENDENT-REVIEW-REFERENCE-MISSING")
            continue

        matches = review_index.get(review_id, [])
        if not matches:
            codes.append("DOSSIER-INDEPENDENT-REVIEW-NOT-FOUND")
            continue
        if len(matches) != 1:
            codes.append("DOSSIER-INDEPENDENT-REVIEW-AMBIGUOUS")
            continue

        review = matches[0]
        if review.get("review_type") != "independent_evidence_review":
            codes.append("DOSSIER-INDEPENDENT-REVIEW-TYPE-INVALID")
        if review.get("review_status") != "passed":
            codes.append("DOSSIER-INDEPENDENT-REVIEW-NOT-PASSED")
        covered = review.get("claim_ids")
        if not isinstance(covered, list) or claim_id not in covered:
            codes.append("DOSSIER-INDEPENDENT-REVIEW-SCOPE-MISMATCH")

        reviewer_id = review.get("reviewer_authority_id")
        if not isinstance(reviewer_id, str) or not reviewer_id.strip():
            codes.append("DOSSIER-REVIEWER-AUTHORITY-INVALID")
        else:
            reviewer_id = reviewer_id.strip()
            if reviewer_id not in trusted:
                codes.append("DOSSIER-REVIEWER-NOT-TRUSTED")
            if reviewer_id in prohibited:
                codes.append("DOSSIER-REVIEWER-NOT-INDEPENDENT")

    return list(dict.fromkeys(codes))
