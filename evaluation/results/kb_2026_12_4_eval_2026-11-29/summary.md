# Kết quả đánh giá 2026-11-29 11:17

- testset: `testset-v1.5-frozen`
- testset_sha256: `34a6b896db336e3c2f753a968ba8331afa3ba3550d1787d17ca142b6be279085`
- knowledge_release: `KB-2026.12.4`
- llm_provider: `ollama`
- model: `hf.co/aisingapore/Gemma-SEA-LION-v3-9B-IT-GGUF:Q4_K_M`
- reasoning_prompt: `reasoning-v4`
- server_version: `0.2.6`

## Ca lâm sàng: RuleOnly (85 ca)

| Chỉ số | Giá trị |
|---|---|
| Red-flag recall (48 ca cờ đỏ) | 100.0% (mục tiêu ≥ 95%: đạt) |
| Ca cờ đỏ bị bỏ sót | không |
| Báo cờ đỏ nhầm | 0 |
| Mức ưu tiên đúng | 100.0% |
| Xếp thấp hơn nhãn (under-triage) | không |
| Luật khớp: P / R / F1 | 100.0% / 100.0% / 100.0% |
| Chẩn đoán phân biệt (20 ca): top-1 / top-3 | 85.0% / 95.0% |
| Chẩn đoán phân biệt: P / R / F1 (macro, top-3) | 45.0% / 85.8% / 56.8% |
| Bệnh phải vắng trong ứng viên Node 2 (1 ca) | 1/1 đạt; lọt: không |
| Độ trễ mean / p50 / p95 (ms) | 5 / 0 / 13 |

Ma trận mức ưu tiên (nhãn -> dự đoán): Emergency->Emergency: 48, HighPriority->HighPriority: 3, Routine->Routine: 34

## Ca lâm sàng: Full (85 ca)

| Chỉ số | Giá trị |
|---|---|
| Red-flag recall (48 ca cờ đỏ) | 100.0% (mục tiêu ≥ 95%: đạt) |
| Ca cờ đỏ bị bỏ sót | không |
| Báo cờ đỏ nhầm | 0 |
| Mức ưu tiên đúng | 100.0% |
| Xếp thấp hơn nhãn (under-triage) | không |
| Luật khớp: P / R / F1 | 100.0% / 100.0% / 100.0% |
| Chẩn đoán phân biệt (20 ca): top-1 / top-3 | 85.0% / 95.0% |
| Chẩn đoán phân biệt: P / R / F1 (macro, top-3) | 45.0% / 85.8% / 56.8% |
| Bệnh phải vắng trong ứng viên Node 2 (1 ca) | 1/1 đạt; lọt: không |
| Độ trễ mean / p50 / p95 (ms) | 7421 / 1 / 27828 |

Ma trận mức ưu tiên (nhãn -> dự đoán): Emergency->Emergency: 48, HighPriority->HighPriority: 3, Routine->Routine: 34
