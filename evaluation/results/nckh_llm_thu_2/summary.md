# Thí nghiệm A: chỉ dùng LLM

- bo: `thu`
- limit: `None`
- bat_dau: `2026-12-24T13:52:32`
- ket_thuc: `2026-12-24T14:04:21`
- commit: `không đọc được`
- model: `hf.co/aisingapore/Gemma-SEA-LION-v3-9B-IT-GGUF:Q4_K_M`
- num_ctx: `8192`
- timeout_s: `300`
- sha_prompt: `5a77a3994cc5e6bb043a24c1f8ed7fec47d22443a156248c52f2dab3eae8ef97`
- sha_script: `7f61a0db7438fe6ddc0030156b7dbf3418a380b32809f69f2425409d6c64b83a`
- sha_kb: `KB-2026.12.5`
- testset_sha256: `None`

| Chỉ số | Giá trị |
|---|---|
| Độ nhạy cấp cứu | 3/6 (50.0%; KTC 95%: 18.8%–81.2%) |
| Ca cấp cứu bị sót | THU-CC01, THU-CC05, THU-CC06 |
| Báo cấp cứu nhầm | 1/40 (2.5%; KTC 95%: 0.4%–12.9%) |
| Ưu tiên đúng | 6/46 (13.0%; KTC 95%: 6.1%–25.7%) |
| Xếp thấp hơn nhãn (gồm ca lỗi) | THU-CC01, THU-CC05, THU-CC06 |
| Top-1 | 17/40 (42.5%; KTC 95%: 28.5%–57.8%) |
| Top-3 | 25/40 (62.5%; KTC 95%: 47.0%–75.8%) |
| P / R / F1 macro (Top-3) | 22.1% / 61.3% / 32.2% |
| Độ trễ p50 / p95 / max (s) | 14.4 / 18.4 / 24.1 |
| JSON hợp lệ | 46/46 |
| Ca lỗi | không |
| Ca quá 90 s | 0 |

Ma trận ưu tiên (nhãn -> dự đoán): Emergency->Emergency: 3, Emergency->HighPriority: 3, HighPriority->Emergency: 1, HighPriority->HighPriority: 3, Routine->HighPriority: 36
