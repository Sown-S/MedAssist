# Thí nghiệm A: chỉ dùng LLM

- bo: `thu`
- limit: `5`
- bat_dau: `2026-12-24T13:39:17`
- ket_thuc: `2026-12-24T13:40:49`
- commit: `không đọc được`
- model: `hf.co/aisingapore/Gemma-SEA-LION-v3-9B-IT-GGUF:Q4_K_M`
- num_ctx: `8192`
- timeout_s: `300`
- sha_prompt: `cf17a4703276a8e438e2a7d7f45534f0bc5037ccdaf7e086e90ba3a985bb6be3`
- sha_script: `7f61a0db7438fe6ddc0030156b7dbf3418a380b32809f69f2425409d6c64b83a`
- sha_kb: `KB-2026.12.5`
- testset_sha256: `None`

| Chỉ số | Giá trị |
|---|---|
| Báo cấp cứu nhầm | 0/5 (0.0%; KTC 95%: 0.0%–43.4%) |
| Ưu tiên đúng | 0/5 (0.0%; KTC 95%: 0.0%–43.4%) |
| Xếp thấp hơn nhãn (gồm ca lỗi) | không |
| Top-1 | 2/5 (40.0%; KTC 95%: 11.8%–76.9%) |
| Top-3 | 4/5 (80.0%; KTC 95%: 37.6%–96.4%) |
| P / R / F1 macro (Top-3) | 26.7% / 80.0% / 40.0% |
| Độ trễ p50 / p95 / max (s) | 13.7 / 15.3 / 15.3 |
| JSON hợp lệ | 5/5 |
| Ca lỗi | không |
| Ca quá 90 s | 0 |

Ma trận ưu tiên (nhãn -> dự đoán): Routine->HighPriority: 5
