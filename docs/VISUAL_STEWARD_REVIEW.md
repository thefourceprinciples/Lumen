# Visual steward review and revocation records

Status: pure record contract and validation only. This does not authenticate
an actor, create a legal approval, persist records, or change claim status.

## Review record

A STEWARD_REVIEW binds one decision (APPROVE, HOLD or REJECT) to the exact
SHA-256 digest of a target evidence record. It carries an actor identifier,
rationale, UTC timestamp and policy reference. Actor identity and authority
must be established by a separate authenticated human workflow. A string
actor_id is attribution data, not proof of identity.

## Revocation record

A STEWARD_REVOCATION is a new record referencing the exact digest of a prior
review. It does not rewrite or erase the prior review. Revocation requires a
reason, actor attribution, timestamp and policy reference. The application
must evaluate the review history and revocations together; it must not treat
an earlier approval as current after a valid revocation.

## Authority boundary

These records do not promote claims, verify image truth, authorize actuators,
or execute a kernel cycle. An APPROVE decision means only that a human review
workflow recorded that decision for the referenced record. It is not Q5 claim
promotion or independent scientific verification. The validator is pure and
has no persistence or authentication capability.
