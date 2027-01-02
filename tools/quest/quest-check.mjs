// Forever Arcade quest checker. Answers MagicQuests' question "has this wallet finished the quest?" with true or false.
// Runs on Deno or Node without any package. It only reads public accounts on MagicBlock's rollup and holds nobody's key.
//   GET /quest/done/enter?user=WALLET     true once the player linked to this wallet has a passport in Svarga
//   GET /quest/done/courier?user=WALLET   true once that player has delivered 3 parcels
//   GET /quest/done/ludo?user=WALLET      true once that player has won an online game of Ludo Freeflow after linking
//   GET /quest/done/places?user=WALLET    true once that player has seen 5 places in Svarga
//   GET /quest/done/companion?user=WALLET true once that player has a flying companion
//   GET /quest/done/naraka?user=WALLET    true once that player has come to the second floor of Naraka
//   GET /quest/done/word?user=WALLET      true when that player has carried a word between two residents this week (weeks begin on Friday, as MagicQuests' do)
//   GET /quest/done/world?user=WALLET     true once that player has walked in SmaranWorld
//   GET /quest/done/garden?user=WALLET    true once that player has harvested in Nandana
//   GET /quest/done/carroms?user=WALLET   true once that player has won an online game of Carroms
//   GET /quest/link?wallet=&player=&at=&sig=   links a wallet to a player, signed by the player's own key
//   GET /quest/health
// It can also tell the owner on Telegram that somebody waits at a Ludo table: TG_FILE holds the bot's token and the chat's number.
import { createServer } from "node:http";
import { Buffer } from "node:buffer";
import fs from "node:fs";

const env = (k, d) => (typeof Deno !== "undefined" ? Deno.env.get(k) : process.env[k]) || d;
const PORT = Number(env("PORT", "8796")), ER = env("ER", "https://as.magicblock.app"), FILE = env("LINKS", "./links.jsonl"), SITE = env("SITE", "https://foreverarcade.ar.io/quest/"), PARCELS = 3;
const AVATARS = ["Hk7N2fWTXququzsUGfT3gK1YTGozbndpxoEjijpAgE4", "ARGC6j6HKsj1HEnZ2F6CS2RZTLXdgT4NDcc11xFbV6pX", "7PH1PZVD6eTwNjWLWo7Vsa9abJ57XCQFb5zhq9sXhvFh", "3KTuCsqhT7c3nDQk4eKW1jjnDcbJpD5M1DuuYyW6yNiB"];
const TABLES = ["CifpiQgSnquDowG4UCqReqb8pcT3PEuE1h6ZaJFrdzko", "Ep8s2EYTD3fNc2rnpN5UByfxonpmPxTQmnZBYGkFGACT", "3GKp8ZHPsHJEvGgw8kULoXmgDXig327c3pBW3np2bBDn", "CDTUXze1HSwLj62xJevdnazSmeEH9esZnRa53FGt3Y2d", "BbbVYo9QCsscXdzEZpdY5zvDedveeVMZynvU5Y5vGGcC", "G8kLT4bpvKdapqdggzUBjQxqQAAgxM1PHAimj1qc5P4K", "4rYD9eMYy7VqmKCzgJ38EA2xGZutj7E7wVZ3BftBPe8S", "6NFbeumoVHBJdYpTEBNst4iEKkWFtWMsi8sugnwdmbn1"];
// the two games' leaderboards, three pages each; a player has one row on one of them
const BOARD = ["3BG9HFhBiqcvdif389SdMDqDGj2UHMfK7zn5oJFGjWS5", "CE6i45u5YqQG5mPxPAnuVxNRYHaf1RJwwWqSg2E6auGC", "BqKhDif68REsk6rtxHoWXwpaLQj4YxGnJ8Ry57ShaVjU"];
const CARROMS = ["5oo3Hh4jE3qSjgU2h4QqD4jCkBkP29RpQTCL9sYU5Ym4", "DKg2gCmWUcpu6jYwjb4PHEcajqWF7q3e86Kwozfatsai", "5EjffEoL1co2oQZdJ3NFFbEzUtbU4gtZs7SXZuhTr55z"], ROOM = "An4wgyjLRptf5GBtw1AAesyupvDRPwyYkLhC7o1W8hQL";
const GARDENS = ["J9DQsXfbGiXgaiYJHEjueuWHRfzYdqayu8fgTp9dq1Ro", "9bLuyHZyKXX8qZLXCiEondH2QXPbQhfNekucyDD4jRtu", "5QP1jUK8wh7xt5G6GBkTMZEDasyYvCoW57jBdtjvzzwX", "5vYAfCPhSDqQ6F5XYWYTvLRDx3D5P9uxjbe5eH7enNv8", "BTr75syzHmaxZobxtef9BqwV3NNDFWbk7SxAYKTMBPs4", "GJXXXeisRQ3Dkn2CF1KVvVHgSUeJSX4yTY2RWqoEMaZP", "5iiwA3B8noaTUwCyy34omtNWuvvupmfWGn2TZ6qNtJTj", "8zfLUgVogfPeqrRMtjRAx8NtuhAQVMr6Q5fSqXAyxtXs", "DAUWJ93rqouMKCPcwSa8Dj8VfBYaKGaZWBbdbpcBursY", "r9kPB2qPu1cwXeBBVRL9NxkuXwr8KzVrwRgCDTNf41M", "KasdjFjrLi6goXuxCzF1BaC6hEkQZb1Rw7azZy7mE7s", "CJ3FsJbyMNWse88kdNQynUuWoK3UXt7Dfb1K4PdMtzoe", "CwSuY1PSn478hvjsjCiqst1cNbduCtM3C6hSRbh2ERVF", "8CQAaA3TKJQ54TYznKsKvarUydjwc3rWS7Ti1xKVYoxk", "AkYUpTnfZhcijuJBsmXm2qsfgp1zANVCPrPF6epF79Ch"];
const NARAKA = 29, PLACES = 5, WORDS_FROM = 20816; // the bit of Naraka in the passport; 29 December 2026 in days since 1970

