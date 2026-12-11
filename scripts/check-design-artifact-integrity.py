"""Study-only integrity audit. Does not approve a design or change locked bytes."""
import hashlib
import json
from pathlib import Path
from tools.validate_design_lock import validate as validate_lock
from tools.validate_art_direction import validate as validate_art

root = Path.cwd().resolve()
lock = json.loads((root / "tests/design-lock.json").read_text())
art = json.loads((root / "design/art-direction.json").read_text())
records = []
for item in lock["artifacts"]:
    p = (root / item["path"]).resolve()
    assert p.is_relative_to(root) and p.is_file(), item["path"]
    observed = hashlib.sha256(p.read_bytes()).hexdigest()
    records.append({"path": item["path"], "expected": item["sha256"], "observed": observed, "match": observed == item["sha256"]})
lock_errors = validate_lock(lock, root)
art_errors = validate_art(art, lock, root)
report = {
    "artifact_integrity": "PASS" if all(r["match"] for r in records) else "FAIL",
    "design_lock_status": lock["status"],
    "art_direction_status": art["status"],
    "artifact_records": records,
    "original_lock_validator_errors": lock_errors,
    "original_art_direction_validator_errors": art_errors,
    "meaning": "Integrity audit only, not approval; unchanged formal validators enforce all release gates."
}
out = root / "study-evidence"
out.mkdir(exist_ok=True)
(out / "design-artifact-integrity.json").write_text(json.dumps(report, indent=2) + "\n")
print(json.dumps(report, indent=2))
assert report["artifact_integrity"] == "PASS", "artifact mismatch"
# Do not turn original validators' nonapproval into an approved status.
assert lock["status"] == "NOT APPROVED" and art["status"] == "DRAFT_NOT_APPROVED"
