import assert from 'node:assert/strict'
import { afterEach, test } from 'node:test'
import { sendBookingEmail, sendEmail, sendTestEmail } from '../../server/email.mjs'

const configKeys = ['EMAILJS_SERVICE_ID', 'EMAILJS_TEMPLATE_ID', 'EMAILJS_PUBLIC_KEY', 'EMAILJS_PRIVATE_KEY', 'SHOP_NOTIFICATION_EMAIL']
const originalEnv = Object.fromEntries(configKeys.map(key => [key, process.env[key]]))
const originalFetch = globalThis.fetch
const originalConsoleError = console.error

function configureEmail() {
  process.env.EMAILJS_SERVICE_ID = 'service_test'
  process.env.EMAILJS_TEMPLATE_ID = 'template_test'
  process.env.EMAILJS_PUBLIC_KEY = 'public_test'
  process.env.EMAILJS_PRIVATE_KEY = 'private_test'
  process.env.SHOP_NOTIFICATION_EMAIL = 'shop@example.test'
}

afterEach(() => {
  for (const key of configKeys) {
    if (originalEnv[key] === undefined) delete process.env[key]
    else process.env[key] = originalEnv[key]
  }
  globalThis.fetch = originalFetch
  console.error = originalConsoleError
})

test('email returns a clear not-configured state when required EmailJS values are missing', async () => {
  delete process.env.EMAILJS_SERVICE_ID
  delete process.env.EMAILJS_TEMPLATE_ID
  delete process.env.EMAILJS_PUBLIC_KEY
  assert.deepEqual(await sendEmail({ to: 'customer@example.test', subject: 'Test', html: '<p>Hi</p>', text: 'Hi' }), {
    status: 'not_configured', reason: 'missing_configuration',
  })
})

test('EmailJS success sends expected template data without returning credentials', async () => {
  configureEmail()
  let requestBody
  globalThis.fetch = async (url, options) => {
    assert.equal(url, 'https://api.emailjs.com/api/v1.0/email/send')
    requestBody = JSON.parse(options.body)
    return new Response('OK', { status: 200 })
  }
  const result = await sendEmail({ to: 'customer@example.test', subject: 'Confirmed', html: '<p>Confirmed</p>', text: 'Confirmed' })
  assert.deepEqual(result, { status: 'sent' })
  assert.deepEqual(requestBody, {
    service_id: 'service_test',
    template_id: 'template_test',
    user_id: 'public_test',
    accessToken: 'private_test',
    template_params: {
      email: 'customer@example.test',
      to_email: 'customer@example.test',
      subject: 'Confirmed',
      website_link: 'https://gents-club-demo.vercel.app/',
      logo_url: 'https://gents-club-demo.vercel.app/favicon.svg',
      html_content: '<p>Confirmed</p>',
      message: 'Confirmed',
      order_id: 'EMAIL-TEST',
      orders: [{ image_url: 'https://gents-club-demo.vercel.app/favicon.svg', name: 'EmailJS delivery test', units: 1, price: '0.00' }],
      cost: { shipping: '0.00', tax: '0.00', total: '0.00' },
    },
  })
})

test('EmailJS provider failure is classified without exposing raw provider output', async () => {
  configureEmail()
  console.error = () => {}
  globalThis.fetch = async () => new Response('private provider detail', { status: 422 })
  assert.deepEqual(await sendEmail({ to: 'bad-address', subject: 'Test', html: '', text: '' }), {
    status: 'failed', reason: 'invalid_template_or_recipient',
  })
})

test('booking confirmation escapes customer-provided content before sending HTML', async () => {
  configureEmail()
  let requestBody
  globalThis.fetch = async (_url, options) => {
    requestBody = JSON.parse(options.body)
    return new Response('OK', { status: 200 })
  }
  const result = await sendBookingEmail({
    email: 'customer@example.test', name: 'Customer', phone: '123', service: '<script>alert(1)</script>',
    barber: 'Alex', date: '2030-01-01', time: '13:30', id: 'booking-123', emailServicePrice: 28,
  }, 'confirmed')
  assert.equal(result.status, 'sent')
  assert.equal(requestBody.template_params.subject.includes('confirmed'), true)
  assert.equal(requestBody.template_params.html_content.includes('&lt;script&gt;'), true)
  assert.equal(requestBody.template_params.html_content.includes('<script>'), false)
  assert.equal(requestBody.template_params.email, 'customer@example.test')
  assert.equal(requestBody.template_params.order_id, 'booking-123')
  assert.equal(requestBody.template_params.orders[0].name, '<script>alert(1)</script> with Alex · 2030-01-01 at 1:30 PM')
  assert.equal(requestBody.template_params.orders[0].price, '28.00')
  assert.deepEqual(requestBody.template_params.cost, { shipping: '0.00', tax: '0.00', total: '28.00' })
})

test('test-email destination is the configured shop notification address', async () => {
  configureEmail()
  let requestBody
  globalThis.fetch = async (_url, options) => {
    requestBody = JSON.parse(options.body)
    return new Response('OK', { status: 200 })
  }
  assert.deepEqual(await sendTestEmail(), { status: 'sent' })
  assert.equal(requestBody.template_params.email, 'shop@example.test')
  assert.equal(requestBody.template_params.to_email, 'shop@example.test')
  assert.match(requestBody.template_params.message, /EmailJS/)
})
