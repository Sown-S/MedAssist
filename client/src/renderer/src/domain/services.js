// Nhóm dịch vụ, nhóm xét nghiệm và loại mẫu (khoá lưu trên server → nhãn hiển thị).
export const SERVICE_GROUPS = [
  { key: 'consult', label: 'Consultation' },
  { key: 'procedure', label: 'Procedure' },
  { key: 'injection', label: 'Injection / infusion' },
  { key: 'diagnostic', label: 'Diagnostic' }
]
export const LAB_GROUPS = [
  { key: 'hematology', label: 'Hematology' },
  { key: 'biochemistry', label: 'Biochemistry' },
  { key: 'immunology', label: 'Immunology' },
  { key: 'urine', label: 'Urinalysis' },
  { key: 'imaging', label: 'Imaging' }
]
export const SAMPLES = [
  { key: 'blood', label: 'Blood' },
  { key: 'urine', label: 'Urine' },
  { key: 'stool', label: 'Stool' },
  { key: 'swab', label: 'Swab' },
  { key: 'none', label: 'No sample' }
]