// ---- addresses as text
const A58 = "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz";
function b58(b) {
  let n = 0n, s = "";
  for (const x of b) n = n * 256n + BigInt(x);
  for (; n > 0n; n /= 58n) s = A58[Number(n % 58n)] + s;
  for (const x of b) if (x === 0) s = "1" + s; else break;
  return s;
}
function un58(s) {
  if (typeof s !== "string" || !/^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(s)) return null;
  let n = 0n;
  for (const c of s) n = n * 58n + BigInt(A58.indexOf(c));
  const out = new Uint8Array(32);
  for (let i = 31; i >= 0; i--) ((out[i] = Number(n & 255n)), (n >>= 8n));
  return b58(out) === s ? out : null;
}

// ---- reading the rollup: each account at most once in three seconds, however often somebody asks
const seen = new Map();
function accounts(keys) {
  const id = keys.join(), old = seen.get(id);
  if (old && Date.now() - old.at < 3000) return old.got;
  const got = (async () => {
    const r = await fetch(ER, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "getMultipleAccounts", params: [keys, { encoding: "base64" }] }), signal: AbortSignal.timeout(8000) });
    const v = (await r.json())?.result?.value;
    if (!Array.isArray(v) || v.length !== keys.length) throw new Error("the rollup did not answer");
    return v.map((a) => (a ? Buffer.from(a.data[0], "base64") : null));
  })();
  seen.set(id, { at: Date.now(), got });
  got.catch(() => seen.delete(id));
  return got;
}
/** The player's passport in Svarga, or null. */
async function passport(key) {
  const n = key[0] % 4, [b] = await accounts([AVATARS[n]]);
  if (!b || b.length !== 10208 || b.toString("latin1", 0, 8) !== "SVAVATR1" || b[8] !== n) throw new Error("the passports cannot be read");
  for (let o = 32; o + 48 <= b.length; o += 48) if (b.subarray(o, o + 32).equals(key)) return { parcels: b.readUInt16LE(o + 41), places: b.readUInt32LE(o + 37), companions: b[o + 43], word: b.readUInt16LE(o + 46) };
  return null;
}
/** Online wins on a leaderboard. Ludo Freeflow's and Carroms' are made alike. */
async function wins(key, board = BOARD, mark = "LFBOARD1") {
  const pages = (await accounts(board)).filter((b) => b && b.toString("latin1", 0, 8) === mark);
  if (!pages.length) throw new Error("the leaderboard cannot be read");
  for (const b of pages) {
    const rows = Math.min(b.readUInt16LE(8), Math.floor((b.length - 16) / 56));
    for (let r = 0, o = 16; r < rows; r++, o += 56) if (b.subarray(o, o + 32).equals(key)) return b.readUInt16LE(o + 48);
  }
  return 0;
}

/** Has this player harvested in one of the gardens? */
async function harvested(key) {
  const all = (await accounts(GARDENS)).filter((b) => b && b.length === 10212 && b.toString("latin1", 0, 8) === "NANDANA1");
  if (!all.length) throw new Error("there is no garden yet");
  return all.some((b) => { for (let o = 3172; o + 88 <= b.length; o += 88) if (b.subarray(o, o + 32).equals(key)) return b[o + 33] > 0; return false; });
}
/** The newest Friday 08:00 UTC, in days since 1970: MagicQuests pays then, and a new week begins. */
const friday = (now) => { const d = Math.floor(now / 86400000 - 1 / 3); return d - ((d - 1) % 7); }; // 2 January 1970 was a Friday

