import { useForm } from 'react-hook-form'

// Tự nối zod vào react-hook-form vì @hookform/resolvers xung đột ajv-formats của test hợp đồng.
export const zodResolver = (schema) => async (values) => {
  const r = await schema.safeParseAsync(values)
  if (r.success) return { values: r.data, errors: {} }
  const errors = {}
  for (const i of r.error.issues) {
    const key = i.path.join('.') || 'root'
    errors[key] ??= { type: i.code, message: i.message }
  }
  return { values: {}, errors }
}

// onTouched: báo lỗi khi rời ô hoặc bấm lưu, không báo khi đang gõ.
export const useZodForm = (schema, options = {}) => useForm({ mode: 'onTouched', resolver: zodResolver(schema), ...options })
