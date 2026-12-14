import { test } from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { randomUUID } from "node:crypto";
import { once } from "node:events";
import { setTimeout as delay } from "node:timers/promises";
import WebSocket from "ws";
import { avenues, spines, parcels } from "../src/riverDistrict.js";
test("408 unique plots, with clearance from roads", () => {
  const lots = parcels();
  assert.equal(new Set(lots.map((p) => p.x + "," + p.z)).size, 408);
  for (const p of lots) {
    assert.ok(
      spines.every((x) => Math.abs(Math.abs(p.x) - x) > p.maxSpan / 2 + 8),
    );
    assert.ok(
      avenues.every(
        (z) => Math.abs(z - p.z) > p.maxSpan / 2 + (z === -78 ? 17 : 7),
      ),
      JSON.stringify(p),
    );
  }
});
test(
  "rooms, delivery, reconnect, DM and moderation",
  { timeout: 18000 },
  async (t) => {
    const server = spawn(process.execPath, ["server.mjs"], {
      env: {
        ...process.env,
        CITY_ADMIN: "test-only",
        CITY_DB: ":memory:",
        PORT: "0",
        CITY_ORIGIN: "http://localhost",
      },
    });
    t.after(() => server.kill());
    const port = (await once(server.stdout, "data"))[0]
      .toString()
      .trim()
      .split(" ")
      .pop();
    async function join(room, token = randomUUID()) {
      const socket = new WebSocket("ws://127.0.0.1:" + port + "/city", {
        origin: "http://localhost",
      });
      t.after(() => socket.terminate());
      const client = {
        socket,
        send: (type, data = {}) =>
          socket.send(JSON.stringify({ type, ...data })),
        move: (x, z) => client.send("move", { x, z, y: 0, yaw: 0 }),
      };
      socket.on("message", (raw) => {
        const m = JSON.parse(raw);
        client[m.type] = m;
      });
      await once(socket, "open");
      client.send("join", { room, token, admin: true });
      await delay(180);
      return client;
    }
    const token = randomUUID(),
      a = await join("RP", token),
      b = await join("DM"),
      c = await join("DM");
    assert.equal(a.frame.list.length, 1);
    assert.equal(b.frame.list.length, 2);
    assert.equal(b.frame.list[0].admin, false);
    b.send("kick", { id: c.account.id });
    for (let n = 0; n < 4; n++) {
      b.move(0, 0);
      c.move(1, 0);
      await delay(50);
      b.send("punch");
      await delay(610);
    }
    assert.equal(b.frame.list.find((p) => p.id === b.account.id).score, 1);
    assert.equal(c.socket.readyState, 1);
    b.send("admin", { secret: "test-only" });
    await delay(200);
    assert.ok(b.frame.list.find((p) => p.id === b.account.id).admin);
    const kicked = once(c.socket, "close");
    b.send("kick", { id: c.account.id });
    assert.equal((await kicked)[0], 4003);
    await delay(1100);
    assert.deepEqual(a.account.stop.slice(0, 2), [4388, 7785]);
    a.move(4388, 7785);
    await delay(150);
    assert.equal(a.account.xp, 25);
    a.socket.close();
    await once(a.socket, "close");
    const again = await join("RP", token);
    assert.equal(again.account.credits, 120);
    assert.deepEqual(again.account.stop.slice(0, 2), [4430, 7782]);
  },
);
