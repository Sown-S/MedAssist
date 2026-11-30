# Đánh giá sau lọc tuổi ngày 30/11/2026

Hai lượt trên bộ đóng băng có cùng tỷ lệ đúng top-1 và top-3. Sau lọc tuổi, cả RuleOnly và Full đều bỏ mã viêm khớp thiếu niên thể viêm cột sống dính khớp khỏi vị trí thứ hai của CLIN-008 (49 tuổi) và CLIN-011 (27 tuổi). Ở cả hai chế độ, đây là hai ca duy nhất có danh sách top-3 thay đổi. Bệnh đứng đầu của mỗi ca giữ nguyên.

## Bộ đóng băng v1.5

| Chỉ số | Trước lọc tuổi, 28–29/11 | Sau lọc tuổi, 30/11 |
|---|---:|---:|
| Cờ đỏ, mỗi chế độ | 48/48, báo nhầm 0 | 48/48, báo nhầm 0 |
| Ưu tiên đúng, mỗi chế độ | 85/85 | 85/85 |
| Luật đúng, TP / FP / FN | 73 / 0 / 0 | 73 / 0 / 0 |
| Loại trừ giới tính, CLIN-085 | 1/1 | 1/1 |
| DDx top-1 / top-3, mỗi chế độ | 17/20 / 19/20 | 17/20 / 19/20 |
| Full, Completed / Skipped / Degraded | 27 / 48 / 10 | 27 / 48 / 10 |
| Full, mean / p50 / p95 (ms, 85 ca) | 7.421,4 / 0,7 / 27.828,3 | 7.350,4 / 0,6 / 26.876,0 |
| Node 3, lượt stop / tốc độ trung bình | 27/27 / 8,96 tok/s | 27/27 / 8,87 tok/s |
| Trích xuất hoàn tất / khớp hoàn toàn | 29/29 / 4/29 | 29/29 / 4/29 |
| Trích xuất TP / FP / FN (mã và trạng thái) | 71 / 36 / 26 | 71 / 36 / 26 |
| Trích xuất P / R / F1 | 66,4% / 73,2% / 69,6% | 66,4% / 73,2% / 69,6% |
| Trích xuất p95 / tốc độ trung bình | 10,52 s / 10,82 tok/s | 11,21 s / 10,22 tok/s |

So khớp theo ID cho kết quả 29/29 ca trích xuất có cùng tập mã và trạng thái dự đoán. Các ngưỡng cờ đỏ, DDx top-3, trích xuất p95 dưới 30 s và Node 3 trên 8,7 tok/s đều đạt. P95 Full giảm 0,95 s và p95 trích xuất tăng 0,69 s giữa hai lượt. Mỗi bản chỉ có một lượt đo.

Trước lọc tuổi dùng server 0.2.6, Alembic 0012, KB-2026.12.4. Lượt sau bắt đầu lúc 16:40 ngày 30/11 với server 0.2.7, Alembic 0013, KB-2026.12.5 Active, epoch 22051. Bốn mã JIA có tuổi tối đa 16 (loại từ đủ 16 tuổi). Cùng hash testset 34a6b896db336e3c2f753a968ba8331afa3ba3550d1787d17ca142b6be279085, Gemma-SEA-LION-v3-9B-IT-GGUF Q4_K_M, reasoning-v4, phrases K=4, flash attention bật, KV f16, context 4096, 41% CPU / 59% GPU và 3 lượt làm nóng. [Mốc trước](../kb_2026_12_4_eval_2026-11-29/so_sanh.md) · [Kết quả sau](results.json) · [Kiểm tra bản Active](v027_guard_check.txt) · [GPU](gpu_snapshot.txt) · [Telemetry](telemetry.json)

## Bộ thăm dò cơ xương khớp

| Chỉ số | Trước lọc tuổi | Sau lọc tuổi |
|---|---|---|
| 36 ca lời kể | 36/36 hoàn tất | 36/36 hoàn tất |
| Trích xuất mã PRESENT | TP 59, FP 42, FN 12. P 58,42%, R 83,10%, F1 68,60% | TP 59, FP 40, FN 12. P 59,60%, R 83,10%, F1 69,41% |
| 8 ca từng có JIA trong top-4 Node 2, nhánh chọn thẻ đúng | 8/8 có mã JIA | 0/8 còn mã JIA |
| F16_MSK34, 52 tuổi | JIA đứng đầu theo Huy | 0 mã JIA trong top-4 Node 2 và top-3 cuối |
| 16 ca Full thăm dò | 16 Completed theo Huy | 15 Completed, 1 Degraded |

Sau lọc tuổi, cả 30/30 ca từ đủ 16 tuổi trong bộ 36 đều không có JIA trong top-4 Node 2 ở cả hai nhánh chọn thẻ. Bộ này không có ca đúng 16 tuổi. F05_MSK07 (46 tuổi) chỉ còn viêm khớp dạng thấp. Ở ca 7 tuổi, thể hệ thống còn ở top-3 cuối. Ca 11 tuổi giữ thể đa khớp ở vị trí thứ tư của Node 2. Ca 10 tuổi giữ thể vẩy nến ở vị trí đầu Node 2 khi chấp nhận các thẻ trích xuất.

F13_MSK23 (28 tuổi) có lỗi INVALID_SCHEMA, pipeline dùng thứ hạng Node 2. Cần ghi nhận riêng trường hợp này khi dùng kết quả 16 ca để trình bày. [Log 36 ca](msk_36/step1_results.json) · [Log 16 ca Full](msk_36/step2_full_results.json)

**Mốc chính thức ngày 28/11** là KB-2026.12.4, epoch 22039. Tệp gốc có 175.763 byte, SHA-256 `efb7dd3781b9440bd797decc9cf4ef501923a89370b1190082834f1a1716d42d`. Hai lượt có cùng 36 ID, lời kể và danh sách mã kỳ vọng. Với mỗi ca, lấy tập mã dự đoán có trạng thái PRESENT so với tập expected_present, rồi cộng TP, FP, FN trên 36 ca. FP giảm 42 → 40, TP và FN giữ ở 59 và 12. F1 tăng 0,81 điểm phần trăm. Đây là chênh lệch giữa hai lượt trích xuất. Bộ lọc tuổi tác động ở bước xếp ứng viên Node 2. [Tệp gốc ngày 28/11](msk_36/step1_before_2026-11-28.json) · [Tệp gốc ngày 30/11](msk_36/step1_results.json)

| Ca | Mã PRESENT chỉ có ngày 28/11 | Mã PRESENT chỉ có ngày 30/11 |
|---|---|---|
| MSK-01 | acute_podagra_tophi | joint_swelling_warmth_redness_effusion |
| MSK-04 | — | lateral_epicondylitis_tennis_elbow |
| MSK-05 | mechanical_spinal_pain_stiffness | — |
| MSK-27 | acute_podagra_tophi, psoriasis_auspitz_brocq_koebner | — |

32 ca còn lại giữ nguyên tập dự đoán PRESENT. Cách chấm cũ đếm mọi khóa trong predicted nên cộng thêm ba FP ở mỗi lượt: MSK-20 oral_mucosal_ulcers (UNKNOWN), MSK-35 mastoid_retroauricular_swelling (UNKNOWN), MSK-36 sym_cauda_equina (ABSENT). Cách đó cho F1 67,43% và 68,21% trên chính hai tệp này.

Tám tệp bằng chứng nhận được có SHA-256 khớp bảng của Huy. Ba log import trong bảng chỉ có hash do Huy cung cấp. Trạng thái Active được kiểm tra bằng guard của máy admin.
