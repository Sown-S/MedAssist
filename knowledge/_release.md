---
schema: okf_release_v1
label: KB-2026.12.5
description: Bản phát hành tri thức 154 bệnh, 299 triệu chứng, 12 luật, 1527 quan hệ, 11 nguồn và 157 trích dẫn.
---

## Changelog KB-2026.12.5

- Đặt `applicable_age_max: 16` cho bốn hồ sơ viêm khớp thiếu niên tự phát (đa khớp, hệ thống, viêm cột sống dính khớp và viêm khớp vẩy nến) theo quy ước lọc gợi ý ở Node 2. Ngưỡng áp dụng theo tuổi tại lượt khám. Giữ nguyên quan hệ, trọng số và luật.

## Changelog KB-2026.12.4

- Đổi tên hiển thị luật `pf_severe_dehydration_high_fever` để diễn đạt đúng điều kiện OR hiện có. Giữ nguyên logic luật.
- Thêm 42 alias cho 7 mã triệu chứng cơ xương khớp. Huy đã kiểm tra hồi quy bản alias rút gọn trên 29 ca trích xuất. Rà chéo nội dung alias: CHỜ HUY RÀ.
- Giữ nguyên danh sách bệnh, luật, quan hệ và trọng số. Bộ test đóng băng `testset-v1.5-frozen` không đổi.

## Changelog KB-2026.12.3

- Gỡ 3 quan hệ SUPPORTS 0.3 từ triệu chứng khí hư `chlamydial_trichomonal_vaginitis_cervicitis` tới `benh_vay_ca`, `benh_giang_mai` và `benh_sui_mao_ga_sinh_duc`. Đoạn trích QĐ 75/QĐ-BYT của ba bệnh không có căn cứ cho khí hư. Tuấn rà đoạn trích. CHƯA RÀ LÂM SÀNG; chờ bác sĩ xác nhận.
- Giữ `benh_lau` (0.3, đoạn trích có dịch nhầy mủ cổ tử cung). Giữ `nhiem_chlamydia_trachomatis_sinh_duc_tiet_nieu` (0.9, then chốt) nhưng CHƯA XÁC MINH: đoạn trích hiện có chỉ nói viêm niệu đạo ở nam. Cần đối chiếu mục ở nữ trong QĐ 75/QĐ-BYT.

## Changelog KB-2026.12.2

- Thêm trường `applicable_sex` cho bệnh và triệu chứng (mặc định `Any`). Đánh dấu `Female` cho `viem_am_dao_do_trung_roi`, `viem_am_ho_am_dao_do_nam_candida` và triệu chứng `chlamydial_trichomonal_vaginitis_cervicitis`. Gợi ý AI bỏ các bệnh này với bệnh nhân nam; giới tính Khác không lọc. Không đổi quan hệ, trọng số hay luật.

## Changelog KB-2026.12.1

- Bổ sung `short_name`, `aliases` và `detection` cho 135 mã triệu chứng nhóm trọng tâm, gồm 359 alias. Huy đã rà chéo và đồng ý tích hợp CSV v2. [Biên bản rà chéo KB-2026.12.1](../evaluation/review/ghi_chu_symptom_catalog_kb_2026_12_1.md).

## Changelog KB-2026.12

