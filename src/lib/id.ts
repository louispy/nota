import { customAlphabet } from 'nanoid'

const alphabet = '0123456789ABCDEFGHJKMNPQRSTVWXYZ'
const generator = customAlphabet(alphabet, 12)

export function newId(): string {
  return generator()
}

export function newDocNumber(prefix: string): string {
  const d = new Date()
  const ymd = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`
  return `${prefix}-${ymd}-${customAlphabet(alphabet, 4)()}`
}
