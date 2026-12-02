// 工作坊同步伺服器
// 每個房間（room）是一個 Durable Object，所有連進來的手機與講師端透過 WebSocket 共用同一份狀態。
// 只有帶正確 HOST_KEY 的連線能翻頁、請大家回到同步；其他人只能送出完成標記、投票與網址。
import { DurableObject } from "cloudflare:workers";

const clean = (s, n = 40) => String(s ?? "").replace(/[^\w-]/g, "").slice(0, n);

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname.endsWith("/ws")) {
      if (request.headers.get("Upgrade") !== "websocket") {
        return new Response("需要 WebSocket 連線", { status: 426 });
      }
      const room = clean(url.searchParams.get("room"));
      const allowed = (env.ALLOWED_ROOMS || "").split(",").map((s) => s.trim()).filter(Boolean);
      if (!room || (allowed.length && !allowed.includes(room))) {
        return new Response("找不到這個房間", { status: 404 });
      }
      const stub = env.ROOM.get(env.ROOM.idFromName(room));
      return stub.fetch(request);
    }
    return env.ASSETS.fetch(request);
  },
};

export class Room extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.env = env;
    this.st = null;
    // 用戶端每 25 秒送一次 ping，自動回 pong，不會喚醒物件、也不計費
    this.ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair("ping", "pong"));
  }

  async load() {
    if (!this.st) {
      this.st = (await this.ctx.storage.get("state")) || { slide: 0, recall: 0, marks: {}, sites: {} };
    }
    return this.st;
  }

  closed() {
    const t = Date.parse(this.env.CLOSE_AFTER || "");
    return Number.isFinite(t) && Date.now() > t;
  }

  async fetch(request) {
    const url = new URL(request.url);
    const uid = clean(url.searchParams.get("uid")) || crypto.randomUUID();
    let role = url.searchParams.get("role") === "host" ? "host" : "audience";
    let badKey = false;
    if (role === "host" && (!this.env.HOST_KEY || url.searchParams.get("key") !== this.env.HOST_KEY)) {
      role = "audience";
      badKey = true;
    }

    const pair = new WebSocketPair();
    const [client, server] = Object.values(pair);
    this.ctx.acceptWebSocket(server);
    server.serializeAttachment({ uid, role });
    if (badKey) server.send(JSON.stringify({ type: "error", code: "bad_key" }));

    await this.broadcast();
    return new Response(null, { status: 101, webSocket: client });
  }

  async webSocketMessage(ws, message) {
    if (typeof message !== "string" || message.length > 2000) return;
    let m;
    try {
      m = JSON.parse(message);
    } catch {
      return;
    }
    if (this.closed()) return;

    const who = ws.deserializeAttachment() || {};
    const st = await this.load();
    let changed = false;

    if (m.type === "slide" && who.role === "host" && Number.isInteger(m.n) && m.n >= 0 && m.n < 200) {
      st.slide = m.n;
      changed = true;
    } else if (m.type === "recall" && who.role === "host") {
      st.recall = Date.now();
      changed = true;
    } else if (m.type === "mark") {
      const slide = clean(m.slide);
      const val = typeof m.val === "number" ? m.val : String(m.val ?? "").slice(0, 40);
      if (slide && who.uid) {
        (st.marks[slide] ||= {})[who.uid] = val;
        changed = true;
      }
    } else if (m.type === "site" && m.data && who.uid) {
      const link = String(m.data.url || "").slice(0, 300);
      const room = st.sites[who.uid] || Object.keys(st.sites).length < 300;
      if (/^https?:\/\//.test(link) && room) {
        st.sites[who.uid] = { name: String(m.data.name || "").slice(0, 40), url: link, t: Date.now() };
        changed = true;
      }
    }

    if (changed) {
      await this.ctx.storage.put("state", st);
      await this.broadcast();
    }
  }

  async webSocketClose(ws, code) {
    try {
      ws.close(code, "bye");
    } catch {}
    await this.broadcast(ws);
  }

  async webSocketError(ws) {
    await this.broadcast(ws);
  }

  async broadcast(except) {
    const st = await this.load();
    const sockets = this.ctx.getWebSockets().filter((w) => w !== except);
    const audience = new Set();
    for (const w of sockets) {
      const a = w.deserializeAttachment();
      if (a && a.role === "audience") audience.add(a.uid);
    }
    const payload = JSON.stringify({ type: "state", state: { ...st, audience: audience.size } });
    for (const w of sockets) {
      try {
        w.send(payload);
      } catch {}
    }
  }
}
