# Forever Arcade: rules for any AI agent working here

Read this first. It applies to Claude Code, Codex, Antigravity, Grok Build and any other agent or person.

## What this is

Games and apps on Solana mainnet that people play with a **name and a password** (Smaran). No wallet, no seed
phrase, no money in or out. Hosted at `https://foreverarcade.ar.io` (Arweave) and on GitHub Pages, built to keep
running after their maker is gone.

- `site/`: the published pages, one folder per app (`market-ludo/`, `ludo-freeflow/`, `smaranworld/`, `user/`,
  `login/`, `network/`, `ads/`). `404.html` is the player page, so `/user/<name>` works on both hosts.
- `programs/`: the Solana programs (Rust, no framework). `programs/net/mainnet.rs` holds every mainnet address.
- `launch/`: network files, setup and site scripts. `tools/`: deploy and refill scripts.
- `docs/`: how to build an app (`BUILD_AN_APP.md`), how to run the arcade (`OPERATE.md`), prompts (`AI_PROMPTS_GUIDE.md`).

## Hard rules

1. **Only these moving parts.** A page may talk to Solana mainnet RPC and MagicBlock's public rollup
   (`as.magicblock.app`), and nothing else. Market Ludo alone may also use CoinGecko (GeckoTerminal) and the owner's
   price relay. No CDNs, fonts, analytics, images or scripts from anywhere else. Use `SMARAN_CONFIG.baseUrl` and
   `SMARAN_CONFIG.erUrl`, never a hard-coded URL: players can replace both in `network/`. The page `quest/` contacts nothing else either, but its button opens
   the owner's quest checker (`tools/quest/`) with a signature, for people who come from MagicQuests.
2. **Self-contained pages.** One HTML file per app. Everything is embedded in it. It must work from Arweave, from
   GitHub Pages and from a local folder.
3. **Mobile first.** Every screen works at 390 x 844 with touch. No horizontal scrolling.
4. **No money games.** No stakes, deposits, cash prizes, betting or trading. Rewards are keepsakes (relics, villages,
   points). Use the words "online social game".
5. **Never touch keys.** Never ask for, print, log, commit or paste a private key, seed phrase or password. Key files
   (`*.json` keypairs) never go into this repo. Program deploys are signed only
   by the owner's keys, never from this repo. Site uploads to Arweave run in `.github/workflows/arweave.yml` with two
   GitHub secrets the owner added; never print them, and never change that workflow without the owner's explicit yes.
6. **Devnet first.** Any new or changed program is deployed and tested on Solana devnet before mainnet. Mainnet
   changes need the owner's explicit yes.
7. **Players never need SOL.** Moves run on MagicBlock's rollup for free; anything a player signs is signed with
   their Smaran key (or a session key) and costs them nothing.
8. **Test what you change.** Load every changed page in a browser at phone size with no page errors, and list every
   host it contacts (only the ones in rule 1). Say what you tested and what you did not.
9. **Plain words.** Pages speak to people who never touched crypto. No jargon on screen, no em dashes.

## Before you finish

- Every changed page passes `node tools/check-site.mjs site` (hosts, no Devnet leftovers, size).
- A pull request says what changed, what was tested, and anything not tested. Merging is the owner's call.
