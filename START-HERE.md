# Working on Coolship

Start from the latest `main` and run the game before changing it. Pick one playable moment, make a short-lived branch and describe the before and after in your pull request. Include the route, test steps, phone dimensions, save impact and any gaps in testing. Coordinate changes to shared room transitions and storage keys across branches.

A new development thread can start with this brief.

> Read START-HERE.md, ROADMAP.md and the relevant chapter of PLAYBOOK.md. Check recent commits and the current game before choosing a change. Build one playable improvement on a branch. Test it from a fresh start and an existing save. Report what changed for the player and what you could verify.

## A possible next chapter

**One brew, two cellars** is the next proposal. Split a brew between Jo and Nell, taste what two casks did to the same wort and decide what to save.

[Jo’s First Winter](https://coolship-cellar.new-charter-3438.chatgpt.site/#jos-winter) is playable. Follow a regular back to a changed vintage. Adjust a trial by tapping the bottles and glass. Try switching between Jo and Jules, reopening a case, and answering the spring order after dawn.

[Open Cellar Weekend](https://coolship-cellar.new-charter-3438.chatgpt.site/#open-cellar) is playable. Find the remembered barrel, stop a pour at the gold mark, bring it back and decide what Jo should set aside. Light a café to leave Jo the key for a blind aroma lesson after the next local 5 a.m.

[A seat at supper](https://coolship-cellar.new-charter-3438.chatgpt.site/#supper-table) is playable. Swap the first glasses, share out the last pour and see what arrives for dessert. Keep one recipe, change one measure and taste blind at dawn. A returning family can ask for their usual on the next menu.

[The last crossing](https://coolship-cellar.new-charter-3438.chatgpt.site/#last-crossing) is playable. Try trading fruit versus sharing Nell’s bill, use the relief boat, send a bottle and follow it to supper. Check both a fresh visit and an old order with a sold-out cask.

[The orchard call](https://coolship-cellar.new-charter-3438.chatgpt.site/#orchard-call) links the three-winter order, Anouk’s cherries and a new blind visit. Check the quick opening swipe, one sold-out cask and a harvest where splitting a bill saves the stall. Leave a one-bunch change and return to teach Jo your preference. Keep the reunion order and its own 5 a.m. appointment intact.

## Where to work

| Area | Start here |
| --- | --- |
| Product direction and history | [Roadmap](ROADMAP.md) for plans and [playbook](PLAYBOOK.md) for shipped chapters |
| Belgian history, fictional dates and artwork | `REFERENCE.md` and `MATERIALS.md` |
| Startup and routing | `index.html`, `main.js`, `road-room.js` |
| Brewery simulation and succession | `sim.js`, `house.js`, `estate.js`, `heirloom.js`, `bench.js` |
| Original 3D brewery and performance | `scene.js`, `long-cellar.js`, `graphics.js` |
| Real morning and rehearsal | `night-watch.js`, `night-room.js`, `morning.js` and each chapter’s storage keys |
| Connected Maine rooms | `frost-room.js` handles room changes. `frost-stage.js` handles movement and taps. `frost-barn.js`, `timber-art.js` and `tap-art.js` draw the rooms |
| Maine gameplay | `frost.js` for cooling, `timber.js` for Jo’s lesson, `tap.js` for service, `winter-case.js` for three-winter orders and `cherry-call.js` for the harvest. `cherry-bough.js` draws the orchard. `crossing.js` handles the ferry, and `quay-art.js` draws the handcart. Their `-room.js` and CSS files drive the interface |
| Jo’s First Winter | `jo.js` holds the ledger and spring order. `jo-room.js` and `jo-room.css` run the shift. `jo-art.js` draws the bench in the shared 3D room. |
| Open Cellar Weekend | `weekend.js` handles two vintages, a six-café tour and Jo’s key. `weekend-room.js` and `weekend-room.css` handle controls. `weekend-art.js` shares the existing barn and taproom. |
| Supper | `supper.js` handles the three courses, named order and blind pair. `supper-room.js` and `supper-room.css` handle touch and the interface. `supper-art.js` draws both glasses. |
| Tests | `*.test.js` for rules, `*-players.mjs` for strategy comparisons, `*.test.mjs` for scripted interactions |
| Distribution | `public/` contains runtime media. Vite builds `dist/`. `bundle.mjs` produces the standalone HTML and credits |

## Design principles

- Start small. Introduce the person, the stakes and one obvious action. Add a decision when the player understands why it matters.
- Give the player a lively, replayable problem with consequences. Focus on the connection between chapters. A new menu entry alone is a poor reward.
- The original story begins in Pajottenland in 1900. Portray the later fight for survival through cooperation between brewers, blenders, farmers and cafés. Distinguish American spontaneous beer from Belgian lambic.
- Build a weathered, believable place. Walk through doorways, turn freely, handle objects, keep shortcuts and test on a small phone. The iPhone 13 is a priority.
- Keep the family, the player's chalk marks, named casks and prior bottles recognisable. Never spend real farm stock for a trial. Protect the 5 a.m. local boundary and allow late returns without punishment.
- Separate scripted outcomes, AI criticism and feedback from people. Ask what was enjoyable, where someone stopped and whether they chose to replay.

## How to verify a copy

Use Node 24 and npm in the directory with `package.json`. Run `npm ci` on a clean machine. Keep the lockfile. Then run these from that directory.

```sh
node --test --test-isolation=none *.test.js
node tap-players.mjs
node winter-players.mjs
node cherry-players.mjs
node crossing-players.mjs
node jo-players.mjs
node weekend-players.mjs
node supper-players.mjs
ZONES=1 node supper-return.test.mjs
ZONES=1 node crossing-return.test.mjs
npm run standalone
```

For local development use `npm run dev`. The phone interaction scripts use Playwright and expect Chromium at `/usr/bin/chromium` on Linux. Run these after the production build.

```sh
node jo-phone.test.mjs
SMALL=1 FLAT=1 RUN=small node jo-phone.test.mjs
REUSE=1 node jo-return.test.mjs
node weekend-phone.test.mjs
WALK=1 SMALL=1 FLAT=1 node weekend-phone.test.mjs
REUSE=1 node weekend-return.test.mjs
PIER=1 node supper-phone.test.mjs
SMALL=1 FLAT=1 PIER=1 node supper-phone.test.mjs
REUSE=1 node supper-return.test.mjs
node crossing-phone.test.mjs
SMALL=1 FLAT=1 ALL=1 node crossing-phone.test.mjs
REUSE=1 node crossing-return.test.mjs
node cherry-phone.test.mjs
SMALL=1 FLAT=1 node cherry-phone.test.mjs
REUSE=1 node cherry-return.test.mjs
node winter-phone.test.mjs
SMALL=1 FLAT=1 node winter-phone.test.mjs
REUSE=1 node case-return.test.mjs
node tap-shift.test.mjs
node tap-walk.test.mjs
FLAT=1 node tap-walk.test.mjs
REUSE=1 node tap-history.test.mjs
REUSE=1 node heritage-phone.test.mjs
```

Keep the tracked test fixtures in `scratch/`. They are synthetic upgrade profiles. Other captures and local profiles are ignored. Use `REUSE=1` for the archived profiles above. Never commit a player’s actual browser storage.

## Save and release checks

- Test on a narrow portrait screen, rotate and reload partway through play. Confirm the same order, cask or decision returns.
- For timed chapters, check both sides of 5 a.m. local time, a missed day and an older save. Rehearsal must leave the real visit available.
- Include media and notices when building. Compare the resulting version with the intended release. Publishing source and updating the public playtest are separate steps.
