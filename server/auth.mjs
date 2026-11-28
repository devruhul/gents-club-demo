import { createHmac, randomBytes, scryptSync, timingSafeEqual } from 'node:crypto'

function secret() {
  return process.env.AUTH_SECRET || process.env.ADMIN_PASSWORD || ''
}

function sign(payload) {
  return createHmac('sha256', secret()).update(payload).digest('base64url')
}

export function passwordMatches(candidate) {
  const expected = process.env.ADMIN_PASSWORD
  if (!expected || !candidate) return false
  const salt = 'gents-club-admin-v1'
  return timingSafeEqual(scryptSync(candidate, salt, 32), scryptSync(expected, salt, 32))
}

export function createOwnerToken() {
  const payload = Buffer.from(JSON.stringify({ exp: Date.now() + 8 * 60 * 60 * 1000, nonce: randomBytes(12).toString('hex') })).toString('base64url')
  return `${payload}.${sign(payload)}`
}

export function isOwnerToken(token) {
  if (!token || !secret()) return false
  const [payload, signature] = token.split('.')
  if (!payload || !signature) return false
  const expected = Buffer.from(sign(payload))
  const actual = Buffer.from(signature)
  if (expected.length !== actual.length || !timingSafeEqual(expected, actual)) return false
  try { return JSON.parse(Buffer.from(payload, 'base64url').toString()).exp > Date.now() }
  catch { return false }
}
