# Đối chiếu sau lọc tuổi (`v0.2.7` + `Alembic 0013` + `KB-2026.12.5`) với mốc trước lọc tuổi (`#230/#234`, `v0.2.6` + `KB-2026.12.4`)

Ngày chạy: `30/11/2026 16:40` (Asia/Saigon) trên máy admin (`RTX 3050 6GB Laptop GPU`, `41%/59% CPU/GPU`, `23/43` lớp trên GPU, `OLLAMA_FLASH_ATTENTION=1`, `OLLAMA_KV_CACHE_TYPE=f16`, `OLLAMA_CONTEXT_LENGTH=4096`, làm nóng `3` lượt trước đo).

## 1. Xác nhận cứng cấu hình & tri thức trước khi đo
- **Server / Worker version:** `0.2.7` (`API /health`: `healthy`, `database.ok=true`, `ai.ok=true`; git `HEAD = b179de8`).
- **Alembic DB migration:** `0013` (`applicable_age_min`, `applicable_age_max` cho bảng `condition`).
- **Tri thức Active:** `KB-2026.12.5` (`epoch = 22051`, `299` triệu chứng, `401` aliases, `154` bệnh, `1.527` quan hệ `Active`, `157` trích dẫn, `12` luật).
- **Đúng `4` thể viêm khớp thiếu niên có `applicable_age_max = 16` (`applicable_age_min = NULL`):**
  1. `benh_viem_khop_thieu_nien_tu_phat_the_da_khop_co_yeu_to_dang`
  2. `benh_viem_khop_thieu_nien_tu_phat_the_he_thong`
  3. `benh_viem_khop_thieu_nien_tu_phat_the_viem_cot_song_dinh`
  4. `viem_khop_thieu_nien_tu_phat_the_viem_khop_vay_nen`
- **Model & Prompt giữ nguyên như `#230/#234`:** `hf.co/aisingapore/Gemma-SEA-LION-v3-9B-IT-GGUF:Q4_K_M`, `reasoning-v4`, `phrases`, `candidates_per_phrase = 4`, `extraction-phrases-compact-v3, extraction-phrases-v2`.

## 2. Kết quả `testset-v1.5-frozen` (`85` ca lâm sàng + `29` ca trích xuất)

| Chỉ số | Trước lọc tuổi (`#230/#234`, `v0.2.6` + `.12.4`) | Sau lọc tuổi (`30/11`, `v0.2.7` + `0013` + `.12.5`) | Chênh lệch / Ghi chú |
|---|---:|---:|---|
| **`RuleOnly` (`85` ca) — Cờ đỏ recall / FA** | `48/48 (100,0%, FA=0)` | `48/48 (100,0%, FA=0)` | Không đổi |
| **`RuleOnly` (`85` ca) — Priority / Under-triage** | `85/85 (100,0%, under=0)` | `85/85 (100,0%, under=0)` | Không đổi |
| **`RuleOnly` (`85` ca) — Rules P/R/F1 (`TP`)** | `100,0%` (`73`) | `100,0%` (`73`) | Không đổi |
| **`RuleOnly` (`85` ca) — DDx Top-1 / Top-3 (`20` ca)** | `17/20 (85,0%)` / `19/20 (95,0%)` | `17/20 (85,0%)` / `19/20 (95,0%)` | Không đổi |
| **`RuleOnly` (`85` ca) — Macro P/R/F1 (`20` ca)** | `45,0% / 85,8% / 56,8%` | `45,0% / 85,8% / 56,8%` | Không đổi |
| **`RuleOnly` (`85` ca) — Loại trừ giới tính (`CLIN-085`)** | `1/1 (leaked=không)` | `1/1 (leaked=không)` | Không đổi |
| **`RuleOnly` (`85` ca) — Độ trễ `mean/p50/p95/max` (ms)** | `5,0 / 0,3 / 13,4 / 40,0` | `5,2 / 0,3 / 12,5 / 48,4` | Tương đương |
| **`Full` (`85` ca) — Cờ đỏ recall / FA** | `48/48 (100,0%, FA=0)` | `48/48 (100,0%, FA=0)` | Không đổi |
| **`Full` (`85` ca) — Priority / Under-triage** | `85/85 (100,0%, under=0)` | `85/85 (100,0%, under=0)` | Không đổi |
| **`Full` (`85` ca) — Rules P/R/F1 (`TP`)** | `100,0%` (`73`) | `100,0%` (`73`) | Không đổi |
| **`Full` (`85` ca) — DDx Top-1 / Top-3 (`20` ca)** | `17/20 (85,0%)` / `19/20 (95,0%)` | `17/20 (85,0%)` / `19/20 (95,0%)` | Không đổi |
| **`Full` (`85` ca) — Macro P/R/F1 (`20` ca)** | `45,0% / 85,8% / 56,8%` | `45,0% / 85,8% / 56,8%` | Không đổi |
| **`Full` (`85` ca) — Loại trừ giới tính (`CLIN-085`)** | `1/1 (leaked=không)` | `1/1 (leaked=không)` | Không đổi |
| **`Full` (`85` ca) — Phân bố `ai_status`** | `27 Completed / 48 Skipped / 10 Degraded` | `27 Completed / 48 Skipped / 10 Degraded` | Không đổi |
| **`Full` (`85` ca) — Độ trễ `mean/p50/p95/max` (ms)** | `7.421,4 / 0,7 / 27.828,3 / 30.573,3` | `7.350,4 / 0,6 / 26.876,0 / 30.771,6` | `p95` giảm `952,3 ms` |
| **Node 3 LLM (`27` ca) — `done=stop` / `tok/s` mean (`p50`)** | `27/27` / `8,96` (`9,03`) | `27/27` / `8,87` (`8,86`) | Vẫn `> 8,7 tok/s` |
| **Node 3 LLM (`27` ca) — `eval_count` min/p50/mean/p95/max** | `60 / 175 / 170,33 / 201 / 203` | `60 / 173 / 167,63 / 195 / 201` | — |
| **Node 3 LLM (`27` ca) — `total_ms` mean / p95 / max** | `23.293,4 / 29.436,0 / 30.534,0` | `23.070,5 / 27.945,2 / 30.729,9` | — |
| **Trích xuất (`29` ca) — Hoàn tất / Exact** | `29/29` / `4/29` | `29/29` / `4/29` | **`0/29` ca đổi dự đoán** |
| **Trích xuất (`29` ca) — `TP / FP / FN` & `P / R / F1`** | `71 / 36 / 26` (`66,4% / 73,2% / 69,6%`) | `71 / 36 / 26` (`66,4% / 73,2% / 69,6%`) | Trùng khớp 100% |
| **Trích xuất (`29` ca) — Độ trễ `mean/p50/p95/max` (ms)** | `7.627,7 / 7.549,3 / 10.522,6 / 10.991,8` | `8.051,0 / 7.957,6 / 11.208,9 / 11.620,0` | `29/29 stop`, `10,22 tok/s` mean |

