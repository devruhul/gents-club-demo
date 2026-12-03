import { useState, type FormEvent } from 'react'
import { ArrowUpRight, LogOut, Plus, Trash2, X } from 'lucide-react'
import type { Booking, BookingStatus, Service, ServiceFormValues } from '../types'
import { appointmentSlots, formatTimeSlot, getTodayDate } from '../data/shop'
import { DatePicker } from './DatePicker'

type OwnerDashboardProps = {
  isOpen: boolean
  isAuthenticated: boolean
  bookings: Booking[]
  services: Service[]
  onClose: () => void
  onLogin: (password: string) => Promise<boolean>
  onTestEmail: () => Promise<boolean>
  onStatusChange: (booking: Booking, status: BookingStatus) => void
  onDeleteBooking: (id: string) => void
  onSaveBooking: (booking: Booking) => Promise<boolean>
  onAddService: (service: ServiceFormValues) => Promise<boolean>
  onSaveService: (service: Service) => Promise<boolean>
  onDeleteService: (service: Service) => void
  onLogout: () => void
}

const emptyService: ServiceFormValues = { name: '', detail: '', price: 0, duration: 30, category: 'Hair' }

export function OwnerDashboard(props: OwnerDashboardProps) {
  const [password, setPassword] = useState('')
  const [editingBookingId, setEditingBookingId] = useState<string | null>(null)
  const [bookingDraft, setBookingDraft] = useState<Booking | null>(null)
  const [serviceDraft, setServiceDraft] = useState<Service | null>(null)
  const [newService, setNewService] = useState<ServiceFormValues>(emptyService)
  const [sendingTestEmail, setSendingTestEmail] = useState(false)

  if (!props.isOpen) return null

  const submitLogin = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (await props.onLogin(password)) setPassword('')
  }

  const submitService = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!newService.name.trim() || newService.price <= 0 || newService.duration <= 0) return
    void props.onAddService(newService).then(saved => { if (saved) setNewService(emptyService) })
  }

  return <div className="modal-backdrop" onMouseDown={event => { if (event.target === event.currentTarget) props.onClose() }}>
    <div className="modal admin-modal">
      <button className="modal-close" onClick={props.onClose} aria-label="Close"><X /></button>
      {!props.isAuthenticated ? <>
        <div className="section-kicker">THE GENT'S CLUB</div>
        <h2>Client <em>area.</em></h2>
        <p className="modal-intro">Sign in to manage the shop's bookings and service menu.</p>
        <form className="booking-form" onSubmit={submitLogin}>
          <label>Owner password<input type="password" value={password} onChange={event => setPassword(event.target.value)} placeholder="Enter owner password" /></label>
          <button className="button button-gold submit-button">Open dashboard <ArrowUpRight size={16} /></button>
          <small className="privacy-note">Set ADMIN_PASSWORD in the backend environment before signing in.</small>
        </form>
      </> : <>
        <div className="section-kicker">OWNER DASHBOARD</div>
        <h2>Good to see <em>you.</em></h2>
        <div className="dashboard-stats">
          <div><b>{props.bookings.length}</b><small>Booking requests</small></div>
          <div><b>{props.bookings.filter(booking => (booking.status ?? 'Pending') === 'Pending').length}</b><small>Awaiting confirmation</small></div>
          <div><b>{props.services.length}</b><small>Services listed</small></div>
        </div>
        <p className="privacy-note">Updates are saved by the backend. Booking emails use EmailJS when configured.</p>
        <button className="text-button test-email-button" type="button" disabled={sendingTestEmail} onClick={async () => {
          setSendingTestEmail(true)
          await props.onTestEmail()
          setSendingTestEmail(false)
        }}>{sendingTestEmail ? 'Sending test email…' : 'Send test email to shop'}</button>

        <h3 className="admin-heading">Appointment requests</h3>
        {props.bookings.length === 0 ? <p className="empty-state">No requests yet. Try the booking form to see one here.</p> : props.bookings.map(booking => <article className="booking-row booking-row-card" key={booking.id}>
          <div className="booking-details">
            <b>{booking.name}</b>
            <small>{booking.service} · {booking.date} · {booking.time} · {booking.barber}</small>
            <small>{booking.phone} {booking.email && `· ${booking.email}`}</small>
            {booking.notes && <small>Note: {booking.notes}</small>}
            <label className="status-control">Status<select value={booking.status ?? 'Pending'} onChange={event => props.onStatusChange(booking, event.target.value as BookingStatus)}>
              <option>Pending</option><option>Confirmed</option><option>Cancelled</option><option>Completed</option>
            </select></label>
            {editingBookingId === booking.id && bookingDraft && <BookingEditor
              booking={bookingDraft}
              services={props.services}
              onChange={setBookingDraft}
              onCancel={() => { setEditingBookingId(null); setBookingDraft(null) }}
              onSave={async () => {
                if (await props.onSaveBooking(bookingDraft)) {
                  setEditingBookingId(null)
                  setBookingDraft(null)
                }
              }}
            />}
          </div>
          <div className="booking-actions">
            <button className="text-button" onClick={() => {
              setEditingBookingId(editingBookingId === booking.id ? null : booking.id)
              setBookingDraft(editingBookingId === booking.id ? null : { ...booking, status: booking.status ?? 'Pending' })
            }}>{editingBookingId === booking.id ? 'Close' : 'Edit / reschedule'}</button>
            <button className="icon-button" onClick={() => props.onDeleteBooking(booking.id)} aria-label="Delete booking"><Trash2 size={17} /></button>
          </div>
        </article>)}

        <h3 className="admin-heading">Manage services</h3>
        {props.services.map(service => <div className="service-admin-row-wrap" key={service.id}>
          <div className="service-admin-row">
            <span>{service.name} · £{service.price} · {service.duration} min</span>
            <div className="booking-actions">
              <button className="text-button" onClick={() => setServiceDraft(serviceDraft?.id === service.id ? null : { ...service })}>{serviceDraft?.id === service.id ? 'Close' : 'Edit'}</button>
              <button className="icon-button" onClick={() => props.onDeleteService(service)} aria-label="Delete service"><Trash2 size={16} /></button>
            </div>
          </div>
          {serviceDraft?.id === service.id && <ServiceEditor service={serviceDraft} onChange={setServiceDraft} onSave={async () => {
            if (await props.onSaveService(serviceDraft)) setServiceDraft(null)
          }} />}
        </div>)}

        <form className="add-service" onSubmit={submitService}>
          <h4><Plus size={16} /> Add a service</h4>
          <input required placeholder="Service name" value={newService.name} onChange={event => setNewService({ ...newService, name: event.target.value })} />
          <input placeholder="Short description" value={newService.detail} onChange={event => setNewService({ ...newService, detail: event.target.value })} />
          <div className="form-two">
            <input required type="number" min="1" placeholder="Price (£)" value={newService.price || ''} onChange={event => setNewService({ ...newService, price: Number(event.target.value) })} />
            <input required type="number" min="5" placeholder="Minutes" value={newService.duration || ''} onChange={event => setNewService({ ...newService, duration: Number(event.target.value) })} />
          </div>
          <CategorySelect value={newService.category} onChange={category => setNewService({ ...newService, category })} />
          <button className="button button-gold submit-button">Add service</button>
        </form>
        <button className="logout-button" onClick={props.onLogout}><LogOut size={15} /> Close dashboard session</button>
      </>}
    </div>
  </div>
}

