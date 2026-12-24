# Thí nghiệm A: chỉ dùng LLM

- bo: `thu`
- limit: `None`
- bat_dau: `2026-12-24T13:41:31`
- ket_thuc: `2026-12-24T13:51:31`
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
| Độ nhạy cấp cứu | 4/6 (66.7%; KTC 95%: 30.0%–90.3%) |
| Ca cấp cứu bị sót | THU-CC01, THU-CC05 |
| Báo cấp cứu nhầm | 2/40 (5.0%; KTC 95%: 1.4%–16.5%) |
| Ưu tiên đúng | 6/46 (13.0%; KTC 95%: 6.1%–25.7%) |
| Xếp thấp hơn nhãn (gồm ca lỗi) | THU-CC01, THU-CC05 |
| Top-1 | 20/40 (50.0%; KTC 95%: 35.2%–64.8%) |
| Top-3 | 28/40 (70.0%; KTC 95%: 54.6%–81.9%) |
| P / R / F1 macro (Top-3) | 23.8% / 70.0% / 35.4% |
| Độ trễ p50 / p95 / max (s) | 12.3 / 16.8 / 20.7 |
| JSON hợp lệ | 46/46 |
| Ca lỗi | không |
| Ca quá 90 s | 0 |

Ma trận ưu tiên (nhãn -> dự đoán): Emergency->Emergency: 4, Emergency->HighPriority: 2, HighPriority->Emergency: 2, HighPriority->HighPriority: 2, Routine->HighPriority: 36
