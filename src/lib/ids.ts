export function createId(prefix: string) {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) {
    return `${prefix}-${crypto.randomUUID()}`
  }

  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`
}

const generatedId = /^(?:[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}|\d{13}-[a-z0-9]{1,8})$/

export function isDemoId(value: unknown, prefix: 'person' | 'wish'): value is string {
  if (typeof value !== 'string' || !value.startsWith(prefix + '-')) return false
  const suffix = value.slice(prefix.length + 1)
  const seedId = prefix === 'person' ? /^[a-z]{1,16}$/ : /^[a-z]{1,16}-[a-z]{1,16}$/
  return seedId.test(suffix) || generatedId.test(suffix)
}
