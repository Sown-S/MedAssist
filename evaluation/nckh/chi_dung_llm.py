"""Việc 3, thí nghiệm A: chỉ dùng LLM, không luật, không điểm và ứng viên của Node 2.

Chạy từ server/:
  python ../evaluation/nckh/chi_dung_llm.py --bo thu --out ../evaluation/results/nckh_llm_thu_1
  python ../evaluation/nckh/chi_dung_llm.py --khoa
  python ../evaluation/nckh/chi_dung_llm.py --bo chinh-thuc --out ../evaluation/results/nckh_chi_dung_llm
"""

import argparse
import datetime
import json
import sys
import time
from pathlib import Path

import httpx
# chung thêm server/ vào sys.path nên phải import trước app và scripts.
from chung import (
    REPO,
    TESTSET,
    commit_hien_tai,
    danh_sach_benh,
    doc_jsonl,
    ghi_json,
    ghi_them,
    nhan_kho_tri_thuc,
    sha256_lf,
    ten_trieu_chung,
    ti_le,
)

from app.core.config import settings
from scripts.run_eval import PRIORITIES, clinical_metrics

THU_MUC = Path(__file__).resolve().parent
PROMPT = THU_MUC / "prompt_chi_dung_llm.txt"
KHOA = THU_MUC / "prompt_chi_dung_llm.lock.json"
BO_THU = [REPO / "evaluation" / "testset_trong_tam_v1" / "clinical_cases_labeled.jsonl", THU_MUC / "ca_thu_cap_cuu.jsonl"]
NHIEU_VANG_MAT = 40  # quá số này thì gộp thành một câu, tránh tràn context
SINH_HIEU = {
    "temperature_c": "Nhiệt độ (°C)", "heart_rate_bpm": "Mạch (lần/phút)", "respiratory_rate_bpm": "Nhịp thở (lần/phút)",
    "systolic_bp_mmhg": "Huyết áp tâm thu (mmHg)", "diastolic_bp_mmhg": "Huyết áp tâm trương (mmHg)",
    "spo2_pct": "SpO2 (%)", "weight_kg": "Cân nặng (kg)", "height_cm": "Chiều cao (cm)",
}
GIOI = {"Female": "Nữ", "Male": "Nam", "Other": "Khác", None: "không ghi nhận"}


def mo_ta_ca(case: dict, ten: dict[str, str]) -> str:
    thang = case.get("age_months")
    tuoi = f"{thang} tháng" if thang is not None and thang < 24 else f"{case['age_years']} tuổi"
    dong = ["THÔNG TIN NGƯỜI BỆNH", f"Tuổi: {tuoi}", f"Giới tính: {GIOI[case.get('sex')]}", "Sinh hiệu:"]
    dong += [f"- {SINH_HIEU.get(k, k)}: {v}" for k, v in case["vital_signs"].items() if v is not None] or ["- chưa đo"]
    co = [ten[k] for k, v in case["symptoms"].items() if v == "PRESENT"]
    khong = [ten[k] for k, v in case["symptoms"].items() if v == "ABSENT"]
    dong += ["Triệu chứng CÓ:"] + ([f"- {t}" for t in co] or ["- không ghi nhận triệu chứng nào"])
    if len(khong) > NHIEU_VANG_MAT:
        dong.append("Đã hỏi các triệu chứng khác, người bệnh đều không có.")
    elif khong:
        dong += ["Triệu chứng KHÔNG có:"] + [f"- {t}" for t in khong]
    return "\n".join(dong)


def schema(ma_benh: list[str]) -> dict:
    return {
        "type": "object",
        "properties": {
            "priority": {"type": "string", "enum": list(PRIORITIES)},
            "top_conditions": {"type": "array", "items": {"type": "string", "enum": ma_benh}, "maxItems": 3},
        },
        "required": ["priority", "top_conditions"],
        "additionalProperties": False,
    }


