const emailJsEndpoint = 'https://api.emailjs.com/api/v1.0/email/send'
const minimumSendIntervalMs = 1_050
let emailQueue = Promise.resolve()
let lastSendStartedAt = 0

function escapeHtml(value = '') {
  return String(value).replace(/[&<>"']/g, character => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  })[character])
}

function prettyTime(value) {
  const [hourText, minute] = value.split(':')
  const hour = Number(hourText)
  return `${hour % 12 || 12}:${minute} ${hour >= 12 ? 'PM' : 'AM'}`
}

function bookingDetails(booking) {
  return [
    ['Service', booking.service],
    ['Barber', booking.barber],
    ['Date', booking.date],
    ['Time', prettyTime(booking.time)],
    ['Name', booking.name],
    ['Phone', booking.phone],
  ]
}

function emailMarkup(title, message, booking, includeCustomerDetails = false) {
  const rows = bookingDetails(booking)
    .filter(([label]) => includeCustomerDetails || !['Name', 'Phone'].includes(label))
    .map(([label, value]) => `<tr><th style="padding:10px;text-align:left;color:#786b53;border-bottom:1px solid #e9e2d4">${escapeHtml(label)}</th><td style="padding:10px;border-bottom:1px solid #e9e2d4">${escapeHtml(value)}</td></tr>`)
    .join('')
  return `<div style="font-family:Arial,sans-serif;max-width:560px;margin:auto;color:#24211b"><div style="background:#171612;padding:24px;color:#f4efe5"><p style="margin:0 0 8px;color:#c8a66a;letter-spacing:2px;font-size:11px">THE GENT'S CLUB</p><h1 style="margin:0;font-size:25px;font-weight:500">${escapeHtml(title)}</h1></div><div style="padding:24px;background:#fffdf8"><p style="line-height:1.6">${escapeHtml(message)}</p><table style="width:100%;border-collapse:collapse">${rows}</table><p style="margin:22px 0 0;color:#68645d;font-size:13px">Need help? Reply to this email or call the shop.</p></div></div>`
}

function queueSend(send) {
  const result = emailQueue.then(async () => {
    const waitMs = Math.max(0, minimumSendIntervalMs - (Date.now() - lastSendStartedAt))
    if (waitMs) await new Promise(resolve => setTimeout(resolve, waitMs))
    lastSendStartedAt = Date.now()
    return send()
  })
  emailQueue = result.catch(() => {})
  return result
}

function templateParams({ to, subject, html, text, booking }) {
  const amount = Number.isFinite(Number(booking?.emailServicePrice)) ? Number(booking.emailServicePrice) : 0
  const appointmentLine = booking
    ? `${booking.service} with ${booking.barber} · ${booking.date} at ${prettyTime(booking.time)}`
    : 'EmailJS delivery test'
  const orderId = booking?.id || 'EMAIL-TEST'
  return {
    // `email` matches the supplied template footer and can also be used as its To Email.
    // Keep `to_email` as an alias for existing EmailJS templates.
    email: to,
    to_email: to,
    subject,
    website_link: 'https://gents-club-demo.vercel.app/',
    logo_url: 'https://gents-club-demo.vercel.app/favicon.svg',
    html_content: html,
    message: text,
    order_id: orderId,
    orders: [{
      image_url: 'https://gents-club-demo.vercel.app/favicon.svg',
      name: appointmentLine,
      units: 1,
      price: amount.toFixed(2),
    }],
    cost: { shipping: '0.00', tax: '0.00', total: amount.toFixed(2) },
  }
}

function failureReason(status) {
  if (status === 401) return 'invalid_credentials'
  if (status === 403) return 'account_rejected'
  if (status === 422) return 'invalid_template_or_recipient'
  if (status === 429) return 'rate_limited'
  if (status >= 500) return 'provider_unavailable'
  return 'provider_rejected'
}

export async function sendEmail({ to, subject, html, text, booking }) {
  const serviceId = process.env.EMAILJS_SERVICE_ID
  const templateId = process.env.EMAILJS_TEMPLATE_ID
  const publicKey = process.env.EMAILJS_PUBLIC_KEY
  const privateKey = process.env.EMAILJS_PRIVATE_KEY
  if (!serviceId || !templateId || !publicKey) return { status: 'not_configured', reason: 'missing_configuration' }

  return queueSend(async () => {
    try {
      const response = await fetch(emailJsEndpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          service_id: serviceId,
          template_id: templateId,
          user_id: publicKey,
          ...(privateKey ? { accessToken: privateKey } : {}),
          template_params: templateParams({ to, subject, html, text, booking }),
        }),
      })
      if (!response.ok) {
        const reason = failureReason(response.status)
        console.error('EmailJS rejected the request:', { status: response.status, reason })
        return { status: 'failed', reason }
      }
      return { status: 'sent' }
    } catch (error) {
      console.error('EmailJS request failed:', error instanceof Error ? error.message : 'network error')
      return { status: 'failed', reason: 'network_error' }
    }
  })
}

export async function sendBookingEmail(booking, kind) {
  const emailCopy = {
    request: ['We have received your booking request', 'Thanks for getting in touch. Your appointment is a request and is not confirmed until the shop replies.'],
    confirmed: ['Your appointment is confirmed', 'Your booking is confirmed. We look forward to seeing you.'],
    rescheduled: ['Your appointment has been updated', 'The shop has updated your appointment. Please check the new details below.'],
    cancelled: ['Your appointment has been cancelled', 'The shop has cancelled this appointment. Please contact us if you would like to arrange another time.'],
  }
  const [subject, message] = emailCopy[kind]
  return sendEmail({
    to: booking.email,
    subject: `${subject} · The Gent's Club`,
    html: emailMarkup(subject, message, booking),
    text: `${message}\n\n${booking.service} with ${booking.barber}\n${booking.date} at ${prettyTime(booking.time)}\n\nThe Gent's Club`,
    booking,
  })
}

export async function sendShopBookingAlert(booking) {
  const to = process.env.SHOP_NOTIFICATION_EMAIL
  if (!to) return { status: 'not_configured' }
  return sendEmail({
    to,
    subject: `New appointment request: ${booking.name} · ${booking.date} ${prettyTime(booking.time)}`,
    html: emailMarkup('New booking request', 'A customer has requested an appointment.', booking, true),
    text: `${booking.name} requested ${booking.service} with ${booking.barber} on ${booking.date} at ${prettyTime(booking.time)}. Phone: ${booking.phone}. Email: ${booking.email}.`,
    booking,
  })
}

export async function sendTestEmail() {
  const to = process.env.SHOP_NOTIFICATION_EMAIL
  if (!to) return { status: 'not_configured' }
  return sendEmail({
    to,
    subject: "Test email · The Gent's Club",
    html: '<div style="font-family:Arial,sans-serif;max-width:560px;margin:auto;color:#24211b"><div style="background:#171612;padding:24px;color:#f4efe5"><p style="margin:0 0 8px;color:#c8a66a;letter-spacing:2px;font-size:11px">THE GENT\'S CLUB</p><h1 style="margin:0;font-size:25px;font-weight:500">Email is connected.</h1></div><div style="padding:24px;background:#fffdf8"><p>This test confirms that the booking website can send email through EmailJS.</p></div></div>',
    text: "Email is connected. This test confirms that The Gent's Club website can send email through EmailJS.",
  })
}
