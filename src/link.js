// A direct line between two browsers (WebRTC). A five-letter code brings them together; after that nothing goes through a server.
const ICE = [{ urls: ["stun:stun.l.google.com:19302", "stun:stun.cloudflare.com:3478"] }], nap = (ms) => new Promise((ok) => setTimeout(ok, ms));
class Oops extends Error { constructor(status) { super("status " + status); this.status = status; } }
async function ask(body) { const r = await fetch("room", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) }); if (!r.ok) throw new Oops(r.status); return r.json(); }
export class Link {
  constructor({ up, down, talk, quick }) { Object.assign(this, { up, down, talk, quick }); this.pc = null; this.live = this.dead = false; }
  peer() {
    this.pc?.close(); const pc = (this.pc = new RTCPeerConnection({ iceServers: ICE })), slow = pc.createDataChannel("talk", { negotiated: true, id: 1 }), fast = pc.createDataChannel("ride", { negotiated: true, id: 2, ordered: false, maxRetransmits: 0 }); this.slow = slow; this.fast = fast; const now = () => this.pc === pc && !this.dead;
    const read = (f) => (e) => { if (!now() || typeof e.data !== "string" || e.data.length > 2000) return; let m; try { m = JSON.parse(e.data); } catch { return; } if (m && typeof m === "object") f(m); }; slow.onmessage = read((m) => (m.t === "bye" ? this.lost("left") : this.talk(m))); fast.onmessage = read((m) => this.quick(m));
    slow.onopen = () => { if (now()) { this.live = true; this.up(); } }; slow.onclose = () => now() && this.live && this.lost("left"); let t; pc.onconnectionstatechange = () => { clearTimeout(t); if (!now() || !this.live) return; if (pc.connectionState === "failed") this.lost("lost"); if (pc.connectionState === "disconnected") t = setTimeout(() => now() && pc.connectionState === "disconnected" && this.lost("lost"), 10000); }; return pc;
  }
  // Wait until this browser knows its own addresses, but not for ever.
  async ways(pc) { if (pc.iceGatheringState !== "complete") await Promise.race([new Promise((ok) => pc.addEventListener("icegatheringstatechange", () => pc.iceGatheringState === "complete" && ok())), nap(2500)]); return pc.localDescription.sdp; }
  async opens(ms) { for (const end = Date.now() + ms; Date.now() < end && !this.live && !this.dead && this.pc.connectionState !== "failed";) await nap(150); return this.live; }
  // Whoever is looking for a ride too: go to them, or wait here until they come. Keeps trying until someone is there.
  async match(v) {
    const no = []; for (let first = true; !this.dead && !this.live; first = false) { let to; try { const m = await ask({ do: "match", v, no }); to = m.join; if (!to) { this.lead = true; to = await this.host(() => {}, m, no); } } catch (e) { if (first) throw e; await nap(2500); continue; }
      if (!to || this.dead || this.live) { await nap(400); continue; } this.lead = false; try { await this.join(to, 12000); } catch (e) { if (e.status !== 409) no.push(to); if (no.length > 25) no.shift(); await nap(300 + Math.random() * 700); } }
  }
  async host(code, had, no) {
    const room = (this.room = had || (await ask({ do: "open" }))), long = had ? 10000 : 20000; if (this.dead) return this.tidy(); code(room.code); const t0 = Date.now();
    while (!this.dead && !this.live) { await nap(Date.now() - t0 < 120000 ? 1500 : 3000); if (this.dead) break; let k; try { k = await ask({ do: "wait", ...room, no }); } catch (e) { if (e.status === 404) throw e; continue; } if (k.join && !this.dead) { this.tidy(); return k.join; } if (!k.offer) continue;
      try { const pc = this.peer(); await pc.setRemoteDescription({ type: "offer", sdp: k.offer }); await pc.setLocalDescription(await pc.createAnswer()); await ask({ do: "answer", ...room, id: k.id, answer: await this.ways(pc) }); await this.opens(long); } catch { /* that try failed: keep the door open for another */ } }
    this.tidy();
  }
  async join(code, long = 60000) {
    const pc = this.peer(); await pc.setLocalDescription(await pc.createOffer()); const { id } = await ask({ do: "knock", code, offer: await this.ways(pc) });
    for (const end = Date.now() + long; Date.now() < end && !this.dead;) { await nap(900); if (this.dead) return; const { answer } = await ask({ do: "fetch", code, id }); if (!answer) continue; await pc.setRemoteDescription({ type: "answer", sdp: answer }); if (!(await this.opens(Math.min(long, 20000))) && !this.dead) throw new Oops("blocked"); return; } if (!this.dead) throw new Oops("asleep");
  }
  tidy() { if (this.room) ask({ do: "shut", ...this.room }).catch(() => {}); this.room = null; }
  say(m) { if (this.slow?.readyState === "open") this.slow.send(JSON.stringify(m)); }
  send(m) { if (this.fast?.readyState === "open" && this.fast.bufferedAmount < 4000) this.fast.send(JSON.stringify(m)); }
  lost(why) { if (this.dead) return; this.close(); this.down(why); }
  close() { if (this.dead) return; this.say({ t: "bye" }); this.dead = true; this.live = false; this.tidy(); const pc = this.pc; setTimeout(() => pc?.close(), 200); }
}
