# Mainnet launch: where it stands (18 December 2026)

For whichever session carries the launch on. No keys here, and none ever go in this repo.

## Done

- Pages, programs and network settings for mainnet are in this repo. `site/` is the mainnet build (no Market Ludo,
  which is shown from devnet), published to GitHub Pages by `.github/workflows/pages.yml`.
- Ludo Freeflow wins become Freeflow Winner relics in SMARAN PLAY, and a first relic gives a SmaranWorld village.
  A claim needs a win and four tokens home on the player's row of the Ludo board.
- Full rehearsal on devnet with fresh keys, 17 December: sign-up, an online match, relic claim, village. All passed.
- `tools/deploy.js` extends an upgrade by at least 10,240 bytes, as the loader requires.

## Waiting on

- The operator `ET3JpMo7qxVBzNN1NPxex3jLdQ5EMMt6phA5K4AJ3Cg4` holds 0 SOL. Send about 2.9 (cost table in
  `MAINNET.md`: about 2.6, the rest for fees and the upload buffer).

## The keys

The mainnet operator and program keys exist only in the workspace of the Claude session that made them (the
launch session started in December 2026). The program addresses in `mainnet.json` come from those keys. A session
without them cannot deploy to those addresses: it would need new program keys, `netgen.py`, a rebuild of the
programs and of `site/`, and a new operator address to fund. So fund the operator only from the session that holds
the keys, right before deploying.

## Steps, in order

1. Deploy the mainnet builds (`cargo build-bpf --features mainnet`): registry, Ludo, save fund, SMARAN PLAY, city
   (SmaranWorld). Ads waits for step 3.
2. `setup.js` with `--steps 2`; put a start into the save fund (0.15).
3. The owner signs up as "chaitu" on the mainnet login page. Put that address in `ADS_AUTHORITY`, run `netgen.py`,
   build and deploy ads, set up its accounts (SmaranWorld and Ludo Freeflow).
4. Test on mainnet: sign-up, an online Ludo match between two players, relic claim, the village in SmaranWorld.
5. `set-authority.js`: hand the upgrade authority to the owner's key.
6. Seal the operator and program keys to the owner's Smaran account, check they open, then delete the plain copies.
7. Rebuild `site/` if anything changed, run `node tools/check-site.mjs site`, and publish to Arweave with
   `tools/deploy-arweave.bat` (foreverarcade.ar.io).
