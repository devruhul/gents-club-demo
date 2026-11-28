import { mkdir, readFile, rename, writeFile } from 'node:fs/promises'
import { randomUUID } from 'node:crypto'
import { dirname, resolve } from 'node:path'

const filePath = resolve(process.env.DATA_FILE || 'data/barbershop.json')
const seedServices = [
  { id: 1, name: 'The Signature Cut', detail: 'A tailored haircut, finished with styling and hot towel.', price: 28, duration: 45, category: 'Hair' },
  { id: 2, name: 'Skin Fade', detail: 'A precise, seamless fade with your chosen finish.', price: 30, duration: 50, category: 'Hair' },
  { id: 3, name: 'Beard Sculpt', detail: 'Shape, detail and condition for a sharper profile.', price: 18, duration: 25, category: 'Beard' },
  { id: 4, name: 'Cut & Beard', detail: 'The complete refresh: haircut and beard detailing.', price: 42, duration: 65, category: 'Packages' },
  { id: 5, name: 'The Executive', detail: 'Haircut, beard sculpt and relaxing hot towel finish.', price: 48, duration: 75, category: 'Packages' },
  { id: 6, name: 'Junior Cut', detail: 'A patient, considered cut for under-16s.', price: 20, duration: 35, category: 'Hair' },
]
let writeQueue = Promise.resolve()
const supabaseSecretKey = () => process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY
const hasDatabase = () => Boolean(process.env.SUPABASE_URL && supabaseSecretKey())
export const isPersistentStoreReady = () => hasDatabase() || !process.env.VERCEL

async function databaseRequest(path, { method = 'GET', body, prefer } = {}) {
  const base = process.env.SUPABASE_URL.replace(/\/$/, '')
  const key = supabaseSecretKey()
  const response = await fetch(`${base}/rest/v1/${path}`, {
    method,
    headers: {
      apikey: key,
      ...(key.startsWith('sb_secret_') ? {} : { Authorization: `Bearer ${key}` }),
      'Content-Type': 'application/json',
      ...(prefer ? { Prefer: prefer } : {}),
    },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  })
  const result = response.status === 204 ? null : await response.json().catch(() => null)
  if (!response.ok) {
    const message = result?.message || result?.details || 'Database request failed.'
    const status = /slot.*taken|time has just been taken|overlap/i.test(message) ? 409 : response.status
    throw Object.assign(new Error(message), { status })
  }
  return result
}

const serviceFromRow = row => ({ id: Number(row.id), name: row.name, detail: row.detail, price: Number(row.price), duration: Number(row.duration), category: row.category })
const bookingFromRow = row => ({ id: row.id, name: row.name, phone: row.phone, email: row.email, service: row.service, barber: row.barber, date: row.booking_date, time: String(row.booking_time).slice(0, 5), notes: row.notes || '', createdAt: row.created_at, status: row.status })
const serviceToRow = service => ({ name: service.name, detail: service.detail || '', price: service.price, duration: service.duration, category: service.category })
const bookingChangesToRow = changes => {
  const row = {}
  for (const [key, value] of Object.entries(changes)) {
    const column = { date: 'booking_date', time: 'booking_time', createdAt: 'created_at' }[key] || key
    if (['name', 'phone', 'email', 'service', 'barber', 'booking_date', 'booking_time', 'notes', 'status'].includes(column)) row[column] = value
  }
  return row
}

async function readStore() {
  try {
    return JSON.parse(await readFile(filePath, 'utf8'))
  } catch (error) {
    if (error.code !== 'ENOENT') throw error
    const initial = { services: seedServices, bookings: [] }
    await writeStore(initial)
    return initial
  }
}

async function writeStore(value) {
  await mkdir(dirname(filePath), { recursive: true, mode: 0o700 })
  const temporaryPath = `${filePath}.${randomUUID()}.tmp`
  await writeFile(temporaryPath, `${JSON.stringify(value, null, 2)}\n`, { mode: 0o600 })
  await rename(temporaryPath, filePath)
}

function mutateStore(mutator) {
  const operation = writeQueue.then(async () => {
    const store = await readStore()
    const result = mutator(store)
    if (result !== null && result !== false) await writeStore(store)
    return result
  })
  writeQueue = operation.catch(() => {})
  return operation
}

export async function getServices() {
  if (hasDatabase()) return (await databaseRequest('services?select=*&order=id.asc')).map(serviceFromRow)
  return (await readStore()).services
}
export async function getBookings() {
  if (hasDatabase()) return (await databaseRequest('bookings?select=*&order=booking_date.asc,booking_time.asc')).map(bookingFromRow)
  return (await readStore()).bookings
}
export async function getBooking(id) {
  if (hasDatabase()) {
    const rows = await databaseRequest(`bookings?id=eq.${encodeURIComponent(id)}&select=*`)
    return rows[0] ? bookingFromRow(rows[0]) : null
  }
  return (await readStore()).bookings.find(booking => booking.id === id) || null
}

