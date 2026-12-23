#!/usr/bin/env bash
# Used by .github/workflows/arweave.yml. Reads the two keys from the environment and never prints them.
set -euo pipefail
[ -n "${ARWEAVE_WALLET:-}" ] || { echo "::error::The secret ARWEAVE_WALLET is missing."; exit 1; }
[ -n "${ARNS_KEY:-}" ] || { echo "::error::The secret ARNS_KEY is missing."; exit 1; }
node -e '
  let w; try { w = JSON.parse(process.env.ARWEAVE_WALLET); } catch { w = null; }
  if (!w || w.kty !== "RSA" || !w.d) { console.log("::error::ARWEAVE_WALLET is not an Arweave wallet file. Paste the whole text of the .json."); process.exit(1); }
  const k = process.env.ARNS_KEY.trim();
  if (/\s/.test(k)) { console.log("::error::ARNS_KEY looks like a recovery phrase. Use the secret key of the one account instead."); process.exit(1); }
  if (!/^[1-9A-HJ-NP-Za-km-z]{80,90}$/.test(k)) { console.log("::error::ARNS_KEY is not a Solana secret key (about 88 letters and digits)."); process.exit(1); }
'
dir=$(mktemp -d); trap 'rm -rf "$dir"' EXIT
umask 077
printf '%s' "$ARWEAVE_WALLET" > "$dir/wallet.json"
unset ARWEAVE_WALLET
ARNS_KEY=$(printf '%s' "$ARNS_KEY" | tr -d '[:space:]'); export ARNS_KEY
tools/arweave/node_modules/.bin/ario-deploy deploy --deploy-folder site --sig-type arweave \
  --compress gzip --incremental --wallet "$dir/wallet.json" --use-arns --arns-name foreverarcade
