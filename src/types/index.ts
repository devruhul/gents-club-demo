export type Service = {
  id: number
  name: string
  detail: string
  price: number
  duration: number
  category: string
}

export type BookingStatus = 'Pending' | 'Confirmed' | 'Cancelled' | 'Completed'

export type Booking = {
  id: string
  name: string
  phone: string
  email: string
  service: string
  barber: string
  date: string
  time: string
  notes: string
  createdAt: string
  status?: BookingStatus
  emailNotification?: 'sent' | 'not_configured' | 'failed' | 'not_needed'
  emailFailureReason?: string
  shopNotification?: 'sent' | 'not_configured' | 'failed'
}

export type BookingFormValues = Omit<Booking, 'id' | 'createdAt' | 'status'>
export type ServiceFormValues = Omit<Service, 'id'>
