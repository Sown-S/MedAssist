# Đối chiếu H4 Phần B: `v0.2.6` + `KB-2026.12.4` (`29/11/2026`, `41%/59% CPU/GPU`, `KV f16`, `flash_attn=1`)

## 1. Tệp bằng chứng & `SHA-256` (đọc trực tiếp từ đĩa)
- `docs/workflow/eval_2026-11-29_h4_v026_kb124/run_eval_v15/summary.md` — `1927` bytes, `43` dòng, `SHA-256 = 9d5b44d53fc35c6abfb1deaa0628a941b056bc179aa48856e2809e0c8f87a071`
- `docs/workflow/eval_2026-11-29_h4_v026_kb124/run_eval_v15/results.json` — `87693` bytes, `3151` dòng, `SHA-256 = 4fde6a65d1e955163b89b65e3dcd3740bfba732314c29ccfbc1d5f7a3aec7e75`
- `docs/workflow/eval_2026-11-29_h4_v026_kb124/run_eval_v15/cases.csv` — `11427` bytes, `171` dòng, `SHA-256 = ae14a6f5a430790bb64e1d34ee79bea9028813e7797cfa88d7573fd2d30b0c22`
- `docs/workflow/eval_2026-11-29_h4_v026_kb124/telemetry.json` — `10396` bytes, `433` dòng, `SHA-256 = ff3174debe17a866c990d8be7532ea4fe18c1f3afc21fa46d1bb425a5099977d`
- `docs/workflow/eval_2026-11-29_h4_v026_kb124/gpu_snapshot.txt` — `11964` bytes, `133` dòng, `SHA-256 = 65433bb66b4f9071b94c858ada725cd04da936ee4f63b7f4c0035868c95eb227`
- `docs/workflow/eval_2026-11-29_h4_v026_kb124/v026_guard_check.txt` — `898` bytes, `14` dòng, `SHA-256 = f16f9941bef0498268c1297beb65fef1d7efe8e54a1d74c3f6aea5fc837cca1d`
- `evaluation/results/kb_2026_12_3_eval_2026-11-26/results.json` — `106893` bytes, `3767` dòng, `SHA-256 = 9451af280d69d2104300175a7f65837d95e9a7930471e1295be5f03ade5973a8`
- `docs/workflow/eval_2026-11-27_after_s4_f16/run_eval_v15/results.json` — `106909` bytes, `3767` dòng, `SHA-256 = 08f369b32a8266ec4cb1c40ad8268d233917578d388f41155b0d23c8a411a526`

## 2. Bảng tổng hợp `85` ca lâm sàng (`RuleOnly` & `Full`)
| Chỉ số | `26/11` (`KB-2026.12.3`, `reasoning-v3`) | `27/11 f16` (`KB-2026.12.3`, `reasoning-v4`) | **`29/11 H4` (`v0.2.6`, `KB-2026.12.4`, `reasoning-v4`)** |
|---|---|---|---|
| `RuleOnly` — Red-flag Recall / FA | `100.0%` (`FA=0`) | `100.0%` (`FA=0`) | **`100.0%` (`FA=0`)** |
| `RuleOnly` — Priority / Under-triage | `100.0%` (`under=0`) | `100.0%` (`under=0`) | **`100.0%` (`under=0`)** |
| `RuleOnly` — Rules P/R/F1 (`TP`) | `100.0%/100.0%/100.0%` (`73`) | `100.0%/100.0%/100.0%` (`73`) | **`100.0%/100.0%/100.0%` (`73`)** |
| `RuleOnly` — DDx Top-1 (`20` ca) | `85.0%` (`17/20`) | `85.0%` (`17/20`) | **`85.0%` (`17/20`)** |
| `RuleOnly` — DDx Top-3 (`20` ca) | `95.0%` (`19/20`) | `95.0%` (`19/20`) | **`95.0%` (`19/20`)** |
| `RuleOnly` — DDx Macro P/R/F1 | `45.0%/85.8%/56.8%` | `45.0%/85.8%/56.8%` | **`45.0%/85.8%/56.8%`** |
| `RuleOnly` — Độ trễ 85 ca `mean/p50/p95/max` (ms) | `5.1/0.3/10.7/68.2` | `6.2/0.4/14.9/108.8` | **`5.0/0.3/13.4/40.0`** |
| `RuleOnly` — Loại trừ giới tính (`CLIN-085`) | `—` | `—` | **`—` (`leaked=None`)** |
| `Full` — Red-flag Recall / FA | `100.0%` (`FA=0`) | `100.0%` (`FA=0`) | **`100.0%` (`FA=0`)** |
| `Full` — Priority / Under-triage | `100.0%` (`under=0`) | `100.0%` (`under=0`) | **`100.0%` (`under=0`)** |
| `Full` — Rules P/R/F1 (`TP`) | `100.0%/100.0%/100.0%` (`73`) | `100.0%/100.0%/100.0%` (`73`) | **`100.0%/100.0%/100.0%` (`73`)** |
| `Full` — DDx Top-1 (`20` ca) | `90.0%` (`18/20`) | `85.0%` (`17/20`) | **`85.0%` (`17/20`)** |
| `Full` — DDx Top-3 (`20` ca) | `95.0%` (`19/20`) | `95.0%` (`19/20`) | **`95.0%` (`19/20`)** |
| `Full` — DDx Macro P/R/F1 | `45.0%/85.8%/56.8%` | `45.0%/85.8%/56.8%` | **`45.0%/85.8%/56.8%`** |
| `Full` — Độ trễ 85 ca `mean/p50/p95/max` (ms) | `9550.9/0.8/34652.2/40033.3` | `7782.0/0.8/27691.7/40132.0` | **`7421.4/0.7/27828.3/30573.3`** |
| `Full` — Loại trừ giới tính (`CLIN-085`) | `—` | `—` | **`—` (`leaked=None`)** |

