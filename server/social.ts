// Supabase Edge Function "social": public profiles and the friend system.
import { createClient } from "jsr:@supabase/supabase-js@2";
const CORS = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type", "Content-Type": "application/json" };
const j = (o: unknown, st = 200) => new Response(JSON.stringify(o), { status: st, headers: CORS });
const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
const MKEYS = ["outers", "stars", "impacts", "systems", "holes", "beyonds", "multis", "unis", "omnis", "absolutes", "ones", "dets", "secs", "chess"];

async function card(id: string) {
  const [{ data: p }, { data: s }] = await Promise.all([
    admin.from("profiles").select("username,created_at,allow_requests").eq("id", id).maybeSingle(),
    admin.from("saves").select("life,level,rolls,found,rebirths,best_odds,best_sq,data").eq("user_id", id).maybeSingle(),
  ]);
  if (!p) return null;
  const d: any = s?.data || {};
  const atxl: Record<string, number> = d.atxl || {};
  const have = new Set<number>();
  for (const z of Object.keys(d.atx || {})) if (Array.isArray(d.atx[z]) && d.atx[z].length) have.add(+z);
  let muts = 0;
  for (const k of MKEYS) { const m = d[k] || {}; for (const z of Object.keys(m)) { if (m[z]) { have.add(+z); } } if (Object.keys(m).length) muts++; }
  for (const z of Object.keys(atxl)) if (atxl[z] > 0) have.add(+z);
  let top = 0, topL = -1, awakened = 0;
  for (const z of Object.keys(atxl)) { const l = atxl[z] || 0; if (l >= 11) awakened++; if (l > topL) { topL = l; top = +z; } }
  return {
    id, name: p.username, joined: p.created_at, accepting: p.allow_requests !== false, level: s?.level || 1, rolls: s?.rolls || 0, found: s?.found || 0, rebirths: s?.rebirths || 0,
    best: s?.best_odds || 0, bestSq: s?.best_sq || null, atomix: have.size, awakened, mutKinds: muts, topAtomix: topL > 0 ? top : 0, topLevel: Math.max(0, topL),
    trb: d.trb || 0, kills: d.fw?.kills || 0,
  };
}
const slim = (c: any) => c && ({ id: c.id, name: c.name, level: c.level, rebirths: c.rebirths, atomix: c.atomix });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  try {
    const jwt = (req.headers.get("Authorization") || "").replace(/^Bearer /i, "");
    const { data: u, error: ae } = await admin.auth.getUser(jwt);
    if (ae || !u?.user) return j({ error: "Please log in again." }, 401);
    const me = u.user.id;
    const body = await req.json().catch(() => ({}));
    const act = String(body.action || "");
    const byName = async (n: string) => { const { data } = await admin.from("profiles").select("id,username,allow_requests").ilike("username", String(n || "").trim()).maybeSingle(); return data; };
    const rel = async (other: string) => {
      const { data } = await admin.from("friendships").select("id,a,b,status").or(`and(a.eq.${me},b.eq.${other}),and(a.eq.${other},b.eq.${me})`).maybeSingle();
      return data;
    };
    if (act === "profile") {
      const t = body.name ? await byName(body.name) : { id: me };
      if (!t) return j({ error: "No player with that name." }, 404);
      const c = await card(t.id); if (!c) return j({ error: "No player with that name." }, 404);
      let status = "none", rid = 0;
      if (t.id === me) status = "me"; else { const r = await rel(t.id); if (r) { rid = r.id; status = r.status === "accepted" ? "friends" : r.a === me ? "sent" : "incoming"; } }
      return j({ profile: c, status, rid });
    }
    if (act === "search") {
      const q = String(body.q || "").trim().replace(/[%_,()]/g, "");
      if (q.length < 2) return j({ players: [] });
      const { data } = await admin.from("profiles").select("id,username").ilike("username", q + "%").neq("id", me).limit(8);
      const out: any[] = [];
      for (const p of data || []) { const c = await card(p.id); if (c) out.push(slim(c)); }
      return j({ players: out });
    }
    if (act === "friends") {
      const { data } = await admin.from("friendships").select("id,a,b,status").or(`a.eq.${me},b.eq.${me}`).limit(200);
      const friends: any[] = [], incoming: any[] = [], outgoing: any[] = [];
      for (const r of data || []) {
        const other = r.a === me ? r.b : r.a; const c = slim(await card(other)); if (!c) continue;
        if (r.status === "accepted") friends.push({ ...c, rid: r.id });
        else if (r.b === me) incoming.push({ ...c, rid: r.id }); else outgoing.push({ ...c, rid: r.id });
      }
      return j({ friends, incoming, outgoing });
    }
    if (act === "request") {
      const t = await byName(body.name); if (!t) return j({ error: "No player with that name." }, 404);
      if (t.id === me) return j({ error: "That's you." }, 400);
      const r = await rel(t.id);
      if (!r && t.allow_requests === false) return j({ error: "This player isn't accepting friend requests." }, 400);
      if (r) {
        if (r.status === "accepted") return j({ error: "You're already friends." }, 400);
        if (r.b === me) { await admin.from("friendships").update({ status: "accepted" }).eq("id", r.id); return j({ ok: true, status: "friends" }); }
        return j({ error: "You already sent a request." }, 400);
      }
      const { count } = await admin.from("friendships").select("id", { count: "exact", head: true }).or(`a.eq.${me},b.eq.${me}`);
      if ((count || 0) >= 100) return j({ error: "Your friend list is full." }, 400);
      const { error } = await admin.from("friendships").insert({ a: me, b: t.id });
      if (error) return j({ error: "Could not send the request." }, 500);
      return j({ ok: true, status: "sent" });
    }
    if (act === "setopt") {
      const v = !!body.accept; await admin.from("profiles").update({ allow_requests: v }).eq("id", me);
      return j({ ok: true, accepting: v });
    }
    if (act === "opts") {
      const { data } = await admin.from("profiles").select("allow_requests").eq("id", me).maybeSingle();
      return j({ accepting: data?.allow_requests !== false });
    }
    if (act === "accept" || act === "decline" || act === "remove") {
      const id = Math.floor(Number(body.rid));
      const { data: r } = await admin.from("friendships").select("id,a,b,status").eq("id", id).maybeSingle();
      if (!r || (r.a !== me && r.b !== me)) return j({ error: "Not found." }, 404);
      if (act === "accept") { if (r.b !== me || r.status !== "pending") return j({ error: "Nothing to accept." }, 400); await admin.from("friendships").update({ status: "accepted" }).eq("id", id); }
      else await admin.from("friendships").delete().eq("id", id);
      return j({ ok: true });
    }
    return j({ error: "unknown action" }, 400);
  } catch (e) {
    return j({ error: String((e as Error)?.message || e) }, 500);
  }
});
