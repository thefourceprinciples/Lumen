import copy
import json
import unittest
from pathlib import Path

from jsonschema import Draft202012Validator

from core.research_dossier_gate import verify_research_dossier


def _valid_dossier():
    return {
        "claim_ledger_binding": {
            "claim_references": [{
                "claim_id": "claim-001",
                "evidence_status": "independently_validated",
                "independent_validation_review_id": "review-001",
            }]
        },
        "review_status": {
            "review_records": [{
                "review_id": "review-001",
                "review_type": "independent_evidence_review",
                "review_status": "passed",
                "reviewer_authority_id": "reviewer-independent-01",
                "claim_ids": ["claim-001"],
            }]
        },
    }


class TestResearchDossierGate(unittest.TestCase):
    def _verify(self, dossier=None, trusted=None, prohibited=None):
        return verify_research_dossier(
            _valid_dossier() if dossier is None else dossier,
            trusted_reviewer_authority_ids=(
                {"reviewer-independent-01"} if trusted is None else trusted
            ),
            prohibited_authority_ids=(
                {"issuer-01", "revoker-01", "release-01", "researcher-01"}
                if prohibited is None else prohibited
            ),
        )


    def test_schema_requires_claim_scope_for_independent_evidence_reviews(self):
        root = Path(__file__).resolve().parent.parent
        schema_path = root / "schemas" / "research_dossier.v1.schema.json"
        schema = json.loads(schema_path.read_text(encoding="utf-8"))
        Draft202012Validator.check_schema(schema)
        validator = Draft202012Validator(schema)

        dossier = {
            "schema_version": "RESEARCH_DOSSIER_V1",
            "review_status": {
                "review_records": [{
                    "review_id": "review-001",
                    "review_type": "independent_evidence_review",
                    "review_status": "passed",
                    "reviewed_at": "2026-12-20T11:00:00Z",
                    "reviewer_authority_id": "reviewer-01",
                    "claim_ids": ["claim-001"],
                }]
            },
        }
        review_schema = schema["$defs"]["reviewRecord"]
        valid_review = dossier["review_status"]["review_records"][0]
        self.assertEqual(list(validator.iter_errors({
            "schema_version": "RESEARCH_DOSSIER_V1",
            "dossier_id": "dossier-001",
            "created_at": "2026-12-20T10:00:00Z",
            "completed_at": None,
            "origin_system": "research-system-01",
            "mandate_binding": {
                "mandate_id": "mandate-001",
                "mandate_schema": "RESEARCH_MANDATE_V1",
                "mandate_digest": "a" * 64,
                "mandate_digest_algorithm": "SHA-256",
            },
            "research_identity": {
                "research_question": "Question",
                "research_objective": "Objective",
                "research_domain": "Domain",
            },
            "scope_accounting": {},
            "source_registry": [],
            "evidence_registry": [],
            "methodology": {},
            "findings": [],
            "claim_ledger_binding": {
                "ledger_schema": "CLAIM_LEDGER_V1",
                "ledger_id": "ledger-001",
                "ledger_digest_algorithm": "SHA-256",
                "claim_references": [],
                "self_certification_prohibited": True,
            },
            "uncertainty_report": {},
            "limitations": [],
            "reproducibility": {},
            "review_status": {
                "research_completion_status": "completed",
                "independent_review_status": "completed",
                "human_release_status": "not_requested",
                "review_records": [valid_review],
                "release_is_not_self_authorized": True,
            },
            "epistemic_boundary": {
                "maximum_claim_status": "provisionally_supported",
                "self_certification_prohibited": True,
            },
            "charter_alignment": {},
            "dossier_digest": "b" * 64,
        })), [])

        missing_scope = dict(valid_review)
        missing_scope.pop("claim_ids")
        self.assertTrue(list(Draft202012Validator(review_schema).iter_errors(missing_scope)))

    def test_valid_independent_review(self):
        self.assertEqual(self._verify(), [])

    def test_missing_trust_context_fails_closed(self):
        self.assertIn("DOSSIER-TRUST-CONTEXT-MISSING", self._verify(trusted=set()))
        self.assertIn("DOSSIER-TRUST-CONTEXT-MISSING", self._verify(prohibited=set()))

    def test_conflicting_trust_context_fails_closed(self):
        self.assertIn(
            "DOSSIER-TRUST-CONTEXT-CONFLICT",
            self._verify(prohibited={"reviewer-independent-01"}),
        )

    def test_missing_reference_rejected(self):
        dossier = _valid_dossier()
        del dossier["claim_ledger_binding"]["claim_references"][0]["independent_validation_review_id"]
        self.assertIn("DOSSIER-INDEPENDENT-REVIEW-REFERENCE-MISSING", self._verify(dossier))

    def test_unknown_reference_rejected(self):
        dossier = _valid_dossier()
        dossier["claim_ledger_binding"]["claim_references"][0]["independent_validation_review_id"] = "unknown"
        self.assertIn("DOSSIER-INDEPENDENT-REVIEW-NOT-FOUND", self._verify(dossier))

    def test_duplicate_review_ids_are_ambiguous(self):
        dossier = _valid_dossier()
        dossier["review_status"]["review_records"].append(copy.deepcopy(dossier["review_status"]["review_records"][0]))
        codes = self._verify(dossier)
        self.assertIn("DOSSIER-REVIEW-ID-DUPLICATE", codes)
        self.assertIn("DOSSIER-INDEPENDENT-REVIEW-AMBIGUOUS", codes)

    def test_wrong_review_type_rejected(self):
        dossier = _valid_dossier()
        dossier["review_status"]["review_records"][0]["review_type"] = "methodology_review"
        self.assertIn("DOSSIER-INDEPENDENT-REVIEW-TYPE-INVALID", self._verify(dossier))

    def test_non_passed_review_rejected(self):
        for status in ("failed", "inconclusive", "pending"):
            with self.subTest(status=status):
                dossier = _valid_dossier()
                dossier["review_status"]["review_records"][0]["review_status"] = status
                self.assertIn("DOSSIER-INDEPENDENT-REVIEW-NOT-PASSED", self._verify(dossier))

    def test_out_of_scope_review_rejected(self):
        dossier = _valid_dossier()
        dossier["review_status"]["review_records"][0]["claim_ids"] = ["claim-other"]
        self.assertIn("DOSSIER-INDEPENDENT-REVIEW-SCOPE-MISMATCH", self._verify(dossier))

    def test_untrusted_reviewer_rejected(self):
        self.assertIn("DOSSIER-REVIEWER-NOT-TRUSTED", self._verify(trusted={"other"}))

    def test_prohibited_authority_cannot_review(self):
        self.assertIn(
            "DOSSIER-REVIEWER-NOT-INDEPENDENT",
            self._verify(prohibited={"reviewer-independent-01"}),
        )

    def test_duplicate_claim_ids_rejected(self):
        dossier = _valid_dossier()
        dossier["claim_ledger_binding"]["claim_references"].append(copy.deepcopy(dossier["claim_ledger_binding"]["claim_references"][0]))
        self.assertIn("DOSSIER-CLAIM-ID-DUPLICATE", self._verify(dossier))


if __name__ == "__main__":
    unittest.main()
