# Quest checker

MagicQuests asks an address of ours whether a wallet has finished a quest. This small program answers `true` or `false`.

Players here have a name and a password and no wallet. So the page `site/quest/` links the two once: the player signs in, types the address of the wallet they use on the quest site, and signs "this wallet and this player belong together" with their own key. Then the page opens the checker with that signature. One wallet belongs to one player, for good.

| Quest | Address | True when |
| --- | --- | --- |
| Enter Svarga | `/quest/done/enter?user=${pubkey}` | the linked player has a passport in Svarga |
| City courier | `/quest/done/courier?user=${pubkey}` | and has delivered 3 parcels |
| Win at Ludo | `/quest/done/ludo?user=${pubkey}` | and has won an online game after linking |

The checker only reads public accounts on MagicBlock's rollup. It holds no key, and the games do not need it: if it is gone, only the quests stop. It can also send the owner a Telegram message when somebody waits at a Ludo table.

- `setup-server.sh`: installs it beside other sites on a server with Caddy, on port 8444
- `node tools/quest/quest-check.test.mjs`: the tests, with a pretend rollup

Parcels are counted by the player's own page, as before. A person who changes their page could claim parcels they did not deliver. Wins at Ludo are counted by the program on the rollup.
