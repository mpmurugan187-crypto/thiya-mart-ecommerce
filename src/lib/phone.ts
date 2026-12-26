export function indianMobile(input: string) {
  const digits = input.replace(/[\s()+-]/g, '')
  const local = digits.length === 12 && digits.startsWith('91') ? digits.slice(2) : digits
  return /^[6-9]\d{9}$/.test(local) ? local : null
}