**`2/85` ca `testset-v1.5-frozen` chịu tác động trực tiếp của lọc tuổi (đồng nhất cả `RuleOnly` lẫn `Full`):**
- **`CLIN-008`** (`49 tuổi`, nhãn `['benh_viem_khop_dang_thap']`):
  - Trước (`#230/#234`): `['benh_viem_khop_dang_thap', 'benh_viem_khop_thieu_nien_tu_phat_the_viem_cot_song_dinh', 'benh_apthose']`
  - Sau (`0.2.7 + .12.5`): `['benh_viem_khop_dang_thap', 'benh_apthose', 'herpes_sinh_duc']` (loại sạch JIA khỏi người lớn `49` tuổi).
- **`CLIN-011`** (`27 tuổi`, nhãn `['viem_cot_song_dinh_khop', 'benh_viem_khop_phan_ung']`):
  - Trước (`#230/#234`): `['viem_cot_song_dinh_khop', 'benh_viem_khop_thieu_nien_tu_phat_the_viem_cot_song_dinh', 'benh_viem_khop_vay_nen']`
  - Sau (`0.2.7 + .12.5`): `['viem_cot_song_dinh_khop', 'benh_viem_khop_vay_nen', 'nhiem_chlamydia_trachomatis_sinh_duc_tiet_nieu']` (loại sạch JIA khỏi người lớn `27` tuổi).

## 3. Kết quả bộ thăm dò Cơ xương khớp (`36` ca lời kể + `16` ca `Full`)

