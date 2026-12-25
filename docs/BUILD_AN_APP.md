# Build an app for Forever Arcade

Most new apps need **no new program and no SOL**: they are one HTML page that uses what is already on mainnet.

## What is already there (mainnet)

| Piece | What it gives you | Address (from `programs/net/mainnet.rs`) |
| --- | --- | --- |
| Smaran registry | Sign-up and sign-in with a name and a password; one key per player | `SMARAN_CONFIG.registryProgram` |
| SMARAN PLAY | Achievements and relics drawn with MagicBlock VRF; one shared relic ledger | `SMARAN_CONFIG.playProgram` |
| SmaranWorld | A village for each player's first relic | `SMARAN_CONFIG.cityProgram` |
| Ads | Billboards and banners the owner sets (text and colour only) | `SMARAN_CONFIG.adsProgram` |
| Save fund | Anyone can fund it; it tops up the accounts that save to Solana | `launch/mainnet.json` SAVE_FUND |

## The page

Start from an existing app folder in `site/` (Ludo Freeflow is the simplest). Every page carries, first in its
`<head>`, the network settings script that `launch/site.js` writes: `globalThis.SMARAN_CONFIG` with `baseUrl`,
`erUrl`, `erValidator`, the program addresses and `genesis`. Read addresses only from there.

Sign-in (the bundled `smaran.js`, already in every app page):

```js
const p = await Smaran.signIn({ name, passphrase });
// a new player gives only a name: the page makes the password and the phone keeps it. `mount` is an empty element for
// the card that shows it; `replaces` is your own form, hidden meanwhile
// const p = await Smaran.createAccount({ name, mount, replaces: form, go: 'Play' });
p.name; p.publicKey;                                   // the player's name and account
p.keypair();                                           // a web3.js Keypair, to sign rollup transactions
p.sign(bytes);                                         // an Ed25519 signature
p.forget();                                            // wipe the key from memory (on sign-out and pagehide)
await Smaran.lookup('chaitu');                         // { exists, publicKey, ... } for any name
```

Rules for the page (also in `AGENTS.md`): one self-contained HTML file, phone first, talks only to
`SMARAN_CONFIG.baseUrl` and `SMARAN_CONFIG.erUrl`, never asks a player for SOL, never handles money.

## If the app needs its own on-chain state

Then it needs a program. Copy the closest one in `programs/` (Ludo is a table game, Market Ludo has groups of player
records, SmaranWorld has shared rooms). The pattern every program here follows:

- Accounts are program addresses (PDAs), made once by the operator with enough rent, then **delegated** to
  MagicBlock's public rollup, where players change them for free.
- What must last is **saved to Solana** (a commit), paid from a small reserve the account carries. Save rarely
  (once a day is plenty for a leaderboard).
- A **way home**: if MagicBlock stops, anyone can bring the accounts back to Solana with no key (see the registry and
  SMARAN PLAY for the home payer pattern).
- The program reads its addresses from `programs/net/` and builds per network with `--features mainnet`.

Then: test on devnet (`launch/devnet.json`), let the owner deploy it (`docs/OPERATE.md`), add it to
`launch/setup.js` and `launch/site.js`, and register it with SMARAN PLAY if wins should earn relics.

## Checks before a pull request

```
node tools/check-site.mjs site
```

It fails on any page that contacts a host outside the allowed list, still carries Devnet addresses, or is missing
the network settings script.
