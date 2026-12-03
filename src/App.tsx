import { useEffect, useState, type FormEvent } from 'react'
import { CalendarDays, CheckCircle2 } from 'lucide-react'
import { ApiError, api } from './lib/api'
import { initialServices, getTodayDate } from './data/shop'
import type { Booking, BookingFormValues, BookingStatus, Service, ServiceFormValues } from './types'
import { BookingModal } from './components/BookingModal'
import { Footer } from './components/Footer'
import { Header } from './components/Header'
import { Lightbox } from './components/Lightbox'
import { OwnerDashboard } from './components/OwnerDashboard'
import { AboutSection } from './components/sections/AboutSection'
import { ContactSection } from './components/sections/ContactSection'
import { GallerySection } from './components/sections/GallerySection'
import { HeroSection } from './components/sections/HeroSection'
import { QuoteBand } from './components/sections/QuoteBand'
import { ReviewsSection } from './components/sections/ReviewsSection'
import { ServicesSection } from './components/sections/ServicesSection'
import { TeamSection } from './components/sections/TeamSection'
import { TrustStrip } from './components/sections/TrustStrip'

function emailFailureHelp(reason?: string) {
  switch (reason) {
    case 'missing_configuration': return 'Set the EmailJS service, template and public key in Vercel, then redeploy.'
    case 'invalid_credentials': return 'EmailJS rejected its credentials; check the EmailJS public and private keys in Vercel.'
    case 'account_rejected': return 'EmailJS rejected the account or template request; check your EmailJS settings.'
    case 'invalid_template_or_recipient': return 'Check the EmailJS template fields and customer email address.'
    case 'rate_limited': return 'EmailJS is rate limiting email; try again shortly.'
    case 'network_error':
    case 'provider_unavailable': return 'EmailJS is temporarily unavailable; try again later.'
    default: return 'Check the backend logs and EmailJS account for details.'
  }
}

const initialBookingForm: BookingFormValues = {
  name: '',
  phone: '',
  email: '',
  service: 'The Signature Cut',
  barber: 'Any available barber',
  date: getTodayDate(),
  time: '10:00',
  notes: '',
}

function readStoredServices(): Service[] {
  try {
    const stored = localStorage.getItem('gc-services')
    return stored ? JSON.parse(stored) as Service[] : initialServices
  } catch {
    return initialServices
  }
}

