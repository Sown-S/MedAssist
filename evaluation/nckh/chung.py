"""Hàm dùng chung cho các script đo bổ sung của NCKH. Chạy các script từ thư mục server/."""

import hashlib
import json
import math
import subprocess
import sys
from pathlib import Path

REPO = Path(__file__).resolve().parents[2]
SERVER = REPO / "server"
TESTSET = REPO / "evaluation" / "testset_v1.5"
if str(SERVER) not in sys.path:
    sys.path.insert(0, str(SERVER))
for _stream in (sys.stdout, sys.stderr):
    if hasattr(_stream, "reconfigure"):
        _stream.reconfigure(encoding="utf-8")


def doc_jsonl(path: Path) -> list[dict]:
    return [json.loads(line) for line in path.read_text(encoding="utf-8-sig").splitlines() if line.strip()]


def ghi_json(path: Path, data) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(data, ensure_ascii=False, indent=2), encoding="utf-8", newline="\n")


def ghi_them(path: Path, dong: dict) -> None:
    """Ghi ngay từng ca để không mất số đo khi lượt chạy bị ngắt."""
    path.parent.mkdir(parents=True, exist_ok=True)
    with path.open("a", encoding="utf-8", newline="\n") as f:
        f.write(json.dumps(dong, ensure_ascii=False) + "\n")


def sha256_lf(path: Path) -> str:
    """SHA-256 sau khi đổi CRLF thành LF, cùng quy ước với các bộ test đã đóng băng."""
    return hashlib.sha256(path.read_bytes().replace(b"\r\n", b"\n")).hexdigest()


def commit_hien_tai() -> str:
    try:
        out = subprocess.run(["git", "rev-parse", "HEAD"], cwd=REPO, capture_output=True, text=True, check=True)
        return out.stdout.strip()
    except (OSError, subprocess.CalledProcessError):
        return "không đọc được"


def front_matter(path: Path) -> dict:
    import yaml

    return yaml.safe_load(path.read_text(encoding="utf-8").split("\n---", 1)[0].removeprefix("---"))


def ten_trieu_chung() -> dict[str, str]:
    data = front_matter(REPO / "knowledge" / "symptoms" / "symptom_catalog.md")
    return {s["symptom_code"]: s["symptom_name"] for s in data["symptoms"]}


def danh_sach_benh() -> dict[str, str]:
    rows = (front_matter(p) for p in (REPO / "knowledge" / "conditions").glob("*/*.md"))
    return dict(sorted((r["condition_code"], r["name_vi"]) for r in rows))


def danh_sach_luat() -> list[dict]:
    rules = [front_matter(p) for p in sorted((REPO / "knowledge" / "rules").glob("*/*.md"))]
    return [{"version": 1, **r} for r in rules]


def nhan_kho_tri_thuc() -> str:
    return front_matter(REPO / "knowledge" / "_release.md")["label"]


def wilson(dung: int, tong: int, z: float = 1.959964) -> tuple[float, float] | None:
    if not tong:
        return None
    p = dung / tong
    mau = 1 + z * z / tong
    giua = (p + z * z / (2 * tong)) / mau
    lech = z * math.sqrt(p * (1 - p) / tong + z * z / (4 * tong * tong)) / mau
    return max(0.0, giua - lech), min(1.0, giua + lech)


def ti_le(dung: int, tong: int) -> str:
    khoang = wilson(dung, tong)
    if khoang is None:
        return "—"
    return f"{dung}/{tong} ({dung / tong:.1%}; KTC 95%: {khoang[0]:.1%}–{khoang[1]:.1%})"
