// Tin Tread relay: a tiny WebSocket room per pairing code, on Cloudflare Workers + Durable Objects (free plan).
// Phones and the big screen connect to /room/CODE; every message is passed to everyone else in the room.
// The room lives at the Cloudflare edge nearest the first person to join, so delay stays low.
import { DurableObject } from 'cloudflare:workers';

const ALLOWED = ['https://hayjorg.github.io', 'http://127.0.0.1:8080', 'http://localhost:8080'];
const MAX_PEOPLE = 8, MAX_BYTES = 2048;

export class Room extends DurableObject {
  async fetch(request) {
    const pair = new WebSocketPair();
    const [client, server] = Object.values(pair);
    if (this.ctx.getWebSockets().length >= MAX_PEOPLE) return new Response('room full', { status: 429 });
    this.ctx.acceptWebSocket(server); // hibernation: an idle room costs nothing
    return new Response(null, { status: 101, webSocket: client });
  }
  async webSocketMessage(ws, msg) {
    if (typeof msg !== 'string' || msg.length > MAX_BYTES) return;
    if (msg === 'ping') { ws.send('pong'); return; }
    for (const other of this.ctx.getWebSockets()) if (other !== ws) { try { other.send(msg); } catch (e) {} }
  }
  async webSocketClose(ws, code) { try { ws.close(code, 'bye'); } catch (e) {} }
  async webSocketError(ws) { try { ws.close(1011, 'error'); } catch (e) {} }
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url), m = url.pathname.match(/^\/room\/([A-Z]{4})$/);
    if (!m) return new Response('Tin Tread relay', { status: 200 });
    if (request.headers.get('Upgrade') !== 'websocket') return new Response('expected websocket', { status: 426 });
    const origin = request.headers.get('Origin') || '';
    if (!ALLOWED.includes(origin)) return new Response('forbidden', { status: 403 });
    return env.ROOMS.getByName(m[1]).fetch(request);
  }
};
