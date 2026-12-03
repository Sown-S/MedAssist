# Tách nhóm trọng tâm chẩn đoán phân biệt ngày 30/11/2026

Tài liệu này tính riêng độ chính xác chẩn đoán phân biệt (DDx) cho **nhóm trọng tâm** và **nhóm ngoài trọng tâm** từ kết quả đánh giá chính thức ngày **30/11/2026** (không chạy lại pipeline và không sử dụng bộ chưa đóng băng `testset_trong_tam_v1`).

- **Tập dữ liệu:** `testset-v1.5-frozen` (`20` ca có nhãn DDx trong tổng số `85` ca lâm sàng; `testset_sha256 = 34a6b896db336e3c2f753a968ba8331afa3ba3550d1787d17ca142b6be279085`)
- **Phiên bản & tri thức:** server `0.2.7`, `KB-2026.12.5` (`results.json` `106837` bytes, `SHA-256 = 5cff1d975c40ef530f1d966775a7e032689630ae51b8f34e754d538027dc6e50`; đối chiếu `cases.csv` (`40` dòng DDx khớp `0` sai lệch, `SHA-256 (LF) = 98da1be797b7beba87bfe542b024ef5954099dfec14877e89a14583c4d3d96c5`))
- **Phạm vi chính thức** theo mặc định `ai.focus_scope` trong `server/app/validation/settings_validators.py` (quyết định #20, ERD v2.3). Một mã bệnh thuộc phạm vi nếu chuyên khoa của mã nằm trong `musculoskeletal` hoặc mã có tên trong danh sách sau: `cam_lanh_thong_thuong`, `cum_mua`, `hong_thanh_quan_viem_mui_hong_cap_tinh`, `viem_hong_cap_tinh`, `viem_amidan_cap_va_man_tinh`, `viem_thanh_quan_cap_tinh`, `viem_mui_xoang_cap_tinh`, `viem_mui_xoang_di_ung`, `viem_tai_giua_cap_tinh_tre_em`, `hen_phe_quan`, `phoi_tac_nghen_man_tinh`.
- **Quy ước theo ca.** Một ca thuộc nhóm trọng tâm khi **mọi mã trong `expected_top`** đều thuộc phạm vi. Ca có nhãn lẫn được tính một lần vào nhóm ngoài trọng tâm. CLIN-001 và CLIN-002 có cả `cum_mua` (trong phạm vi) và `soi` (ngoài phạm vi). Cả hai nhãn của CLIN-017 đều ngoài phạm vi.
- **Cỡ mẫu.** Nhóm trọng tâm có 9 ca, nhóm ngoài trọng tâm có 11 ca. Các chỉ số chỉ dùng để mô tả.

## Công thức tính (khớp `server/scripts/run_eval.py` và `summary.md`)

Với mỗi ca $i$ có tập nhãn kỳ vọng $E_i$ (`expected_top`) và tối đa 3 dự đoán đầu $T_i = \text{predicted\_top}[:3]$:

- $\text{Top-1}_i = 1$ nếu phần tử đầu tiên của $T_i$ nằm trong $E_i$, ngược lại $= 0$.
- $\text{Top-3}_i = 1$ nếu $E_i \cap T_i \neq \emptyset$, ngược lại $= 0$.
- Số khớp đúng ở Top-3: $\text{TP}_i = |E_i \cap T_i|$, $P_i = \frac{\text{TP}_i}{|T_i|}$, $R_i = \frac{\text{TP}_i}{|E_i|}$, $F_{1,i} = \frac{2 P_i R_i}{P_i + R_i}$ (bằng $0$ nếu $P_i + R_i = 0$).
- Các chỉ số tổng hợp của nhóm ($n$ ca) là trung bình cộng trên $n$ ca: $\text{Top-1} = \frac{1}{n}\sum \text{Top-1}_i$, $\text{Top-3} = \frac{1}{n}\sum \text{Top-3}_i$, $P_{\text{macro}} = \frac{1}{n}\sum P_i$, $R_{\text{macro}} = \frac{1}{n}\sum R_i$, $F_{1,\text{macro}} = \frac{1}{n}\sum F_{1,i}$.

Kiểm tra khớp toàn tập (`20` ca) với `summary.md` ngày 30/11: cả hai chế độ `RuleOnly` và `Full` đều cho `Top-1 = 85,0% (17/20)`, `Top-3 = 95,0% (19/20)` và `P / R / F1 (macro, top-3) = 45,0% / 85,8% / 56,8%`.

## Tổng hợp theo nhóm (`RuleOnly` và `Full`)

Trên cả `20/20` ca DDx ngày 30/11, chế độ **RuleOnly** và **Full** cho danh sách `predicted_top[:3]` trùng khớp nhau hoàn toàn từng vị trí (`CLIN-001`..`CLIN-087`), nên mọi chỉ số của hai chế độ bằng nhau.

| Chế độ | Nhóm | Số ca | Top-1 | Top-3 | P macro (Top-3) | R macro (Top-3) | F1 macro (Top-3) |
|---|---|---:|---:|---:|---:|---:|---:|
| RuleOnly | Nhóm trọng tâm | 9 | 100,0% (9/9) | 100,0% (9/9) | 48,1% | 88,9% | 60,0% |
| RuleOnly | Ngoài trọng tâm | 11 | 72,7% (8/11) | 90,9% (10/11) | 42,4% | 83,3% | 54,2% |
| RuleOnly | **Tổng cộng (tất cả DDx)** | 20 | 85,0% (17/20) | 95,0% (19/20) | 45,0% | 85,8% | 56,8% |
| Full | Nhóm trọng tâm | 9 | 100,0% (9/9) | 100,0% (9/9) | 48,1% | 88,9% | 60,0% |
| Full | Ngoài trọng tâm | 11 | 72,7% (8/11) | 90,9% (10/11) | 42,4% | 83,3% | 54,2% |
| Full | **Tổng cộng (tất cả DDx)** | 20 | 85,0% (17/20) | 95,0% (19/20) | 45,0% | 85,8% | 56,8% |

### Theo chuyên khoa (cả `RuleOnly` và `Full`)

Bảng tính trên toàn bộ ca của từng chuyên khoa. Hai ca tai mũi họng bao gồm cả CLIN-017.

| Chuyên khoa | Thư mục `knowledge/conditions/` | Số ca | Top-1 | Top-3 | P / R / F1 macro (Top-3) |
|---|---|---:|---:|---:|---:|
| Cơ xương khớp | `musculoskeletal` | 6 | 100,0% (6/6) | 100,0% (6/6) | 50,0% / 91,7% / 61,7% |
| Hô hấp | `respiratory` | 2 | 100,0% (2/2) | 100,0% (2/2) | 50,0% / 75,0% / 60,0% |
| Tai mũi họng | `ent` | 2 | 100,0% (2/2) | 100,0% (2/2) | 50,0% / 100,0% / 65,0% |

## Bảng chi tiết từng ca (`20` ca DDx, `RuleOnly` và `Full` trùng nhau ở Top-3)

| Mã ca | Nhóm | Chuyên khoa (`knowledge/conditions/`) | Nhãn kỳ vọng (`expected_top`) | Top-3 dự đoán (`RuleOnly` = `Full`) | Top-1 | Top-3 | P / R / F1 (Top-3) |
|---|---|---|---|---|---|---|---:|
| `CLIN-001` | Ngoài trọng tâm | Truyền nhiễm (`infectious`) | `cum_mua`, `soi` | `cum_mua`, `cam_lanh_thong_thuong`, `viem_hong_cap_tinh` | Đạt | Đạt | 33,3% / 50,0% / 40,0% |
| `CLIN-002` | Ngoài trọng tâm | Truyền nhiễm (`infectious`) | `soi`, `cum_mua` | `soi`, `cum_mua`, `viem_mui_xoang_di_ung` | Đạt | Đạt | 66,7% / 100,0% / 80,0% |
| `CLIN-003` | Ngoài trọng tâm | Truyền nhiễm (`infectious`) | `tay_chan_mieng` | `benh_viem_da_dang_herpes_cua_duhring_brocq`, `tay_chan_mieng`, `hong_thanh_quan_viem_mui_hong_cap_tinh` | Trượt | Đạt | 33,3% / 100,0% / 50,0% |
| `CLIN-004` | Ngoài trọng tâm | Truyền nhiễm (`infectious`) | `sot_ret` | `benh_sot_ret_khang_thuoc`, `sot_ret`, `viem_hong_cap_tinh` | Trượt | Đạt | 33,3% / 100,0% / 50,0% |
| `CLIN-005` | Trọng tâm | Hô hấp (`respiratory`) | `phoi_tac_nghen_man_tinh`, `hen_phe_quan` | `phoi_tac_nghen_man_tinh`, `hen_phe_quan`, `viem_thanh_quan_cap_tinh` | Đạt | Đạt | 66,7% / 100,0% / 80,0% |
| `CLIN-006` | Trọng tâm | Hô hấp (`respiratory`) | `hen_phe_quan`, `phoi_tac_nghen_man_tinh` | `hen_phe_quan`, `cam_lanh_thong_thuong`, `cum_mua` | Đạt | Đạt | 33,3% / 50,0% / 40,0% |
| `CLIN-008` | Trọng tâm | Cơ xương khớp (`musculoskeletal`) | `benh_viem_khop_dang_thap` | `benh_viem_khop_dang_thap`, `benh_apthose`, `herpes_sinh_duc` | Đạt | Đạt | 33,3% / 100,0% / 50,0% |
| `CLIN-009` | Trọng tâm | Cơ xương khớp (`musculoskeletal`) | `benh_lupus_ban_do_he_thong` | `benh_lupus_ban_do_he_thong`, `benh_apthose`, `benh_sot_mo` | Đạt | Đạt | 33,3% / 100,0% / 50,0% |
| `CLIN-010` | Trọng tâm | Cơ xương khớp (`musculoskeletal`) | `benh_gut` | `benh_gut`, `benh_viem_mang_hoat_dich_khop_goi_man_tinh_khong_dac_hieu`, `benh_loang_xuong` | Đạt | Đạt | 33,3% / 100,0% / 50,0% |
| `CLIN-011` | Trọng tâm | Cơ xương khớp (`musculoskeletal`) | `viem_cot_song_dinh_khop`, `benh_viem_khop_phan_ung` | `viem_cot_song_dinh_khop`, `benh_viem_khop_vay_nen`, `nhiem_chlamydia_trachomatis_sinh_duc_tiet_nieu` | Đạt | Đạt | 33,3% / 50,0% / 40,0% |
| `CLIN-013` | Trọng tâm | Cơ xương khớp (`musculoskeletal`) | `dau_than_kinh_toa`, `hoi_chung_dau_that_lung`, `benh_thoai_hoa_cot_song_that_lung` | `dau_than_kinh_toa`, `benh_thoai_hoa_cot_song_that_lung`, `hoi_chung_dau_that_lung` | Đạt | Đạt | 100,0% / 100,0% / 100,0% |
| `CLIN-014` | Trọng tâm | Cơ xương khớp (`musculoskeletal`) | `hoi_chung_co_vai_canh_tay`, `benh_thoai_hoa_cot_song_co` | `benh_thoai_hoa_cot_song_co`, `hoi_chung_co_vai_canh_tay`, `hoi_chung_dau_nhuc_so_mat` | Đạt | Đạt | 66,7% / 100,0% / 80,0% |
| `CLIN-017` | Ngoài trọng tâm | Tai mũi họng (`ent`) | `viem_tai_giua_man_tinh_co_cholesteatoma`, `viem_tai_giua_man_tinh` | `viem_tai_giua_man_tinh`, `viem_tai_giua_man_tre_em`, `viem_tai_giua_man_tinh_co_cholesteatoma` | Đạt | Đạt | 66,7% / 100,0% / 80,0% |
| `CLIN-018` | Trọng tâm | Tai mũi họng (`ent`) | `viem_mui_xoang_di_ung` | `viem_mui_xoang_di_ung`, `cam_lanh_thong_thuong`, `papilloma_u_nhu_mui_xoang` | Đạt | Đạt | 33,3% / 100,0% / 50,0% |
| `CLIN-019` | Ngoài trọng tâm | Da liễu (`dermatology`) | `benh_ghe`, `viem_da_co_dia` | `viem_am_ho_am_dao_do_nam_candida`, `benh_lichen_phang`, `benh_choc` | Trượt | Trượt | 0,0% / 0,0% / 0,0% |
| `CLIN-020` | Ngoài trọng tâm | Da liễu (`dermatology`) | `benh_zona` | `benh_zona`, `benh_lichen_phang`, `benh_thuy_dau` | Đạt | Đạt | 33,3% / 100,0% / 50,0% |
| `CLIN-021` | Ngoài trọng tâm | Mắt (`ophthalmology`) | `glocom_goc_dong_nguyen_phat`, `glocom_goc_mo_nguyen_phat` | `glocom_goc_dong_nguyen_phat`, `glocom_goc_mo_nguyen_phat`, `kho_mat_do_thieu_vitamin_a` | Đạt | Đạt | 66,7% / 100,0% / 80,0% |
| `CLIN-022` | Ngoài trọng tâm | Mắt (`ophthalmology`) | `viem_loet_giac_mac_do_vi_khuan`, `viem_loet_giac_mac_do_nam`, `viem_giac_mac_do_herpes` | `viem_loet_giac_mac_do_nam`, `viem_loet_giac_mac_do_vi_khuan`, `viem_ket_giac_mac_mua_xuan` | Đạt | Đạt | 66,7% / 66,7% / 66,7% |
| `CLIN-086` | Ngoài trọng tâm | Da liễu (`dermatology`) | `viem_am_dao_do_trung_roi` | `viem_am_dao_do_trung_roi`, `nhiem_chlamydia_trachomatis_sinh_duc_tiet_nieu`, `benh_may_day` | Đạt | Đạt | 33,3% / 100,0% / 50,0% |
| `CLIN-087` | Ngoài trọng tâm | Da liễu (`dermatology`) | `viem_am_dao_do_trung_roi` | `viem_am_dao_do_trung_roi`, `nhiem_chlamydia_trachomatis_sinh_duc_tiet_nieu`, `benh_may_day` | Đạt | Đạt | 33,3% / 100,0% / 50,0% |

## Tái lập kết quả

```bash
python tinh_trong_tam.py --write-md trong_tam.md
```
