import assert from 'node:assert/strict'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { after, before, test } from 'node:test'

let handleApiRequest
let tempDirectory

before(async () => {
  tempDirectory = await mkdtemp(join(tmpdir(), 'gents-club-api-test-'))
  process.env.DATA_FILE = join(tempDirectory, 'bookings.json')
  process.env.ADMIN_PASSWORD = 'test-owner-password'
  process.env.AUTH_SECRET = 'test-auth-secret-that-is-long-enough'
  delete process.env.VERCEL
  delete process.env.SUPABASE_URL
  delete process.env.SUPABASE_SECRET_KEY
  delete process.env.SUPABASE_SERVICE_ROLE_KEY
  ;({ handleApiRequest } = await import('../../server/api-handler.mjs'))
})

after(async () => {
  await rm(tempDirectory, { recursive: true, force: true })
  delete process.env.DATA_FILE
  delete process.env.ADMIN_PASSWORD
  delete process.env.AUTH_SECRET
})

async function request(path, { method = 'GET', body, token } = {}) {
  return handleApiRequest(new Request(`http://localhost${path}`, {
    method,
    headers: {
      ...(body ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
  }))
}

test('health and services API respond with local defaults', async () => {
  const health = await request('/api/health')
  assert.equal(health.status, 200)
  assert.deepEqual(await health.json(), { ok: true, storageConfigured: true })
  const services = await request('/api/services')
  assert.equal(services.status, 200)
  assert.ok((await services.json()).some(service => service.name === 'The Signature Cut'))
})

test('owner dashboard API requires a valid owner session', async () => {
  assert.equal((await request('/api/admin/bookings')).status, 401)
  const login = await request('/api/admin/login', { method: 'POST', body: { password: 'test-owner-password' } })
  assert.equal(login.status, 200)
  const { token } = await login.json()
  assert.ok(token)
  assert.equal((await request('/api/admin/bookings', { token })).status, 200)
})

test('booking validation rejects malformed email without writing a booking', async () => {
  const response = await request('/api/bookings', { method: 'POST', body: {
    name: 'Test Customer', phone: '07123456789', email: 'not-an-email', service: 'The Signature Cut',
    barber: 'Any available barber', date: '2030-01-10', time: '10:00',
  } })
  assert.equal(response.status, 400)
  assert.match((await response.json()).error, /valid email address/)
})

test('booking API persists a valid request and prevents double-booking a slot', async () => {
  const date = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10)
  const booking = {
    name: 'Test Customer', phone: '07123456789', email: 'customer@example.test', service: 'The Signature Cut',
    barber: 'Any available barber', date, time: '10:00', notes: '',
  }
  const created = await request('/api/bookings', { method: 'POST', body: booking })
  assert.equal(created.status, 201)
  const createdBooking = await created.json()
  assert.equal(createdBooking.status, 'Pending')
  assert.equal(createdBooking.emailNotification, 'not_configured')
  assert.ok(createdBooking.id)

  const originalConsoleError = console.error
  let duplicate
  try {
    console.error = () => {}
    duplicate = await request('/api/bookings', { method: 'POST', body: booking })
  } finally {
    console.error = originalConsoleError
  }
  assert.equal(duplicate.status, 409)
})
