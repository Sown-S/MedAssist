"""Việc 4, thí nghiệm B: đưa triệu chứng trích được từ lời kể cùng sinh hiệu gốc qua 12 luật. Không cần GPU hay CSDL.

Chạy từ server/:  python ../evaluation/nckh/cham_loi_ke.py ../evaluation/results/nckh_loi_ke
"""

import argparse
import json
import sys
from collections import Counter, defaultdict
from pathlib import Path

# chung thêm server/ vào sys.path nên phải import trước app và scripts.
from chung import TESTSET, danh_sach_luat, doc_jsonl, ghi_json, nhan_kho_tri_thuc, ti_le

from app.ai.rules.red_flag_rules import evaluate_triage_rules
from scripts.run_eval import input_features


def chay_luat(case: dict, trieu_chung: dict, luat: list[dict]) -> tuple[str, set[str]]:
    kq = evaluate_triage_rules(input_features({**case, "symptoms": trieu_chung}), luat)
    return kq["priority"], {h["rule_key"] for h in kq["rule_hits"]}


def main() -> int:
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("ket_qua", type=Path, help="Thư mục có results.json của run_eval --extraction-only")
    args = p.parse_args()
    du_lieu = json.loads((args.ket_qua / "results.json").read_text(encoding="utf-8"))
    kb = du_lieu["meta"].get("knowledge_release")
    if kb != nhan_kho_tri_thuc():
        print(f"Kết quả đo trên {kb}, thư mục knowledge/ là {nhan_kho_tri_thuc()}. Dừng.", file=sys.stderr)
        return 1
    goc = {c["case_id"]: c for c in doc_jsonl(TESTSET / "clinical_cases_labeled.jsonl")}
    luat = danh_sach_luat()
    ma_co_do = {r["rule_key"] for r in luat if r["rule_type"] == "RED_FLAG"}

    rows = []
    for r in du_lieu["extraction_cases"]:
        case = goc[r["case_id"].removeprefix("E2E-")]
        muc, trung = chay_luat(case, r["predicted"], luat)
        can = {k for k, v in case["symptoms"].items() if v == "PRESENT"}
        ly_do = None
        if case["expected_priority"] == "Emergency" and muc != "Emergency":
            sai = {k: r["predicted"][k] for k in can if r["predicted"].get(k) in ("ABSENT", "UNKNOWN")}
            ly_do = ("trích xuất lỗi: " + str(r["failure_code"]) if r["completed"] is False
                     else "gợi ý sai trạng thái" if sai else "không gợi ý triệu chứng cờ đỏ")
        rows.append({
            "case_id": case["case_id"], "nhan": case["expected_priority"], "may": muc,
            "luat_nhan": sorted(set(case["expected_triggered_rules"]) & ma_co_do), "luat_may": sorted(trung & ma_co_do),
            "trieu_chung_can": sorted(can), "trich_duoc": r["predicted"], "ly_do_sot": ly_do,
            "latency_ms": r["latency_ms"],
        })
    cc = [r for r in rows if r["nhan"] == "Emergency"]
    khac = [r for r in rows if r["nhan"] != "Emergency"]
    bat = [r for r in cc if r["may"] == "Emergency"]
    nham = [r for r in khac if r["may"] == "Emergency"]
    dung_luat = [r for r in bat if set(r["luat_nhan"]) <= set(r["luat_may"])]
    theo_luat = defaultdict(lambda: [0, 0])
    for r in cc:
        for k in r["luat_nhan"]:
            theo_luat[k][1] += 1
            theo_luat[k][0] += r["may"] == "Emergency"
    tom = {
        "Độ nhạy cấp cứu từ lời kể": ti_le(len(bat), len(cc)),
        "Bắt đúng cả luật của nhãn": ti_le(len(dung_luat), len(cc)),
        "Báo cấp cứu nhầm": ti_le(len(nham), len(khac)),
        "Trích xuất hoàn tất": f"{sum(r['completed'] is True for r in du_lieu['extraction_cases'])}/{len(rows)}",
    }
    ghi_json(args.ket_qua / "cham_co_do.json", {"meta": du_lieu["meta"], "tom_tat": tom, "cases": rows})
    dong = ["# Thí nghiệm B: từ lời kể đến cảnh báo cấp cứu", "", f"- knowledge_release: `{kb}`",
            f"- run_at: `{du_lieu['meta'].get('run_at')}`", "- Kết quả trước khi điều dưỡng xác nhận gợi ý.", "",
            "| Chỉ số | Giá trị |", "|---|---|"] + [f"| {k} | {v} |" for k, v in tom.items()]
    dong += ["", "## Theo luật", "", "| Luật | Bắt được / số ca |", "|---|---:|"]
    dong += [f"| {k} | {a}/{b} |" for k, (a, b) in sorted(theo_luat.items())]
    dong += ["", "## Ca bị sót", "", "| Ca | Lý do | Trích được |", "|---|---|---|"]
    dong += [f"| {r['case_id']} | {r['ly_do_sot']} | {', '.join(f'{k}={v}' for k, v in r['trich_duoc'].items()) or '—'} |"
             for r in cc if r["ly_do_sot"]] or ["| — | — | — |"]
    dong += ["", "Lý do sót: " + (", ".join(f"{k}: {v}" for k, v in Counter(r["ly_do_sot"] for r in cc if r["ly_do_sot"]).items()) or "không có"),
             "", "## Ca báo nhầm", "", "| Ca | Luật báo | Trích được |", "|---|---|---|"]
    dong += [f"| {r['case_id']} | {', '.join(r['luat_may'])} | {', '.join(f'{k}={v}' for k, v in r['trich_duoc'].items())} |"
             for r in nham] or ["| — | — | — |"]
    (args.ket_qua / "cham_co_do.md").write_text("\n".join(dong) + "\n", encoding="utf-8", newline="\n")
    for k, v in tom.items():
        print(f"{k}: {v}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