## 3. Phân tích Node 3 LLM (`27/85` ca `Completed`, `48` `Skipped`, `10` `Degraded` không ứng viên)
- **`Full` phân bố `ai_status`:** `Completed = 27`, `Skipped = 48`, `Degraded = 10` (`['CLIN-068', 'CLIN-069', 'CLIN-070', 'CLIN-071', 'CLIN-072', 'CLIN-073', 'CLIN-074', 'CLIN-075', 'CLIN-076', 'CLIN-077']`).
- **Độ trễ `27` ca LLM `Full/Completed` (`min / p50 / mean / p95 / max`):**
  - `26/11` (`reasoning-v3`): `{'n': 27, 'min': 9745.7, 'p50': 29743.0, 'mean': 30060.6, 'p95': 38583.8, 'max': 40033.3}`
  - `27/11 f16` (`reasoning-v4`): `{'n': 27, 'min': 9338.2, 'p50': 23933.7, 'mean': 24490.8, 'p95': 31413.7, 'max': 40132.0}`
  - **`29/11 H4` (`reasoning-v4`, có warm-up):** `{'n': 27, 'min': 9035.9, 'p50': 22792.7, 'mean': 23356.6, 'p95': 29487.6, 'max': 30573.3}`
- **Telemetry Ollama (`node3_27`):** `calls=27`, `done_reason_stop=27`, `done_reason_length=0`
  - `eval_count`: `{'count': 27, 'min': 60, 'p50': 175, 'mean': 170.33, 'p95': 201, 'max': 203}`
  - `tokens_per_sec`: `{'count': 27, 'min': 7.43, 'p50': 9.03, 'mean': 8.96, 'p95': 9.83, 'max': 10.2}`

## 4. So sánh từng ca (`85` ca `RuleOnly` & `Full`)
- **`RuleOnly` vs `26/11` (`0/85` ca khác):**
- **`RuleOnly` vs `27/11 f16` (`0/85` ca khác):**
- **`Full` vs `26/11` (`2/85` ca khác):**
  - `CLIN-003`: `Routine [] ['tay_chan_mieng', 'benh_viem_da_dang_herpes_cua_duhring_brocq', 'hong_thanh_quan_viem_mui_hong_cap_tinh']` → **`Routine [] ['benh_viem_da_dang_herpes_cua_duhring_brocq', 'tay_chan_mieng', 'hong_thanh_quan_viem_mui_hong_cap_tinh']`**
  - `CLIN-013`: `Routine [] ['dau_than_kinh_toa', 'hoi_chung_dau_that_lung', 'benh_thoai_hoa_cot_song_that_lung']` → **`Routine [] ['dau_than_kinh_toa', 'benh_thoai_hoa_cot_song_that_lung', 'hoi_chung_dau_that_lung']`**
- **`Full` vs `27/11 f16` (`0/85` ca khác):**
