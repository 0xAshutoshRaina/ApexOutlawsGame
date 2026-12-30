import { VERSION, REJOIN_SECONDS, CODE_PATTERN } from './protocol.js';

export function inviteCode(hash) {
  const code = new URLSearchParams(hash.slice(1)).get('join')?.toUpperCase();
  return CODE_PATTERN.test(code) ? code : '';
}

export function hostAddress(text) {
  const raw = text.trim();
  try {
    const url = new URL(raw.includes('://') ? raw : `http://${raw}`);
    if (
      !['http:', 'https:'].includes(url.protocol) ||
      url.username ||
      url.password ||
      !['/', '/index.html'].includes(url.pathname) ||
      url.search
    )
      return null;
    return url.origin;
  } catch (error) {
    if (!(error instanceof TypeError)) throw error;
    return null;
  }
}

export class RoomLink {
  constructor({ receive, retrying, failed }) {
    this.receive = receive;
    this.retrying = retrying;
    this.failed = failed;
  }

  connect(origin, request) {
    this.leave();
    this.origin = origin;
    this.open(request);
  }

  open(request) {
    const endpoint = new URL('/race', this.origin);
    endpoint.protocol = endpoint.protocol === 'https:' ? 'wss:' : 'ws:';
    let socket;
    try {
      socket = new WebSocket(endpoint);
    } catch (error) {
      this.fail(`Cannot connect to ${this.origin}. ${error.message}`);
      return;
    }
    this.socket = socket;
    this.timer = setTimeout(() => this.lost(socket), 6000);
    socket.onopen = () => {
      if (this.socket === socket) this.send({ ...request, version: VERSION });
    };
    socket.onmessage = (event) => {
      if (this.socket !== socket) return;
      this.lastMessage = performance.now();
      let message;
      try {
        message = JSON.parse(event.data);
      } catch (error) {
        if (!(error instanceof SyntaxError)) throw error;
        this.fail('This is not an Apex Outlaws host.');
        return;
      }
      if (!message || typeof message.type !== 'string')
        return this.fail('Invalid reply from the race server.');
      if (message.type === 'pulse') return;
      if (!this.joined && message.type === 'error') return this.fail(message.message);
      if (!this.joined && message.type === 'welcome') {
        clearTimeout(this.timer);
        this.joined = true;
        this.deadline = 0;
        // The private reservation stays in this tab, never in a shared link.
        this.resume = { type: 'resume', code: message.code, key: message.key };
        // Detect a silent network drop even when TCP has not yet reported a close.
        let checked = this.lastMessage;
        this.watch = setInterval(() => {
          const now = performance.now();
          // Let queued packets drain after a suspended tab or a slow GPU upload.
          if (now - checked < 4000 && now - this.lastMessage > 9000) this.lost(socket);
          checked = now;
        }, 2000);
      }
      if (this.joined) this.receive(message);
    };
    socket.onclose = () => this.lost(socket);
  }

  send(data) {
    if (this.socket?.readyState !== WebSocket.OPEN) return false;
    this.socket.send(JSON.stringify(data));
    return true;
  }

  lost(socket) {
    if (this.socket !== socket) return;
    this.socket = null;
    this.joined = false;
    socket.close();
    clearInterval(this.watch);
    clearTimeout(this.timer);
    if (!this.resume)
      return this.fail(`Cannot reach ${this.origin}. Check the host address and that npm start is running.`);
    if (!this.deadline) {
      this.deadline = performance.now() + REJOIN_SECONDS * 1000;
      this.retrying();
    }
    if (performance.now() >= this.deadline) return this.fail('Connection lost. Join the room again.');
    this.timer = setTimeout(() => this.open(this.resume), 750);
  }

  fail(message) {
    this.leave();
    this.failed(message);
  }

  leave() {
    clearTimeout(this.timer);
    clearInterval(this.watch);
    if (this.joined) this.send({ type: 'leave' });
    this.socket?.close();
    this.socket = this.resume = null;
    this.deadline = 0;
    this.joined = false;
  }
}
