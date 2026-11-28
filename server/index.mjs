import { createServer } from 'node:http'
import { randomBytes, scryptSync, timingSafeEqual } from 'node:crypto'
import { addBooking, getAvailableSlots, getBookings, getServices, removeBooking, removeService, saveService, updateBooking } from './store.mjs'

const port = Number(process.env.PORT || 3001)
const sessions = new Map()
const statuses = new Set(['Pending', 'Confirmed', 'Cancelled', 'Completed'])
const allowedMethods = 'GET, POST, PATCH, DELETE, OPTIONS'

function send(res, status, data) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' })
  res.end(JSON.stringify(data))
}

async function body(req) {
  let raw = ''
  for await (const chunk of req) {
    raw += chunk
    if (raw.length > 32_000) throw Object.assign(new Error('Request too large'), { status: 413 })
  }
  try { return raw ? JSON.parse(raw) : {} }
  catch { throw Object.assign(new Error('Invalid JSON'), { status: 400 }) }
}

function isOwner(req) {
  const token = req.headers.authorization?.replace(/^Bearer\s+/i, '')
  const expiresAt = sessions.get(token)
  if (!expiresAt || expiresAt < Date.now()) { sessions.delete(token); return false }
  return true
}

function passwordMatches(candidate) {
  const expected = process.env.ADMIN_PASSWORD
  if (!expected || !candidate) return false
  const salt = 'gents-club-admin-v1'
  const a = scryptSync(candidate, salt, 32)
  const b = scryptSync(expected, salt, 32)
  return timingSafeEqual(a, b)
}

const server = createServer(async (req, res) => {
  if (req.method === 'OPTIONS') { res.writeHead(204, { 'Access-Control-Allow-Methods': allowedMethods, 'Access-Control-Allow-Headers': 'Content-Type, Authorization' }); return res.end() }
  const url = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`)
  const path = url.pathname
  try {
    if (req.method === 'GET' && (path === '/' || path === '/api')) return send(res, 200, {
      name: "The Gent's Club API",
      status: 'online',
      routes: {
        health: 'GET /api/health',
        services: 'GET /api/services',
        availability: 'GET /api/availability?date=YYYY-MM-DD&service=Service%20Name&barber=Any%20available%20barber',
        createBooking: 'POST /api/bookings',
        ownerLogin: 'POST /api/admin/login',
        ownerBookings: 'GET /api/admin/bookings',
      },
    })
    if (req.method === 'GET' && path === '/api/health') return send(res, 200, { ok: true })
    if (req.method === 'GET' && path === '/api/services') return send(res, 200, await getServices())
    if (req.method === 'GET' && path === '/api/availability') {
      const { date, service, barber = 'Any available barber' } = Object.fromEntries(url.searchParams)
      if (!date || !service) return send(res, 400, { error: 'Date and service are required.' })
      return send(res, 200, { slots: await getAvailableSlots({ date, service, barber }) })
    }
    if (req.method === 'POST' && path === '/api/bookings') {
      const input = await body(req)
      if (!input.name?.trim() || !input.phone?.trim() || !input.date || !input.time || !input.service) return send(res, 400, { error: 'Name, phone, service, date and time are required.' })
    if (input.date < new Date().toISOString().slice(0, 10)) return send(res, 400, { error: 'Choose a future date.' })
      const booking = await addBooking({ name: input.name.trim(), phone: input.phone.trim(), email: String(input.email || '').trim(), service: input.service, barber: input.barber || 'Any available barber', date: input.date, time: input.time, notes: String(input.notes || '').trim() })
      return send(res, 201, booking)
    }
    if (req.method === 'POST' && path === '/api/admin/login') {
      const input = await body(req)
      if (!passwordMatches(input.password)) return send(res, 401, { error: 'Invalid owner password.' })
      const token = randomBytes(32).toString('hex')
      sessions.set(token, Date.now() + 8 * 60 * 60 * 1000)
      return send(res, 200, { token, expiresIn: 28800 })
    }
    if (path.startsWith('/api/admin/') && !isOwner(req)) return send(res, 401, { error: 'Owner sign-in required.' })
    if (req.method === 'GET' && path === '/api/admin/bookings') return send(res, 200, await getBookings())
    const bookingMatch = path.match(/^\/api\/admin\/bookings\/([^/]+)$/)
    if (bookingMatch && req.method === 'PATCH') {
      const input = await body(req)
      if (input.status && !statuses.has(input.status)) return send(res, 400, { error: 'Invalid booking status.' })
      const booking = await updateBooking(decodeURIComponent(bookingMatch[1]), input)
      return booking ? send(res, 200, booking) : send(res, 404, { error: 'Booking not found.' })
    }
    if (bookingMatch && req.method === 'DELETE') return await removeBooking(decodeURIComponent(bookingMatch[1])) ? send(res, 200, { ok: true }) : send(res, 404, { error: 'Booking not found.' })
    if (req.method === 'POST' && path === '/api/admin/services') {
      const input = await body(req)
      if (!input.name?.trim() || !Number.isFinite(Number(input.price)) || !Number.isFinite(Number(input.duration))) return send(res, 400, { error: 'Service name, price and duration are required.' })
      return send(res, 201, await saveService({ ...input, name: input.name.trim(), price: Number(input.price), duration: Number(input.duration) }))
    }
    const serviceMatch = path.match(/^\/api\/admin\/services\/([^/]+)$/)
    if (serviceMatch && req.method === 'PATCH') {
      const input = await body(req)
      const service = await saveService({ ...input, id: Number(serviceMatch[1]), price: Number(input.price), duration: Number(input.duration) })
      return send(res, 200, service)
    }
    if (serviceMatch && req.method === 'DELETE') return await removeService(serviceMatch[1]) ? send(res, 200, { ok: true }) : send(res, 404, { error: 'Service not found.' })
    return send(res, 404, { error: 'API route not found.', hint: 'Open / for the API route list.' })
  } catch (error) {
    console.error(error)
    return send(res, error.status || 500, { error: error.status ? error.message : 'Server error.' })
  }
})

server.listen(port, () => console.log(`Barbershop API listening on http://localhost:${port}`))
