#!/usr/bin/env bash
# Forever Arcade quest checker on an Ubuntu server with Caddy. Safe to run again: links that exist stay.
# 1. Deno: the one that is here. 2. The checker as a service on 127.0.0.1:8796, with no user of its own and no rights.
# 3. A Caddy site of its own on port 8444. Other sites are not touched. The Caddyfile is backed up, checked, and put back if the check fails.
# 4. Optional: a Telegram message when somebody waits at a Ludo table.
set -euo pipefail
DOMAIN=play.lil.ooo; PUB=8444; PORT=8796; HERE="$(cd "$(dirname "$0")" && pwd)"; APP=/opt/fa-quest
say() { printf '\n== %s\n' "$*"; }
die() { printf '\n!! %s\n' "$*" >&2; exit 1; }
S=""; [ "$(id -u)" -ne 0 ] && S="sudo"; $S true || die "this needs sudo"

say "1/5 Deno"
D=""
for c in "$(command -v deno 2>/dev/null || true)" /opt/vegam/deno "$HOME/.deno/bin/deno" /usr/local/bin/deno "$APP/deno"; do
  if [ -n "$c" ] && [ -x "$c" ] && "$c" --version >/dev/null 2>&1; then D="$c"; break; fi
done
$S mkdir -p "$APP" /etc/fa-quest
if [ -n "$D" ]; then [ "$D" = "$APP/deno" ] || $S install -m 755 "$D" "$APP/deno"
else
  case "$(uname -m)" in x86_64) A=x86_64 ;; aarch64|arm64) A=aarch64 ;; *) die "unknown CPU $(uname -m)" ;; esac
  T=$(mktemp -d); curl -fsSL -o "$T/deno.zip" "https://github.com/denoland/deno/releases/latest/download/deno-$A-unknown-linux-gnu.zip"
  python3 -m zipfile -e "$T/deno.zip" "$T/"; $S install -m 755 "$T/deno" "$APP/deno"; rm -rf "$T"
fi
"$APP/deno" --version | head -1