def goi(client: httpx.Client, url: str, model: str, prompt: str, sch: dict, han: float, num_ctx: int) -> dict:
    than = {
        "model": model, "prompt": prompt, "format": sch, "stream": False, "keep_alive": settings.OLLAMA_KEEP_ALIVE,
        "truncate": False, "options": {"temperature": 0, "num_ctx": num_ctx, "num_predict": 512},
    }
    t0 = time.monotonic()
    ket: dict = {"loi": None, "tra_loi": None}
    try:
        r = client.post(url, json=than, timeout=han)
        ket["http"] = r.status_code
        env = r.json()
        ket["response_tho"] = env.get("response", env.get("error"))
        ket |= {k: env.get(k) for k in ("done_reason", "prompt_eval_count", "eval_count", "eval_duration")}
        if r.status_code != 200 or env.get("done_reason", "stop") != "stop":
            ket["loi"] = "HTTP_HOAC_CHUA_XONG"
        else:
            val = json.loads(env["response"])
            top = list(dict.fromkeys(val["top_conditions"]))
            hop_le = val["priority"] in PRIORITIES and set(top) <= set(sch["properties"]["top_conditions"]["items"]["enum"])
            ket["tra_loi"], ket["loi"] = ({"priority": val["priority"], "top": top}, None) if hop_le else (None, "SAI_SCHEMA")
    except httpx.TimeoutException:
        ket["loi"] = "QUA_HAN"
    except httpx.RequestError as e:
        ket["loi"] = f"KET_NOI: {type(e).__name__}"
    except (ValueError, KeyError, TypeError):
        ket["loi"] = "JSON_HONG"
    ket["latency_ms"] = round((time.monotonic() - t0) * 1000, 1)
    return ket


def ve_summary(meta: dict, m: dict, them: dict) -> str:
    rf, pr, dx = m["red_flag"], m["priority"], m["differential"]
    khac_cc = m["cases"] - rf["cases"]
    dung_uu_tien = round((pr["accuracy"] or 0) * m["cases"])
    dong = ["# Thí nghiệm A: chỉ dùng LLM", ""] + [f"- {k}: `{v}`" for k, v in meta.items()]
    dong += ["", "| Chỉ số | Giá trị |", "|---|---|"]
    if rf["cases"]:
        dong.append(f"| Độ nhạy cấp cứu | {ti_le(rf['cases'] - len(rf['missed']), rf['cases'])} |")
        dong.append(f"| Ca cấp cứu bị sót | {', '.join(rf['missed']) or 'không'} |")
    dong += [
        f"| Báo cấp cứu nhầm | {ti_le(rf['false_alarms'], khac_cc)} |",
        f"| Ưu tiên đúng | {ti_le(dung_uu_tien, m['cases'])} |",
        f"| Xếp thấp hơn nhãn (gồm ca lỗi) | {', '.join(pr['under_triage']) or 'không'} |",
    ]
    if dx["cases"]:
        dong += [
            f"| Top-1 | {ti_le(round(dx['top1_accuracy'] * dx['cases']), dx['cases'])} |",
            f"| Top-3 | {ti_le(round(dx['top3_accuracy'] * dx['cases']), dx['cases'])} |",
            f"| P / R / F1 macro (Top-3) | {dx['macro_precision']:.1%} / {dx['macro_recall']:.1%} / {dx['macro_f1']:.1%} |",
        ]
    lat = m["latency"]
    dong += [f"| Độ trễ p50 / p95 / max (s) | {lat['p50_ms'] / 1000:.1f} / {lat['p95_ms'] / 1000:.1f} / {lat['max_ms'] / 1000:.1f} |"]
    dong += [f"| {k} | {v} |" for k, v in them.items()]
    dong += ["", "Ma trận ưu tiên (nhãn -> dự đoán): " + ", ".join(f"{k}: {v}" for k, v in pr["confusion"].items())]
    return "\n".join(dong) + "\n"


