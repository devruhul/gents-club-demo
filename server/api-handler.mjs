import { createOwnerToken, isOwnerToken, passwordMatches } from './auth.mjs'
import { sendBookingEmail, sendShopBookingAlert, sendTestEmail } from './email.mjs'
import { addBooking, getAvailableSlots, getBooking, getBookings, getServices, isPersistentStoreReady, removeBooking, removeService, saveService, updateBooking } from './store.mjs'

const bookingStatuses = new Set(['Pending', 'Confirmed', 'Cancelled', 'Completed'])
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

function json(data, status = 200) {
  return Response.json(data, { status, headers: { 'Cache-Control': 'no-store' } })
}

async function readBody(request) {
  try { return await request.json() }
  catch { throw Object.assign(new Error('Invalid JSON body.'), { status: 400 }) }
}

function isAuthorized(request) {
  const authorization = request.headers.get('authorization') || ''
  return isOwnerToken(authorization.replace(/^Bearer\s+/i, ''))
}

function emailFailureMessage(reason) {
  switch (reason) {
    case 'missing_configuration': return 'Email is not configured in the deployment environment.'
    case 'invalid_credentials': return 'EmailJS rejected the credentials. Check the EmailJS public/private keys in Vercel.'
    case 'account_rejected': return 'EmailJS rejected this account or template request. Check your EmailJS dashboard settings.'
    case 'invalid_template_or_recipient': return 'EmailJS rejected the template or recipient. Check the EmailJS template fields and email address.'
    case 'rate_limited': return 'EmailJS is rate limiting email. Try again shortly.'
    case 'network_error':
    case 'provider_unavailable': return 'EmailJS is temporarily unavailable. Try again later.'
    default: return 'EmailJS rejected the email. Check the server logs for details.'
  }
}

async function withEmailServicePrice(booking) {
  try {
    const service = (await getServices()).find(item => item.name === booking.service)
    return { ...booking, emailServicePrice: service?.price ?? 0 }
  } catch {
    return { ...booking, emailServicePrice: 0 }
  }
}

