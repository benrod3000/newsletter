export const spacingChoices = {
  form_padding: [4, 8, 12, 16, 24, 32],
  field_gap: [8, 12, 16, 20, 24],
}

export function captureSpacing(key: keyof typeof spacingChoices, value: unknown) {
  return typeof value === 'number' && spacingChoices[key].includes(value) ? value : undefined
}
