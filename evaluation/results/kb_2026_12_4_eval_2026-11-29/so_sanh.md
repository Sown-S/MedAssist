# Đối chiếu kết quả đánh giá trước thay đổi giới hạn tuổi

Số chính thức trước lọc tuổi gồm hai lượt đã chạy trên máy admin. Lượt trích xuất bắt đầu lúc 18:55 ngày 28/11, lượt lâm sàng lúc 11:17 ngày 29/11. Cột cuối ghi ngày đo thực tế. Các chỉ số lâm sàng trong bảng dùng chế độ Full.

| Chỉ số | 15/11 | 26/11 | 28–29/11 (trước lọc tuổi) |
|---|---:|---:|---:|
| Red-flag recall | 48/48 | 48/48 | 48/48 |
| Cờ đỏ bỏ sót / báo nhầm | 0 / 0 | 0 / 0 | 0 / 0 |
| Mức ưu tiên đúng | 82/82 | 85/85 | 85/85 |
| DDx top-1 | 16/18 (88,9%) | 18/20 (90,0%) | 17/20 (85,0%) |
| DDx top-3 | 17/18 (94,4%) | 19/20 (95,0%) | 19/20 (95,0%) |
| Full mean / p50 / p95, ms | 9.186,7 / 1,8 / 36.845,5 | 9.550,9 / 0,8 / 34.652,2 | 7.421,4 / 0,7 / 27.828,3 |
| Trích xuất P / R / F1, mã và trạng thái | 59,4% / 57,6% / 58,5% | 65,1% / 71,1% / 68,0% | 66,4% / 73,2% / 69,6% |
| Khớp hoàn toàn | 1/29 | 4/29 | 4/29 |
| Hoàn tất trích xuất | 26/29 | 29/29 | 29/29 |
| p95 trích xuất, ms | 10.906,1 | 11.991,1 | 10.522,6 |

## Cấu hình và cách đọc

Ngày 15/11 dùng server 0.2.5, KB-2026.11, testset v1.3 và reasoning-v3. Bảng lấy lượt rule_llm cả cho trích xuất. Ngày 26/11 dùng server 0.2.6, KB-2026.12.3, testset v1.5 và reasoning-v3. Hai mốc v1.5 có cùng hash bộ test. Mẫu DDx tăng từ 18 lên 20 ca giữa v1.3 và v1.5. Độ trễ Full tính trên toàn bộ ca, gồm cả ca bỏ qua LLM.

Máy admin dùng server 0.2.6, Alembic 0012, KB-2026.12.4 Active (epoch 22039), reasoning-v4. Hash testset-v1.5-frozen là 34a6b896db336e3c2f753a968ba8331afa3ba3550d1787d17ca142b6be279085. Ba mốc cùng dùng Ollama và model hf.co/aisingapore/Gemma-SEA-LION-v3-9B-IT-GGUF:Q4_K_M, trích xuất phrases, K=4, prompt extraction-phrases-compact-v3 và extraction-phrases-v2. RC dùng flash attention bật, KV f16, context 4096, 23/43 lớp trên GPU, có làm nóng trước đo. Summary và results của hai mốc cũ không xác nhận đầy đủ các cờ GPU tương ứng.

## Nghiệm thu theo ngưỡng ban đầu

| Tiêu chí | Kết quả thực đo | Đánh giá |
|---|---|---|
| Hoàn tất 29/29 và p95 dưới 30 s | 29/29, p95 10,52 s, 0 ca vượt 30 s | Đạt |
| Full top-3 ≥ mốc 15/11 | 19/20 (95,0%) so với 17/18 (94,4%) | Đạt theo tỷ lệ, khác mẫu số |
| JSON đầu ra Node 3 hợp lệ | 27/27 lượt có gọi Node 3 hoàn tất qua bước kiểm schema của Node 4. Telemetry ghi 27 lượt stop. | Đạt theo trạng thái pipeline |
| Cờ đỏ cả hai chế độ | Mỗi chế độ bắt 48/48, bỏ sót 0, báo nhầm 0 | Đạt |
| Tốc độ Node 3 > 8,7 tok/s | Trung bình 8,96 tok/s trên 27 lượt, p50 9,03 | Đạt |
| Cấu hình máy admin | 41% CPU / 59% GPU, 23/43 lớp trên GPU | Sơn xác nhận cấu hình chính thức trong PR #230. Nhóm bỏ yêu cầu 100% GPU từ 27/11 vì trọng số model vượt VRAM 6 GB. |

RuleOnly và Full đều xếp đúng ưu tiên 85/85 và đạt DDx top-1 17/20, top-3 19/20. Lượt Full gồm 27 Completed, 48 Skipped do cờ đỏ và 10 Degraded do thiếu ứng viên. p95 của riêng 27 ca gọi LLM là 29,49 s. So với 26/11, Full giảm một ca đúng top-1, còn top-3 giữ 19/20. Các lượt khác cấu hình và prompt, nên chưa thể quy chênh lệch độ trễ cho riêng một thay đổi.

## Đối chiếu cấu hình GPU

| Cấu hình hoặc lượt đo | Node 3 (tok/s) | Trích xuất (tok/s) | Căn cứ |
|---|---:|---:|---|
| Mốc 26/11 trước khi #219 bật flash attention mặc định | Chưa có số đo trong tệp mốc | Chưa có số đo trong tệp mốc | Dùng reasoning-v3. Tệp mốc không ghi giá trị cờ GPU thực tế. |
| Thử KV q8_0 ngày 27/11 | 8,34 | 10,03 | Benchmark S4 trong PR #223 |
| Thử KV f16 ngày 27/11 | 8,97 | 10,32 | Benchmark S4 trong PR #223 |
| RC trước lọc tuổi, flash attention bật, KV f16, context 4096, làm nóng 3 lượt | 8,96 | 10,82 | Telemetry Node 3 ngày 29/11 và báo cáo trích xuất của Huy ngày 28/11 |

Ba cấu hình đối chiếu là mốc trước S4, KV q8_0 và KV f16. Dòng RC ghi lần đo chính thức trên cấu hình f16. Tốc độ trong bảng thuộc các lượt đo khác nhau.

## Tệp đối chiếu

- Mốc 15/11 dùng [summary](../kb_2026_11_eval_2026-11-15/rule_llm/summary.md) và [results](../kb_2026_11_eval_2026-11-15/rule_llm/results.json).
- Mốc 26/11 dùng [summary](../kb_2026_12_3_eval_2026-11-26/summary.md) và [results](../kb_2026_12_3_eval_2026-11-26/results.json).
- Lượt trích xuất 28/11 có [JSON gốc](extraction_results.json). Lượt lâm sàng 29/11 có [summary](summary.md), [results](results.json), [cases](cases.csv), [telemetry](telemetry.json), [ảnh chụp cấu hình dạng văn bản](gpu_snapshot.txt) và [kiểm tra phiên bản](v026_guard_check.txt). Huy cung cấp thêm [đối chiếu từng ca](diff_vs_baselines.md).