// ---- who has walked in SmaranWorld: its room knows only who is there now, so I look now and then and remember
const WALKED = FILE + ".walked", walked = new Set(fs.existsSync(WALKED) ? fs.readFileSync(WALKED, "utf8").split("\n").filter((x) => un58(x)) : []);
async function walkers() {
  const [b] = await accounts([ROOM]);
  if (!b || b.length !== 4112) throw new Error("SmaranWorld cannot be read");
  for (let o = 16; o < 16 + 42 * 96; o += 96) {
    const k = b.subarray(o, o + 32);
    if (k.every((x) => x === 0)) continue;
    const a = b58(k);
    if (walked.has(a) || walked.size >= 50000) continue;
    fs.appendFileSync(WALKED, a + "\n");
    walked.add(a);
  }
}
let looking = false;
setInterval(async () => { if (looking) return; looking = true; try { await walkers(); } catch (e) { console.error("SmaranWorld:", e.name); } finally { looking = false; } }, Number(env("WALK_EVERY", "20000")));

// ---- links: one wallet, one player, for good
const byWallet = new Map(), byPlayer = new Map();
const keep = (x) => (byWallet.set(x.wallet, x), byPlayer.set(x.player, x));
if (fs.existsSync(FILE)) {
  const all = fs.readFileSync(FILE, "utf8");
  for (const l of all.split("\n")) if (l) try { keep(JSON.parse(l)); } catch { console.error("one line of the links cannot be read"); }
  if (all && !all.endsWith("\n")) fs.appendFileSync(FILE, "\n"); // cut off by a power failure
}
const words = (wallet, player, at) => `Forever Arcade quests\nwallet ${wallet}\nplayer ${player}\nat ${at}`;
async function link(q) {
  const wallet = q.get("wallet"), player = q.get("player"), at = Number(q.get("at")), sig = q.get("sig") ?? "", key = un58(player);
  if (!un58(wallet) || !key || !Number.isSafeInteger(at) || !/^[0-9a-f]{128}$/.test(sig)) return [400, "This link is not complete. Please go back and press the button again."];
  if (Math.abs(Date.now() - at) > 600000) return [400, "This link is too old, or your phone's clock is wrong. Please go back and press the button again."];
  const k = await crypto.subtle.importKey("raw", key, "Ed25519", false, ["verify"]).catch(() => null);
  if (!k || !(await crypto.subtle.verify("Ed25519", k, Buffer.from(sig, "hex"), new TextEncoder().encode(words(wallet, player, at))))) return [400, "The signature is not right. Please go back and try again."];
  const taken = () => {
    const a = byWallet.get(wallet), b = byPlayer.get(player);
    if (a && a === b) return [200, "You are linked already. Go back to the quest and ask it to check."];
    if (a) return [409, "This wallet is linked to another player already. One wallet belongs to one player."];
    if (b) return [409, "This player is linked to another wallet already. One player belongs to one wallet."];
  };
  if (taken()) return taken();
  if (!(await passport(key))) return [409, "You have not walked in Svarga yet. Enter Svarga, sign in, wait half a minute, then come back and link."];
  const won = await wins(key);
  if (taken()) return taken(); // while I was reading. From here to keep() nothing else can run
  const x = { wallet, player, at: Date.now(), wins: won };
  fs.appendFileSync(FILE, JSON.stringify(x) + "\n");
  keep(x);
  return [200, "You are linked. Go back to the quest and ask it to check."];
}
const DONE = {
  enter: async (x) => !!(await passport(un58(x.player))),
  courier: async (x) => ((await passport(un58(x.player)))?.parcels ?? 0) >= PARCELS,
  places: async (x) => { let n = (await passport(un58(x.player)))?.places ?? 0, c = 0; for (; n; n &= n - 1) c++; return c >= PLACES; },
  companion: async (x) => ((await passport(un58(x.player)))?.companions ?? 0) > 0,
  naraka: async (x) => (((await passport(un58(x.player)))?.places ?? 0) >>> NARAKA & 1) === 1,
  word: async (x) => { const d = (await passport(un58(x.player)))?.word ?? 0; return d > 0 && d - 1 + WORDS_FROM >= friday(Date.now()); },
  world: async (x) => { if (!walked.has(x.player)) await walkers(); return walked.has(x.player); },
  garden: async (x) => harvested(un58(x.player)),
  carroms: async (x) => (await wins(un58(x.player), CARROMS, "CRBOARD1")) > 0,
  ludo: async (x) => (await wins(un58(x.player))) > x.wins,
};