type BookingEditorProps = { booking: Booking; services: Service[]; onChange: (booking: Booking) => void; onCancel: () => void; onSave: () => void | Promise<void> }

function BookingEditor({ booking, services, onChange, onCancel, onSave }: BookingEditorProps) {
  return <form className="booking-edit" onSubmit={event => { event.preventDefault(); onSave() }}>
    <label>Customer name<input required value={booking.name} onChange={event => onChange({ ...booking, name: event.target.value })} /></label>
    <label>Phone<input required type="tel" value={booking.phone} onChange={event => onChange({ ...booking, phone: event.target.value })} /></label>
    <label>Email<input type="email" value={booking.email} onChange={event => onChange({ ...booking, email: event.target.value })} /></label>
    <label>Service<select value={booking.service} onChange={event => onChange({ ...booking, service: event.target.value })}>{services.map(service => <option key={service.id}>{service.name}</option>)}</select></label>
    <label>Barber<select value={booking.barber} onChange={event => onChange({ ...booking, barber: event.target.value })}><option>Any available barber</option><option>James</option><option>Malik</option></select></label>
    <div className="form-two">
      <label>Date<DatePicker value={booking.date} minDate={getTodayDate()} onChange={date => onChange({ ...booking, date })} /></label>
      <label>Time<select value={booking.time} onChange={event => onChange({ ...booking, time: event.target.value })}>{appointmentSlots.map(slot => <option key={slot} value={slot}>{formatTimeSlot(slot)}</option>)}</select></label>
    </div>
    <div className="edit-actions"><button type="submit" className="button button-gold">Save changes</button><button type="button" className="text-button" onClick={onCancel}>Discard</button></div>
  </form>
}

type ServiceEditorProps = { service: Service; onChange: (service: Service) => void; onSave: () => void | Promise<void> }

function ServiceEditor({ service, onChange, onSave }: ServiceEditorProps) {
  return <form className="booking-edit service-edit" onSubmit={event => { event.preventDefault(); onSave() }}>
    <label>Name<input required value={service.name} onChange={event => onChange({ ...service, name: event.target.value })} /></label>
    <label>Description<input value={service.detail} onChange={event => onChange({ ...service, detail: event.target.value })} /></label>
    <div className="form-two">
      <label>Price (£)<input required type="number" min="1" value={service.price} onChange={event => onChange({ ...service, price: Number(event.target.value) })} /></label>
      <label>Duration (minutes)<input required type="number" min="5" value={service.duration} onChange={event => onChange({ ...service, duration: Number(event.target.value) })} /></label>
    </div>
    <label>Category<CategorySelect value={service.category} onChange={category => onChange({ ...service, category })} /></label>
    <button className="button button-gold submit-button">Save service</button>
  </form>
}

function CategorySelect({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  return <select value={value} onChange={event => onChange(event.target.value)}><option>Hair</option><option>Beard</option><option>Packages</option></select>
}