export async function handleApiRequest(request) {
  if (request.method === 'OPTIONS') return new Response(null, { status: 204 })
  const url = new URL(request.url)
  const path = url.pathname
  if (!isPersistentStoreReady() && path.startsWith('/api/') && path !== '/api/health' && path !== '/api/admin/test-email') {
    return json(
      {
        error:
          "Production database is not configured. Set SUPABASE_URL and either SUPABASE_SECRET_KEY or SUPABASE_SERVICE_ROLE_KEY in Vercel.",
      },
      503,
    );
  }
  try {
    if (request.method === 'GET' && (path === '/' || path === '/api')) return json({
      name: "The Gent's Club API",
      status: 'online',
      routes: ['GET /api/health', 'GET /api/services', 'GET /api/availability', 'POST /api/bookings', 'POST /api/admin/login', 'GET /api/admin/bookings'],
    })
    if (request.method === 'GET' && path === '/api/health') return json({ ok: true, storageConfigured: isPersistentStoreReady() })
    if (request.method === 'GET' && path === '/api/services') return json(await getServices())
    if (request.method === 'GET' && path === '/api/availability') {
      const { date, service, barber = 'Any available barber' } = Object.fromEntries(url.searchParams)
      if (!date || !service) return json({ error: 'Date and service are required.' }, 400)
      return json({ slots: await getAvailableSlots({ date, service, barber }) })
    }
    if (request.method === 'POST' && path === '/api/bookings') {
      const input = await readBody(request)
      if (!input.name?.trim() || !input.phone?.trim() || !input.email?.trim() || !input.date || !input.time || !input.service) {
        return json({ error: 'Name, phone, email, service, date and time are required.' }, 400)
      }
      if (!emailPattern.test(input.email)) return json({ error: 'Enter a valid email address to receive booking updates.' }, 400)
      if (input.date < new Date().toISOString().slice(0, 10)) return json({ error: 'Choose a future date.' }, 400)
      const booking = await addBooking({
        name: input.name.trim(), phone: input.phone.trim(), email: input.email.trim(),
        service: input.service, barber: input.barber || 'Any available barber', date: input.date,
        time: input.time, notes: String(input.notes || '').trim(),
      })
      const emailBooking = await withEmailServicePrice(booking)
      const results = await Promise.allSettled([sendBookingEmail(emailBooking, 'request'), sendShopBookingAlert(emailBooking)])
      const emailStatuses = results.map(result => result.status === 'fulfilled' ? result.value.status : 'failed')
      if (emailStatuses.includes('failed')) console.error('A booking notification could not be delivered.')
      return json({ ...booking, emailNotification: emailStatuses[0], shopNotification: emailStatuses[1] }, 201)
    }
    if (request.method === 'POST' && path === '/api/admin/login') {
      const input = await readBody(request)
      if (!passwordMatches(input.password)) return json({ error: 'Invalid owner password.' }, 401)
      return json({ token: createOwnerToken(), expiresIn: 28800 })
    }
    if (path.startsWith('/api/admin/') && !isAuthorized(request)) return json({ error: 'Owner sign-in required.' }, 401)
    if (request.method === 'POST' && path === '/api/admin/test-email') {
      const result = await sendTestEmail()
      if (result.status === 'not_configured') return json({ error: 'Configure EMAILJS_SERVICE_ID, EMAILJS_TEMPLATE_ID, EMAILJS_PUBLIC_KEY and SHOP_NOTIFICATION_EMAIL in the deployment environment.' }, 503)
      if (result.status === 'failed') return json({ error: emailFailureMessage(result.reason) }, 502)
      return json({ status: 'sent' })
    }
    if (request.method === 'GET' && path === '/api/admin/bookings') return json(await getBookings())

    const bookingMatch = path.match(/^\/api\/admin\/bookings\/([^/]+)$/)
    if (bookingMatch && request.method === 'PATCH') {
      const input = await readBody(request)
      if (input.status && !bookingStatuses.has(input.status)) return json({ error: 'Invalid booking status.' }, 400)
      const id = decodeURIComponent(bookingMatch[1])
      const previous = await getBooking(id)
      if (!previous) return json({ error: 'Booking not found.' }, 404)
      const booking = await updateBooking(id, input)
      const emailBooking = await withEmailServicePrice(booking)
      const scheduleChanged = ['date', 'time', 'service', 'barber'].some(field => input[field] !== undefined && input[field] !== previous[field])
      let emailNotification = 'not_needed'
      let emailFailureReason
      if (booking.email && input.status === 'Confirmed' && previous.status !== 'Confirmed') {
        const result = await sendBookingEmail(emailBooking, 'confirmed')
        emailNotification = result.status
        emailFailureReason = result.reason
      } else if (booking.email && input.status === 'Cancelled' && previous.status !== 'Cancelled') {
        const result = await sendBookingEmail(emailBooking, 'cancelled')
        emailNotification = result.status
        emailFailureReason = result.reason
      } else if (booking.email && scheduleChanged && booking.status === 'Confirmed') {
        const result = await sendBookingEmail(emailBooking, 'rescheduled')
        emailNotification = result.status
        emailFailureReason = result.reason
      }
      return json({ ...booking, emailNotification, emailFailureReason })
    }
    if (bookingMatch && request.method === 'DELETE') return await removeBooking(decodeURIComponent(bookingMatch[1]))
      ? json({ ok: true }) : json({ error: 'Booking not found.' }, 404)

    if (request.method === 'POST' && path === '/api/admin/services') {
      const input = await readBody(request)
      if (!input.name?.trim() || !Number.isFinite(Number(input.price)) || !Number.isFinite(Number(input.duration))) return json({ error: 'Service name, price and duration are required.' }, 400)
      return json(await saveService({ ...input, name: input.name.trim(), price: Number(input.price), duration: Number(input.duration) }), 201)
    }
    const serviceMatch = path.match(/^\/api\/admin\/services\/([^/]+)$/)
    if (serviceMatch && request.method === 'PATCH') {
      const input = await readBody(request)
      const service = await saveService({ ...input, id: Number(serviceMatch[1]), price: Number(input.price), duration: Number(input.duration) })
      return service ? json(service) : json({ error: 'Service not found.' }, 404)
    }
    if (serviceMatch && request.method === 'DELETE') return await removeService(serviceMatch[1])
      ? json({ ok: true }) : json({ error: 'Service not found.' }, 404)

    if (path.startsWith('/api/')) return json({ error: 'API route not found.', hint: 'Open / for the API route list.' }, 404)
    return json({ error: 'Not found.' }, 404)
  } catch (error) {
    console.error(error)
    return json({ error: error.status ? error.message : 'Server error.' }, error.status || 500)
  }
}
