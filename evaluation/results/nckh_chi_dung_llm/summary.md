# Thí nghiệm A: chỉ dùng LLM

- bo: `chinh-thuc`
- limit: `None`
- bat_dau: `2026-12-24T14:05:18`
- ket_thuc: `2026-12-24T14:28:17`
- commit: `không đọc được`
- model: `hf.co/aisingapore/Gemma-SEA-LION-v3-9B-IT-GGUF:Q4_K_M`
- num_ctx: `8192`
- timeout_s: `300`
- sha_prompt: `cf17a4703276a8e438e2a7d7f45534f0bc5037ccdaf7e086e90ba3a985bb6be3`
- sha_script: `7f61a0db7438fe6ddc0030156b7dbf3418a380b32809f69f2425409d6c64b83a`
- sha_kb: `KB-2026.12.5`
- testset_sha256: `4ea67d33baed32a99b0cab202bbe4bb0803835881df0e721e2921ddf3c30404e`

| Chỉ số | Giá trị |
|---|---|
| Độ nhạy cấp cứu | 15/48 (31.2%; KTC 95%: 19.9%–45.3%) |
| Ca cấp cứu bị sót | CLIN-023, CLIN-024, CLIN-025, CLIN-026, CLIN-027, CLIN-028, CLIN-031, CLIN-032, CLIN-033, CLIN-034, CLIN-035, CLIN-036, CLIN-037, CLIN-038, CLIN-043, CLIN-044, CLIN-045, CLIN-046, CLIN-048, CLIN-051, CLIN-052, CLIN-053, CLIN-054, CLIN-056, CLIN-057, CLIN-058, CLIN-059, CLIN-060, CLIN-062, CLIN-063, CLIN-064, CLIN-065, CLIN-066 |
| Báo cấp cứu nhầm | 4/37 (10.8%; KTC 95%: 4.3%–24.7%) |
| Ưu tiên đúng | 20/85 (23.5%; KTC 95%: 15.8%–33.6%) |
| Xếp thấp hơn nhãn (gồm ca lỗi) | CLIN-023, CLIN-024, CLIN-025, CLIN-026, CLIN-027, CLIN-028, CLIN-031, CLIN-032, CLIN-033, CLIN-034, CLIN-035, CLIN-036, CLIN-037, CLIN-038, CLIN-043, CLIN-044, CLIN-045, CLIN-046, CLIN-048, CLIN-051, CLIN-052, CLIN-053, CLIN-054, CLIN-056, CLIN-057, CLIN-058, CLIN-059, CLIN-060, CLIN-062, CLIN-063, CLIN-064, CLIN-065, CLIN-066 |
| Top-1 | 8/20 (40.0%; KTC 95%: 21.9%–61.3%) |
| Top-3 | 13/20 (65.0%; KTC 95%: 43.3%–81.9%) |
| P / R / F1 macro (Top-3) | 30.8% / 54.2% / 37.7% |
| Độ trễ p50 / p95 / max (s) | 16.2 / 20.2 / 22.4 |
| JSON hợp lệ | 85/85 |
| Ca lỗi | không |
| Ca quá 90 s | 0 |

Ma trận ưu tiên (nhãn -> dự đoán): Emergency->Emergency: 15, Emergency->HighPriority: 26, Emergency->Routine: 7, HighPriority->Emergency: 2, HighPriority->HighPriority: 1, Routine->Emergency: 2, Routine->HighPriority: 28, Routine->Routine: 4