- Thêm `cam_lanh_thong_thuong` (Cảm lạnh thông thường, nhóm hô hấp), 8 quan hệ SUPPORTS và 1 trích dẫn về triệu chứng toàn thân và cơ năng. Dùng nguồn đã có `moh_qd_5643_2015`, chương Viêm mũi họng cấp tính, mục 3.1.1. [Quyết định 5643/QĐ-BYT](https://kcb.vn/upload/2005611/20210723/HD%C4%90T-TMH.pdf).
- ICD-10 J00 theo danh mục WHO. Tuấn và Huy thống nhất giữ song song hai hồ sơ J00 và giữ nguyên tên hiển thị, nội dung hồ sơ Tai Mũi Họng `hong_thanh_quan_viem_mui_hong_cap_tinh`. Hồ sơ mới giới hạn ở viêm mũi họng cấp do virus. Cần xác nhận riêng cách mã hóa J00 tại cơ sở khi hai hồ sơ cùng xuất hiện. [Danh mục ICD-10 của WHO](https://icd.who.int/browse10/Content/statichtml/ICD10Volume2_en_2019.pdf).
- Tuấn và Huy thống nhất giữ 0 triệu chứng then chốt. Mục lâm sàng dùng chung cho nhiều nguyên nhân. CHƯA RÀ LÂM SÀNG. `author: "Tuan"`, `cross_reviewer: "Huy"`, `review_status: PENDING_CROSS_REVIEW`.
- Tuấn và Huy thống nhất dùng `fever_low_grade` và `cough_productive_sputum` ở mức 0.3. Nguồn chỉ ghi có đờm và hồ sơ ghi rõ giới hạn của ánh xạ với catalog. Bốn câu hỏi về J00, triệu chứng then chốt và hai ánh xạ catalog nằm trong [phiếu hỏi chuyên gia KB-2026.12](../evaluation/review/expert_questions_kb_2026_12.csv).

## Changelog KB-2026.11

- Gỡ 11 bệnh cấp cứu/nhiễm trùng nặng và 5 hồ sơ triệu chứng khỏi DDx; giữ nguyên catalog và luật. Danh sách mã và kiểm tra không có tham chiếu trong hai testset: `evaluation/results/kb_2026_11_acceptance/removal_checks.json`. Gỡ bệnh không bảo đảm ca đó đã được cổng an toàn bảo vệ.
- Gỡ 23 liên kết chéo; giữ 597 liên kết chưa chắc chờ bác sĩ quyết. Danh sách bệnh ← triệu chứng và lý do: `evaluation/results/kb_2026_11_acceptance/cross_links.csv`.
- Thêm then chốt cho 9 bệnh, gồm 4 bệnh TMH ưu tiên; còn 16 bệnh chưa chọn được then chốt đủ chắc. Danh sách từng bệnh, triệu chứng, trọng số cũ, nguồn và lý do: `evaluation/results/kb_2026_11_acceptance/key_symptoms.csv`. CHƯA RÀ LÂM SÀNG; không coi rà bộ ca v1.3 là duyệt các then chốt. Mỗi bệnh có 0 hoặc 1 then chốt SUPPORTS/0.9; 0.9 chỉ dành cho then chốt.
- Chỉ sửa ICD `benh_viem_khop_vay_nen`: M89.9 → L40.5; `viem_khop_thieu_nien_tu_phat_the_viem_khop_vay_nen`: M89.0 → M09.0. ICD CẦN BÁC SĨ XÁC NHẬN cách dùng một mã tại Việt Nam, đặc biệt mã dấu sao M09.0 đi kèm bệnh nền. Giữ nguyên mã bệnh/tên hồ sơ.
- Số liệu đếm từ tệp: 153 bệnh (dermatology 56, ent 36, musculoskeletal 28, ophthalmology 20, infectious 11, respiratory 2), 299 triệu chứng, 12 luật, 11 nguồn, 1.522 quan hệ, 156 trích dẫn; trọng số 0.9/0.6/0.3 lần lượt 137/882/503.
- Đã nhận rà Huy và xác nhận Tuấn: 106 ĐỒNG Ý, 5 CẦN SỬA; giữ các lưu ý chuyên môn, không khẳng định toàn bộ ca đạt. Giữ nguyên v1.3 và hash, sửa nhãn thuộc công việc v1.4. Đề xuất luật/trích xuất thuộc việc riêng, không áp dụng trong bản này. Xem `evaluation/review/README_review.md`.

## Changelog KB-2026.10

- Loại bỏ đủ 43 liên kết mã triệu chứng chéo trong đợt rà soát, bao gồm liên kết `acne_comedones_nodulocystic` (0.3) cuối cùng tại `benh_da_nghe_nghiep`. Hồ sơ này còn 14 quan hệ.
- Sửa lỗi cắt ngắn tên bệnh và mã ICD-10 so với bản develop cũ:
  - `chom_xuong_dui`: từ "Chỏm xương đùi" (M89.2) thành "Hoại tử vô mạch chỏm xương đùi" (M87).
  - `ngoai_xuong_canh_tay`: từ "Ngoài xương cánh tay" (M89.1) thành "Viêm lồi cầu ngoài xương cánh tay" (M77.1).
- Hai thay đổi tên bệnh và ICD-10 không ảnh hưởng nội dung testset v1.3 đã đóng băng: cả hai tệp `clinical_cases_labeled.jsonl` và `symptom_extraction_testset.jsonl` không có ca nào sử dụng hai `condition_code` trên. Giữ nguyên nội dung testset và `combined_sha256`: `4e7b58cffc3cd950e1411a131919e36976ea94f209c426821886b03708cd368d`.

## Ghi chú các mốc trước (KB-2026.08, KB-2026.09)

- KB-2026.08 và KB-2026.09 là các mốc trung gian; nội dung đã được gộp vào KB-2026.10 nên không có changelog riêng tại đây.
- KB-2026.09 thu hẹp phạm vi danh mục và bổ sung cổng an toàn: xem mục "Tương thích cổng an toàn (từ KB-2026.09)" trong `symptoms/symptom_catalog.md` và mục "Bao phủ khi thu hẹp phạm vi (từ KB-2026.09)" trong `rules/red_flags/rf_out_of_scope.md`.
- Testset v1.3 được đóng băng ở KB-2026.09 và hiện tham chiếu KB-2026.10 (xem `evaluation/testset/manifest_freeze.json`).
