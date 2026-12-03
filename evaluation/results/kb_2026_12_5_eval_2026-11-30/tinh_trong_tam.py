"""Compute differential diagnosis (DDx) breakdown for focus vs non-focus groups.

Uses the frozen 30/11/2026 evaluation artifacts (`results.json`, `cases.csv`)
from `testset-v1.5-frozen` (server 0.2.7, KB-2026.12.5) and maps each expected
condition code to its specialty folder under `knowledge/conditions/`.

Metric definitions follow `server/scripts/run_eval.py` identically.
"""

from __future__ import annotations

import argparse
import ast
import csv
import hashlib
import json
from pathlib import Path
from statistics import mean

TOP_K = 3
REPORT_SPECIALTIES = ("musculoskeletal", "respiratory", "ent")
GROUP_LABELS_VI = {
    "musculoskeletal": "Cơ xương khớp",
    "respiratory": "Hô hấp",
    "ent": "Tai mũi họng",
    "infectious": "Truyền nhiễm",
    "dermatology": "Da liễu",
    "ophthalmology": "Mắt",
}


def sha256_file(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest()


def fmt_pct_vi(value: float, digits: int = 1) -> str:
    return f"{value * 100:.{digits}f}%".replace(".", ",")


def find_conditions_dir(start_paths: list[Path], explicit: str | None) -> Path:
    if explicit:
        p = Path(explicit).resolve()
        if not p.is_dir():
            raise FileNotFoundError(f"Missing conditions dir: {p}")
        return p
    for base in start_paths:
        cur = base if base.is_dir() else base.parent
        for parent in (cur, *cur.parents):
            cand = parent / "knowledge" / "conditions"
            if cand.is_dir():
                return cand
    raise FileNotFoundError("Could not locate knowledge/conditions directory.")


def find_results_path(explicit: str | None) -> Path:
    if explicit:
        p = Path(explicit).resolve()
        if not p.is_file():
            raise FileNotFoundError(f"Missing results.json: {p}")
        return p
    here = Path(__file__).resolve().parent
    for cand in (here / "results.json", here / "run_eval_v15" / "results.json"):
        if cand.is_file():
            return cand
    raise FileNotFoundError("Could not find results.json beside script or under run_eval_v15/.")


def load_condition_folders(conditions_dir: Path) -> dict[str, str]:
    mapping: dict[str, str] = {}
    for sub in sorted(conditions_dir.iterdir()):
        if not sub.is_dir():
            continue
        for md in sorted(sub.glob("*.md")):
            code = md.stem
            mapping[code] = sub.name
            for line in md.read_text(encoding="utf-8", errors="replace").splitlines()[:30]:
                if line.startswith("condition_code:"):
                    fm_code = line.split(":", 1)[1].strip().strip('"').strip("'")
                    if fm_code:
                        mapping[fm_code] = sub.name
                    break
    return mapping


def load_focus_scope(repo_root: Path) -> dict:
    """Read the default literal without importing the server and its dependencies."""
    source = repo_root / "server/app/validation/settings_validators.py"
    for node in ast.parse(source.read_text(encoding="utf-8")).body:
        if isinstance(node, ast.AnnAssign) and isinstance(node.target, ast.Name) and node.target.id == "SETTINGS":
            for key, entry in zip(node.value.keys, node.value.values):
                if ast.literal_eval(key) == "ai.focus_scope":
                    return ast.literal_eval(entry.elts[1])
    raise ValueError(f"Missing default ai.focus_scope in {source}")


def score_case(row: dict) -> dict:
    exp = row["expected_top"]
    exp_set = set(exp)
    top = row["predicted_top"][:TOP_K]
    top_set = set(top)
    tp = len(exp_set & top_set)
    p = tp / len(top) if top else 0.0
    r = tp / len(exp_set) if exp_set else 0.0
    f1 = (2 * p * r / (p + r)) if (p + r) > 0 else 0.0
    top1 = bool(top) and top[0] in exp_set
    top3 = bool(exp_set & top_set)
    return {
        "case_id": row["case_id"],
        "disease_group": row.get("disease_group", ""),
        "expected_top": exp,
        "predicted_top3": top,
        "top1": top1,
        "top3": top3,
        "tp": tp,
        "precision": p,
        "recall": r,
        "f1": f1,
    }


def aggregate_metrics(scored_rows: list[dict]) -> dict:
    n = len(scored_rows)
    if n == 0:
        raise ValueError("Cannot aggregate empty case list.")
    t1 = sum(1 for r in scored_rows if r["top1"])
    t3 = sum(1 for r in scored_rows if r["top3"])
    return {
        "n": n,
        "top1_hits": t1,
        "top3_hits": t3,
        "top1": t1 / n,
        "top3": t3 / n,
        "macro_p": mean(r["precision"] for r in scored_rows),
        "macro_r": mean(r["recall"] for r in scored_rows),
        "macro_f1": mean(r["f1"] for r in scored_rows),
    }


def verify_cases_csv(csv_path: Path, data: dict) -> int:
    rows = list(csv.DictReader(csv_path.read_text(encoding="utf-8-sig").splitlines()))
    csv_ddx = {
        (r["mode"], r["case_id"]): r
        for r in rows
        if r["expected_priority"] != "Emergency" and r["expected_top"].strip()
    }
    if len(csv_ddx) != 40:
        raise AssertionError(f"Expected 40 DDx rows in {csv_path}, got {len(csv_ddx)}")
    mismatches = 0
    for mode in ("RuleOnly", "Full"):
        ddx = [
            r
            for r in data["clinical_cases"][mode]
            if r["expected_priority"] != "Emergency" and r["expected_top"]
        ]
        for r in ddx:
            cr = csv_ddx.get((mode, r["case_id"]))
            if not cr:
                mismatches += 1
                continue
            if cr["expected_top"].split() != r["expected_top"] or cr["predicted_top"].split() != r["predicted_top"]:
                mismatches += 1
    if mismatches:
        raise AssertionError(f"Found {mismatches} mismatches between cases.csv and results.json")
    return len(csv_ddx)


def build_markdown(
    results_path: Path,
    cases_path: Path | None,
    mode_results: dict[str, dict],
    per_case_full: list[dict],
    equal_ro_full: bool,
    scope: dict,
) -> str:
    res_sha = sha256_file(results_path)
    cases_note = (
        f"; đối chiếu `cases.csv` (`{len(per_case_full) * 2}` dòng DDx khớp `0` sai lệch, "
        f"`SHA-256 (LF) = {hashlib.sha256(cases_path.read_text(encoding='utf-8').encode('utf-8')).hexdigest()}`)"
        if cases_path and cases_path.is_file()
        else ""
    )

    lines: list[str] = [
        "# Tách nhóm trọng tâm chẩn đoán phân biệt ngày 30/11/2026",
        "",
        "Tài liệu này tính riêng độ chính xác chẩn đoán phân biệt (DDx) cho **nhóm trọng tâm** "
        "và **nhóm ngoài trọng tâm** từ kết quả đánh giá "
        "chính thức ngày **30/11/2026** (không chạy lại pipeline và không sử dụng bộ chưa đóng băng `testset_trong_tam_v1`).",
        "",
        "- **Tập dữ liệu:** `testset-v1.5-frozen` (`20` ca có nhãn DDx trong tổng số `85` ca lâm sàng; "
        "`testset_sha256 = 34a6b896db336e3c2f753a968ba8331afa3ba3550d1787d17ca142b6be279085`)",
        f"- **Phiên bản & tri thức:** server `0.2.7`, `KB-2026.12.5` (`results.json` `{results_path.stat().st_size}` bytes, "
        f"`SHA-256 = {res_sha}`{cases_note})",
        "- **Phạm vi chính thức** theo mặc định `ai.focus_scope` trong `server/app/validation/settings_validators.py` "
        "(quyết định #20, ERD v2.3). Một mã bệnh thuộc phạm vi nếu chuyên khoa của mã nằm trong "
        + ", ".join(f"`{g}`" for g in scope["groups"]) + " hoặc mã có tên trong danh sách sau: "
        + ", ".join(f"`{c}`" for c in scope["conditions"]) + ".",
        "- **Quy ước theo ca.** Một ca thuộc nhóm trọng tâm khi **mọi mã trong `expected_top`** đều thuộc phạm vi. "
        "Ca có nhãn lẫn được tính một lần vào nhóm ngoài trọng tâm. CLIN-001 và CLIN-002 có cả `cum_mua` "
        "(trong phạm vi) và `soi` (ngoài phạm vi). Cả hai nhãn của CLIN-017 đều ngoài phạm vi.",
        f"- **Cỡ mẫu.** Nhóm trọng tâm có {mode_results['Full']['focus']['n']} ca, nhóm ngoài trọng tâm có "
        f"{mode_results['Full']['non_focus']['n']} ca. Các chỉ số chỉ dùng để mô tả.",
        "",
        "## Công thức tính (khớp `server/scripts/run_eval.py` và `summary.md`)",
        "",
        "Với mỗi ca $i$ có tập nhãn kỳ vọng $E_i$ (`expected_top`) và tối đa 3 dự đoán đầu $T_i = \\text{predicted\\_top}[:3]$:",
        "",
        "- $\\text{Top-1}_i = 1$ nếu phần tử đầu tiên của $T_i$ nằm trong $E_i$, ngược lại $= 0$.",
        "- $\\text{Top-3}_i = 1$ nếu $E_i \\cap T_i \\neq \\emptyset$, ngược lại $= 0$.",
        "- Số khớp đúng ở Top-3: $\\text{TP}_i = |E_i \\cap T_i|$, "
        "$P_i = \\frac{\\text{TP}_i}{|T_i|}$, "
        "$R_i = \\frac{\\text{TP}_i}{|E_i|}$, "
        "$F_{1,i} = \\frac{2 P_i R_i}{P_i + R_i}$ (bằng $0$ nếu $P_i + R_i = 0$).",
        "- Các chỉ số tổng hợp của nhóm ($n$ ca) là trung bình cộng trên $n$ ca: "
        "$\\text{Top-1} = \\frac{1}{n}\\sum \\text{Top-1}_i$, "
        "$\\text{Top-3} = \\frac{1}{n}\\sum \\text{Top-3}_i$, "
        "$P_{\\text{macro}} = \\frac{1}{n}\\sum P_i$, "
        "$R_{\\text{macro}} = \\frac{1}{n}\\sum R_i$, "
        "$F_{1,\\text{macro}} = \\frac{1}{n}\\sum F_{1,i}$.",
        "",
        "Kiểm tra khớp toàn tập (`20` ca) với `summary.md` ngày 30/11: cả hai chế độ `RuleOnly` và `Full` đều cho "
        "`Top-1 = 85,0% (17/20)`, `Top-3 = 95,0% (19/20)` và `P / R / F1 (macro, top-3) = 45,0% / 85,8% / 56,8%`.",
        "",
        "## Tổng hợp theo nhóm (`RuleOnly` và `Full`)",
        "",
    ]

    if equal_ro_full:
        lines.append(
            "Trên cả `20/20` ca DDx ngày 30/11, chế độ **RuleOnly** và **Full** cho danh sách `predicted_top[:3]` "
            "trùng khớp nhau hoàn toàn từng vị trí (`CLIN-001`..`CLIN-087`), nên mọi chỉ số của hai chế độ bằng nhau."
        )
        lines.append("")

    lines.extend([
        "| Chế độ | Nhóm | Số ca | Top-1 | Top-3 | P macro (Top-3) | R macro (Top-3) | F1 macro (Top-3) |",
        "|---|---|---:|---:|---:|---:|---:|---:|",
    ])

    for mode in ("RuleOnly", "Full"):
        mr = mode_results[mode]
        for label, key in (
            ("Nhóm trọng tâm", "focus"),
            ("Ngoài trọng tâm", "non_focus"),
            ("**Tổng cộng (tất cả DDx)**", "all"),
        ):
            m = mr[key]
            lines.append(
                f"| {mode} | {label} | {m['n']} | "
                f"{fmt_pct_vi(m['top1'])} ({m['top1_hits']}/{m['n']}) | "
                f"{fmt_pct_vi(m['top3'])} ({m['top3_hits']}/{m['n']}) | "
                f"{fmt_pct_vi(m['macro_p'])} | {fmt_pct_vi(m['macro_r'])} | {fmt_pct_vi(m['macro_f1'])} |"
            )

    lines.extend([
        "",
        "### Theo chuyên khoa (cả `RuleOnly` và `Full`)",
        "",
        "Bảng tính trên toàn bộ ca của từng chuyên khoa. Hai ca tai mũi họng bao gồm cả CLIN-017.",
        "",
        "| Chuyên khoa | Thư mục `knowledge/conditions/` | Số ca | Top-1 | Top-3 | P / R / F1 macro (Top-3) |",
        "|---|---|---:|---:|---:|---:|",
    ])
    for g in REPORT_SPECIALTIES:
        sg = mode_results["Full"]["subgroups"][g]
        lines.append(
            f"| {GROUP_LABELS_VI[g]} | `{g}` | {sg['n']} | "
            f"{fmt_pct_vi(sg['top1'])} ({sg['top1_hits']}/{sg['n']}) | "
            f"{fmt_pct_vi(sg['top3'])} ({sg['top3_hits']}/{sg['n']}) | "
            f"{fmt_pct_vi(sg['macro_p'])} / {fmt_pct_vi(sg['macro_r'])} / {fmt_pct_vi(sg['macro_f1'])} |"
        )

    lines.extend([
        "",
        "## Bảng chi tiết từng ca (`20` ca DDx, `RuleOnly` và `Full` trùng nhau ở Top-3)",
        "",
        "| Mã ca | Nhóm | Chuyên khoa (`knowledge/conditions/`) | Nhãn kỳ vọng (`expected_top`) | Top-3 dự đoán (`RuleOnly` = `Full`) | Top-1 | Top-3 | P / R / F1 (Top-3) |",
        "|---|---|---|---|---|---|---|---:|",
    ])

    for r in per_case_full:
        grp_txt = "Trọng tâm" if r["in_focus"] else "Ngoài trọng tâm"
        spec = r["folder"]
        spec_txt = f"{GROUP_LABELS_VI.get(spec, spec)} (`{spec}`)"
        exp_txt = ", ".join(f"`{c}`" for c in r["expected_top"])
        pred_txt = ", ".join(f"`{c}`" for c in r["predicted_top3"])
        t1_txt = "Đạt" if r["top1"] else "Trượt"
        t3_txt = "Đạt" if r["top3"] else "Trượt"
        prf_txt = f"{fmt_pct_vi(r['precision'])} / {fmt_pct_vi(r['recall'])} / {fmt_pct_vi(r['f1'])}"
        lines.append(
            f"| `{r['case_id']}` | {grp_txt} | {spec_txt} | {exp_txt} | {pred_txt} | {t1_txt} | {t3_txt} | {prf_txt} |"
        )

    lines.extend([
        "",
        "## Tái lập kết quả",
        "",
        "```bash",
        "python tinh_trong_tam.py --write-md trong_tam.md",
        "```",
        "",
    ])
    return "\n".join(lines)


def main() -> None:
    parser = argparse.ArgumentParser(description="Compute focus-group DDx metrics from 30/11 results.")
    parser.add_argument("--results", default=None, help="Path to results.json")
    parser.add_argument("--cases", default=None, help="Optional path to cases.csv for cross-checking")
    parser.add_argument("--conditions-dir", default=None, help="Path to knowledge/conditions/")
    parser.add_argument("--write-md", default=None, help="Optional output markdown file path")
    args = parser.parse_args()

    results_path = find_results_path(args.results)
    cases_path = Path(args.cases).resolve() if args.cases else (results_path.parent / "cases.csv")
    conditions_dir = find_conditions_dir([Path(__file__).resolve(), results_path, Path.cwd()], args.conditions_dir)

    cond_folder = load_condition_folders(conditions_dir)
    scope = load_focus_scope(Path(__file__).resolve().parents[3])
    data = json.loads(results_path.read_text(encoding="utf-8"))

    csv_checked = verify_cases_csv(cases_path, data) if cases_path.is_file() else 0

    mode_results: dict[str, dict] = {}
    per_case_by_mode: dict[str, list[dict]] = {}

    for mode in ("RuleOnly", "Full"):
        raw_ddx = [
            r
            for r in data["clinical_cases"][mode]
            if r["expected_priority"] != "Emergency" and r["expected_top"]
        ]
        scored: list[dict] = []
        for row in raw_ddx:
            folders = sorted({cond_folder[c] for c in row["expected_top"]})
            if len(folders) != 1:
                raise AssertionError(f"Case {row['case_id']} has mixed or missing folders: {folders}")
            folder = folders[0]
            if row.get("disease_group") != folder:
                raise AssertionError(
                    f"Case {row['case_id']} disease_group={row.get('disease_group')} != folder={folder}"
                )
            sc = score_case(row)
            sc["folder"] = folder
            sc["in_focus"] = all(
                cond_folder[code] in scope["groups"] or code in scope["conditions"]
                for code in row["expected_top"]
            )
            scored.append(sc)

        focus_rows = [r for r in scored if r["in_focus"]]
        non_focus_rows = [r for r in scored if not r["in_focus"]]
        agg_all = aggregate_metrics(scored)

        # Verify against summary.md (30/11)
        assert agg_all["n"] == 20, agg_all
        assert agg_all["top1_hits"] == 17 and agg_all["top3_hits"] == 19, agg_all
        assert round(agg_all["macro_p"] * 100, 1) == 45.0, agg_all
        assert round(agg_all["macro_r"] * 100, 1) == 85.8, agg_all
        assert round(agg_all["macro_f1"] * 100, 1) == 56.8, agg_all

        mode_results[mode] = {
            "all": agg_all,
            "focus": aggregate_metrics(focus_rows),
            "non_focus": aggregate_metrics(non_focus_rows),
            "subgroups": {
                g: aggregate_metrics([r for r in scored if r["folder"] == g])
                for g in REPORT_SPECIALTIES
            },
        }
        per_case_by_mode[mode] = scored

    equal_ro_full = [
        (r["case_id"], r["expected_top"], r["predicted_top3"]) for r in per_case_by_mode["RuleOnly"]
    ] == [
        (r["case_id"], r["expected_top"], r["predicted_top3"]) for r in per_case_by_mode["Full"]
    ]

    print(f"Verified results.json: {results_path} (SHA-256={sha256_file(results_path)})")
    if csv_checked:
        print(f"Verified cases.csv parity: {csv_checked} DDx rows, 0 mismatches")
    print(f"RuleOnly == Full Top-3 on all 20 cases: {equal_ro_full}")
    for mode in ("RuleOnly", "Full"):
        for key in ("focus", "non_focus", "all"):
            m = mode_results[mode][key]
            print(
                f"{mode:8s} | {key:9s} | n={m['n']:2d} | "
                f"Top-1={fmt_pct_vi(m['top1'])} ({m['top1_hits']}/{m['n']}) | "
                f"Top-3={fmt_pct_vi(m['top3'])} ({m['top3_hits']}/{m['n']}) | "
                f"P/R/F1={fmt_pct_vi(m['macro_p'])} / {fmt_pct_vi(m['macro_r'])} / {fmt_pct_vi(m['macro_f1'])}"
            )

    if args.write_md:
        out_path = Path(args.write_md)
        md_content = build_markdown(
            results_path=results_path,
            cases_path=cases_path if cases_path.is_file() else None,
            mode_results=mode_results,
            per_case_full=per_case_by_mode["Full"],
            equal_ro_full=equal_ro_full,
            scope=scope,
        )
        out_path.write_bytes(md_content.encode("utf-8"))
        print(f"Wrote {out_path} ({out_path.stat().st_size} bytes, SHA-256={sha256_file(out_path)})")


if __name__ == "__main__":
    main()