def main() -> int:
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument("--bo", choices=["thu", "chinh-thuc"])
    p.add_argument("--khoa", action="store_true", help="Khóa prompt trước lượt chính thức")
    p.add_argument("--out", type=Path)
    p.add_argument("--limit", type=int, help="Chỉ chạy N ca đầu (không dùng cho số chính thức)")
    p.add_argument("--base-url", default=settings.OLLAMA_BASE_URL)
    p.add_argument("--model", default=settings.OLLAMA_MODEL)
    p.add_argument("--num-ctx", type=int, default=8192)
    p.add_argument("--timeout", type=float, default=300)
    p.add_argument("--in-prompt", action="store_true", help="In prompt của ca đầu rồi dừng")
    args = p.parse_args()

    # Khóa cả script vì cách mô tả ca bệnh cũng là một phần của prompt.
    dau_van = {"prompt": sha256_lf(PROMPT), "script": sha256_lf(Path(__file__)), "kb": nhan_kho_tri_thuc()}
    if args.khoa:
        if KHOA.exists():
            print(f"Đã khóa trước đó: {KHOA.name}. Không khóa lại sau khi đã xem kết quả chính thức.", file=sys.stderr)
            return 1
        ghi_json(KHOA, {**dau_van, "khoa_luc": datetime.datetime.now().isoformat(timespec="seconds")})
        print(f"Đã khóa prompt: {KHOA}")
        return 0
    if not args.bo:
        p.error("cần --bo thu, --bo chinh-thuc hoặc --khoa")

    if args.bo == "thu":
        cases = [c for f in BO_THU for c in doc_jsonl(f) if c["review_status"] != "PENDING_CROSS_REVIEW"]
    else:
        khoa = json.loads(KHOA.read_text(encoding="utf-8")) if KHOA.exists() else {}
        if not args.in_prompt and {k: khoa.get(k) for k in dau_van} != dau_van:
            print("Prompt chưa khóa hoặc đã đổi sau khi khóa. Chạy --khoa trước.", file=sys.stderr)
            return 1
        cases = doc_jsonl(TESTSET / "clinical_cases_labeled.jsonl")
    cases = cases[: args.limit]

    benh, ten = danh_sach_benh(), ten_trieu_chung()
    dau = PROMPT.read_text(encoding="utf-8").rstrip() + "\n" + "\n".join(f"{k}: {v}" for k, v in benh.items()) + "\n\n"
    if args.in_prompt:
        print(dau + mo_ta_ca(cases[0], ten))
        return 0
    if not args.out:
        p.error("cần --out")
    if (args.out / "results.json").exists():
        print(f"{args.out} đã có kết quả; chọn thư mục khác để giữ lượt cũ.", file=sys.stderr)
        return 1

    sch, url = schema(list(benh)), args.base_url.rstrip("/") + "/api/generate"
    bat_dau = datetime.datetime.now().isoformat(timespec="seconds")
    rows = []
    with httpx.Client(trust_env=False) as client:
        nong = goi(client, url, args.model, dau + mo_ta_ca(cases[0], ten), sch, max(args.timeout, 600), args.num_ctx)
        if nong["loi"] and (nong["loi"].startswith("KET_NOI") or nong.get("http", 200) != 200):
            print(f"Ollama không trả lời được: {nong['loi']} {nong.get('response_tho')}", file=sys.stderr)
            return 1
        for i, case in enumerate(cases, 1):
            k = goi(client, url, args.model, dau + mo_ta_ca(case, ten), sch, args.timeout, args.num_ctx)
            tra = k["tra_loi"] or {"priority": "Loi", "top": []}
            rows.append(
                {
                    "case_id": case["case_id"], "disease_group": case.get("disease_group"),
                    "expected_priority": case["expected_priority"], "predicted_priority": tra["priority"],
                    "expected_rules": [], "predicted_rules": [],
                    "expected_top": case.get("expected_top_conditions") or [], "predicted_top": tra["top"],
                    "latency_ms": k["latency_ms"], "llm": k,
                }
            )
            ghi_them(args.out / "tung_ca.jsonl", rows[-1])
            print(f"{i}/{len(cases)} {case['case_id']} nhãn {case['expected_priority']} -> {tra['priority']} "
                  f"{k['latency_ms'] / 1000:.1f} s {k['loi'] or ''}", flush=True)

    m = clinical_metrics(rows)
    m.pop("rules"), m.pop("exclusion")  # LLM không trả luật
    them = {
        "JSON hợp lệ": f"{sum(r['llm']['loi'] is None for r in rows)}/{len(rows)}",
        "Ca lỗi": ", ".join(f"{r['case_id']} ({r['llm']['loi']})" for r in rows if r["llm"]["loi"]) or "không",
        "Ca quá 90 s": sum(r["latency_ms"] > 90000 for r in rows),
    }
    meta = {
        "bo": args.bo, "limit": args.limit, "bat_dau": bat_dau,
        "ket_thuc": datetime.datetime.now().isoformat(timespec="seconds"), "commit": commit_hien_tai(),
        "model": args.model, "num_ctx": args.num_ctx, "timeout_s": args.timeout, **{f"sha_{k}": v for k, v in dau_van.items()},
        "testset_sha256": sha256_lf(TESTSET / "clinical_cases_labeled.jsonl") if args.bo == "chinh-thuc" else None,
    }
    ghi_json(args.out / "results.json", {"meta": meta, "metrics": m, "them": them, "cases": rows})
    (args.out / "summary.md").write_text(ve_summary(meta, m, them), encoding="utf-8", newline="\n")
    print(f"Đã ghi {args.out}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
