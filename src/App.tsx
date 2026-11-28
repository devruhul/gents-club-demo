import { useEffect, useMemo, useState } from 'react'
import { Menu, X, Scissors, ArrowUpRight, Star, Clock, MapPin, Phone, Instagram, ChevronDown, CalendarDays, CheckCircle2, ShieldCheck, Users, Sparkles, Image as ImageIcon, LayoutDashboard, Trash2, Plus, LogOut } from 'lucide-react'
import { api, type Booking, type BookingStatus, type Service } from './lib/api'

const initialServices: Service[] = [
  { id: 1, name: 'The Signature Cut', detail: 'A tailored haircut, finished with styling and hot towel.', price: 28, duration: 45, category: 'Hair' },
  { id: 2, name: 'Skin Fade', detail: 'A precise, seamless fade with your chosen finish.', price: 30, duration: 50, category: 'Hair' },
  { id: 3, name: 'Beard Sculpt', detail: 'Shape, detail and condition for a sharper profile.', price: 18, duration: 25, category: 'Beard' },
  { id: 4, name: 'Cut & Beard', detail: 'The complete refresh: haircut and beard detailing.', price: 42, duration: 65, category: 'Packages' },
  { id: 5, name: 'The Executive', detail: 'Haircut, beard sculpt and relaxing hot towel finish.', price: 48, duration: 75, category: 'Packages' },
  { id: 6, name: 'Junior Cut', detail: 'A patient, considered cut for under-16s.', price: 20, duration: 35, category: 'Hair' },
]
const gallery = [
  'photo-1503951914875-452162b0f3f1', 'photo-1621605815971-fbc98d665033',
  'photo-1599351431202-1e0f0137899a', 'photo-1622286342621-4bd786c2447c',
  'photo-1517832606299-7ae9b720a186', 'photo- barber'
].filter(x => x !== 'photo- barber')
const image = (id: string, w=900) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=${w}&q=85`
const dateToday = () => new Date().toISOString().slice(0,10)
const defaultSlots = ['09:30','10:00','10:30','11:00','11:30','12:00','12:30','13:00','14:00','14:30','15:00','15:30','16:00','16:30','17:00','17:30']

export default function App() {
  const [mobileOpen, setMobileOpen] = useState(false)
  const [bookingOpen, setBookingOpen] = useState(false)
  const [adminOpen, setAdminOpen] = useState(false)
  const [services, setServices] = useState<Service[]>(() => JSON.parse(localStorage.getItem('gc-services') || 'null') || initialServices)
  const [bookings, setBookings] = useState<Booking[]>([])
  const [galleryOpen, setGalleryOpen] = useState<string | null>(null)
  const [toast, setToast] = useState('')
  const [filter, setFilter] = useState('All')
  const [form, setForm] = useState({ name:'', phone:'', email:'', service:'The Signature Cut', barber:'Any available barber', date:dateToday(), time:'10:00', notes:'' })
  const [adminPassword, setAdminPassword] = useState('')
  const [adminAuthed, setAdminAuthed] = useState(false)
  const [adminToken, setAdminToken] = useState('')
  const [newService, setNewService] = useState({ name:'', detail:'', price:'', duration:'30', category:'Hair' })
  const [editingBooking, setEditingBooking] = useState<string | null>(null)
  const [bookingEdit, setBookingEdit] = useState<Booking | null>(null)
  const [serviceEdit, setServiceEdit] = useState<Service | null>(null)
  const [availableSlots, setAvailableSlots] = useState<string[]>([])
  const [slotsLoading, setSlotsLoading] = useState(false)

  useEffect(() => { localStorage.setItem('gc-services', JSON.stringify(services)) }, [services])
  useEffect(() => { api.services().then(setServices).catch(() => {}) }, [])
  useEffect(() => {
    if (!bookingOpen || !form.date || !form.service) return
    let active = true
    setSlotsLoading(true)
    api.availability(form.date, form.service, form.barber).then(({ slots }) => {
      if (!active) return
      setAvailableSlots(slots)
      setForm(current => ({ ...current, time: slots.includes(current.time) ? current.time : (slots[0] ?? '') }))
    }).catch(() => { if (active) setAvailableSlots([]) }).finally(() => { if (active) setSlotsLoading(false) })
    return () => { active = false }
  }, [bookingOpen, form.date, form.service, form.barber])
  useEffect(() => { if (!toast) return; const t = setTimeout(() => setToast(''), 3500); return () => clearTimeout(t) }, [toast])

  const categories = ['All', 'Hair', 'Beard', 'Packages']
  const visibleServices = useMemo(() => filter === 'All' ? services : services.filter(s => s.category === filter), [filter, services])

  const openBooking = (service?: string) => {
    if (service) setForm(f => ({...f, service}))
    setBookingOpen(true); setMobileOpen(false)
  }
  const submitBooking = async (e: React.FormEvent) => {
    e.preventDefault()
    if (form.date < dateToday()) { setToast('Please choose a future date.'); return }
    try {
      await api.createBooking(form)
      setBookingOpen(false)
      setToast('Booking request sent to the shop. It is awaiting confirmation.')
      setForm({ name:'', phone:'', email:'', service:'The Signature Cut', barber:'Any available barber', date:dateToday(), time:'10:00', notes:'' })
    } catch (error) { setToast(error instanceof Error ? error.message : 'Could not send booking request.') }
  }
  const login = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      const { token } = await api.login(adminPassword)
      const ownerBookings = await api.bookings(token)
      setAdminToken(token); setBookings(ownerBookings); setAdminAuthed(true); setAdminPassword('')
    } catch (error) { setToast(error instanceof Error ? error.message : 'Owner sign-in failed.') }
  }
  const updateStatus = async (booking: Booking, status: BookingStatus) => {
    try { const saved = await api.updateBooking(adminToken, booking.id, { status }); setBookings(prev => prev.map(item => item.id === saved.id ? saved : item)); setToast(`Booking marked ${status.toLowerCase()}.`) }
    catch (error) { setToast(error instanceof Error ? error.message : 'Could not update booking.') }
  }
  const deleteBooking = async (id: string) => {
    try { await api.deleteBooking(adminToken, id); setBookings(prev => prev.filter(item => item.id !== id)); setToast('Booking deleted.') }
    catch (error) { setToast(error instanceof Error ? error.message : 'Could not delete booking.') }
  }
  const saveBooking = async (booking: Booking) => {
    if (booking.date < dateToday()) { setToast('Please choose a future date.'); return }
    try { const saved = await api.updateBooking(adminToken, booking.id, booking); setBookings(prev => prev.map(item => item.id === saved.id ? saved : item)); setEditingBooking(null); setBookingEdit(null); setToast('Booking updated.') }
    catch (error) { setToast(error instanceof Error ? error.message : 'Could not update booking.') }
  }
  const deleteService = async (service: Service) => {
    try { await api.deleteService(adminToken, service.id); setServices(prev => prev.filter(item => item.id !== service.id)); setToast('Service removed.') }
    catch (error) { setToast(error instanceof Error ? error.message : 'Could not remove service.') }
  }
  const saveService = async (service: Service) => {
    try { const saved = await api.updateService(adminToken, service.id, service); setServices(prev => prev.map(item => item.id === saved.id ? saved : item)); setServiceEdit(null); setToast('Service updated.') }
    catch (error) { setToast(error instanceof Error ? error.message : 'Could not update service.') }
  }
  const addService = async (service: Omit<Service, 'id'>) => {
    try { const saved = await api.createService(adminToken, service); setServices(prev => [...prev, saved]); setToast('Service added to the menu.') }
    catch (error) { setToast(error instanceof Error ? error.message : 'Could not add service.') }
  }

  return <div className="site-shell">
    <div className="announcement">EAST LONDON · WALK-INS WELCOME · ONLINE BOOKINGS AVAILABLE</div>
    <header className="header">
      <a className="brand" href="#home" onClick={()=>setMobileOpen(false)}><span className="brand-mark"><Scissors size={21}/></span><span>THE GENT'S <b>CLUB</b><small>BARBERING & GROOMING</small></span></a>
      <nav className={mobileOpen ? 'nav nav-open' : 'nav'}>
        {['Home','About','Services','Gallery','Reviews','Contact'].map(x=><a key={x} href={`#${x.toLowerCase()}`} onClick={()=>setMobileOpen(false)}>{x}</a>)}
        <button className="mobile-book" onClick={()=>openBooking()}>Book an appointment <ArrowUpRight size={16}/></button>
      </nav>
      <div className="header-actions"><button className="admin-link" onClick={()=>setAdminOpen(true)}>Client area</button><button className="button button-gold header-book" onClick={()=>openBooking()}>Book now <ArrowUpRight size={16}/></button></div>
      <button className="menu-toggle" aria-label="Toggle navigation" onClick={()=>setMobileOpen(!mobileOpen)}>{mobileOpen?<X/>:<Menu/>}</button>
    </header>

    <main>
      <section className="hero" id="home">
        <div className="hero-image" />
        <div className="hero-overlay"/>
        <div className="hero-content">
          <p className="eyebrow"><span/> THE ART OF A GOOD CUT</p>
          <h1>Sharp style.<br/><em>Quiet confidence.</em></h1>
          <p className="hero-copy">Considered cuts, precise fades and classic grooming. A proper barber experience, right here in East London.</p>
          <div className="hero-buttons"><button className="button button-gold" onClick={()=>openBooking()}>Book your chair <ArrowUpRight size={17}/></button><a className="text-link" href="#services">Explore services <span>↓</span></a></div>
          <div className="hero-proof"><div className="avatars"><span>J</span><span>M</span><span>A</span></div><div><b>Good cuts. Good people.</b><small>Made for your everyday.</small></div><div className="rating"><Star size={14} fill="currentColor"/> 4.9 <small>· Demo rating</small></div></div>
        </div>
        <div className="hero-side-note">EST. 2018 <span>✳</span> EAST LONDON</div>
      </section>

      <section className="trust-strip"><div><ShieldCheck/><span><b>Skilled barbers</b><small>Detail in every cut</small></span></div><div><Clock/><span><b>On your time</b><small>Easy appointment requests</small></span></div><div><Sparkles/><span><b>Good atmosphere</b><small>Relax, refresh, repeat</small></span></div><div><Users/><span><b>All are welcome</b><small>Your chair is waiting</small></span></div></section>

      <section className="section intro-section" id="about">
        <div className="section-kicker">01 / A LITTLE ABOUT US</div>
        <div className="intro-grid"><div><h2>More than a haircut.<br/><em>It's your time.</em></h2></div><div className="intro-text"><p className="lead">A neighbourhood barber with an eye for detail and a passion for the craft.</p><p>From timeless scissor work to modern skin fades, we take the time to understand what suits you. No rush, no fuss — just good conversation and a cut you'll feel good in.</p><a href="#contact" className="underlined-link">Come say hello <ArrowUpRight size={15}/></a></div></div>
        <div className="about-image"><img src={image('photo-1503951914875-452162b0f3f1',1500)} alt="Warm, modern barbershop interior"/><div className="image-caption"><b>THE GENT'S CLUB</b><span>GOOD PEOPLE. GREAT GROOMING.</span></div></div>
      </section>

      <section className="section services-section" id="services">
        <div className="section-kicker">02 / THE MENU</div><div className="section-heading"><div><h2>Good grooming.<br/><em>No guesswork.</em></h2></div><p>Thoughtful services, transparent prices and a little time set aside just for you.</p></div>
        <div className="filters">{categories.map(c=><button key={c} className={filter===c?'filter active':'filter'} onClick={()=>setFilter(c)}>{c}</button>)}</div>
        <div className="service-grid">{visibleServices.map((s,i)=><article className="service-card" key={s.id}><div className="service-number">0{i+1}</div><div className="service-meta">{s.category} <span>·</span> {s.duration} MIN</div><h3>{s.name}</h3><p>{s.detail}</p><div className="service-bottom"><strong>£{s.price}</strong><button aria-label={`Book ${s.name}`} onClick={()=>openBooking(s.name)}><ArrowUpRight/></button></div></article>)}</div>
        <p className="fine-print">Prices are illustrative demo prices. Final prices and service details can be customised for the real business.</p>
      </section>

      <section className="quote-band"><span>✳</span><p>“The details make the difference.”</p><small>GOOD GROOMING IS A GOOD FEELING</small></section>

      <section className="section gallery-section" id="gallery">
        <div className="section-kicker">03 / THE WORK</div><div className="section-heading"><h2>Fresh from<br/><em>the chair.</em></h2><p>A look at the craft, the details and the atmosphere. Your next cut starts here.</p></div>
        <div className="gallery-grid">{gallery.map((g,i)=><button className={`gallery-item gallery-${i+1}`} key={g} onClick={()=>setGalleryOpen(g)} aria-label="View gallery image"><img src={image(g,1000)} alt={`Barbershop portfolio example ${i+1}`}/><span><ImageIcon size={17}/> View image</span></button>)}</div>
      </section>

      <section className="team-section"><div className="section team-inner"><div><div className="section-kicker">04 / GOOD HANDS</div><h2>Meet your<br/><em>barbers.</em></h2><p>Good work starts with good people. Choose your barber when you book, or leave it to us.</p><button className="button button-gold" onClick={()=>openBooking()}>Find your chair <ArrowUpRight size={16}/></button></div><div className="team-cards"><article><img src={image('photo-1500648767791-00dcc994a43e',700)} alt="Portrait of James"/><b>James</b><small>Senior barber · Fades & scissor cuts</small></article><article><img src={image('photo-1506794778202-cad84cf45f1d',700)} alt="Portrait of Malik"/><b>Malik</b><small>Barber · Classic cuts & beard work</small></article></div></div></section>

      <section className="section reviews-section" id="reviews"><div className="section-kicker">05 / KIND WORDS</div><div className="section-heading"><h2>Don't just take<br/><em>our word for it.</em></h2><div className="review-score"><div>★★★★★</div><b>4.9 / 5</b><small>Illustrative demo rating</small></div></div><div className="review-grid"><article><div>★★★★★</div><p>“Exactly what I asked for. Great attention to detail and a relaxed atmosphere.”</p><b>Alex R.</b><small>Regular customer · Demo review</small></article><article><div>★★★★★</div><p>“Easy to book, welcoming team and consistently sharp cuts. Highly recommend.”</p><b>Daniel M.</b><small>Regular customer · Demo review</small></article><article><div>★★★★★</div><p>“Best beard tidy I've had in ages. I'll definitely be coming back.”</p><b>Sam K.</b><small>Regular customer · Demo review</small></article></div><p className="fine-print">Testimonials and ratings are fictional placeholders. Replace with genuine, permission-approved customer reviews before launch.</p></section>

      <section className="contact-section" id="contact"><div className="contact-inner"><div><div className="section-kicker">06 / COME THROUGH</div><h2>Your chair<br/>is <em>waiting.</em></h2><p>Drop by, give us a call or book ahead. We'd love to see you.</p><div className="contact-details"><div><MapPin/><span><b>Find the shop</b><small>123 Roman Road, Bethnal Green, London E2 0QN</small></span></div><div><Phone/><span><b>Give us a call</b><small>020 0000 0000</small></span></div><div><Clock/><span><b>Opening hours</b><small>Mon–Sat 9:30–18:00 · Sun 10:00–16:00</small></span></div></div><button className="button button-gold" onClick={()=>openBooking()}>Book an appointment <ArrowUpRight size={16}/></button></div><div className="map-frame"><iframe title="Map showing Bethnal Green, London" src="https://www.google.com/maps?q=Bethnal+Green+London&output=embed" loading="lazy" referrerPolicy="no-referrer-when-downgrade"/><a href="https://www.google.com/maps/search/?api=1&query=Bethnal+Green+London" target="_blank" rel="noreferrer">Get directions <ArrowUpRight size={14}/></a></div></div></section>
    </main>

    <footer className="footer"><a className="brand" href="#home"><span className="brand-mark"><Scissors size={21}/></span><span>THE GENT'S <b>CLUB</b><small>BARBERING & GROOMING</small></span></a><p>Good people. Great grooming. East London.</p><div className="footer-right"><a href="#services">Services</a><a href="#contact">Contact</a><a href="https://instagram.com" target="_blank" rel="noreferrer" aria-label="Instagram"><Instagram/></a><button onClick={()=>setAdminOpen(true)} aria-label="Open client area"><LayoutDashboard/></button></div><small className="copyright">© {new Date().getFullYear()} The Gent's Club. Demo website concept.</small></footer>

    {bookingOpen && <div className="modal-backdrop" onMouseDown={e=>{if(e.target===e.currentTarget)setBookingOpen(false)}}><div className="modal booking-modal"><button className="modal-close" onClick={()=>setBookingOpen(false)} aria-label="Close"><X/></button><div className="section-kicker">YOUR NEXT GOOD CUT</div><h2>Book your <em>chair.</em></h2><p className="modal-intro">Send an appointment request. The shop will confirm your booking.</p><form onSubmit={submitBooking} className="booking-form">
      <label>Your name<input required value={form.name} onChange={e=>setForm({...form,name:e.target.value})} placeholder="Full name"/></label>
      <div className="form-two"><label>Phone number<input required type="tel" value={form.phone} onChange={e=>setForm({...form,phone:e.target.value})} placeholder="07..."/></label><label>Email address<input type="email" value={form.email} onChange={e=>setForm({...form,email:e.target.value})} placeholder="you@example.com"/></label></div>
      <label>Choose a service<select value={form.service} onChange={e=>setForm({...form,service:e.target.value})}>{services.map(s=><option key={s.id}>{s.name}</option>)}</select></label>
      <label>Preferred barber<select value={form.barber} onChange={e=>setForm({...form,barber:e.target.value})}><option>Any available barber</option><option>James</option><option>Malik</option></select></label>
      <div className="form-two"><label>Date<input required type="date" min={dateToday()} value={form.date} onChange={e=>setForm({...form,date:e.target.value})}/></label><label>Available time<select required disabled={slotsLoading||availableSlots.length===0} value={form.time} onChange={e=>setForm({...form,time:e.target.value})}>{slotsLoading?<option value="">Checking availability…</option>:availableSlots.length===0?<option value="">No times available</option>:availableSlots.map(s=><option key={s}>{s}</option>)}</select></label></div>
      <label>Anything we should know? <textarea rows={3} value={form.notes} onChange={e=>setForm({...form,notes:e.target.value})} placeholder="Optional notes or preferred style"/></label>
      <button className="button button-gold submit-button" type="submit">Send booking request <ArrowUpRight size={16}/></button><small className="privacy-note">Booking requests are sent to the shop. Email confirmations will be added in a later step.</small>
    </form></div></div>}

    {galleryOpen && <div className="lightbox" onClick={()=>setGalleryOpen(null)}><button aria-label="Close image"><X/></button><img src={image(galleryOpen,1600)} alt="Expanded barbershop gallery"/></div>}

    {adminOpen && <div className="modal-backdrop" onMouseDown={e=>{if(e.target===e.currentTarget)setAdminOpen(false)}}><div className="modal admin-modal"><button className="modal-close" onClick={()=>setAdminOpen(false)} aria-label="Close"><X/></button>{!adminAuthed ? <><div className="section-kicker">THE GENT'S CLUB</div><h2>Client <em>area.</em></h2><p className="modal-intro">Sign in to manage the shop’s bookings and service menu.</p><form className="booking-form" onSubmit={login}><label>Owner password<input type="password" value={adminPassword} onChange={e=>setAdminPassword(e.target.value)} placeholder="Enter owner password"/></label><button className="button button-gold submit-button">Open dashboard <ArrowUpRight size={16}/></button><small className="privacy-note">Set ADMIN_PASSWORD in the backend environment before signing in.</small></form></> : <><div className="section-kicker">OWNER DASHBOARD</div><h2>Good to see <em>you.</em></h2><div className="dashboard-stats"><div><b>{bookings.length}</b><small>Booking requests</small></div><div><b>{bookings.filter(b=>(b.status??'Pending')==='Pending').length}</b><small>Awaiting confirmation</small></div><div><b>{services.length}</b><small>Services listed</small></div></div><p className="privacy-note">Demo dashboard: updates are saved by the backend. Customer emails are not sent yet.</p><h3 className="admin-heading">Appointment requests</h3>{bookings.length===0?<p className="empty-state">No requests yet. Try the booking form to see one here.</p>:bookings.map(b=><article className="booking-row booking-row-card" key={b.id}><div className="booking-details"><b>{b.name}</b><small>{b.service} · {b.date} · {b.time} · {b.barber}</small><small>{b.phone} {b.email && `· ${b.email}`}</small>{b.notes&&<small>Note: {b.notes}</small>}<label className="status-control">Status<select value={b.status ?? 'Pending'} onChange={e=>updateStatus(b,e.target.value as BookingStatus)}><option>Pending</option><option>Confirmed</option><option>Cancelled</option><option>Completed</option></select></label>{editingBooking===b.id&&bookingEdit&&<form className="booking-edit" onSubmit={e=>{e.preventDefault();void saveBooking(bookingEdit)}}><label>Customer name<input required value={bookingEdit.name} onChange={e=>setBookingEdit({...bookingEdit,name:e.target.value})}/></label><label>Phone<input required type="tel" value={bookingEdit.phone} onChange={e=>setBookingEdit({...bookingEdit,phone:e.target.value})}/></label><label>Email<input type="email" value={bookingEdit.email} onChange={e=>setBookingEdit({...bookingEdit,email:e.target.value})}/></label><label>Service<select value={bookingEdit.service} onChange={e=>setBookingEdit({...bookingEdit,service:e.target.value})}>{services.map(s=><option key={s.id}>{s.name}</option>)}</select></label><label>Barber<select value={bookingEdit.barber} onChange={e=>setBookingEdit({...bookingEdit,barber:e.target.value})}><option>Any available barber</option><option>James</option><option>Malik</option></select></label><div className="form-two"><label>Date<input required type="date" min={dateToday()} value={bookingEdit.date} onChange={e=>setBookingEdit({...bookingEdit,date:e.target.value})}/></label><label>Time<select value={bookingEdit.time} onChange={e=>setBookingEdit({...bookingEdit,time:e.target.value})}>{defaultSlots.map(s=><option key={s}>{s}</option>)}</select></label></div><div className="edit-actions"><button type="submit" className="button button-gold">Save changes</button><button type="button" className="text-button" onClick={()=>{setEditingBooking(null);setBookingEdit(null)}}>Discard</button></div></form>}</div><div className="booking-actions"><button className="text-button" onClick={()=>{setEditingBooking(editingBooking===b.id?null:b.id);setBookingEdit({...b,status:b.status??'Pending'})}}>{editingBooking===b.id?'Close':'Edit / reschedule'}</button><button className="icon-button" onClick={()=>void deleteBooking(b.id)} aria-label="Delete booking"><Trash2 size={17}/></button></div></article>)}<h3 className="admin-heading">Manage services</h3>{services.map(s=><div className="service-admin-row-wrap" key={s.id}><div className="service-admin-row"><span>{s.name} · £{s.price} · {s.duration} min</span><div className="booking-actions"><button className="text-button" onClick={()=>setServiceEdit(serviceEdit?.id===s.id?null:{...s})}>{serviceEdit?.id===s.id?'Close':'Edit'}</button><button className="icon-button" onClick={()=>void deleteService(s)} aria-label="Delete service"><Trash2 size={16}/></button></div></div>{serviceEdit?.id===s.id&&<form className="booking-edit service-edit" onSubmit={e=>{e.preventDefault();void saveService(serviceEdit)}}><label>Name<input required value={serviceEdit.name} onChange={e=>setServiceEdit({...serviceEdit,name:e.target.value})}/></label><label>Description<input value={serviceEdit.detail} onChange={e=>setServiceEdit({...serviceEdit,detail:e.target.value})}/></label><div className="form-two"><label>Price (£)<input required type="number" min="1" value={serviceEdit.price} onChange={e=>setServiceEdit({...serviceEdit,price:Number(e.target.value)})}/></label><label>Duration (minutes)<input required type="number" min="5" value={serviceEdit.duration} onChange={e=>setServiceEdit({...serviceEdit,duration:Number(e.target.value)})}/></label></div><label>Category<select value={serviceEdit.category} onChange={e=>setServiceEdit({...serviceEdit,category:e.target.value})}><option>Hair</option><option>Beard</option><option>Packages</option></select></label><button className="button button-gold submit-button">Save service</button></form>}</div>)}<form className="add-service" onSubmit={e=>{e.preventDefault();if(!newService.name||!newService.price)return;void addService({name:newService.name,detail:newService.detail,price:Number(newService.price),duration:Number(newService.duration),category:newService.category});setNewService({name:'',detail:'',price:'',duration:'30',category:'Hair'})}}><h4><Plus size={16}/> Add a service</h4><input required placeholder="Service name" value={newService.name} onChange={e=>setNewService({...newService,name:e.target.value})}/><input placeholder="Short description" value={newService.detail} onChange={e=>setNewService({...newService,detail:e.target.value})}/><div className="form-two"><input required type="number" min="1" placeholder="Price (£)" value={newService.price} onChange={e=>setNewService({...newService,price:e.target.value})}/><input type="number" min="5" placeholder="Minutes" value={newService.duration} onChange={e=>setNewService({...newService,duration:e.target.value})}/></div><select value={newService.category} onChange={e=>setNewService({...newService,category:e.target.value})}><option>Hair</option><option>Beard</option><option>Packages</option></select><button className="button button-gold submit-button">Add service</button></form><button className="logout-button" onClick={()=>{setAdminAuthed(false);setAdminToken('');setBookings([])}}><LogOut size={15}/> Close dashboard session</button></>}</div></div>}

    {toast && <div className="toast"><CheckCircle2 size={18}/>{toast}</div>}
    <button className="floating-book" onClick={()=>openBooking()}><CalendarDays size={17}/> Book now</button>
  </div>
}