say "2/5 Telegram (you may leave this out)"
TG=/etc/fa-quest/telegram
if $S test -s "$TG"; then echo "already set up, not changed"
else
  echo "To get a message when somebody waits at a Ludo table:"
  echo "  in Telegram open @BotFather, send /newbot, choose a name, and copy the token it gives you."
  echo "  Then open your new bot and send it the word: hello"
  printf 'Paste the token here (it stays invisible), or just press Enter to leave this out: '
  K=""; IFS= read -rs K </dev/tty || true; echo; K="$(printf '%s' "$K" | tr -d ' \r\n')"
  if [ -z "$K" ]; then echo "left out. Run this again whenever you want it"
  elif ! printf '%s' "$K" | grep -Eq '^[0-9]+:[A-Za-z0-9_-]{30,}$'; then echo "that does not look like a token, so it is left out. Run this again to try once more"
  else
    CHAT=""
    for i in $(seq 1 20); do
      CHAT=$(printf 'url = "https://api.telegram.org/bot%s/getUpdates"\n' "$K" | curl -fsS -K - 2>/dev/null | python3 -c 'import json,sys
r=[u["message"]["chat"]["id"] for u in json.load(sys.stdin).get("result",[]) if u.get("message",{}).get("chat",{}).get("type")=="private"]
print(r[-1] if r else "")' 2>/dev/null || true)
      [ -n "$CHAT" ] && break; [ "$i" = 1 ] && echo "waiting for your hello to the bot (one minute)..."; sleep 3
    done
    if [ -n "$CHAT" ]; then printf '%s %s\n' "$K" "$CHAT" | $S tee "$TG" >/dev/null; $S chmod 600 "$TG"; $S chown root:root "$TG"; echo "saved, readable by root only"
    else echo "no hello arrived, so it is left out. Send hello to your bot and run this again"; fi
  fi
  K=""
fi

say "3/5 The checker"
$S install -m 644 "$HERE/quest-check.mjs" "$APP/quest-check.mjs"
CRED=""; ENVTG=""
if $S test -s "$TG"; then CRED="LoadCredential=telegram:$TG"; ENVTG="Environment=TG_FILE=%d/telegram"; fi
$S tee /etc/systemd/system/fa-quest.service >/dev/null <<UNIT
[Unit]
Description=Forever Arcade quest checker
After=network-online.target
Wants=network-online.target

[Service]
Environment=PORT=$PORT
Environment=LINKS=/var/lib/fa-quest/links.jsonl
Environment=DENO_DIR=/var/cache/fa-quest
Environment=HOME=/var/cache/fa-quest
$ENVTG
$CRED
ExecStart=$APP/deno run --no-prompt --allow-net=127.0.0.1:$PORT,as.magicblock.app,api.telegram.org --allow-read --allow-write=/var/lib/fa-quest --allow-env $APP/quest-check.mjs
DynamicUser=yes
StateDirectory=fa-quest
CacheDirectory=fa-quest
Restart=always
RestartSec=3
MemoryMax=256M
NoNewPrivileges=yes
ProtectSystem=strict
ProtectHome=yes
PrivateTmp=yes

[Install]
WantedBy=multi-user.target
UNIT
$S systemctl daemon-reload; $S systemctl enable fa-quest >/dev/null 2>&1; $S systemctl restart fa-quest
ok=""; for i in $(seq 1 20); do curl -fsS "http://127.0.0.1:$PORT/quest/health" >/dev/null 2>&1 && { ok=1; break; }; sleep 1; done
[ -n "$ok" ] || { $S journalctl -u fa-quest -n 20 --no-pager; die "the checker did not start (see above)"; }
echo "running: $(curl -s "http://127.0.0.1:$PORT/quest/health")"

say "4/5 Caddy, port $PUB"
command -v caddy >/dev/null || die "Caddy is not installed here"
CF=/etc/caddy/Caddyfile; X=$($S systemctl cat caddy 2>/dev/null | grep -m1 '^ExecStart=.*--config' || true)
[ -n "$X" ] && CF=$(printf '%s' "$X" | sed -E 's/.*--config[ =]+([^ ]+).*/\1/')
$S test -f "$CF" || die "Caddyfile not found at $CF"
if $S grep -q '# forever arcade quests' "$CF"; then echo "already there, not changed"
else
  if $S ss -ltn "sport = :$PUB" | grep -q LISTEN; then die "port $PUB is used by something else already. Nothing was changed in Caddy"; fi
  BK="$CF.bak-quest-$(date +%Y%m%d%H%M%S)"; $S cp -p "$CF" "$BK"
  $S tee -a "$CF" >/dev/null <<CADDY

# forever arcade quests: tells MagicQuests whether a player has finished. Remove this block to switch it off.
$DOMAIN:$PUB {
	handle /quest/* {
		reverse_proxy 127.0.0.1:$PORT
	}
	handle {
		respond 404
	}
}
CADDY
  V=$(mktemp); if ! $S caddy validate --config "$CF" --adapter caddyfile >"$V" 2>&1; then $S cp -p "$BK" "$CF"; tail -5 "$V"; die "Caddy did not accept it, so the old Caddyfile is back"; fi
  echo "backup: $BK"
fi
$S systemctl reload caddy || die "Caddy could not be reloaded"

say "5/5 From outside"
if command -v ufw >/dev/null && $S ufw status 2>/dev/null | grep -q '^Status: active'; then $S ufw allow $PUB/tcp >/dev/null; echo "ufw: port $PUB is open"; fi
ok=""; for i in $(seq 1 30); do [ "$(curl -s "https://$DOMAIN:$PUB/quest/done/enter?user=2QkmNJNor2rgmnFedJga9hbksMV1iCbGLAMg8JcNcgqS" || true)" = false ] && { ok=1; break; }; sleep 2; done
[ -n "$ok" ] || die "https://$DOMAIN:$PUB does not answer yet. Run this again in a minute."
printf '\nDONE. The quest checker answers at https://%s:%s/quest/health\nNow press Test on the quest page: the answer "false" is right, because that wallet is not linked yet.\n' "$DOMAIN" "$PUB"
