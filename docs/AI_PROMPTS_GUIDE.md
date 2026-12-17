# Build for Forever Arcade with any AI (no coding needed)

Give one of these prompts to Claude Code, Codex, Antigravity, Grok Build or any coding agent **inside a copy of this
repo** (it reads `AGENTS.md` for the rules). Answer its questions, then open the pull request it makes.

---

## 1. A new game on what is already there (no SOL, no new program)

> Read AGENTS.md and docs/BUILD_AN_APP.md. Build a new game for Forever Arcade as one self-contained page in
> `site/<game-name>/index.html`, copying the structure of `site/ludo-freeflow/`. Players sign in with Smaran (name and
> password). The game is: **[describe your game in a few sentences]**. Keep the score in the browser for now. Phone
> first. It may talk only to `SMARAN_CONFIG.baseUrl` and `SMARAN_CONFIG.erUrl`. Add a card for it to `site/index.html`.
> Run `node tools/check-site.mjs site`, fix anything it finds, and tell me what you tested.

## 2. A game whose wins earn a relic

> Read AGENTS.md and docs/BUILD_AN_APP.md. I want **[game]** where a win earns a relic from SMARAN PLAY and the
> player's first relic gives them a village in SmaranWorld. Look at how Market Ludo does it (`programs/vegam`,
> `programs/play`). Propose the smallest design: which accounts, what is saved to Solana and how often, and the way
> home if MagicBlock stops. Do not deploy anything: build and test on Solana devnet only, and list what the owner must
> run for mainnet.

## 3. Change something in an existing app

> Read AGENTS.md. In **[app]**, I want **[change]**. Make the change, keep the page self-contained and phone-first,
> run `node tools/check-site.mjs site`, and show me a before and after screenshot at 390 x 844.

## 4. Review someone else's change

> Read AGENTS.md. Review the open pull request **[number]** against every hard rule there. Check every host the
> changed pages contact, look for keys or secrets, and try the changed screens at phone size. Report problems first,
> most serious first. Do not merge.

---

What no prompt can do: deploy to mainnet, spend SOL or touch keys. Those stay with the owner (`docs/OPERATE.md`).