export default function App() {
  const [services, setServices] = useState<Service[]>(readStoredServices)
  const [bookings, setBookings] = useState<Booking[]>([])
  const [bookingForm, setBookingForm] = useState<BookingFormValues>(initialBookingForm)
  const [availableSlots, setAvailableSlots] = useState<string[]>([])
  const [slotsLoading, setSlotsLoading] = useState(false)
  const [availabilityError, setAvailabilityError] = useState('')
  const [bookingOpen, setBookingOpen] = useState(false)
  const [adminOpen, setAdminOpen] = useState(false)
  const [adminToken, setAdminToken] = useState('')
  const [adminAuthenticated, setAdminAuthenticated] = useState(false)
  const [galleryImage, setGalleryImage] = useState<string | null>(null)
  const [serviceFilter, setServiceFilter] = useState('All')
  const [toast, setToast] = useState('')
  const [theme, setTheme] = useState<'dark' | 'light'>(() => {
    try { return localStorage.getItem('gc-theme') === 'light' ? 'light' : 'dark' } catch { return 'dark' }
  })

  useEffect(() => {
    localStorage.setItem('gc-services', JSON.stringify(services))
  }, [services])

  useEffect(() => {
    document.documentElement.dataset.theme = theme
    try { localStorage.setItem('gc-theme', theme) } catch { /* Theme preference remains active for this visit. */ }
  }, [theme])

  useEffect(() => {
    api.services().then(setServices).catch(() => {})
  }, [])

  useEffect(() => {
    if (!bookingOpen || !bookingForm.date || !bookingForm.service) return

    let active = true
    setSlotsLoading(true)
    setAvailabilityError('')
    api.availability(bookingForm.date, bookingForm.service, bookingForm.barber)
      .then(({ slots }) => {
        if (!active) return
        setAvailableSlots(slots)
        setBookingForm(current => ({
          ...current,
          time: slots.includes(current.time) ? current.time : (slots[0] ?? ''),
        }))
      })
      .catch(error => {
        if (!active) return
        setAvailableSlots([])
        if (error instanceof ApiError && error.status === 503) {
          setAvailabilityError('The Vercel API is responding, but its booking database is not connected. Add SUPABASE_URL and SUPABASE_SECRET_KEY to Vercel, then redeploy.')
        } else if (error instanceof ApiError && error.status === 404) {
          setAvailabilityError('The Vercel availability API route was not found. Redeploy the latest project files and check /api/health.')
        } else {
          setAvailabilityError(error instanceof Error ? error.message : 'Could not load appointment times.')
        }
      })
      .finally(() => { if (active) setSlotsLoading(false) })

    return () => { active = false }
  }, [bookingOpen, bookingForm.date, bookingForm.service, bookingForm.barber])

  useEffect(() => {
    if (!toast) return
    const timeout = setTimeout(() => setToast(''), 3500)
    return () => clearTimeout(timeout)
  }, [toast])

  const openBooking = (service?: string) => {
    if (service) setBookingForm(current => ({ ...current, service }))
    setBookingOpen(true)
  }

  const submitBooking = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (bookingForm.date < getTodayDate()) {
      setToast('Please choose a future date.')
      return
    }

    try {
      const created = await api.createBooking(bookingForm)
      setBookingOpen(false)
      setToast(created.emailNotification === 'sent'
        ? 'Booking request sent. We emailed you a copy; the shop will confirm shortly.'
        : created.emailNotification === 'failed'
          ? 'Booking request saved, but the email could not be delivered.'
          : 'Booking request sent. The shop will confirm shortly; email delivery is not configured yet.')
      setBookingForm({ ...initialBookingForm, date: getTodayDate() })
    } catch (error) {
      setToast(error instanceof Error ? error.message : 'Could not send booking request.')
    }
  }

  const login = async (password: string): Promise<boolean> => {
    try {
      const { token } = await api.login(password)
      const ownerBookings = await api.bookings(token)
      setAdminToken(token)
      setBookings(ownerBookings)
      setAdminAuthenticated(true)
      return true
    } catch (error) {
      setToast(error instanceof Error ? error.message : 'Owner sign-in failed.')
      return false
    }
  }

  const sendTestEmail = async (): Promise<boolean> => {
    try {
      await api.sendTestEmail(adminToken)
      setToast('Test email sent to the shop notification address.')
      return true
    } catch (error) {
      setToast(error instanceof Error ? error.message : 'Could not send test email.')
      return false
    }
  }

  const updateBookingStatus = async (booking: Booking, status: BookingStatus) => {
    try {
      const updated = await api.updateBooking(adminToken, booking.id, { status })
      setBookings(current => current.map(item => item.id === updated.id ? updated : item))
      setToast(updated.emailNotification === 'sent'
        ? `Booking marked ${status.toLowerCase()}; the customer was emailed.`
        : ['Confirmed', 'Cancelled'].includes(status)
          ? `Booking marked ${status.toLowerCase()}. ${updated.emailNotification === 'failed' ? `Customer email failed: ${emailFailureHelp(updated.emailFailureReason)}` : 'Customer email is not configured.'}`
          : `Booking marked ${status.toLowerCase()}.`)
    } catch (error) {
      setToast(error instanceof Error ? error.message : 'Could not update booking.')
    }
  }

  const deleteBooking = async (id: string) => {
    try {
      await api.deleteBooking(adminToken, id)
      setBookings(current => current.filter(booking => booking.id !== id))
      setToast('Booking deleted.')
    } catch (error) {
      setToast(error instanceof Error ? error.message : 'Could not delete booking.')
    }
  }

  const saveBooking = async (booking: Booking): Promise<boolean> => {
    if (booking.date < getTodayDate()) {
      setToast('Please choose a future date.')
      return false
    }
    try {
      const updated = await api.updateBooking(adminToken, booking.id, booking)
      setBookings(current => current.map(item => item.id === updated.id ? updated : item))
      setToast(updated.emailNotification === 'sent'
        ? 'Booking updated; the customer was emailed.'
        : updated.emailNotification === 'failed'
          ? `Booking updated, but customer email failed: ${emailFailureHelp(updated.emailFailureReason)}`
          : 'Booking updated.')
      return true
    } catch (error) {
      setToast(error instanceof Error ? error.message : 'Could not update booking.')
      return false
    }
  }

  const addService = async (service: ServiceFormValues): Promise<boolean> => {
    try {
      const created = await api.createService(adminToken, service)
      setServices(current => [...current, created])
      setToast('Service added to the menu.')
      return true
    } catch (error) {
      setToast(error instanceof Error ? error.message : 'Could not add service.')
      return false
    }
  }

  const updateService = async (service: Service): Promise<boolean> => {
    try {
      const updated = await api.updateService(adminToken, service.id, service)
      setServices(current => current.map(item => item.id === updated.id ? updated : item))
      setToast('Service updated.')
      return true
    } catch (error) {
      setToast(error instanceof Error ? error.message : 'Could not update service.')
      return false
    }
  }

  const deleteService = async (service: Service) => {
    try {
      await api.deleteService(adminToken, service.id)
      setServices(current => current.filter(item => item.id !== service.id))
      setToast('Service removed.')
    } catch (error) {
      setToast(error instanceof Error ? error.message : 'Could not remove service.')
    }
  }

  const logout = () => {
    setAdminAuthenticated(false)
    setAdminToken('')
    setBookings([])
  }

  return <div className="site-shell">
    <Header onBook={() => openBooking()} onOpenAdmin={() => setAdminOpen(true)} theme={theme} onToggleTheme={() => setTheme(current => current === 'dark' ? 'light' : 'dark')} />
    <main>
      <HeroSection onBook={() => openBooking()} />
      <TrustStrip />
      <AboutSection />
      <ServicesSection services={services} filter={serviceFilter} onFilterChange={setServiceFilter} onBook={openBooking} />
      <QuoteBand />
      <GallerySection onOpenImage={setGalleryImage} />
      <TeamSection onBook={() => openBooking()} />
      <ReviewsSection />
      <ContactSection onBook={() => openBooking()} />
    </main>
    <Footer onOpenAdmin={() => setAdminOpen(true)} />

    {bookingOpen && <BookingModal
      services={services}
      form={bookingForm}
      availableSlots={availableSlots}
      slotsLoading={slotsLoading}
      availabilityError={availabilityError}
      onChange={setBookingForm}
      onSubmit={submitBooking}
      onClose={() => setBookingOpen(false)}
    />}
    {galleryImage && <Lightbox imageId={galleryImage} onClose={() => setGalleryImage(null)} />}
    <OwnerDashboard
      isOpen={adminOpen}
      isAuthenticated={adminAuthenticated}
      bookings={bookings}
      services={services}
      onClose={() => setAdminOpen(false)}
      onLogin={login}
      onTestEmail={sendTestEmail}
      onStatusChange={updateBookingStatus}
      onDeleteBooking={deleteBooking}
      onSaveBooking={saveBooking}
      onAddService={addService}
      onSaveService={updateService}
      onDeleteService={deleteService}
      onLogout={logout}
    />

    {toast && <div className="toast"><CheckCircle2 size={18} />{toast}</div>}
    <button className="floating-book" onClick={() => openBooking()}><CalendarDays size={17} /> Book now</button>
  </div>
}
