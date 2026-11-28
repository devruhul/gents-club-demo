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

export async function getServices() { return (await readStore()).services }
export async function getBookings() { return (await readStore()).bookings }

const bookingSlots = ['09:30','10:00','10:30','11:00','11:30','12:00','12:30','13:00','14:00','14:30','15:00','15:30','16:00','16:30','17:00','17:30']
const minutes = time => { const [hours, mins] = time.split(':').map(Number); return hours * 60 + mins }
const appointmentEnd = (booking, services) => minutes(booking.time) + (services.find(item => item.name === booking.service)?.duration ?? 30)
const clashes = (candidate, booking, services) => {
  if (booking.date !== candidate.date || booking.status === 'Cancelled' || booking.status === 'Completed') return false
  const barberMatches = candidate.barber === 'Any available barber' || booking.barber === 'Any available barber' || booking.barber === candidate.barber
  return barberMatches && minutes(candidate.time) < appointmentEnd(booking, services) && minutes(booking.time) < appointmentEnd(candidate, services)
}

export async function getAvailableSlots({ date, service, barber }) {
  const store = await readStore()
  const duration = store.services.find(item => item.name === service)?.duration ?? 30
  const day = new Date(`${date}T00:00:00Z`).getUTCDay()
  const open = day === 0 ? 600 : 570
  const close = day === 0 ? 960 : 1080
  return bookingSlots.filter(time => minutes(time) >= open && minutes(time) + duration <= close && !store.bookings.some(booking => clashes({ date, service, barber, time }, booking, store.services)))
}

export async function addBooking(booking) {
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
  return mutateStore(store => {
    const index = store.bookings.findIndex(item => item.id === id)
    if (index < 0) return null
    store.bookings[index] = { ...store.bookings[index], ...changes, id }
    return store.bookings[index]
  })
}

export async function removeBooking(id) {
  return mutateStore(store => {
    const next = store.bookings.filter(item => item.id !== id)
    if (next.length === store.bookings.length) return false
    store.bookings = next
    return true
  })
}

export async function saveService(service) {
  return mutateStore(store => {
    const existing = store.services.findIndex(item => item.id === service.id)
    if (existing < 0) store.services.push({ ...service, id: Date.now() })
    else store.services[existing] = { ...service, id: service.id }
    return existing < 0 ? store.services.at(-1) : store.services[existing]
  })
}

export async function removeService(id) {
  return mutateStore(store => {
    const next = store.services.filter(item => item.id !== Number(id))
    if (next.length === store.services.length) return false
    store.services = next
    return true
  })
}
