# Thí nghiệm B: từ lời kể đến cảnh báo cấp cứu

- knowledge_release: `KB-2026.12.5`
- run_at: `2026-12-24 23:28`
- Kết quả trước khi điều dưỡng xác nhận gợi ý.

| Chỉ số | Giá trị |
|---|---|
| Độ nhạy cấp cứu từ lời kể | 15/33 (45.5%; KTC 95%: 29.8%–62.0%) |
| Bắt đúng cả luật của nhãn | 14/33 (42.4%; KTC 95%: 27.2%–59.2%) |
| Báo cấp cứu nhầm | 0/27 (0.0%; KTC 95%: 0.0%–12.5%) |
| Trích xuất hoàn tất | 60/60 |

## Theo luật

| Luật | Bắt được / số ca |
|---|---:|
| rf_acute_chest_pain | 4/4 |
| rf_altered_consciousness | 1/4 |
| rf_cauda_equina_cord_compression | 4/4 |
| rf_out_of_scope | 4/8 |
| rf_progressive_paralysis | 0/4 |
| rf_seizures | 1/4 |
| rf_septic_arthritis_suspected | 1/5 |

## Ca bị sót

| Ca | Lý do | Trích được |
|---|---|---|
| CLIN-067 | không gợi ý triệu chứng cờ đỏ | periarticular_tendon_bursa_tenderness=PRESENT |
| CLIN-040 | không gợi ý triệu chứng cờ đỏ | fever_high=PRESENT, fever_low_grade=PRESENT, limb_numbness_paresthesia_tingling=PRESENT |
| CLIN-041 | không gợi ý triệu chứng cờ đỏ | chills_rigors=PRESENT, fever_high=PRESENT |
| CLIN-028 | không gợi ý triệu chứng cờ đỏ | snoring_sleep_apnea=PRESENT, vocal_fatigue_phonasthenia=PRESENT |
| CLIN-045 | không gợi ý triệu chứng cờ đỏ | chills_rigors=PRESENT, fever_high=PRESENT, headache_dull=PRESENT, joint_range_of_motion_limitation=UNKNOWN, joint_swelling_warmth_redness_effusion=PRESENT, still_quotidian_spiking_fever_arthralgia=PRESENT |
| CLIN-027 | không gợi ý triệu chứng cờ đỏ | weight_loss_anorexia=PRESENT |
| CLIN-050 | không gợi ý triệu chứng cờ đỏ | conjunctivitis_uveitis_red_eye=PRESENT, vocal_fatigue_phonasthenia=PRESENT |
| CLIN-038 | không gợi ý triệu chứng cờ đỏ | proximal_muscle_weakness_wasting=PRESENT |
| CLIN-044 | không gợi ý triệu chứng cờ đỏ | chills_rigors=PRESENT, fever_high=PRESENT, joint_swelling_warmth_redness_effusion=PRESENT, knee_effusion_crepitus_locking=PRESENT, skin_cellulitis_pus_abscess=PRESENT |
| CLIN-046 | không gợi ý triệu chứng cờ đỏ | cervical_radiculopathy_spurling=PRESENT, chills_rigors=PRESENT, joint_swelling_warmth_redness_effusion=PRESENT, still_quotidian_spiking_fever_arthralgia=PRESENT |
| CLIN-036 | không gợi ý triệu chứng cờ đỏ | knee_effusion_crepitus_locking=PRESENT, plantar_vesicles=PRESENT |
| CLIN-043 | không gợi ý triệu chứng cờ đỏ | chills_rigors=PRESENT, fever_prolonged=PRESENT, joint_swelling_warmth_redness_effusion=PRESENT, knee_effusion_crepitus_locking=PRESENT, mastoid_retroauricular_swelling=PRESENT, muscle_tenderness_cramps_myotonia=PRESENT, still_quotidian_spiking_fever_arthralgia=PRESENT |
| CLIN-039 | không gợi ý triệu chứng cờ đỏ | anemia_pallor_jaundice=UNKNOWN, asymmetric_oligoarthritis_lower=UNKNOWN, cervical_vertebrobasilar_insufficiency=UNKNOWN, chills_rigors=UNKNOWN, cold_extremities=UNKNOWN, conjunctivitis_uveitis_red_eye=UNKNOWN, epistaxis_nasal_bleeding=UNKNOWN, fatigue_malaise=UNKNOWN, fever_high=PRESENT, fever_low_grade=PRESENT, fever_prolonged=UNKNOWN, hip_groin_pain_limping=UNKNOWN, jia_systemic_polyarticular_enthesitis=UNKNOWN, joint_deformity_ankylosis_subluxation=UNKNOWN, limb_numbness_paresthesia_tingling=PRESENT, lumbar_spondylosis_paraspinal_spasm=UNKNOWN, malar_butterfly_photosensitivity=UNKNOWN, morning_stiffness_over_1h=UNKNOWN, muscle_tenderness_cramps_myotonia=UNKNOWN, nasal_obstruction_stuffiness=UNKNOWN, nocturnal_asthma_dyspnea=UNKNOWN, radicular_sensory_motor_reflex_deficit=UNKNOWN, reduced_urine_output=UNKNOWN, salmon_pink_evanescent_rash=UNKNOWN, sciatica_lasegue_positive=UNKNOWN, spinal_deformity_scoliosis_loss_lordosis=UNKNOWN, vocal_abuse_phonotrauma_strain=UNKNOWN |
| CLIN-065 | không gợi ý triệu chứng cờ đỏ | bleeding_mucosal_erosions=PRESENT, oral_mucosal_ulcers=PRESENT, parapsoriasis_chronic_scaly_plaques=PRESENT |
| CLIN-037 | không gợi ý triệu chứng cờ đỏ | adenoid_facies_mouth_breathing=UNKNOWN, morning_stiffness_over_1h=PRESENT, pemphigus_flaccid_bulla_nikolsky_pos=UNKNOWN, proximal_muscle_weakness_wasting=PRESENT, snoring_sleep_apnea=UNKNOWN, vocal_abuse_phonotrauma_strain=UNKNOWN |
| CLIN-035 | không gợi ý triệu chứng cờ đỏ | joint_range_of_motion_limitation=PRESENT, myalgia_arthralgia=PRESENT |
| CLIN-066 | không gợi ý triệu chứng cờ đỏ | avascular_femoral_head_necrosis_groin_pain=UNKNOWN, cervical_radiculopathy_spurling=UNKNOWN, external_ear_swelling_fistula=UNKNOWN, facial_sinus_pain_anosmia=PRESENT, hearing_loss_deafness=UNKNOWN, joint_swelling_warmth_redness_effusion=UNKNOWN, lateral_epicondylitis_tennis_elbow=UNKNOWN, lymphadenopathy_splenomegaly=PRESENT, malar_butterfly_photosensitivity=PRESENT, mastoid_retroauricular_swelling=UNKNOWN, melasma_symmetric_facial_hyperpigmentation=PRESENT, otalgia_ear_pain=UNKNOWN, sciatica_lasegue_positive=UNKNOWN, tendinitis_finkelstein_trigger_elbow=UNKNOWN, tinnitus_ear_fullness=UNKNOWN |
| CLIN-029 | không gợi ý triệu chứng cờ đỏ | cold_extremities=PRESENT, difficulty_speaking_phrases_orthopnea=PRESENT |

Lý do sót: không gợi ý triệu chứng cờ đỏ: 18

## Ca báo nhầm

| Ca | Luật báo | Trích được |
|---|---|---|
| — | — | — |
