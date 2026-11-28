import { createServer } from 'node:http'
import { handleApiRequest } from './api-handler.mjs'

const port = Number(process.env.PORT || 3001)

async function toWebRequest(request) {
  const url = new URL(request.url || '/', `http://${request.headers.host || 'localhost'}`)
  const hasBody = !['GET', 'HEAD'].includes(request.method || 'GET')
  const chunks = hasBody ? [] : null
  if (chunks) for await (const chunk of request) chunks.push(chunk)
  return new Request(url, {
    method: request.method,
    headers: request.headers,
    ...(chunks ? { body: Buffer.concat(chunks) } : {}),
  })
}

const server = createServer(async (incoming, outgoing) => {
  try {
    const response = await handleApiRequest(await toWebRequest(incoming))
    outgoing.writeHead(response.status, Object.fromEntries(response.headers.entries()))
    outgoing.end(Buffer.from(await response.arrayBuffer()))
  } catch (error) {
    console.error(error)
    outgoing.writeHead(500, { 'Content-Type': 'application/json; charset=utf-8' })
    outgoing.end(JSON.stringify({ error: 'Server error.' }))
  }
})

server.listen(port, () => console.log(`Barbershop API listening on http://localhost:${port}`))
