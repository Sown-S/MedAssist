"""Việc 2: chạy lại chế độ Full trên testset v1.5 và giữ đầu ra thô của Node 3 (run_eval không lưu phần này).

Chạy từ server/:  python ../evaluation/nckh/chay_full_giai_thich.py --out ../evaluation/results/nckh_full_giai_thich
"""

import argparse
import datetime
import json
import re
import sys
from pathlib import Path

# chung thêm server/ vào sys.path nên phải import trước app và scripts.
from chung import TESTSET, commit_hien_tai, danh_sach_benh, doc_jsonl, ghi_json, ghi_them, sha256_lf, ten_trieu_chung

from app.ai.llm.prompts import REASONING_PROMPT_VERSION
from app.ai.pipeline.node1_red_flag_gate import run_node1
from app.ai.pipeline.node2_graph_retrieval import run_node2
from app.core.config import settings
from app.services.knowledge_reader import DbKnowledgeReader
from app.worker.runner import make_llm_client
from scripts.run_eval import clinical_metrics, input_features, run_clinical

MOC_30_11 = TESTSET.parent / "results" / "kb_2026_12_5_eval_2026-11-30" / "results.json"
CAU_MAU = "Hỗ trợ gợi ý này; cần xác nhận dấu hiệu còn thiếu."  # câu ví dụ trong reasoning_v4.txt
THE_MA = re.compile(r"\[([a-z0-9_]+)\]")


class ClientGhiLai:
    """Bọc client thật, giữ bản sao phản hồi. Không đổi prompt, schema hay thời hạn."""

    def __init__(self, inner) -> None:
        self._inner = inner
        self.lan_goi: list[dict] = []
        ollama = getattr(inner, "_ollama", None)
        if ollama is not None:
            goc = ollama.generate

            async def generate(**kwargs):
                raw = await goc(**kwargs)
                try:
                    self.lan_goi[-1]["ollama"] = json.loads(raw)
                except ValueError:
                    self.lan_goi[-1]["ollama_loi"] = raw.decode("utf-8", "replace")
                return raw

            ollama.generate = generate

    @property
    def model(self) -> str:
        return self._inner.model

    async def generate_json(self, *, prompt, schema, timeout_seconds):
        self.lan_goi.append({})
        value = await self._inner.generate_json(prompt=prompt, schema=schema, timeout_seconds=timeout_seconds)
        self.lan_goi[-1]["json"] = value
        return value


def tom_tat_goi(goi: dict) -> dict:
    env = goi.get("ollama") or {}
    so = {k: env.get(k) for k in ("done_reason", "prompt_eval_count", "eval_count", "eval_duration", "total_duration")}
    if so["eval_count"] and so["eval_duration"]:
        so["tokens_per_sec"] = round(so["eval_count"] / (so["eval_duration"] / 1e9), 2)
    return {"response_tho": env.get("response"), "json": goi.get("json"), "loi_tho": goi.get("ollama_loi"), **so}


def cau_giai_thich(case: dict, goi: dict, ung_vien: list[dict], ten_benh: dict, ten_tc: dict) -> list[dict]:
    bang_chung = {c["condition_code"]: {r["symptom_code"] for r in c["supporting_evidence"]} for c in ung_vien}
    ranking = ((goi.get("json") or {}).get("ranking") or [])[:3]
    than = [THE_MA.sub("", str(r.get("reason", ""))).strip() for r in ranking]
    co = [ten_tc.get(k, k) for k, v in case["symptoms"].items() if v == "PRESENT"]
    rows = []
    for i, r in enumerate(ranking):
        ma = THE_MA.findall(str(r.get("reason", "")))
        rows.append(
            {
                "case_id": case["case_id"],
                "vi_tri": i + 1,
                "condition_code": r.get("condition_code"),
                "ten_benh": ten_benh.get(r.get("condition_code"), r.get("condition_code")),
                "trieu_chung_co": "; ".join(co),
                "reason": r.get("reason", ""),
                "trieu_chung_duoc_dan": "; ".join(ten_tc.get(m, m) for m in ma),
                "chep_cau_mau": than[i].rstrip(". ") == CAU_MAU.rstrip("."),
                "trung_cau_khac_trong_ca": than.count(than[i]) > 1,
                "co_dan_ma": bool(ma),
                "ma_dung_bang_chung": bool(ma) and set(ma) <= bang_chung.get(r.get("condition_code"), set()),
                "so_ky_tu": len(str(r.get("reason", ""))),
            }
        )
    return rows


def ghi_phieu_cham(path: Path, rows: list[dict]) -> None:
    from openpyxl import Workbook
    from openpyxl.styles import Alignment, Font, PatternFill
    from openpyxl.worksheet.datavalidation import DataValidation

    wb = Workbook()
    ws = wb.active
    ws.title = "Cham"
    cot = [
        ("Mã ca", 11), ("Vị trí", 7), ("Bệnh được gợi ý", 28), ("Triệu chứng của ca", 48), ("Triệu chứng được dẫn", 34),
        ("Câu giải thích của LLM", 56), ("1. Đúng với triệu chứng của ca?", 18), ("2. Không thêm điều ngoài dữ liệu?", 18),
        ("3. Nêu được lý do riêng cho bệnh này?", 18), ("Ghi chú", 30),
    ]
    ws.append([c[0] for c in cot])
    for r in rows:
        ws.append([r["case_id"], r["vi_tri"], r["ten_benh"], r["trieu_chung_co"], r["trieu_chung_duoc_dan"],
                   THE_MA.sub("", r["reason"]).strip()])
    for i, (_, rong) in enumerate(cot):
        ws.column_dimensions["ABCDEFGHIJ"[i]].width = rong
    for o in ws[1]:
        o.font, o.fill = Font(bold=True), PatternFill("solid", fgColor="D9E2F3")
    for hang in ws.iter_rows():
        for o in hang:
            o.alignment = Alignment(wrap_text=True, vertical="top")
    chon = DataValidation(type="list", formula1='"Có,Không"', allow_blank=True)
    ws.add_data_validation(chon)
    chon.add(f"G2:I{max(2, len(rows) + 1)}")
    ws.freeze_panes = "A2"
    wb.save(path)


