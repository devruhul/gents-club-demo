import type { Service } from '../types'

export const initialServices: Service[] = [
  { id: 1, name: 'The Signature Cut', detail: 'A tailored haircut, finished with styling and hot towel.', price: 28, duration: 45, category: 'Hair' },
  { id: 2, name: 'Skin Fade', detail: 'A precise, seamless fade with your chosen finish.', price: 30, duration: 50, category: 'Hair' },
  { id: 3, name: 'Beard Sculpt', detail: 'Shape, detail and condition for a sharper profile.', price: 18, duration: 25, category: 'Beard' },
  { id: 4, name: 'Cut & Beard', detail: 'The complete refresh: haircut and beard detailing.', price: 42, duration: 65, category: 'Packages' },
  { id: 5, name: 'The Executive', detail: 'Haircut, beard sculpt and relaxing hot towel finish.', price: 48, duration: 75, category: 'Packages' },
  { id: 6, name: 'Junior Cut', detail: 'A patient, considered cut for under-16s.', price: 20, duration: 35, category: 'Hair' },
]

export const galleryImages = [
  'photo-1503951914875-452162b0f3f1',
  'photo-1621605815971-fbc98d665033',
  'photo-1599351431202-1e0f0137899a',
  'photo-1622286342621-4bd786c2447c',
  'photo-1517832606299-7ae9b720a186',
]

export const serviceCategories = ['All', 'Hair', 'Beard', 'Packages']
export const appointmentSlots = ['09:30', '10:00', '10:30', '11:00', '11:30', '12:00', '12:30', '13:00', '14:00', '14:30', '15:00', '15:30', '16:00', '16:30', '17:00', '17:30']

export function imageUrl(id: string, width = 900) {
  return `https://images.unsplash.com/${id}?auto=format&fit=crop&w=${width}&q=85`
}

export function getTodayDate() {
  const today = new Date()
  const year = today.getFullYear()
  const month = String(today.getMonth() + 1).padStart(2, '0')
  const day = String(today.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export function formatTimeSlot(time: string) {
  const [hourText, minute] = time.split(':')
  const hour = Number(hourText)
  const period = hour >= 12 ? 'PM' : 'AM'
  const displayHour = hour % 12 || 12
  return `${displayHour}:${minute} ${period}`
}
