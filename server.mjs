import { createServer } from "node:http";
import { randomUUID, createHash } from "node:crypto";
import { DatabaseSync } from "node:sqlite";
import { WebSocketServer } from "ws";
import sirv from "sirv";

const db = new DatabaseSync(process.env.CITY_DB || "riverline.sqlite");
db.exec(
  "CREATE TABLE IF NOT EXISTS citizens (id TEXT PRIMARY KEY,xp INTEGER,credits INTEGER,leg INTEGER)",
);
const save = db.prepare("INSERT OR REPLACE INTO citizens VALUES (?,?,?,?)");
const read = db.prepare("SELECT xp,credits,leg FROM citizens WHERE id=?");
const server = createServer(sirv("dist"));
const wss = new WebSocketServer({
  server,
  path: "/city",
  maxPayload: 1024,
  verifyClient: ({ origin, req }) =>
    origin === (process.env.CITY_ORIGIN || "http://" + req.headers.host),
});
const epoch = Date.now();
const players = new Map();
const stops = [
  [4388, 7785, "พัสดุด่วน"],
  [4430, 7782, "ร้านสะดวกซื้อ"],
  [4472, 7785, "คลินิก"],
  [4416, 7805, "ป้ายรถเมล์"],
];
const send = (s, data) => {
  if (s.readyState === 1 && s.bufferedAmount < 65536)
    s.send(JSON.stringify(data));
};
function broadcast(room, data) {
  for (const [s, p] of players) if (p.room === room) send(s, data);
}
const state = (p) => ({
  id: p.id,
  name: p.name,
  x: p.x,
  y: p.y,
  z: p.z,
  yaw: p.yaw,
  ride: p.ride,
  hp: p.hp,
  score: p.score,
  admin: p.admin,
  level: 1 + Math.floor(p.xp / 100),
});
function account(s, p) {
  send(s, {
    type: "account",
    hour: (16.5 + (Date.now() - epoch) / 60000) % 24,
    xp: p.xp,
    credits: p.credits,
    stop: stops[p.leg],
    id: p.id,
    room: p.room,
  });
}
function award(s, p, xp, credits) {
  p.xp += xp;
  p.credits += credits;
  save.run(p.key, p.xp, p.credits, p.leg);
  account(s, p);
}
wss.on("connection", (s) => {
  let p,
    count = 0,
    start = Date.now();
  s.alive = true;
  s.on("pong", () => (s.alive = true));
  s.on("error", () => s.terminate());
  s.on("close", () => players.delete(s));
  s.on("message", (raw) => {
    const now = Date.now();
    if (now - start >= 1000) {
      count = 0;
      start = now;
    }
    if (++count > 40) return s.close(1008);
    let m;
    try {
      m = JSON.parse(raw);
    } catch {
      return s.close(1007);
    }
    if (!m || typeof m !== "object") return;
    if (!p) {
      if (
        m.type !== "join" ||
        !["RP", "DM"].includes(m.room) ||
        typeof m.token !== "string" ||
        !/^[-\da-f]{36}$/.test(m.token)
      )
        return s.close(1008);
      const key = createHash("sha256").update(m.token).digest("hex");
      const all = [...players.values()];
      if (all.some((a) => a.key === key)) return s.close(4001);
      if (all.filter((a) => a.room === m.room).length >= 32)
        return s.close(4002);
      p = {
        key,
        id: randomUUID().slice(0, 8),
        room: m.room,
        name: String(m.name || "คนเมือง")
          .replace(/[\p{C}]/gu, "")
          .slice(0, 22),
        admin: false,
        x: -1,
        y: 0,
        z: 18,
        yaw: 0,
        hp: 100,
        score: 0,
        ride: "",
        hit: 0,
        shield: 0,
        chat: 0,
        login: 0,
        last: 0,
        delivery: now,
        xp: 0,
        credits: 0,
        leg: 0,
        ...read.get(key),
      };
      players.set(s, p);
      account(s, p);
      return;
    }
    if (
      m.type === "move" &&
      [m.x, m.z, m.y, m.yaw].every(Number.isFinite) &&
      ((Math.abs(m.x) <= 1801 && m.z >= -1050 && m.z <= 1550) ||
       (Math.abs(m.x) <= 8000 && m.z >= 4000 && m.z <= 20000)) &&
      Math.abs(m.y) < 40 &&
      Math.abs(m.yaw) < 1e6
    ) {
      if (
        p.last &&
        Math.hypot(m.x - p.x, m.z - p.z) > 6 + 0.09 * (now - p.last)
      )
        return;
      Object.assign(p, {
        x: m.x,
        z: m.z,
        y: m.y,
        yaw: m.yaw,
        last: now,
        ride: ["car", "motorcycle"].includes(m.ride) ? m.ride : "",
      });
      const [x, z] = stops[p.leg];
      if (
        p.room === "RP" &&
        now - p.delivery >= 4000 &&
        Math.hypot(x - p.x, z - p.z) < 9
      ) {
        p.delivery = now;
        p.leg = (p.leg + 1) % stops.length;
        award(s, p, 25, 120);
      }
    }
    if (
      m.type === "punch" &&
      p.room === "DM" &&
      !p.ride &&
      now - p.hit >= 550 &&
      now > p.shield &&
      now - p.last < 2000
    ) {
      p.hit = now;
      let target,
        dist = 3;
      for (const q of players.values()) {
        if (
          q === p ||
          q.room !== p.room ||
          q.shield > now ||
          now - q.last > 2000 ||
          q.ride
        )
          continue;
        const d = Math.hypot(q.x - p.x, q.y - p.y, q.z - p.z);
        if (d < dist) {
          target = q;
          dist = d;
        }
      }
      if (target && (target.hp -= 25) <= 0) {
        target.hp = 100;
        target.shield = now + 5000;
        p.score++;
        broadcast(p.room, {
          type: "chat",
          text: p.name + " +1 • " + target.name + " พัก 5 วินาที",
        });
      }
    }
    if (
      m.type === "chat" &&
      typeof m.text === "string" &&
      m.text.trim() &&
      now - p.chat > 900 &&
      !p.muted
    ) {
      p.chat = now;
      broadcast(p.room, {
        type: "chat",
        text: p.name + " · " + m.text.trim().slice(0, 140),
      });
    }
    if (m.type === "admin" && now - p.login > 3000) {
      p.login = now;
      p.admin = !!process.env.CITY_ADMIN && m.secret === process.env.CITY_ADMIN;
      send(s, {
        type: "chat",
        text: p.admin ? "เปิดสิทธิ์ผู้ดูแลแล้ว" : "ตรวจสอบรหัสผู้ดูแล",
      });
    }
    if (p.admin && ["kick", "mute"].includes(m.type))
      for (const [client, q] of players) {
        if (q.room === p.room && q.id === m.id && !q.admin) {
          if (m.type === "kick") client.close(4003);
          else {
            q.muted = !q.muted;
            broadcast(p.room, {
              type: "chat",
              text: q.name + (q.muted ? " ปิดแชตแล้ว" : " เปิดแชตแล้ว"),
            });
          }
        }
      }
  });
});
setInterval(() => {
  for (const room of ["RP", "DM"]) {
    const list = [...players.values()]
      .filter((p) => p.room === room)
      .map(state);
    if (list.length) broadcast(room, { type: "frame", list });
  }
}, 125);
setInterval(() => {
  for (const s of wss.clients) {
    if (!s.alive || !players.has(s)) s.terminate();
    else {
      s.alive = false;
      s.ping();
    }
  }
}, 25000);
server.listen(Number(process.env.PORT || 8080), () =>
  console.log("Riverline", server.address().port),
);
