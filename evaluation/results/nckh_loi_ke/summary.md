# Kết quả đánh giá 2026-12-24 23:28

- testset: `testset-v1.5-frozen`
- testset_sha256: `34a6b896db336e3c2f753a968ba8331afa3ba3550d1787d17ca142b6be279085`
- knowledge_release: `KB-2026.12.5`
- llm_provider: `ollama`
- model: `hf.co/aisingapore/Gemma-SEA-LION-v3-9B-IT-GGUF:Q4_K_M`
- reasoning_prompt: `reasoning-v4`
- server_version: `0.2.8`
- extraction_model: `hf.co/aisingapore/Gemma-SEA-LION-v3-9B-IT-GGUF:Q4_K_M`
- extraction_strategy: `phrases`
- candidates_per_phrase: `4`
- extraction_prompt: `extraction-phrases-compact-v3, extraction-phrases-v2`
- interleave: `False`
- extraction_cases: `e2e_narratives.jsonl`

## Trích xuất triệu chứng (60 ca)

Độ trễ đo trực tiếp từng ca, không có thời gian chờ hàng đợi (queue wait = 0); không phải số đo đầu-cuối.

| Chỉ số | Giá trị |
|---|---|
| Mã + trạng thái: P / R / F1 | 37.1% / 69.3% / 48.3% |
| Chỉ mã: P / R / F1 | 37.1% / 69.3% / 48.3% |
| Ca khớp hoàn toàn | 10/60 |
| Hoàn tất kỹ thuật | 60/60 |
| Thất bại (mã lý do) | không |
| Rỗng chưa phân loại (legacy) | không |
| Ca trả rỗng dù có triệu chứng | không |
| Ca vượt 30 s | không |
| Độ trễ p50 / p95 / max (ms) | 8335 / 18566 / 26620 |
