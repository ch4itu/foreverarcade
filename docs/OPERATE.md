# Running Forever Arcade

## Keys: what exists and who holds it

| Key | What it can do | Where it lives |
| --- | --- | --- |
| Owner wallet `2QkmNJNor2rgmnFedJga9hbksMV1iCbGLAMg8JcNcgqS` | Upgrade every program (upgrade authority) | The owner's seed phrase, offline |
| Operator `ET3JpMo7qxVBzNN1NPxex3jLdQ5EMMt6phA5K4AJ3Cg4` | Make and delegate program accounts, register games for relics, make ads accounts | Sealed key file (below) |
| Program keys (7) | Nothing after the first deploy: the program address is fixed and the owner holds upgrades | Sealed key file |
| Ads owner: Smaran account `chaitu` | Change the ads (ads page, no SOL) | The owner's password |
| Arweave wallet | Upload `site/` and point `foreverarcade.ar.io` at it | The owner |
| CoinGecko key | Market Ludo's price relay | The owner's VPS only |

**The sealed key file** holds the operator and program keys, encrypted to the owner's Smaran account. Only someone
who signs in as that account (name and password) can open it, in a browser. Keep two copies anywhere: without the
password it is useless.

Day to day the owner needs only two things: the wallet's seed phrase and the Smaran password.

## More players

Places open in steps; anyone with a little SOL can open the next step (no special key):

```
node launch/setup.js launch/mainnet.json <any-funded-keypair.json> --steps 2
```

Step 2 adds 280 places (about 0.44 SOL), step 3 adds 560, up to 8,820 places in all. Nothing is redeployed.

## Keeping it running

- Accounts that save to Solana carry a small reserve. When one runs low, anyone can refill it from the save fund:
  `node tools/refill.js --network launch/mainnet.json --apply --keypair <any-funded-keypair.json>`
  (without `--apply` it only reports). Anyone can send SOL to the save fund.
- If MagicBlock stops for good: anyone can bring the registry and the relic ledger home to Solana with no key (see
  `launch/MAINNET.md`).

## Upgrading a program

1. Build: `cd programs/<name> && cargo build-bpf --features mainnet`.
2. Rehearse on devnet first.
3. Upload the new version to a buffer (any funded key) and switch the program to it with one transaction signed by
   the owner wallet (the upgrade authority).

## Publishing the pages

1. `node launch/site.js launch/mainnet.json mainnet site` (from the Smaran sources) writes `site/`.
2. After every merge that changes `site/`, the GitHub Action "Upload to Arweave" checks the pages, uploads them and
   points `foreverarcade.ar.io` at them. It needs two repository secrets: `ARWEAVE_WALLET` (the whole text of the
   Arweave wallet `.json`) and `ARNS_KEY` (the secret key of a Solana account that is a controller of the name, with a
   little SOL for fees; not the owner account and not a recovery phrase). To run it by hand: Actions, Upload to
   Arweave, Run workflow. The same from a PC: `tools\deploy-arweave.bat` uploads `site/` to Arweave with the owner's Arweave wallet and points
   `foreverarcade.ar.io` at it. `404.html` becomes the fallback, so `/user/<name>` works.
3. GitHub Pages serves the same `site/` folder from this repo.