def main() -> int:
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("--out", type=Path, required=True)
    p.add_argument("--limit", type=int, help="Chạy thử N ca đầu")
    p.add_argument("--lam-nong", type=int, default=3, help="Số lượt làm nóng, không tính vào kết quả")
    args = p.parse_args()
    if (args.out / "results.json").exists():
        print(f"{args.out} đã có kết quả; chọn thư mục khác để giữ lượt cũ.", file=sys.stderr)
        return 1

    cases = doc_jsonl(TESTSET / "clinical_cases_labeled.jsonl")[: args.limit]
    reader = DbKnowledgeReader()
    snapshot = reader.refresh()
    inner, model = make_llm_client()
    if model is None:
        print("LLM_PROVIDER=none: việc này cần Ollama.", file=sys.stderr)
        return 1
    client = ClientGhiLai(inner)
    ten_benh, ten_tc = danh_sach_benh(), ten_trieu_chung()

    nong = next(c for c in doc_jsonl(TESTSET / "clinical_cases_labeled.jsonl") if c["case_id"] == "CLIN-001")
    for i in range(args.lam_nong):
        print(f"Làm nóng {i + 1}/{args.lam_nong}")
        run_clinical([nong], reader, "Full", client)

    bat_dau = datetime.datetime.now().isoformat(timespec="seconds")
    rows, giai_thich = [], []
    for i, case in enumerate(cases, 1):
        client.lan_goi.clear()
        row = run_clinical([case], reader, "Full", client)[0]
        row["llm"] = [tom_tat_goi(g) for g in client.lan_goi]
        if client.lan_goi:
            state = run_node2(run_node1({"input_features": input_features(case)}, reader), reader)
            cau = cau_giai_thich(case, client.lan_goi[-1], state.get("candidates", []), ten_benh, ten_tc)
            row["giai_thich"] = cau
            if row["ai_status"] == "Completed":
                giai_thich += cau
        rows.append(row)
        ghi_them(args.out / "tung_ca.jsonl", row)
        print(f"{i}/{len(cases)} {row['case_id']} {row['ai_status']} {row['latency_ms']:.0f} ms", flush=True)

    khac = []
    if MOC_30_11.exists():
        moc = {r["case_id"]: r for r in json.loads(MOC_30_11.read_text(encoding="utf-8"))["clinical_cases"]["Full"]}
        for r in rows:
            m = moc.get(r["case_id"])
            if m and any(r[k] != m[k] for k in ("predicted_priority", "predicted_top", "ai_status")):
                khac.append({"case_id": r["case_id"], "30_11": [m["ai_status"], m["predicted_priority"], m["predicted_top"]],
                             "lan_nay": [r["ai_status"], r["predicted_priority"], r["predicted_top"]]})
    dem = {
        "ca_co_goi_llm": sum(bool(r["llm"]) for r in rows),
        "ca_hoan_tat_qua_llm": sum(r["ai_status"] == "Completed" for r in rows),
        "so_cau": len(giai_thich),
        "cau_chep_cau_mau": sum(r["chep_cau_mau"] for r in giai_thich),
        "ca_co_cau_chep_mau": len({r["case_id"] for r in giai_thich if r["chep_cau_mau"]}),
        "cau_trung_cau_khac_trong_ca": sum(r["trung_cau_khac_trong_ca"] for r in giai_thich),
        "cau_dan_ma_dung_bang_chung": sum(r["ma_dung_bang_chung"] for r in giai_thich),
        "cau_qua_180_ky_tu": sum(r["so_ky_tu"] > 180 for r in giai_thich),
        "ca_khac_luot_30_11": len(khac),
    }
    meta = {
        "bat_dau": bat_dau, "ket_thuc": datetime.datetime.now().isoformat(timespec="seconds"),
        "commit": commit_hien_tai(), "server_version": settings.VERSION, "model": model,
        "reasoning_prompt": REASONING_PROMPT_VERSION, "knowledge_release": (snapshot.release or {}).get("label"),
        "testset_sha256": sha256_lf(TESTSET / "clinical_cases_labeled.jsonl"), "lam_nong": args.lam_nong,
    }
    ghi_json(args.out / "results.json", {"meta": meta, "dem": dem, "metrics": clinical_metrics(rows),
                                         "khac_luot_30_11": khac, "cases": rows})
    ghi_phieu_cham(args.out / "phieu_cham_giai_thich.xlsx", giai_thich)
    dong = ["# Chạy lại Full và câu giải thích của Node 3", ""] + [f"- {k}: `{v}`" for k, v in meta.items()]
    dong += ["", "| Chỉ số | Giá trị |", "|---|---:|"] + [f"| {k} | {v} |" for k, v in dem.items()]
    (args.out / "summary.md").write_text("\n".join(dong) + "\n", encoding="utf-8", newline="\n")
    print(json.dumps(dem, ensure_ascii=False, indent=2))
    print(f"Đã ghi {args.out}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
