const resendEndpoint = 'https://api.resend.com/emails'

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

export async function sendEmail({ to, subject, html, text }) {
  const apiKey = process.env.RESEND_API_KEY
  const from = process.env.EMAIL_FROM
  if (!apiKey || !from) return { status: 'not_configured', reason: 'missing_configuration' }

  try {
    const response = await fetch(resendEndpoint, {
      method: 'POST',
      headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from, to: [to], subject, html, text }),
    })
    if (!response.ok) {
      const detail = await response.json().catch(() => ({}))
      const reason = response.status === 401 ? 'invalid_api_key'
        : response.status === 403 ? 'sender_not_verified'
          : response.status === 422 ? 'invalid_email_or_sender'
            : response.status === 429 ? 'rate_limited'
              : response.status >= 500 ? 'provider_unavailable' : 'provider_rejected'
      // Log the provider's explanation for server-side diagnosis. Never send its raw
      // response to the browser because it may contain customer or account details.
      console.error('Email provider rejected the request:', { status: response.status, name: detail.name || 'unknown', message: detail.message || 'No details provided' })
      return { status: 'failed', reason }
    }
    return { status: 'sent' }
  } catch (error) {
    console.error('Email provider request failed:', error instanceof Error ? error.message : 'network error')
    return { status: 'failed', reason: 'network_error' }
  }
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
  })
}

export async function sendTestEmail() {
  const to = process.env.SHOP_NOTIFICATION_EMAIL
  if (!to) return { status: 'not_configured' }
  return sendEmail({
    to,
    subject: "Test email · The Gent's Club",
    html: '<div style="font-family:Arial,sans-serif;max-width:560px;margin:auto;color:#24211b"><div style="background:#171612;padding:24px;color:#f4efe5"><p style="margin:0 0 8px;color:#c8a66a;letter-spacing:2px;font-size:11px">THE GENT\'S CLUB</p><h1 style="margin:0;font-size:25px;font-weight:500">Email is connected.</h1></div><div style="padding:24px;background:#fffdf8"><p>This test confirms that the booking website can send email through Resend.</p></div></div>',
    text: "Email is connected. This test confirms that The Gent's Club website can send email through Resend.",
  })
}
