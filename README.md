# Coolship

**[Play in your browser](https://coolship-cellar.new-charter-3438.chatgpt.site/)** · [Take a one-minute shift](https://coolship-cellar.new-charter-3438.chatgpt.site/#open-house) · [Development guide](START-HERE.md) · [Roadmap](ROADMAP.md)

Winter 1900, Pajottenland. One bottle of Lucie De Smet’s beer remains. Her recipe is missing. Can your family bring it back in time for the winter fair?

Coolship is a mobile-first 3D brewery game built with Three.js. Walk the cellar, taste what the seasons did to two barrels of the same brew, and decide whether to sell your best beer or save it for a blend. Generations later, the family’s survival depends on keeping a whole brewing tradition alive together.

> You brew for the future. You blend from the past. You run a business in the present.

[![The Open House in Maine. Léa asks for a taste of the blend from supper.](docs/open-house.jpg)](https://coolship-cellar.new-charter-3438.chatgpt.site/#open-house)

## Try version 59 · Jo’s First Winter

[Take the keys](https://coolship-cellar.new-charter-3438.chatgpt.site/#jos-winter). Your regular remembers apricot in №31. This winter you taste lemon peel. Tap the bottles to blend and the glass to taste. Can you bring that beer back three winters running with Nell’s help? Save a bottle for a new request after 5 a.m.

## Version 58 · Open Cellar Weekend

[Walk to the cask](https://coolship-cellar.new-charter-3438.chatgpt.site/#open-cellar). Follow a regular’s chalk clue, draw a sample and bring the glass back to the bar. Decide which bottle to save for winter. A café that puts your blend on its menu gives you a chance to teach Jo the cask by aroma the next morning.

## Version 57 · A seat at supper

[Join two island families for dinner](https://coolship-cellar.new-charter-3438.chatgpt.site/#supper-table). Add the cherry beer and slide the glasses across the table. Give one family the last pour and see what arrives for dessert. Name a favourite, change one measure and try both glasses blind after 5 a.m. local time.

### The last crossing

[Head to the pier](https://coolship-cellar.new-charter-3438.chatgpt.site/#last-crossing). Tap the gold row, give Jo the fruit and fit the last two parcels around the ropes. Cast off and brake in the gold through three swells. Six island cafés are waiting. Send a bottle to supper and look for a letter on the pier after 5 a.m. local time.

### The orchard call

[Save Anouk’s cherries](https://coolship-cellar.new-charter-3438.chatgpt.site/#orchard-call). Swipe through the three red bunches, then give Jo a job. A café needs six bottles and the market stall needs twelve bunches. Which can you spare, cash or fruit?

Take the basket to the cellar, blend a cherry beer and taste it beside the house beer. Save a brighter or deeper version for a blind tasting after 5 a.m. Your answer teaches Jo what to catch in the next storm.

### A barrel for next winter

[Take the order](https://coolship-cellar.new-charter-3438.chatgpt.site/#next-winter) and chalk a guest’s name on a cask. You have three winters to match a beer they remember. The café wants your stock, your heating bill is due, and one barrel is getting sharper by the season. Can Nell help?

On the final blend, try the old label and slide across the measures to change the proportions. Bottle six and tap the case to serve it. You can save a second blend for a blind tasting at the next local 5 a.m. The glasses wait if you miss a day.

### The open house

Start at [the bar in Maine](https://coolship-cellar.new-charter-3438.chatgpt.site/#open-house). Pull the cork, tap **Supper** twice, then tap the guest. The first round is untimed. Who gets your last bottle? That choice changes the next crowd and brings a guest back after 5 a.m. local time. They’ll wait if you miss a day.

For the longer story, [choose a family member in Belgium](https://coolship-cellar.new-charter-3438.chatgpt.site/). Progress stays in this browser on this site. A local development copy has its own saves.

## Run locally

Use Node.js 24 and npm. From the repository root, run

```sh
npm ci
npm run dev
```

Open [localhost on port 3000](http://localhost:3000). Vite also prints a network address for trying it on a phone on the same trusted network.

```sh
node --test --test-isolation=none *.test.js
node cherry-players.mjs
node crossing-players.mjs
node supper-players.mjs
npm run standalone
```

The last command builds the site in `dist/` and a single-file copy in `Coolship.html`. Both are generated locally.

## Follow development

- [Start here](START-HERE.md) for the code map, save rules and phone checks.
- [Playbook](PLAYBOOK.md) for the playable chapters, controls and release history.
- [Roadmap](ROADMAP.md) for proposed work and [historical references](REFERENCE.md) for the distinction between fact and fiction.
- [Materials and credits](MATERIALS.md) for art and media sources. The standalone build includes dependency notices.

[Share playtest feedback](https://github.com/TheAIPope/coolship/issues) with the room, device, the moment you stopped or wanted another round, and what you expected to happen. Issues are public. Please leave out personal details and browser storage.