const bookingSlots = ['09:30','10:00','10:30','11:00','11:30','12:00','12:30','13:00','14:00','14:30','15:00','15:30','16:00','16:30','17:00','17:30']
const minutes = time => { const [hours, mins] = time.split(':').map(Number); return hours * 60 + mins }
const appointmentEnd = (booking, services) => minutes(booking.time) + (services.find(item => item.name === booking.service)?.duration ?? 30)
const clashes = (candidate, booking, services) => {
  if (booking.date !== candidate.date || booking.status === 'Cancelled' || booking.status === 'Completed') return false
  const barberMatches = candidate.barber === 'Any available barber' || booking.barber === 'Any available barber' || booking.barber === candidate.barber
  return barberMatches && minutes(candidate.time) < appointmentEnd(booking, services) && minutes(booking.time) < appointmentEnd(candidate, services)
}

export async function getAvailableSlots({ date, service, barber }) {
  if (hasDatabase()) {
    const [services, bookings] = await Promise.all([getServices(), getBookings()])
    return availableSlotsFor({ date, service, barber }, services, bookings)
  }
  const store = await readStore()
  return availableSlotsFor({ date, service, barber }, store.services, store.bookings)
}

function availableSlotsFor(query, services, bookings) {
  const duration = services.find(item => item.name === query.service)?.duration ?? 30
  const day = new Date(`${query.date}T00:00:00Z`).getUTCDay()
  const open = day === 0 ? 600 : 570
  const close = day === 0 ? 960 : 1080
  return bookingSlots.filter(time => minutes(time) >= open && minutes(time) + duration <= close && !bookings.some(booking => clashes({ ...query, time }, booking, services)))
}

export async function addBooking(booking) {
  if (hasDatabase()) {
    const row = await databaseRequest('rpc/create_booking', {
      method: 'POST',
      body: { p_name: booking.name, p_phone: booking.phone, p_email: booking.email, p_service: booking.service, p_barber: booking.barber, p_date: booking.date, p_time: booking.time, p_notes: booking.notes || '' },
    })
    return bookingFromRow(Array.isArray(row) ? row[0] : row)
  }
  return mutateStore(store => {
    const duration = store.services.find(item => item.name === booking.service)?.duration ?? 30
    const weekday = new Date(`${booking.date}T00:00:00Z`).getUTCDay()
    const closing = weekday === 0 ? 960 : 1080
    if (!bookingSlots.includes(booking.time) || minutes(booking.time) + duration > closing) throw Object.assign(new Error('That time is outside shop hours.'), { status: 400 })
    if (store.bookings.some(existing => clashes(booking, existing, store.services))) throw Object.assign(new Error('That appointment time has just been taken. Please choose another time.'), { status: 409 })
    const item = { ...booking, id: crypto.randomUUID(), status: 'Pending', createdAt: new Date().toISOString() }
    store.bookings.unshift(item)
    return item
  })
}

export async function updateBooking(id, changes) {
  if (hasDatabase()) {
    const rows = await databaseRequest(`bookings?id=eq.${encodeURIComponent(id)}&select=*`, { method: 'PATCH', body: bookingChangesToRow(changes), prefer: 'return=representation' })
    return rows[0] ? bookingFromRow(rows[0]) : null
  }
  return mutateStore(store => {
    const index = store.bookings.findIndex(item => item.id === id)
    if (index < 0) return null
    store.bookings[index] = { ...store.bookings[index], ...changes, id }
    return store.bookings[index]
  })
}

export async function removeBooking(id) {
  if (hasDatabase()) {
    await databaseRequest(`bookings?id=eq.${encodeURIComponent(id)}`, { method: 'DELETE', prefer: 'return=minimal' })
    return true
  }
  return mutateStore(store => {
    const next = store.bookings.filter(item => item.id !== id)
    if (next.length === store.bookings.length) return false
    store.bookings = next
    return true
  })
}

export async function saveService(service) {
  if (hasDatabase()) {
    const result = service.id
      ? await databaseRequest(`services?id=eq.${Number(service.id)}&select=*`, { method: 'PATCH', body: serviceToRow(service), prefer: 'return=representation' })
      : await databaseRequest('services?select=*', { method: 'POST', body: serviceToRow(service), prefer: 'return=representation' })
    return result[0] ? serviceFromRow(result[0]) : null
  }
  return mutateStore(store => {
    const existing = store.services.findIndex(item => item.id === service.id)
    if (existing < 0) store.services.push({ ...service, id: Date.now() })
    else store.services[existing] = { ...service, id: service.id }
    return existing < 0 ? store.services.at(-1) : store.services[existing]
  })
}

export async function removeService(id) {
  if (hasDatabase()) {
    await databaseRequest(`services?id=eq.${Number(id)}`, { method: 'DELETE', prefer: 'return=minimal' })
    return true
  }
  return mutateStore(store => {
    const next = store.services.filter(item => item.id !== Number(id))
    if (next.length === store.services.length) return false
    store.services = next
    return true
  })
}
