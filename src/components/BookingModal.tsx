import { ArrowUpRight, X } from 'lucide-react'
import type { FormEvent } from 'react'
import type { BookingFormValues, Service } from '../types'
import { formatTimeSlot, getTodayDate } from '../data/shop'
import { DatePicker } from './DatePicker'

type BookingModalProps = {
  services: Service[]
  form: BookingFormValues
  availableSlots: string[]
  slotsLoading: boolean
  availabilityError: string
  onChange: (form: BookingFormValues) => void
  onSubmit: (event: FormEvent<HTMLFormElement>) => void
  onClose: () => void
}

export function BookingModal({ services, form, availableSlots, slotsLoading, availabilityError, onChange, onSubmit, onClose }: BookingModalProps) {
  const update = (field: keyof BookingFormValues, value: string) => onChange({ ...form, [field]: value })

  return <div className="modal-backdrop" onMouseDown={event => { if (event.target === event.currentTarget) onClose() }}>
    <div className="modal booking-modal">
      <button className="modal-close" onClick={onClose} aria-label="Close"><X /></button>
      <div className="section-kicker">YOUR NEXT GOOD CUT</div>
      <h2>Book your <em>chair.</em></h2>
      <p className="modal-intro">Send an appointment request. The shop will confirm your booking.</p>
      <form onSubmit={onSubmit} className="booking-form">
        <label>Your name<input required value={form.name} onChange={event => update('name', event.target.value)} placeholder="Full name" /></label>
        <div className="form-two">
          <label>Phone number<input required type="tel" value={form.phone} onChange={event => update('phone', event.target.value)} placeholder="07..." /></label>
          <label>Email address<input required type="email" value={form.email} onChange={event => update('email', event.target.value)} placeholder="you@example.com" /></label>
        </div>
        <label>Choose a service<select value={form.service} onChange={event => update('service', event.target.value)}>{services.map(service => <option key={service.id}>{service.name}</option>)}</select></label>
        <label>Preferred barber<select value={form.barber} onChange={event => update('barber', event.target.value)}><option>Any available barber</option><option>James</option><option>Malik</option></select></label>
        <div className="form-two">
          <label>Choose a date<DatePicker value={form.date} minDate={getTodayDate()} onChange={date => update('date', date)} /></label>
          <label>Available time<select required disabled={slotsLoading || availableSlots.length === 0} value={slotsLoading || availableSlots.length === 0 ? '' : form.time} onChange={event => update('time', event.target.value)}>
            {slotsLoading ? <option value="">Checking availability…</option> : availableSlots.length === 0 ? <option value="">{availabilityError ? 'Availability unavailable' : 'No times available'}</option> : availableSlots.map(slot => <option value={slot} key={slot}>{formatTimeSlot(slot)}</option>)}
          </select></label>
        </div>
        {availabilityError && <p className="availability-message" role="status">{availabilityError}</p>}
        <label>Anything we should know?<textarea rows={3} value={form.notes} onChange={event => update('notes', event.target.value)} placeholder="Optional notes or preferred style" /></label>
        <button className="button button-gold submit-button" type="submit">Send booking request <ArrowUpRight size={16} /></button>
        <small className="privacy-note">Booking requests are sent to the shop. Email confirmations will be added in a later step.</small>
      </form>
    </div>
  </div>
}
