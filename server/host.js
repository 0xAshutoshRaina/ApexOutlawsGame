import { readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { WebSocket, WebSocketServer } from 'ws';
import { TICK_RATE } from '../src/network/protocol.js';
import { Rooms } from './rooms.js';

export function createHost({ rooms = new Rooms(), lan } = {}) {
  const html = readFileSync(new URL('../index.html', import.meta.url));
  const server = createServer((req, res) => {
    const path = req.url.split('?')[0];
    if (path === '/favicon.ico') return res.writeHead(204).end();
    if (!['GET', 'HEAD'].includes(req.method) || !['/', '/index.html'].includes(path))
      return res.writeHead(404).end('Not found');
    res.writeHead(200, {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'no-store',
      'Referrer-Policy': 'no-referrer',
      'X-Content-Type-Options': 'nosniff'
    });
    res.end(html);
  });
  const sockets = new WebSocketServer({ noServer: true, maxPayload: 1024, perMessageDeflate: false });
  server.on('upgrade', (req, socket, head) => {
    const { origin, host } = req.headers;
    const allowed =
      !origin || origin === 'null' || origin === `http://${host}` || origin === `https://${host}`;
    if (req.url !== '/race' || !allowed || sockets.clients.size >= 256) {
      socket.end('HTTP/1.1 403 Forbidden\r\nConnection: close\r\n\r\n');
      return;
    }
    sockets.handleUpgrade(req, socket, head, (ws) => {
      const peer = {
        lan: /^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/.test(host) ? lan : undefined,
        close: () => ws.close(1000),
        send(data) {
          if (ws.readyState !== WebSocket.OPEN) return;
          if (ws.bufferedAmount > 512 * 1024) return ws.terminate();
          if (data.type === 'frame' && ws.bufferedAmount > 64 * 1024) return;
          ws.send(JSON.stringify(data));
        }
      };
      const joined = setTimeout(() => {
        if (!peer.member) ws.close(1008, 'Join timeout');
      }, 10000);
      let budget = 120,
        since = performance.now();
      ws.alive = true;
      ws.on('pong', () => (ws.alive = true));
      ws.on('message', (payload, binary) => {
        if (ws.readyState !== WebSocket.OPEN) return;
        const now = performance.now();
        budget = Math.min(120, budget + (now - since) * 0.08) - 1;
        since = now;
        if (binary || budget < 0) return ws.close(1008, 'Invalid message stream');
        let message;
        try {
          message = JSON.parse(payload.toString());
        } catch (error) {
          if (!(error instanceof SyntaxError)) throw error;
          return ws.close(1007, 'Expected JSON');
        }
        rooms.receive(peer, message);
      });
      ws.on('close', () => {
        clearTimeout(joined);
        rooms.disconnect(peer);
      });
      ws.on('error', (error) => console.warn('Rider connection:', error.message));
    });
  });

  let loop, heartbeat;
  server.on('listening', () => {
    const period = 1000 / TICK_RATE;
    let next = performance.now() + period;
    loop = setInterval(() => {
      const now = performance.now();
      next = Math.max(next, now - 250);
      while (next <= now) {
        rooms.step();
        next += period;
      }
    }, period);
    heartbeat = setInterval(() => {
      for (const ws of sockets.clients) {
        if (!ws.alive) ws.terminate();
        else {
          ws.alive = false;
          ws.ping();
          if (ws.readyState === WebSocket.OPEN) ws.send('{"type":"pulse"}');
        }
      }
    }, 5000);
  });
  server.on('close', () => {
    clearInterval(loop);
    clearInterval(heartbeat);
    sockets.close();
  });
  return server;
}
