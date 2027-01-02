<img src="docs/logo.svg" width="110" alt="A broken ladder">

# Forever Arcade

Games on Solana you play with a name and a password. No wallet, no seed phrase, no money in or out. Built to keep
running after their maker is gone.

**Play:** https://foreverarcade.ar.io (Arweave) · this repo's GitHub Pages (`site/`)

| App | Address |
| --- | --- |
| Ludo Freeflow (win an online match, claim a relic) | `/ludo-freeflow/` |
| Carroms (two or four players, or against the computer) | `/carrom/` |
| SmaranWorld (a village for each first relic) | `/smaranworld/` |
| Svarga (a home in the city, offices, the garden Nandana and Naraka below it) | `/svarga/` |
| A player's page | `/user/<name>` |
| Account | `/login/` |
| Network settings (for developers) | `/network/` |

The pages talk only to Solana mainnet and MagicBlock's public rollup. No
server of ours. Online social games: no stakes, no deposits, no cash prizes.

- Build an app: [docs/BUILD_AN_APP.md](docs/BUILD_AN_APP.md) · with an AI: [docs/AI_PROMPTS_GUIDE.md](docs/AI_PROMPTS_GUIDE.md)
- Run the arcade (keys, more players, upgrades, publishing): [docs/OPERATE.md](docs/OPERATE.md)
- Rules for agents: [AGENTS.md](AGENTS.md)

Pages are built from [ch4itu/Smaran](https://github.com/ch4itu/Smaran) with `launch/site.js`. Programs: `programs/`.
License: MIT (see LICENSE).
