import React, { useEffect, useState, useRef } from "react";
const emit = (type, detail) =>
  window.dispatchEvent(new CustomEvent(type, { detail }));
export function useCity(name) {
  const socket = useRef(null),
    pos = useRef({ x: -1, y: 0, z: 18, yaw: 0 });
  const [account, setAccount] = useState(null),
    [list, setList] = useState([]),
    [status, setStatus] = useState("เล่นในเครื่อง"),
    [log, setLog] = useState([]);
  function send(m) {
    if (socket.current?.readyState === 1)
      socket.current.send(JSON.stringify(m));
  }
  function leave() {
    socket.current?.close();
    socket.current = null;
    setAccount(null);
    setList([]);
    setLog([]);
    setStatus("เล่นในเครื่อง");
    emit("city-time", null);
    emit("city-frame", []);
    emit("city-stop", null);
  }
  useEffect(() => {
    const move = (e) => {
      pos.current = e.detail;
      if (!window.bpReady && new URLSearchParams(location.search).get("city") !== "classic") return;
      send({ ...e.detail, type: "move" });
    };
    const punch = () => send({ type: "punch" });
    window.addEventListener("game-map-position", move);
    window.addEventListener("city-punch", punch);
    return () => {
      window.removeEventListener("game-map-position", move);
      window.removeEventListener("city-punch", punch);
      socket.current?.close();
      socket.current = null;
    };
  }, []);
  function join(room) {
    leave();
    let id;
    try {
      const token = localStorage.riverToken || crypto.randomUUID();
      localStorage.riverToken = token;
      const ws = new WebSocket(
        import.meta.env.VITE_CITY_WS ||
          (location.protocol === "https:" ? "wss://" : "ws://") +
            location.host +
            "/city",
      );
      socket.current = ws;
      setStatus("กำลังเชื่อมต่อ…");
      ws.onopen = () => {
        if (ws === socket.current) {
          send({ type: "join", room, name, token });
          if (window.bpReady || new URLSearchParams(location.search).get("city")==="classic")
            send({ ...pos.current, type: "move" });
        }
      };
      ws.onmessage = (e) => {
        if (ws !== socket.current) return;
        const m = JSON.parse(e.data);
        if (m.type === "account") {
          id = m.id;
          emit("city-time", m.hour);
          setAccount(m);
          setStatus("เชื่อมต่อแล้ว");
          emit("city-stop", room === "RP" ? m.stop : null);
        }
        if (m.type === "frame") {
          setList(m.list);
          emit(
            "city-frame",
            m.list.filter((p) => p.id !== id),
          );
        }
        if (m.type === "chat") setLog((l) => [...l.slice(-14), m.text]);
      };
      ws.onclose = (e) => {
        if (socket.current === ws) {
          leave();
          setStatus(
            {
              4001: "บัญชีนี้กำลังเล่นอยู่",
              4002: "ห้องเต็ม",
              4003: "ผู้ดูแลนำคุณออกจากห้อง",
            }[e.code] || "เชื่อมต่อเซิร์ฟเวอร์ไม่ได้ • เล่นในเครื่องต่อได้",
          );
        }
      };
    } catch {
      setStatus("ตรวจสอบที่อยู่เซิร์ฟเวอร์และเปิดผ่าน HTTPS หรือ localhost");
    }
  }
  return {
    join,
    leave,
    send,
    account,
    list,
    status,
    log,
    me: list.find((p) => p.id === account?.id),
  };
}
function Entry({ label, action, password }) {
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const input = e.currentTarget.elements.entry;
        action(input.value);
        input.value = "";
      }}
    >
      <input
        name="entry"
        aria-label={label}
        type={password ? "password" : "text"}
        maxLength={140}
        placeholder={label}
        required
        autoComplete="off"
      />
      <button>{password ? "ตรวจสิทธิ์" : "ส่ง"}</button>
    </form>
  );
}
export function RiverPanel({ city }) {
  const { account: a, me, list, log, join, send, leave, status } = city;
  return (
    <div className="panel-content river-panel">
      <h3>
        เคหะบางพลี{" "}
        <small>
          {" "}
          / {a?.room || "RIVERLINE"} · {status}
        </small>
      </h3>
      {!a ? (
        <>
          <label>เดินทางในเมือง 2027 · โหมดสำรวจ
            <select style={{display:"block",width:"100%",margin:"8px 0 16px",padding:10,borderRadius:10,background:"#102b39",color:"#fff"}} defaultValue="" onChange={e=>{
              const u=new URL(location.href)
              u.searchParams.set("city","2027")
              u.searchParams.set("stop",e.target.value)
              location.assign(u.href)
            }}>
              <option value="" disabled>เลือกจุดเริ่มเล่น</option>
              {["ถนนตลาดใหม่","สถานี BP01","เมืองนครตลาด","เมืองสวนแก้ว","เมืองริมน้ำ","เมืองโรงงาน","สนามบิน","ใจกลางเมือง","ถนนเคหะบางพลี"].map((name,i)=><option key={i} value={i}>{name}</option>)}
            </select>
          </label>
          <button onClick={() => join("RP")}>เข้า RP • ส่งของ</button>{" "}
          <button onClick={() => join("DM")}>เข้า DM • ประลอง</button>
          <p>
            RP ขับรถหรือเดินผ่านวงแหวนสีฟ้า รับ 25 XP และ ฿120 ต่อจุด ทุก 100 XP
            เพิ่มหนึ่งเลเวล
          </p>
          <p>
            DM ต่อสู้ด้วยหมัดในระยะ 3 เมตร กด F หรือแตะต่อย ครบ 4 ครั้งได้ 1 แต้ม ผู้แพ้พัก 5
            วินาที
          </p>
          <small>รองรับห้องละ 32 คน • ใช้บัญชีอัตโนมัติของเบราว์เซอร์นี้</small>
        </>
      ) : (
        <>
          <button onClick={leave}>ออกจากห้อง</button>　LV {me?.level || 1} ·{" "}
          {a.xp} XP · ฿{a.credits} ออนไลน์
          {a.room === "RP" && (
            <p>
              ส่งของที่ {a.stop[2]} · {a.stop[0]}, {a.stop[1]}
            </p>
          )}
          <Entry
            label="แชตในห้อง"
            action={(text) => send({ type: "chat", text })}
          />
          <div aria-live="polite">
            {log
              .slice()
              .reverse()
              .map((t, i) => (
                <div key={i}>{t}</div>
              ))}
          </div>
          <h4>ผู้เล่น {list.length} / 32</h4>
          {list
            .slice()
            .sort((x, y) => y.score - x.score)
            .map((p) => (
              <div key={p.id}>
                {p.admin ? "★ " : ""}
                {p.name} #{p.id.slice(0, 4)} • LV {p.level}{" "}
                {a.room === "DM" && " • " + p.score + " แต้ม"}{" "}
                {me?.admin && !p.admin && (
                  <>
                    <button onClick={() => send({ type: "mute", id: p.id })}>
                      สลับปิดแชต
                    </button>
                    <button onClick={() => send({ type: "kick", id: p.id })}>
                      นำออก
                    </button>
                  </>
                )}
              </div>
            ))}
          {!me?.admin && (
            <details>
              <summary>ผู้ดูแลห้อง</summary>
              <Entry
                label="รหัสผู้ดูแล"
                password
                action={(secret) => send({ type: "admin", secret })}
              />
            </details>
          )}
        </>
      )}
    </div>
  );
}
export function CityBadge({ city, position, open }) {
  const { account: a, me, list } = city;
  return (
    <button className="river-badge" onClick={open}>
      <b>{a ? a.room + " • " + list.length : "บางพลี 2027"}</b>{" "}
      {a
        ? a.room === "RP"
          ? a.stop[2] +
            " " +
            Math.round(
              Math.hypot(position.x - a.stop[0], position.z - a.stop[1]),
            ) +
            " ม."
          : (me?.hp ?? 100) + " HP • " + (me?.score || 0) + " แต้ม"
        : "เลือกย่าน ↗"}
    </button>
  );
}