// ---- the web side
const calls = new Map();
setInterval(() => calls.clear(), 60000);
const page = (good, t) => `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Forever Arcade quests</title><style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#f4ecdd;color:#2a2420;font:18px/1.5 system-ui,sans-serif}main{max-width:420px;padding:24px;text-align:center}b{display:block;font-size:26px;margin-bottom:8px;color:${good ? "#2f7a3a" : "#b8302b"}}a{display:inline-block;margin-top:18px;padding:12px 20px;border-radius:12px;background:#2a2420;color:#f4ecdd;text-decoration:none}</style><main><b>${good ? "Done" : "Not yet"}</b>${t}${good ? "" : `<br><a href="${SITE}">Go back</a>`}</main></html>`;
const HEAD = { "cache-control": "no-store", "x-content-type-options": "nosniff", "referrer-policy": "no-referrer", "content-security-policy": "default-src 'none'; style-src 'unsafe-inline'; frame-ancestors 'none'" };
const server = createServer(async (req, res) => {
  const say = (code, body, type = "application/json") => { res.writeHead(code, { ...HEAD, "content-type": `${type}; charset=utf-8` }); res.end(body); };
  let path = "";
  try {
    const u = new URL(req.url, "http://x");
    path = u.pathname;
    if (req.method !== "GET") return say(405, "false");
    if (path === "/quest/health") return say(200, JSON.stringify({ ok: true, links: byWallet.size }));
    const done = /^\/quest\/done\/([a-z]+)$/.exec(path);
    if (done && Object.hasOwn(DONE, done[1])) {
      const x = byWallet.get(u.searchParams.get("user"));
      return say(200, x ? String(await DONE[done[1]](x)) : "false");
    }
    if (path === "/quest/link") {
      const who = String(req.headers["x-forwarded-for"] ?? req.socket.remoteAddress).split(",").at(-1).trim(), n = (calls.get(who) ?? 0) + 1;
      if (calls.size < 20000 || calls.has(who)) calls.set(who, n);
      const [code, t] = n > 20 ? [429, "Too many tries. Please wait a minute."] : await link(u.searchParams);
      return say(code, page(code === 200, t), "text/html");
    }
    say(404, "false");
  } catch (e) {
    console.error(path, e.message);
    if (path === "/quest/link") say(503, page(false, "The arcade could not be read just now. Please try again in a minute."), "text/html");
    else say(503, "false"); // could not look. That is not the same as "not done"
  }
});

// ---- somebody waits at a Ludo table
const TG = env("TG_FILE", ""), told = new Map();
let first = true;
function waiting(b) {
  if (!b || b.length !== 512 || b.toString("latin1", 0, 8) !== "LUDOFF01" || b[9] !== 1) return null; // 1: people sit down, the game has not begun
  const names = [];
  for (let o = 40; o < 456; o += 104) if ((b[o + 90] & 3) === 1) names.push(b.toString("utf8", o + 65, o + 65 + Math.min(15, b[o + 64])).replace(/[^\w -]/g, "") || "Somebody");
  return names.length ? { match: b.readUInt32LE(12), names } : null;
}
async function look(tell) {
  for (const [i, b] of (await accounts(TABLES)).entries()) {
    const w = waiting(b);
    if (!w || told.get(i) === w.match) continue;
    told.set(i, w.match);
    if (!first) await tell(`${w.names.join(" and ")} ${w.names.length > 1 ? "are" : "is"} waiting at Ludo table ${i + 1}.\nJoin: https://foreverarcade.ar.io/ludo-freeflow/`);
  }
  first = false;
}
if (TG && fs.existsSync(TG)) {
  const [token, chat] = fs.readFileSync(TG, "utf8").trim().split(/\s+/), api = env("TG_API", "https://api.telegram.org");
  const tell = async (text) => {
    const r = await fetch(`${api}/bot${token}/sendMessage`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ chat_id: chat, text }), signal: AbortSignal.timeout(8000) });
    await r.body?.cancel();
    if (!r.ok) console.error("Telegram answered", r.status);
  };
  let busy = false;
  setInterval(async () => {
    if (busy) return;
    busy = true;
    try { await look(tell); } catch (e) { console.error("the tables:", e.name); } finally { busy = false; } // only the name: an address with the token in it must not get into the log
  }, Number(env("EVERY", "6000")));
  console.log("watching the Ludo tables");
}
server.listen(PORT, "127.0.0.1", () => console.log(`quest checker on ${PORT}, ${byWallet.size} links`));