- **Trích xuất `36` ca lời kể:** **`36/36` hoàn tất**, `TP/FP/FN = 59 / 40 / 12` → **`P / R / F1 = 59,60% / 83,10% / 69,41%`** (so với `28/11` `59 / 42 / 12`, `58,42% / 83,10% / 68,60%`; khác nhẹ ở `4/36` ca `MSK-01`, `MSK-04`, `MSK-05`, `MSK-27`; `3` ca Gút/bẫy vẫn giữ nguyên hiện tượng kéo nhầm cờ đỏ như trước: `MSK-01`, `MSK-31` có `fever_high` trong false_rf list vì kỳ vọng chỉ ghi red-flag, `MSK-35`).
- **Tác động lọc tuổi JIA (`applicable_age_max = 16`) ở Node 2 (nhánh triệu chứng sạch `clean_outcome`) — loại sạch JIA trên toàn bộ `8/8` ca người lớn (`age >= 28`) từng lọt trước đây:**
  - `MSK-02` (`68t`): gỡ `...the_he_thong` (còn 3 ứng viên, rank #1).
  - `MSK-07` (`46t`): gỡ **cả `3` thể JIA** (`...da_khop`, `...he_thong`, `...viem_cot_song_dinh`), còn đúng `['benh_viem_khop_dang_thap']`.
  - `MSK-12` (`44t`): gỡ `...viem_khop_vay_nen` (còn 3 ứng viên, rank #1).
  - `MSK-23` (`28t`): gỡ **cả `2` thể JIA** (`...viem_cot_song_dinh`, `...vay_nen`), giữ `viem_cot_song_dinh_khop` #1.
  - `MSK-32` (`65t`), `MSK-33` (`55t`), `MSK-34` (`52t`), `MSK-35` (`44t`): đều gỡ sạch thể JIA ra khỏi Top-4 Node 2.
- **Tác động lọc tuổi ở `16` ca `Full` pipeline (`step2_full_results.json`):**
  - `F05_MSK07_vkdt_raw` (`46t`): từ `['benh_viem_khop_dang_thap', '...the_viem_cot_song_dinh', '...the_da_khop']` → sạch JIA, chỉ còn `['benh_viem_khop_dang_thap']` (rank #1).
  - `F13_MSK23_vcsdk_clean` (`28t`): từ `['viem_cot_song_dinh_khop', '...the_viem_cot_song_dinh', '...vay_nen']` → sạch JIA, còn `['viem_cot_song_dinh_khop', 'benh_viem_khop_phan_ung', 'hoi_chung_dau_that_lung']` (rank #1; lưu ý ca này `ai_status = Degraded` với `INVALID_SCHEMA` nên Node 4 fallback về đúng thứ hạng Node 2).
  - `F15_MSK33_trap_frozen_shoulder_raw` (`55t`): từ `['benh_viem_khop_phan_ung', '...the_he_thong']` → chỉ còn `['benh_viem_khop_phan_ung']`.
  - **`F16_MSK34_trap_adult52_pediatric_raw` (`52t`, ca bẫy rò rỉ bệnh nhi khoa):** trước lọc tuổi bị **`...the_viem_khop_thieu_nien_tu_phat_the_viem_cot_song_dinh` đứng Top-1** và `viem_khop_thieu_nien_tu_phat_the_viem_khop_vay_nen` đứng Top-4 Node 2 → sau lọc tuổi: **loại sạch hoàn toàn khỏi cả Node 2 lẫn `Full Top-3`** (`['benh_viem_khop_vay_nen', 'benh_gut', 'benh_viem_mang_hoat_dich_khop_goi_man_tinh_khong_dac_hieu']`).
  - **Các ca nhi khoa thật (`age < 16`) không bị lọc nhầm:** `F07_MSK09` (`11t`) giữ `...the_da_khop` trong Node 2 (#4); `F08_MSK10` (`7t`) giữ `...the_he_thong` trong Node 2 và `Full Top-3` (#2); `MSK-27` (`10t`, raw) giữ `viem_khop_thieu_nien_tu_phat_the_viem_khop_vay_nen` tại Top-1 Node 2.

## 4. Tệp kết quả gốc & `SHA-256` (máy admin)
- [v027_guard_check.txt](v027_guard_check.txt) — `1.167` B, `20` dòng, `SHA-256 = 3dbcd1df171dfe2b462cb45cdad0030a2d18cf71d5280f6b092db3f0ba731077`
- [gpu_snapshot.txt](gpu_snapshot.txt) — `5.934` B, `80` dòng, `SHA-256 = eb7ece2373dd5b06e72efa378f6a95bbcab451f810f479acf60b5a569b081cf4`
- `import_dry_run.txt` (Huy liệt kê, chưa đính kèm) — `423` B, `8` dòng, `SHA-256 = 691cdcac52e0126ab7d2cbf7233c99aaa9e6e407d714e376b0d67175c8a7ebcb`
- `import_apply.txt` (Huy liệt kê, chưa đính kèm) — `448` B, `8` dòng, `SHA-256 = c306e030eb02ae60cafeadd9081c8dda51a991105dedfd744682104a0a61e293`
- `import_verify.txt` (Huy liệt kê, chưa đính kèm) — `474` B, `8` dòng, `SHA-256 = d8c787f735a0c286b18133605f61d6eae474ab198fb66c713a2d1e6c0b34fd1f`
- [summary.md](summary.md) — `2.793` B, `64` dòng, `SHA-256 = c30498b894e0e994fe834488b38b27b6093b86c695db495dda3347f8003a1366`
- [results.json](results.json) — `106.837` B, `3.768` dòng, `SHA-256 = 5cff1d975c40ef530f1d966775a7e032689630ae51b8f34e754d538027dc6e50`
- [cases.csv](cases.csv) — `11.325` B, `171` dòng, `SHA-256 = 7151817f41b5bacdbfbc481eaeec6aa0a7e8ec5c2bfc57128d46ac900097f45c`
- [telemetry.json](telemetry.json) — `20.853` B, `856` dòng, `SHA-256 = 9c93bc20b3eacc563597e6a0d0ecbcf0c6c892758efb06a58e6c17d165e92afd`
- [msk_36/step1_results.json](msk_36/step1_results.json) — `179.819` B, `6.409` dòng, `SHA-256 = a30ea8c5dac985760259e45de0d45ed38361f07294c58014e19bff83eba5a36d`
- [msk_36/step2_full_results.json](msk_36/step2_full_results.json) — `23.743` B, `803` dòng, `SHA-256 = 49d38a0859b6eba004d6c74bff56d96be2dc3206d8116df165b7e08c89ee1b86`
