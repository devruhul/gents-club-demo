export class ApiError extends Error {
  constructor(message: string, readonly status: number) { super(message) }
}

import type { Booking, Service } from '../types'

export type { Booking, BookingStatus, Service } from '../types'

async function request<T>(path: string, options: RequestInit = {}, token?: string): Promise<T> {
  let response: Response
  try {
    response = await fetch(path, {
      ...options,
      headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}), ...options.headers },
    })
  } catch {
    throw new ApiError('The booking server is unavailable. Please try again shortly.', 0)
  }
  const payload: { error?: string } = await response.json().catch(() => ({}))
  if (!response.ok) throw new ApiError(payload.error || 'The request could not be completed.', response.status)
  return payload as T
}

export const api = {
  services: () => request<Service[]>('/api/services'),
  availability: (date: string, service: string, barber: string) => request<{ slots: string[] }>(`/api/availability?${new URLSearchParams({ date, service, barber })}`),
  createBooking: (booking: object) => request<Booking>('/api/bookings', { method: 'POST', body: JSON.stringify(booking) }),
  login: (password: string) => request<{ token: string }>('/api/admin/login', { method: 'POST', body: JSON.stringify({ password }) }),
  sendTestEmail: (token: string) => request<{ status: 'sent' }>('/api/admin/test-email', { method: 'POST' }, token),
  bookings: (token: string) => request<Booking[]>('/api/admin/bookings', {}, token),
  updateBooking: (token: string, id: string, updates: object) => request<Booking>(`/api/admin/bookings/${encodeURIComponent(id)}`, { method: 'PATCH', body: JSON.stringify(updates) }, token),
  deleteBooking: (token: string, id: string) => request(`/api/admin/bookings/${encodeURIComponent(id)}`, { method: 'DELETE' }, token),
  createService: (token: string, service: object) => request<Service>('/api/admin/services', { method: 'POST', body: JSON.stringify(service) }, token),
  updateService: (token: string, id: number, service: object) => request<Service>(`/api/admin/services/${id}`, { method: 'PATCH', body: JSON.stringify(service) }, token),
  deleteService: (token: string, id: number) => request(`/api/admin/services/${id}`, { method: 'DELETE' }, token),
}
