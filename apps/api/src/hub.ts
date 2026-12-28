// Live update hub. A Durable Object keeps the open event streams, so a
// publish reaches every connected visitor and Admin Studio tab at once,
// with no rebuild or manual refresh.

import { DurableObject } from 'cloudflare:workers'

const enc = new TextEncoder()

export class ContentHub extends DurableObject {
  private writers = new Map<WritableStreamDefaultWriter<Uint8Array>, ReturnType<typeof setInterval>>()

  private drop(writer: WritableStreamDefaultWriter<Uint8Array>) {
    const timer = this.writers.get(writer)
    if (timer) clearInterval(timer)
    this.writers.delete(writer)
    writer.close().catch(() => undefined)
  }

  async fetch(request: Request): Promise<Response> {
    const url = new URL(request.url)

    if (url.pathname === '/stream') {
      const { readable, writable } = new TransformStream<Uint8Array>()
      const writer = writable.getWriter()
      writer.write(enc.encode('retry: 3000\n\nevent: hello\ndata: {"ok":true}\n\n')).catch(() => undefined)
      const timer = setInterval(() => {
        writer.write(enc.encode(': ping\n\n')).catch(() => this.drop(writer))
      }, 25000)
      this.writers.set(writer, timer)
      request.signal?.addEventListener('abort', () => this.drop(writer))
      return new Response(readable, {
        headers: {
          'Content-Type': 'text/event-stream',
          'Cache-Control': 'no-cache, no-transform',
          Connection: 'keep-alive'
        }
      })
    }

    if (url.pathname === '/broadcast' && request.method === 'POST') {
      const { event, data } = (await request.json()) as { event: string; data: unknown }
      const payload = enc.encode(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`)
      for (const writer of [...this.writers.keys()]) {
        writer.write(payload).catch(() => this.drop(writer))
      }
      return new Response('ok')
    }

    return new Response('Not found', { status: 404 })
  }
}
