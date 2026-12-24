"""Đổi phiếu lời kể đã soạn và kiểm thành bộ ca JSONL cho run_eval, kèm manifest SHA-256.

Chạy từ server/:  python ../evaluation/nckh/khoa_loi_ke.py "<đường dẫn>/phieu-loi-ke-nckh.xlsx"
"""

import argparse
import datetime
import json
import sys
from pathlib import Path

from chung import REPO, TESTSET, doc_jsonl, ghi_json, nhan_kho_tri_thuc, sha256_lf, ten_trieu_chung

DICH = REPO / "evaluation" / "testset_e2e_v1"
SO_TU_CHEP = 6


def tu(text: str) -> list[str]:
    return "".join(c if c.isalnum() else " " for c in text.casefold()).split()


def doan_chep(loi_ke: str, ten: str) -> str | None:
    a, b = tu(loi_ke), tu(ten)
    chuoi = " " + " ".join(a) + " "
    for i in range(len(b) - SO_TU_CHEP + 1):
        doan = " ".join(b[i : i + SO_TU_CHEP])
        if f" {doan} " in chuoi:
            return doan
    return None


def main() -> int:
    from openpyxl import load_workbook

    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("phieu", type=Path)
    p.add_argument("--kiem", action="store_true", help="Chỉ kiểm, không ghi")
    args = p.parse_args()
    if (DICH / "manifest_freeze.json").exists() and not args.kiem:
        print("Bộ lời kể đã khóa. Không ghi đè.", file=sys.stderr)
        return 1

    ws = load_workbook(args.phieu, data_only=True)["Loi ke"]
    dau = {str(o.value).strip(): i for i, o in enumerate(ws[1]) if o.value}
    goc = {c["case_id"]: c for c in doc_jsonl(TESTSET / "clinical_cases_labeled.jsonl")}
    ten = ten_trieu_chung()
    loi, canh_bao, ra = [], [], []
    for hang in ws.iter_rows(min_row=2, values_only=True):
        ma = hang[dau["Mã ca"]]
        if not ma:
            continue
        case = goc[ma]
        ke = " ".join(str(hang[dau["Lời kể (Nhật Anh viết)"]] or "").split())
        du, them = (str(hang[dau[k]] or "").strip() for k in ("Đủ ý? (Tuấn)", "Có thêm dấu hiệu khác? (Tuấn)"))
        co = [k for k, v in case["symptoms"].items() if v == "PRESENT"]
        if len(ke) < 15:
            loi.append(f"{ma}: chưa có lời kể")
            continue
        if du != "Có" or them != "Không":
            loi.append(f"{ma}: Tuấn chưa duyệt (Đủ ý = {du or 'trống'}, Có thêm = {them or 'trống'})")
        for k in co:
            if doan := doan_chep(ke, ten[k]):
                canh_bao.append(f"{ma}: giống nguyên văn tên triệu chứng: “{doan}”")
        ra.append({
            "id": f"E2E-{ma}", "source_case": ma, "disease_group": case["disease_group"], "age_years": case["age_years"],
            "clinical_note": ke, "expected_symptoms": {k: "PRESENT" for k in co}, "author": "Nhat Anh",
            "cross_reviewer": "Tuan",
        })
    for dong in loi:
        print("LỖI:", dong)
    for dong in canh_bao:
        print("CẢNH BÁO:", dong)
    print(f"{len(ra)} lời kể, {len(loi)} lỗi, {len(canh_bao)} cảnh báo.")
    if loi or args.kiem:
        return 1 if loi else 0

    DICH.mkdir(parents=True, exist_ok=True)
    file = DICH / "e2e_narratives.jsonl"
    file.write_text("".join(json.dumps(r, ensure_ascii=False) + "\n" for r in ra), encoding="utf-8", newline="\n")
    ghi_json(DICH / "manifest_freeze.json", {
        "freeze_version": "testset-e2e-v1-frozen", "is_frozen": True, "records": len(ra), "sha256": sha256_lf(file),
        "sha256_normalization": "UTF-8, CRLF -> LF", "frozen_at": datetime.datetime.now().isoformat(timespec="seconds"),
        "parent_testset": "testset-v1.5-frozen", "knowledge_release": nhan_kho_tri_thuc(),
        "author": "Nhat Anh", "cross_reviewer": "Tuan",
        "known_limitations": ["Lời kể do nhóm soạn từ triệu chứng đã có nhãn, không phải lời người bệnh thật.",
                              "expected_symptoms chỉ ghi triệu chứng PRESENT, chưa rà bởi bác sĩ."],
    })
    print(f"Đã khóa {file}\nSHA-256: {sha256_lf(file)}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
