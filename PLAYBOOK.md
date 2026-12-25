# Coolship · The De Smet cellar

Winter 1900, Pajottenland. Lucie De Smet left one bottle of the beer people walked miles to taste. Her recipe is missing. Can your family bring it back for the winter fair in 1902?

## Jo’s First Winter · version 59

[Take the keys in Maine](https://coolship-cellar.new-charter-3438.chatgpt.site/#jos-winter) or choose **Jo’s First Winter** in Game modes. You can also step into Jo’s shoes after an Open Cellar Weekend. A regular has kept one of your bottles. Three winters, two families, one promise. Can you make the same beer as the cask changes?

**First minute.** Take the keys. Find the numbered oak and tap it. On a fresh visit Léa remembers apricot in Old Chapel №31. What do you taste now? Take the sample to the bench. Tap the bottle on the right to add ten percent of the other beer. Tap the left to bring back more cask, or slide to adjust. Tap the glass for a free taste. Try another measure even if the first one is good enough.

**Three winters.** Jo tastes. Jules counts jugs and knows which stock should help next winter. Switch between them without losing the sample. Reserve rounds out a sharp vintage. Nell’s dry beer lifts a soft one. Each 10% of either costs a jug when you send a full case. A half case uses half the jugs rounded up. Decide where two new jugs go between winters. To keep the keys, deliver three full exact matches, use both families’ beer and save three jugs for spring. Reopen the last case to take back its refill and try a different plan. New winter changes the vintages.

**Bring a bottle back.** After the last delivery, keep one bottle for dawn. Open **Spring** in this mode after the next 5 a.m. on this device. Try your final recipe with one change. Earn a standing order that adds one jug of that partner’s beer to future starts until another spring order replaces it. A new winter can run alongside a pending request. Days away cost nothing. Teaching Jo the same cask on Open Cellar Weekend adds a separate jug from Nell and helps Jo spot a match. The shift has its own stock and clock. It never spends the main brewery’s beer or opens another tasting.

**Checks.** Run `node --test --test-isolation=none jo.test.js` and `node jo-players.mjs`. After `npm run standalone`, run `node jo-phone.test.mjs`, `FLAT=1 SMALL=1 RUN=small node jo-phone.test.mjs` and `REUSE=1 node jo-return.test.mjs` with Chromium at `/usr/bin/chromium`. These use scripted players, isolated storage and simulated clocks.

## Open Cellar Weekend · version 58

[Take a regular’s order](https://coolship-cellar.new-charter-3438.chatgpt.site/#open-cellar) or pick **Open Cellar Weekend** in Game modes. You can also use **Cellar** after dessert at supper or after a blind vote. The challenge is to earn six places on café menus by helping two families through winter.

**In the first minute.** Look at the chalk ticket on the bar. Walk to the cellar, find the marked barrel and tap the wood. Hold **Open the tap** and release in gold, or tap to start and again to stop. You can top up a short pour, tip an overfill into Jo’s glass, or use **Take it slow** for a measured sample. Turn by dragging, use the pad to walk and tap doors or the walking buttons to follow the same route. Carry the glass back and serve it.

**What to keep.** You have three bottles. Jo can give the neighbour your third bottle and keep Nell’s dry beer, or serve Nell’s and keep your reserve. A sharp winter wants a rounder beer. A soft one needs a dry finish. Find the young beer by its aroma in the next vintage. Mix three measures. The balance earns a repeat order, and the right bottle earns a café light. Remix or revisit Jo to see how a different choice plays out.

**Give Jo the cellar key.** When a café lights up, leave Jo the key and remember your original cask’s number and aroma. Tap **Jo’s key** any time after the next local 5 a.m. on the same browser. Match the covered notes in the cellar. If you miss, she gives you a clue. Later, when the same cask needs a different bottle, Jo can trade before you start mixing. A saved glass, a separate supper tasting and Jo’s lesson can all wait. No real-time wait is required to play through the six cafés.

**Older visits.** A tasted dessert supplies the actual guest and voted blend. The lead cask follows the house or cherry base. Nell supplies a separate small cask for an all-dry order. Without a vote, the current supper, crossing or completed harvest can bring its guest. Early visits leave the blind glass covered. Finish a parked weekend and use **Next café** to take a newer order. The Maine service and its keys are independent of the 1900 story, brewery, rehearsal and other dawn appointments.

**Checks.** Run `node weekend-players.mjs` and `node --test --test-isolation=none weekend.test.js`. After `npm run standalone`, run `node weekend-phone.test.mjs`, `WALK=1 SMALL=1 FLAT=1 node weekend-phone.test.mjs` and `REUSE=1 node weekend-return.test.mjs`. These use synthetic save profiles, touch events and local clocks.

## A seat at supper · version 57

[Join the table](https://coolship-cellar.new-charter-3438.chatgpt.site/#supper-table) or choose **Blend at supper** at the end of the crossing. A visiting family remembers a beer from your cellar. Can you make it through three courses with both households asking for another glass?

**The first minute.** Tap **Pour cherry**, then slide the red glass across the table to its guest. You can also use **Swap glasses**. Serve them together. In the next course tap a beer for one measure in the lit glass or drag it to either glass. Three measures fill it. Tap a glass to select it. The small lights below each glass show the recipe so far. Undo takes back one pour. Swap moves the whole blend.

**One pour to share.** Read both guests’ favourites and the jugs they offer. You have one measure of the beer they both want. The person who gets their favourite brings a jug for dessert. Look ahead to see which one you'll need. A guest's second choice still makes them happy. A full house takes six happy glasses including five favourites. You can replay dessert, change the gift or play another table straight away. The requests rotate across six menus.

**The order that comes back.** Keep either dessert blend, swap one measure and name your bottle. Tap **Taste** after the next local 5 a.m. on this device. The glasses wait if you miss days. Choose by aroma before you see the recipes. Jo brings an extra pour of the beer that set your pick apart to your next dessert. With the same family and harvest you can make the named order again. The button uses real measures from this course. If there's a shortage, the other guest may suggest a variation. A new menu and an older tasting can run side by side.

**What carries over.** A completed supper invitation brings the shipment that started it. Otherwise the last crossing supplies the order, followed by your completed harvest or a fresh table with Léa and Old Chapel №31. The meal and tasting have their own two local saves and use separate tasting stock. The main brewery, earlier appointments and rehearsal are untouched. Return to the pier with the close button and use **Table** or **Taste** to resume.

**Checks.** Run `node supper-players.mjs` and `ZONES=1 node supper-return.test.mjs`. After `npm run standalone`, run `PIER=1 node supper-phone.test.mjs`, `FLAT=1 SMALL=1 PIER=1 node supper-phone.test.mjs` and `REUSE=1 node supper-return.test.mjs`. These scripted visits use synthetic profiles and clocks.

## The last crossing · version 56

[Catch the ferry](https://coolship-cellar.new-charter-3438.chatgpt.site/#last-crossing) or choose **Last ferry** in the orchard. Six island cafés want to serve the family’s beer. Help Jo get the house case, fruit, cherry beer and supper across the bay on one handcart.

**First minute.** Tap the gold row to load the case, then **Give to Jo** to send the fruit ahead. Fit the square of cherry beer at the lower right and supper to its left. **Cast off** and tap **Brake** when the pin reaches gold on each swell. For a slower crossing, choose **Steady by hand**. Touch the gold or move the pin with the arrows, then brake. On the next island the ropes move. Tap a parcel to lift it, turn it or swap it with Jo. **Hint** shows a move.

**What makes the crossing different?** The most recent completed harvest supplies your guest, bottles and budget. A short case is lighter. A short market stall needs a third rope. Paying Nell at least part of her bill keeps her on the pier to catch a second slip. Balance the load or spend $8 for a wider safe band. Straps carry through a relief trip. Rewinding the same tide refunds them. Continuing to the next island carries the cost forward. A different harvest takes effect on your next departure. The first order is ready even if you have never picked cherries.

**Leave a bottle for supper.** Each full delivery lights another café. Take the relief boat for anything left behind. Send a house or cherry bottle from the delivery and keep playing. From the next real 5 a.m. in this browser’s local time, open **Letter** on the pier. The family will ask for the other beer. Finish that visit to earn a longer rope for future crossings. Your parked cart waits. So does the invitation if you miss a day. The crossing has its own two saves. No beer, money or tasting is taken from another chapter.

**Checks.** Run `node crossing-players.mjs` and `ZONES=1 node crossing-return.test.mjs`. After `npm run standalone`, use `node crossing-phone.test.mjs`, `FLAT=1 SMALL=1 ALL=1 node crossing-phone.test.mjs` and `REUSE=1 node crossing-return.test.mjs`. These simulations and browser replays use synthetic saves.

## The orchard call · version 55

[Pick cherries with Jo](https://coolship-cellar.new-charter-3438.chatgpt.site/#orchard-call) or choose **Orchard call** at the start or end of a reunion order. Anouk needs help before the storm takes the crop. Can you fill her stall, keep a customer’s six bottles and make a cherry beer they’ll come back for?

**The first minute.** Swipe across the three circled red bunches and lift. Or tap the bunches and choose **Pick**. Ask Jo to pick the opposite colour when you link two or more, or have her hold each new limb for an extra turn. Link touching bunches, including diagonals. The wind symbol marks the next loss. The rain moves when you pick. Take your time.

**How much can you spare?** Set aside six bunches for beer and twelve for the stall. Pour twice from the cellar taps. Your last completed reunion order supplies the guest, recipe, balance and stock. New players get Léa’s order. Nell can cover a gap for cash, fruit or both. Try **Change beer** to take back a trade. Add six bunches to the bowl, adjust the mix and let the beer rest in game time. Compare the two glasses at the bar. Try **Same storm** to change one decision, or **New storm** to take the latest order into another harvest.

**Your next visit.** Keep a second trial with one bunch swapped. Choose **More ruby** or **More dark**. Both trial bottles have rested before the tasting. Open **Jo’s glasses** here after the next real 5 a.m. in this browser’s local time. The two glasses wait for you. Pick a favourite blind and Jo learns which colour to catch on future harvests. A harvest already in progress keeps its original conditions. The orchard has separate saves and never uses up the reunion order, family brewery stock, rehearsal or another morning visit.

**Checks.** Run `node cherry-players.mjs` for the paired strategy comparison. After `npm run standalone`, run `node cherry-phone.test.mjs`, `SMALL=1 FLAT=1 node cherry-phone.test.mjs` and `REUSE=1 node cherry-return.test.mjs`. These are scripted browser tests with synthetic saves.

## A barrel for next winter · version 54

[Take the case order](https://coolship-cellar.new-charter-3438.chatgpt.site/#next-winter) or choose **Six bottles** at the open house. A returning guest wants six bottles for a reunion. Rémi remembers the bottle that went on the ferry. Anouk remembers the comparison glass from Nell’s tasting. A first visit starts with the regular and a house blend.

**Try this in a minute.** Take the deposit, tap a cask to chalk the guest’s name on the oak and spend the $24 in the barn. Rent a rack to choose three extra shares, or let Nell tend the chalked cask. Taste both barrels next winter. Selling three shares covers heat. Paying later costs $22 but leaves you the whole lot for blending. Nell can split the bill in exchange for one share from each cask.

**Can you get the old taste back?** Try the old label or tap six measures. Each stands for one bottle. Slide across a full sample to move the white pin toward the gold band, or tap a barrel to swap one measure. A sellout can leave you with a single possible blend. Sometimes the café can trade one share back for $24. Keep the chalked barrel in the glass. After conditioning, tap the six-pack to hear what the guest thinks.

**Make tomorrow personal.** Change one measure after delivery and choose **Save for 5 am**. These two trial bottles are already conditioned. Return here at any time after the next local 5 a.m. to pick your original blind. Even after a new order, the first pair keeps its exact guest, weather and proportions. Replay the same night to test a different plan or choose new weather. Bar shift returns to your old service. The 2024 watch, Jo’s lessons, the farm and rehearsals all keep their own clocks.

**Checks.** Run `node --test --test-isolation=none *.test.js` and `node winter-players.mjs`. After `npm run standalone`, run `node winter-phone.test.mjs`, `SMALL=1 FLAT=1 node winter-phone.test.mjs` and `REUSE=1 node case-return.test.mjs`. The interaction tests use local builds, Chromium and synthetic profiles.

## The open house · version 53

[Open the taproom](https://coolship-cellar.new-charter-3438.chatgpt.site/#open-house) or walk through the side door behind the barn. In Game modes choose **Maine → Cellar → Taproom**. A guest wants the bottle you served at supper. The label carries their recipe. First-time visitors start with a blend of Old Chapel and Lantern.

**Your first minute.** Pull the cork. Hold **Supper** to the lower gold line and slide your finger up to the guest’s order. Or tap Supper twice and tap the guest. Each tap adds 5 cl. Ask Nell for help with the next order. Try the upper line for 20 cl. If you go long, **Share sip** and top up. The first round has no timer.

**The last bottle.** Give it to the regular on the ferry or let Nell open it at a shared tasting. The next group arrives immediately. Take it slow, or choose a partner to beat the ferry. Serve another order while your partner pours. The rising green line shows their progress. The rush pauses on exit, backgrounding and reload. A missed boat allows another try with the same guests.

**The next morning.** Your first gift also reserves a visit from the next local 5 am. Open **Guests here** when you have time, even days later. Someone orders by taste. Remember what they tried. That nine-glass visit has its own tray and keeps the bottle you gave them, even if you serve a different blend later. The main shift, Jo’s lesson, the 2024 watch, your farm and rehearsal remain separate.

**Checks.** Run `node --test --test-isolation=none tap.test.js` and `node tap-players.mjs`. After `npm run standalone`, run `node tap-shift.test.mjs` and `node tap-walk.test.mjs` for touch play and movement. The latter uses WebGL unless `FLAT=1`. See `tap-history.test.mjs` for the legacy-profile tests and their archived build requirements.

## Behind the barn door · version 52

[Take Jo’s first shift](https://coolship-cellar.new-charter-3438.chatgpt.site/#behind-the-barn) or choose **Game modes → Maine** and turn around. Walk through the back door or tap **Cellar**. Three winters have passed in this room. Your 2024 watch is still waiting on the other side.

**A first supper in a minute.** Taste both barrels. Give Jo the family cask on the left. Tap each cask once and **Serve**. Jo adds the third part. For Nell, give Jo the right cask and tap each once again. Serve, then **Save two for 5 am**. On a replay, try holding a tap for two parts. Can you pour the first guest a single cask and still keep a family sample?

**Three suppers.** Only accepted glasses spend that supper’s jugs. A saved family sample can get Jo out of trouble when the ferry docks. Watch what happens when the same lesson lasts for two tables, then when Jo takes over two pours. The spare jug from a successful six-night winter can change which single cask you can afford. All tables are possible by blending, even on a first visit.

**At dawn.** From the next local 5 am, find your own glass in a blind pair. Jo changes just her pour. Ask her for a hint or come back days later. Either answer opens **Play Jo’s flight**. Build her version and its opposite. The tasting, trial jugs and recipe use their own saves. No farm stock, watch or rehearsal time is spent.

**Tests.** Run `node --test timber.test.js` and `node timber-players.mjs` for recipes and returns. After `npm run standalone`, the Chromium scripts `timber-supper.test.mjs`, `passage-walk.test.mjs` and `heritage-phone.test.mjs` cover the shift, doorway and upgrades. See the script headers for build and old-profile paths.

## The First Frost · version 51

[Walk into the Maine coolship barn](https://coolship-cellar.new-charter-3438.chatgpt.site/#first-frost), choose **Maine** at the top of Game modes, or follow **First Frost** from Across the Ocean. It’s 2024. Jules has six cold nights to put eight barrels away for the family café. Nell needs three and her cooler has broken. You share one shallow pan.

**A first night in under a minute.** Tap **Share the night**. Bay is already open. Open Hill and pass two watches. A gust is coming from the hill. Try closing each shutter in turn. Watch the white diamond jump with the change in wind. Leave only Bay open, pass a watch, then drain into your numbered barrel. Fill for Nell, keep that setting for three more watches and drain again. One for each café.

**Explore.** Drag to look, steer with the lower left pad, or use WASD and the arrow keys. Tap the shutters, the family barrel, Margot’s crate and the coolship. **View** takes you around the room. Tapping the pan shows the forecast. The windward shutter catches the most air. From night three, two open shutters in a gust can leave one stuck for the next watch. Each watch waits for you. It’s fine to close the tab.

**Plan the winter.** A full pan earns two for home. Shared nights give you two separate transfers and fewer watches per batch. In the winter book, try three shares or four and see who has a barrel to spare. A win replaces that night’s previous result. A loss leaves it untouched. Both cafés supplied puts both names on the oak. If dawn comes too soon, **Ask Nell** to revisit the last decision that could still save the night. On **Still water** a full pan works in six watches. To share that night, you’ll need her to come early.

**Tomorrow.** Save after a win or a miss. Remember the oak note of the older beer from your numbered cask. Anytime from the next local 5 am, choose a glass or ask for the note again. Either answer earns a replay of that forecast with one more watch. You can decline, or confirm and keep your deliveries. It’s a tasting of older stock. The hot wort has years ahead of it.

The chapter copies the family number, original chalk if present, guest and recipe. A new crate waits for your confirmation. Old chapters, career stock, rehearsal and the original 1900 coolship clock stay separate.

**Development checks.** Run `node --test --test-isolation=none *.test.js`, `node frost-players.mjs`, `node frost-pan.test.mjs` and `npm run standalone`. Use `node frost-season.test.mjs` for a fresh touch run through both winter endings. Use `BUILD=dist node frost-walk.test.mjs` and `BUILD=dist node frost-pan.test.mjs` for WebGL, then repeat with `FLAT=1`. For upgrades, see the fixture instructions in `frost-phone.test.mjs`. Run `REUSE=1 MIX=1 node frost-phone.test.mjs` with archived profiles. `PORTABLE=1` checks the embedded copy.

## Across the Ocean · version 50

[Open Margot’s packing table](https://coolship-cellar.new-charter-3438.chatgpt.site/#across-the-ocean) or choose **Across the Ocean** in The Family Reserve. Jules, your cousin in Maine, has tried the family recipe with American spontaneous beer. It tastes different. Can you save the supper in Maine and keep a promise to the café back in Belgium?

**Your first minute.** As Margot, drag the left bottle and № 68 into the straw. Or tap them. Leave № 52 for the café. Send the case and play Jules opening it on the other side of the Atlantic. The Maine version is already in the glass. Pick the lemon sample on the first letter. Hold the scene or the pour button until the beer reaches the brass band, then let go and serve. Tap **+5 ml** to measure without timing. You can empty a trial or switch bottles before serving.

**Try a different outcome.** Send the left bottle and № 52. Try the identical lemon pour. If the beer is good in Maine, find out who was still expecting that bottle at home. Repack to change just one bottle. You can earn both houses’ signatures for landing near the centre and saving Jules’s preferred tasting sample. Three different successful letters unlock double suppers with two recipes and a tighter pour. Missing the second glass leaves the first at the table. All six suppers are playable now.

**Pour by eye.** After a win, serve three neighbours. One continuous pour per person. Only the brass marks on the physical glass show the target. The amount changes and the band narrows each time. The centre counts double, up to six points. Your personal best stays on this device. Leaving or reloading takes you back to the saved supper.

**The morning case.** Save a case after an ordinary supper, even one that missed. Starting at the next real local 5 am, come back to taste the same proportions with a different Maine cask. Open **Jules’s morning case** from the reserve and tap **Open at dawn**. Trade one sample for the bottle kept at home. Both trials use already aged beer. If a double supper needs two different flavours, Jules can help make a second trade. Confirm before replacing a newer case. Your earned stamps carry over, including ones won since the case was saved. Missed days cost nothing.

The latest winning Family Reserve recipe travels even after an interrupted or unsuccessful attempt. With no winning recipe, Jules tries a house recipe. Newer cellar samples carry the familiar barrel numbers. The two houses use the same proportions on their own stock. This fictional trip never spends beer from your farm or other chapters. It uses separate case and dawn saves.

**Replays for development.** Run `node ocean-players.mjs` to compare inherited recipes. After the production build, run `node ocean-case.test.mjs` and `node ocean-pour.test.mjs` individually, then repeat with `FLAT=1`. The flags `FLAT=1 QUICK=1 EYE=1` on the latter use rendered glass pixels to judge a pour. Run `node ocean-eye.test.mjs` for all three glasses, rotation and interrupted play. For v49 upgrade profiles, follow the fixture notes in `ocean-phone.test.mjs`, then run `REUSE=1 node ocean-phone.test.mjs`. Use `SAFE=1` to simulate screen insets or `PORTABLE=1` to check the single file.

## The Family Reserve · version 49

[Walk into Claire’s cellar](https://coolship-cellar.new-charter-3438.chatgpt.site/#family-reserve) or tap **Family Reserve** in the yard or at the end of The Long Table. The guest who signed the book returns with an anniversary order. The café wants another blend. Claire is about to hand her keys to her daughter Margot, and someone has to pay the rent.

**Your first minute.** Tap the left barrel, draw a sign with your finger or use the stamp, then mark № 52 as Margot. Claire’s barrel can be sold or shared. All three measures of Margot’s stay in the cellar. Share the rent, take the keys and let all age. You can walk, turn, or tap a cask to look closer. At the cold corner, a tap opens the cellar book without spending the turn.

**Blend with both hands.** Tap bottles to fill the selected glass or drag a bottle to either glass. Each holds three measures. Honey adds no brightness, apricot adds one and lemon adds two. Try left, left, middle for the anniversary. The other glass is selected automatically. Try middle, middle, right. Aim for gold on both, with the centre of the café’s range earning a perfect match. After filling both glasses, **Swap pours** lets you trade one measure from each. The second pick shows a preview. **Undo** reverses a trade. If you serve and miss, the game offers to take you back to the most recent decision that could still change the outcome.

**Another order.** The latest successful pair of recipes travels with Margot. Select **New orders** and repeat the same cellar choices. If the bottles are available, **Try recipe** repeats all six measures. Identical proportions can taste different. On the second order, swap № 52 from the guest’s glass for № 68 from the café. A loss leaves the earlier recipe intact. There are twelve orders, with different barrel histories and targets.

**Come back tomorrow.** Save a tasting after any service. From the next local 5 am or any later morning, compare your anniversary blend with a version that changes a single measure. Either answer unlocks one extra pour on a replay of those winters. A buyer returns one sample from a sale, or sharing frees a second pour from the unmarked cask. Confirm before replacing a newer run. All twelve orders can please both tables on a first visit. The twelfth needs the morning favour for two exact matches. No real brewery stock, story progress or other appointment is spent.

**Testing.** Run `node --test --test-isolation=none reserve.test.js` and `node reserve-players.mjs`. After `npm run standalone`, run `node reserve-controls.test.mjs` for movement and chalk, `RECIPE=1 node reserve-pour.test.mjs` for direct pours and trades, and repeat with `FLAT=1` for the fallback renderer. `node reserve-remix.test.mjs` tests the new-player recipe route. Use `LEGACY=scratch/v49/v48 node reserve-phone.test.mjs` for the v48 upgrade with the archived build and v47 fixture, then `REUSE=1`, optionally with `SAFE=1` or `PORTABLE=1 CASE=dawnSale,card`. Run software WebGL replays individually on a busy machine.

## The Long Table · version 48

[Carry the case into Rosa’s café](https://coolship-cellar.new-charter-3438.chatgpt.site/#long-table) or open **The Cherry Trees** in Game modes and tap **The Long Table** in the orchard. Léa asks you to save her a taste of the last kriek. Jan and Rosa are already at the table. Make four favourite glasses over two evenings so they will gather here again.

**Your first minute.** Tap the case on the barrel and walk through the open door. Drag to look around, use the thumb pad to walk or tap **Walk to the table**. On the first dinner the red bottle is ready. Tap Jan’s glass twice. Léa arrives after two pours. Give the last red measure to her or Rosa, switch to the gold bottle and finish a glass. You can also tap the guest names and bottle buttons. There’s no time limit.

**Who comes back?** Each guest wants two gold measures of lambic, two red measures of kriek or one of each. The first guest whose glass you get right brings a friend from the 1997 tour, along with a little extra beer. The guest book shows who will bring what. If you’ve made two favourites you can toast early. Finish all three glasses and you can offer a second chance to the person you missed. Next year their order might be easier to fill.

**Try changing just the order.** On the original dinner, pour one red into each glass, starting at Jan and working right. Give the first gold to Rosa, then Léa, then Jan. Try **Same guests** and reverse Rosa and Léa’s gold pours. Both dinners served the same three glasses. Look at the bottle counts when Ella or Nina returns next year. **New orders** after the second evening cycles through twelve dinners.

**The morning visit.** Save a tasting after either ending. At the next local 5 am or any later day, find your guest’s favourite among three prepared glasses. Either answer lets you replay the original case with an extra red measure. Six favourites are possible on every dinner with that extra pour. The return invitation needs confirmation before it replaces a dinner in progress. The signed cask and cherry tree come from your orchard when available. A direct start works without any previous save. These fictional evenings have their own storage and never spend farm inventory, age your beer or collect the orchard’s sample.

**Replays.** Run `node --test --test-isolation=none feast.test.js` for the rules and `node feast-players.mjs` for scripted strategies and prior harvests. `QUICK=1` skips transfers and the longer checks. After `npm run standalone` use `node feast-controls.test.mjs` for walking and `node feast-pour.test.mjs` for the table. Run them separately on a busy software renderer. Repeat with `FLAT=1` for the lightweight renderer. Use `LEGACY=scratch/v48/v47 node feast-phone.test.mjs` for the upgrade with a copy of the v47 build, then `REUSE=1` for later replays, `SAFE=1` for insets and `QUICK=1 PORTABLE=1` for the standalone file.

## The Last Cherry Trees · version 47

[Walk into Léa’s orchard](https://coolship-cellar.new-charter-3438.chatgpt.site/#cherry-trees), choose **The Cherry Trees** in Game modes or visit from Two Barrels. It’s summer 2003. Three café orders over two years would keep the orchard standing. Which tree will you promise to come back for?

**In a minute** tap **Pick with Léa**. Walk and turn among the trees, tap Chapel and pull a cluster down. Tap the cask for Léa’s forecast. Try Brook and Hill for the remaining two baskets. Drag Brook onto Jan’s order. Rosa’s two baskets go into your barrel for kriek. Tap their glasses after winter comes, then visit the ribboned tree next summer. Picking by name and tapping a basket work too.

**Try changing one thing.** Pick the same fruit in a different order. Léa tends the first tree you pick. Come back for it next year to keep your promise. Two Brook baskets can replace Chapel and Hill in Rosa’s blend. Every basket can be used once. An alternative is to serve Jan plain lambic. Léa sells the whole crop to pay for care across all three trees and Rosa waits. Use Undo to explore either path. Retry repeats the weather. New weather cycles through twelve pairs of summers.

**Come back at dawn.** After either ending ask Léa to hold two samples. They come from separate, finished fruit trials. Starting at the next local 5 am, even weeks later, choose the glass with more of your tree’s fruit. Either answer lets you revisit those seasons in 2013 and 2014. A cutting from that tree bears an extra basket each year, up to three. Try the fourth weather with Hill. A perfect pair of winters is possible there for the first time. Confirm before replacing an active harvest.

The story follows a later brew in the same wood from Two Barrels. A sold barrel stays sold. You can begin with Old Chapel № 31 if you have no older chapter. Your orchard and its tasting each have their own save. They leave your farm’s calendar, cellar inventory, story, rehearsals and all existing morning appointments alone.

**Replays.** Run `node --test --test-isolation=none grove.test.js` and `node grove-players.mjs` for the harvest and strategy checks. After `npm run standalone`, use `node grove-controls.test.mjs` and `node grove-dawn.test.mjs` in Chromium. Repeat with `FLAT=1` for the lighter renderer. Point `LEGACY` at the v46 production directory when running `node grove-phone.test.mjs` for the first time. Use `REUSE=1` for later runs with its test profiles, `SAFE=1` for simulated phone insets and `QUICK=1 PORTABLE=1` for the standalone build.

## One Night, Two Barrels · version 46

[Split a brew in Claire’s cellar](https://coolship-cellar.new-charter-3438.chatgpt.site/#two-barrels), choose **Two Barrels** in Game modes or follow the invitation in The Leaking Cask. Rosa wants a bright lambic. Jan likes a rounder glass. Can you make one beer they’ll both pour and still pay for winter?

**In a minute** fill both casks and draw a different sign on each chalkboard in one stroke. Stamps work too. Wait a year and tap the casks to taste. On a fresh game, which one would you keep, white currant or green walnut? Sell the other and see if your hunch holds up over three winters. Tap a numbered cup four times to release a single cask, or combine cups. The gold band is where both cafés will take the beer. Empty the glass and try again for free.

**A different winter** starts with Retry. The original vintage, both chalk marks and your previous result follow you back to the first tasting. Keep both casks at home on credit and the third winter costs three coins. Each café pays one and a long finish earns the third. Jan will mellow a cask in exchange for half of it. Save his winter spare in The Leaking Cask and he only needs a quarter. Sell early and you can use up to two measures from a neighbour’s younger № 47. New brew cycles through twelve different vintages.

**Return at dawn** for Claire’s blind tasting. Choose the 5 am option after serving. She changes a single measure, sometimes bringing back a sample from the buyer of the barrel you sold. Come back after the next local 5 am, even a week later. Tap the numbered glass that matches her clue. Compare both reactions and, if you want another try, confirm a replay of that exact brew. Your newer brew stays untouched until you confirm. A waiting sample stays with Claire through retries, new brews and reloads. Keep using the same browser and device. These saves are local.

This chapter borrows the name and cask numbers from the rescue or the earlier café and bottle chapters. Direct play works without those saves. It never ages or spends stock from your family farm. The rescue sample, Night Cellar, real dawn and rehearsal all retain their own progress.

For repeatable checks run `node twin-players.mjs` and `node --test --test-isolation=none twin.test.js`. After `npm run standalone`, run `node twin-controls.test.mjs` for touch controls and `node twin-dawn.test.mjs` for the two glasses. Repeat with `FLAT=1` for reduced graphics. Run `LEGACY=scratch/v46/v45 node twin-phone.test.mjs` with the previous production directory for phone upgrades and missed mornings. The return profiles are disposable Chromium simulations.

## The Leaking Cask · version 45

[Walk into the cellar](https://coolship-cellar.new-charter-3438.chatgpt.site/#leaking-cask) or choose **Leaking cask** on the village map in [The Valley](https://coolship-cellar.new-charter-3438.chatgpt.site/#valley). Winter 1998. Claire sees beer running under the door. Rosa and Jan need the last 160 litres from a new batch in a familiar oak vessel.

**Your first minute.** Use the pad to walk, drag the view to turn and look up or down, or tap a cask to walk over. On a fresh visit follow the biggest spill to Old Chapel № 24. Read Claire’s tag. Get the cart and roll the empty spare under the leak. Drag the cart along the floor plan or tap a lit square. From the opening position try right, up, up. Transfer 170 L and check both orders. Did you see the second leak?

**Try the detour.** Retry the same aisle. Leave Jan free and go left, up, up, right, right. Passing under the younger beer gives Claire time to seal a loose tap. You recover only 150 L of old beer, but Jan can put in 20 L of his young lambic. Keep the initial 80/70 split to visit Jan or move 10 L to Rosa to visit her. Either way, you saved both batches and left Jan time to fetch a winter spare. In the morning’s challenge he can clear a crate before you arrive.

**One favour per route.** Jan can seal the young beer or lift one crate. Tap a crate to have him clear it. On some floors he’s the only way through. Each cart move costs 10 L and eight moves is the limit. Exploring, thinking, checking the guide and leaving the game are free. Undo works after a loss. Retry keeps the layout and New aisle cycles through six layouts. On a keyboard use WASD and the arrow keys in the cellar, arrow keys on the plan, Tab and Enter for actions.

**A real return visit.** After a delivery, ask your host to prepare a tasting. The café with the larger surplus hosts, with Rosa taking ties. At the next local 5 am or any later day, return here and tap **Taste**. Recognise your rescued beer among two trial blends. Turn over Claire’s tag if you need a reminder. Either guess opens the host’s cellar, with one extra layout each for Rosa and Jan. A pending sample survives every retry. Going back into The Valley or opening a different saved game never spends a tasting.

The active drive supplies the name, cask numbers and remembered flavour. Without a drive, the cellar looks back through the café, mystery and bottling chapters. Only the fictional rescue changes. Separate local records `coolship-rescue-1` and `coolship-rescue-dawn-1` keep the route and invitation. No live farm clock, Night Cellar record, earlier chapter or rehearsal is updated. A changed batch needs confirmation. With WebGL the cellar is a first-person Three.js room. The fallback uses an interactive overhead render.

After building, run `node rescue-players.mjs` to compare decisions. The production touch scripts use headless Chromium. `node rescue-controls.test.mjs` exercises the actual pad, look, taps and cart drags. `FLAT=1 DENSITY=3 node rescue-controls.test.mjs` checks the overhead controls. `node rescue-phone.test.mjs` uses the prior production build at `scratch/v45/v44` or `LEGACY`. Use `SAFE=1` for inset checks or `QUICK=1 PORTABLE=1` for single-file replays.

## The Valley · version 44

[Drive the van](https://coolship-cellar.new-charter-3438.chatgpt.site/#valley), choose **The Valley** in Game modes or start from the last Sunday at Rosa’s. Claire has three summers to bring four regulars to each café before the autumn 1997 tour. One passenger, one bottle set aside before Sunday service and enough daylight for one detour per trip.

**In the first minute** drag the van to a café or tap its name. Rosa pours pear and Jan pours dry oak. A favourite brings a friend. Before dark, read who’s coming next. On a fresh start take Ella to Rosa’s, pick cherries for Piet, then drive into 1994. The cherries have had time to become kriek. Each café gains a regular and both now offer Piet his favourite. On another route the cherry drinker might come later.

**One bottle, three different tours.** Open it at the other café to win two regulars now. Teach Claire to blend and she draws an extra visitor at every later first stop. Save it all the way to 1996 and you can book a tasting instead. With an empty crate, a happy passenger can still introduce someone to the other host. Keep both doors open and meet all three passengers again in **Open Doors · 1997**. The rider who shared your bottle brings a friend, the last passenger brings one if you booked a tasting, or all three try the family taste if Claire had a lesson.

Undo works even at the end. Same riders repeats a route from the same opening. New riders rotates the guest schedule. The map icon opens Claire’s notes and links back to the earlier chapters. The drive uses an overhead Three.js miniature, with a touchable still view when WebGL is unavailable. The van moves between stops. There is no free walk on this map.

A completed Sunday supplies a regular at each café that met its goal. A fresh drive without that result starts with one at Rosa’s. A newer outcome or bottle is offered for confirmation. Each stop saves locally in `coolship-valley-1`. Each winning route has a separate `coolship-valley-tour-1-…` record. Neither writes to the original Open Doors visit, career, story, rehearsal or real 5 a.m. tasting. Missing a day costs nothing.

After a production build, run `node valley-players.mjs --tour` for the decision sweep and `node valley-controls.test.mjs` for the phone replay with local Chromium. Use `FLAT=1` to check the fallback. The upgrade test `node valley-phone.test.mjs` needs a v43 production build in `LEGACY` (defaults to `scratch/v44/v43`). Use `SAFE=1` for insets or `QUICK=1 PORTABLE=1` for the single-file build.

## Sunday at Rosa’s · version 43

[Take the pitcher](https://coolship-cellar.new-charter-3438.chatgpt.site/#rosas) or choose **Rosa’s café** on the result of [The Lost Blend](https://coolship-cellar.new-charter-3438.chatgpt.site/#lost-blend). Three winter Sundays, 1989 to 1991. Rosa needs nine guests to pay her bills. Jan needs two jugs of your house beer to keep serving lambic down the road. You have two pours each Sunday.

**In the first minute** drag the blue-striped jug to a table or tap a name. After that first pour you can change beers. Watch the number of guests change before committing. Jeanne loves House, Élise likes Young and both love the cherry lambic Jan sends back the winter after a trade. The traveller comes alone. Serve a regular’s favourite to bring a guest now and earn a booking for the following winter.

You start with three House pours for the whole run. Young replenishes each winter. Pass on a lesson to Claire, Rosa’s niece. **Join tables** secures extra seats on the date shown, even if you miss a favourite. If everyone coming next year is already booked, she saves a place for the final winter. **Age a batch** adds a House pour in 1991. Can she take over with both doors open?

**Try a different ending.** Undo works even after the last pour. **Same Sundays** keeps your cask and the same person’s trip. **New trip** changes the absence. Starting a new booking after another cellar visit requires confirmation. The café follows the blend and guests you actually won over, including a different label if you sold Old Chapel. With no tasting yet, the direct link supplies a house recipe and an opening booking. The café saves its own decisions in `coolship-rosas-1`. It never takes beer from a farm or moves the local dawn tasting.

Run `TZ=America/New_York node --test --test-isolation=none *.test.js`, `node rosa-players.mjs` and `npm run standalone`. Production touch replays use `node rosa-controls.test.mjs` for the WebGL pitcher and `FLAT=1 node rosa-controls.test.mjs` for the interactive fallback. Try `DENSITY=3` to check the drawing buffer on a simulated high-density phone. Run `node rosa-storage.test.mjs` to play by keyboard with a failed save. `LEGACY=scratch/v43/v42 node rosa-phone.test.mjs` plays the previous build before upgrading. Set `SAFE=1` for simulated insets or `PORTABLE=1 QUICK=1` for the single file. Browser scripts use disposable Chromium profiles and local copies of the builds.

## The Lost Blend · version 42

[Light the cellar lamp](https://coolship-cellar.new-charter-3438.chatgpt.site/#lost-blend) or tap **Lost blend** after the last bottle in [Bottling Night](https://coolship-cellar.new-charter-3438.chatgpt.site/#bottling-night). Winter 1989. Jeanne has brought Élise to Rosa’s café. Rosa can still read one cask number on the recipe. There’s time to taste two before supper.

1. **Taste the first cask** in Rosa’s note. Walk with the thumb pad, turn by dragging away from the wood, or tap a number to step straight over. On a keyboard use WASD and the arrows.
2. **Find the other cask.** Sweep a finger across the wood to see a pear or leaf. Tap the cask to hear a low thud or a hollow ring. Read chalk and Knock work without gestures and every hint is readable with sound off. You can inspect the whole row for free. Taste a second time when you’ve decided.
3. **Pour four parts.** Tap the little numbered glasses or the buttons beneath them. A tap after the fourth measure replaces one part from the other glass. Choose Serve for Jeanne’s remembered blend, or try a different balance for Élise. The pale and dark tiles show what you poured. The gold line gives the original recipe.
4. **Try the other table.** The same casks remember your discoveries. Win both guests over across attempts to fill two tables on Sunday. Try a gift or Try reserve lets you explore the other family decision without changing your shift. New vintage gives you another puzzle right away.
5. **Follow the favourite.** When Jeanne recognizes her beer, she asks after a particular cask. Leave the result there and come back after 5 am local time. Tap Follow to find the same cask with a different partner. You can skip as many mornings as you like. If you’re in the middle of a search, finish your glass first. The change of day never serves a beer or clears the table automatically.

A kept bottle provides a side-by-side reference. Jeanne can rule out one cask if she got the bottle. The golden hop lets you swap one draw, with the outgoing number shown first. A visit without a completed shift borrows a reserve. Your actual label and previous gift take priority on a new visit. If the shift changes during a search, you can switch bottles or finish the old mystery first.

Only this chapter writes `coolship-lost-blend-1`. Its fictional Sunday stock stays separate from the farm, story, rehearsals and the real 5 am Night Cellar tasting. Free play and dawn puzzles have separate seeds. The lamp and table render on demand. On devices without WebGL the illustrated casks and measured glasses keep the tap controls.

Run `node --test --test-isolation=none *.test.js`, `node lost-players.mjs 1000`, then `npm run standalone`. The local Chromium touch replays are `node lost-controls.test.mjs` (add `FLAT=1` for fallback) and `node lost-phone.test.mjs` (set `LEGACY` to the previous dist folder). The scripted strategies and emulated phone sizes measure game behaviour. They cannot predict enjoyment or device performance.

## Bottling Night · version 41

[Take the night shift](https://coolship-cellar.new-charter-3438.chatgpt.site/#bottling-night) or choose **Bottle tonight** after winning a delivery in [The Bottle Run](https://coolship-cellar.new-charter-3438.chatgpt.site/#bottle-run). Three bottles tell the story of one shift. Make one for the inn, help Rosa finish the family case, then decide who gets the last bottle.

**First minute**

1. Slide the green bottle to the right under the brass tap. The **Slide into place** button does the same job.
2. Hold the pictured tap or **Hold to fill**. Let go as soon as the amber beer beneath the white foam reaches the gold band. You’ll hear a chime and see **Release now**. If you stopped short, tap **Small pour**. You can also fill the whole bottle in measured taps.
3. Pull the wooden handle down or tap **Press cork**. The wire cage closes. The next bottle fills a little faster. A spill costs this attempt at the current bottle. You keep the bottles you already sealed.
4. Get three clean holds in one shift without spilling to earn an embossed golden hop. A careful shift with any number of top-ups still brings you to the family decision.

**Who gets the bottle?**

Give it to Jeanne to see her table the next winter. Her family can hold the supper bell for four extra seconds next shift. Keep it on the shelf and Rosa can cover one spill with that bottle instead. Each new gift or reserve applies to the next shift. Start with **No timer** or try the optional **Beat the bell** run. The normal challenge gives you 19 seconds, or 23 with Luc’s help. The clock starts when the first bottle moves. The mechanical strokes take the same game time with motion effects on or off. The final cork stops the clock. Leaving the page pauses the shift. After a reload or a switch to another app, press **Resume shift** to restart the bell.

If Jan took a case of glass on the last successful delivery, he can close the valve for one bottle. Pick **Ask Jan** before you start that pour. To make that trade on route one, visit the Inn and Café, take one case then two, and go Inn → Jan → Café the next day.

**Progress and testing**

The direct link works without a drive. The bench borrows the latest winning delivery’s bottle name, or the label from an earlier family chapter, and defaults to Old Chapel. A new delivery can replace an untouched shift. A partly finished one waits for you even if you drive another route. `coolship-bottling-night-1` stores the bench separately. The 1988 chapter never spends the working brewery’s stock or advances its real 5 a.m. tasting. You can leave and return at any time.

Run `node --test --test-isolation=none *.test.js`, `node shift-players.mjs 500` and `npm run standalone`. Rebuild the three optional fallback backgrounds after changing those models with `node shift-bake.mjs` and `node shift-supper-bake.mjs` before rebuilding the game.

Run `node shift-phone.test.mjs` for touch and old-save tests with the canvas fallback. Use LEGACY=scratch/v41/v40 when the previous distribution is available. SAFE=1 and EXTRA=1 exercise more sizes. PORTABLE=1 QUICK=1 tests the standalone file through a browser fixture. Run `node shift-controls.test.mjs` for WebGL gestures, a reload, the golden hop and the supper bell. FLAT=1 runs those controls with reduced motion and the fallback.

## The Bottle Run · version 40

[Drive the shared van](https://coolship-cellar.new-charter-3438.chatgpt.site/#bottle-run) or choose **Game modes → The Bottle Run**. In a fictional winter in 1988, two families have one van and three spaces for cases. Both need the bottles back to keep brewing. The valley has eight routes, ending with a winter feast.

**A minute on a phone**

1. Draw **Farm → Inn → Café** in one stroke, or tap **Inn** and **Café**. Choose **Drive route**. The van stops so you can see the beer come off the flatbed.
2. **Take 1** at the Inn and **Take 2** at the Café. The van goes home full of empty bottles. The family can start bottling tonight. Jan’s case is still at his place.
3. Plan trip two. Tap **Inn** and look at the van. Where will Jan’s beer fit? Tap **Jan** to see the trade, then **Café**. Drive to see who raises a glass.
4. Try **Replay route** and take one case at each café instead. Jan’s case comes home on the first trip. Can you finish tomorrow with a stop to spare?

**Another winter**

Later trips change Jan’s order, the time his beer is ready and which road needs an extra stop in the snow. Each stop includes loading or exchanging cases. Returning to the farm is free. Undo a stop, follow a partial plan to see the consequences or retry just the second trip. In the finale either café can host the feast. The families need six cases in all and Jan has to get one at his own door.

The label comes from The Quiet Years or a successful run of A Changing Bar, with Old Chapel as a default. The winter keeps that label until you start another. Only the Bottle Run save, `coolship-bottle-run-1`, contains your route. There is no overnight wait or real deadline here. The brewery, story, rehearsal and local 5 a.m. sample keep their own clocks and stock.

**Checks**

- `node --test --test-isolation=none *.test.js` and `node run-players.mjs` check the rules, every opening load, all legal second trips and recovery through replayed saves.
- `npm run standalone` produces the hosting files and a portable copy. The two small WebP files for browsers without WebGL were rendered from the same Three.js models. To rebuild those after changing the models, run `node run-bake.mjs` before the production build.
- `LEGACY=scratch/v40/v39 node run-phone.test.mjs` includes an upgrade from an archived v39 build when available. Omit LEGACY to test the current build. EXTRA=1 adds screen sizes. SAFE=1 simulates safe areas. PORTABLE=1 QUICK=1 loads the self-contained file in an offline Chromium fixture.
- `node run-winter.test.mjs` plays the feast at both cafés, including a missed trade and a reload. FLAT=1 checks smaller screens without WebGL. These are isolated scripted browser runs.

## The Quiet Years · version 39

[Open the café door](https://coolship-cellar.new-charter-3438.chatgpt.site/#quiet-years) or choose **Game modes → The Quiet Years**. In this fictional winter of 1978, Rosa and Jan have two Sundays to earn Fr 100 for grain. Jeanne remembers her father drinking lambic. Can you get her to bring someone back?

**On your phone**

1. Open the door and choose **Cellar**. Use the two sticks, tap **Walk me there** to follow the actual halls, or **Skip walk** to go straight to the barrel.
2. At the rack, tap the chalked 03. Hold the brass tap and release in the gold band. **Tap instead** gives you small pours and a reset button. A first-try pour sells a second ticket for Luc. Look at the café table next Sunday.
3. In the attic swipe upward over the pan. The linen lifts and the mist clears. Stop in the gold band and tap **Test draft**. The shutters also have buttons and a sliding gauge. You are showing an already filled pan. Your ordinary coolship still takes its full time.
4. Short by Fr 25? Jan can open the last family bottle for a paid tasting. If the grain is paid for, tap the envelope and read what Jeanne remembers nineteen years later. You can follow her to **Open Doors** or try a different wind.

**Replays and progress**

The first room allows more leeway. Try the harder demonstration first. Two first-try successes pay the grain bill and keep the bottle. Missing both leaves you short even if you could spare it. The four weather cards change the pour mark and the draft. You can repeat the same Sunday, including after a loss.

A winning [café run](https://coolship-cellar.new-charter-3438.chatgpt.site/#changing-bar) can supply Jan’s label. If you sold Old Chapel, Jeanne may remember The Bridge instead. The demonstration itself uses a later fill of 03. This chapter can also start on its own. Its save uses `coolship-quiet-years-1` and a separate walking position. The farm, other chapters, rehearsal and 5 a.m. tasting keep their own clocks and stock. WebGL 2 gives you the walk. Browsers without it can play both demonstrations over stills.

**Checks**

Run `node --test --test-isolation=none *.test.js`, `node quiet-players.mjs 1000` and `npm run standalone`. With Chromium and Playwright, run `BUILD=dist node quiet-phone.test.mjs` and repeat with `EXTRA=1`. Supply `LEGACY` with the path to a v38 build to exercise an actual upgrade. Run `BUILD=dist node quiet-walk.test.mjs` and repeat with `REVERSE=1` for the opposite route. `BUILD=dist node quiet-shortcuts.test.mjs` covers landscape and direct room access. Scripted policies compare choices and timing errors. They cannot tell us how much fun a human had.

## A Changing Bar · version 38

[Run the family café](https://coolship-cellar.new-charter-3438.chatgpt.site/#changing-bar) or choose **1962 · Run the family café** at the end of Henri’s birthday. Marie’s granddaughter Rosa is trying to keep two doors open. The café has four winters of bills to pay. Jan, the family’s neighbour, needs two mature casks for his blends. This is a fictional story with its own calendar and save.

**Your first minute**

Tap Old Chapel to draw a free sample. Swipe right to keep #03, then swipe left on The Mill and Willow to pour them at the café. The two buttons work too. Pay the bill. Taste Old Chapel again a year later. Does it still seem worth selling?

- Pour for cash and a table of guests. Each winter some customers leave. Watch for the year when two tables switch to lager.
- Hold a cask until age three to give Jan a choice of mature beer. He adds his own young lambic. Each shared blend brings Fr 120 and a table of guests the following winter. Contributions in 1965 count towards the goal but the money arrives too late to help Rosa.
- The innkeeper owes one favour. Host a supper for Fr 200, or from 1963 spend Fr 180 after allowing for the bill to get another old cask for Jan. Buying early gives the bottles time to earn their keep.
- For **A full house**, put Old Chapel in one of Jan’s blends, finish with three occupied tables and meet both goals. If a better outcome is possible, the result offers the latest winter when a different choice could still achieve it.

**One decision worth replaying**

On the first vintage, keep Old Chapel twice, give it to Jan in 1964 and pour everything else. Leave the favour unused. You’ll pay every bill and fall one cask short with Fr 140. Choose **Try 1963**, keep #03 again and buy for Jan before paying that winter’s bill. Repeat the other choices. You can finish with both blends, a full house and Fr 80.

**Cellar notes** shows when the casks on hand will mature. **Undo** goes back one move within the current winter. **Start over** deals the same prices and bills. **New vintage** varies offers, rent and the timing of the difficult winter. A run saves after each decision and can be resumed in **Game modes**. It never uses farm inventory or advances the Night Cellar. Return whenever you like.

**Development checks**

Run `node --test --test-isolation=none *.test.js`, `node bar-players.mjs 1000` and `npm run standalone`. With Chromium installed, run `node bar-screen-players.mjs` for five strategies using visible information, and `node bar-phone.test.mjs` for a WebGL touch replay. Set `FLAT=1` for the fallback suite and `EXTRA=1` for the extended phone sizes. Set `LEGACY` to a v37 dist folder for the birthday handoff, or `PORTABLE=1` to load the standalone file.

## Pass It On · version 37

[Play the two winters](https://coolship-cellar.new-charter-3438.chatgpt.site/#pass-it-on). Henri has a birthday coming. He’s hoping Marie can serve two guests without opening Old Chapel, the family’s last cask of its kind.

**Leave one clue**

Tap a cask to star it, then tap the key or drag it to Marie. The rack moves. Two flavours change. Try two barrels at a time and serve both orders in four tries. **Ask Henri** shows the two changes for free. The numbers travel with the casks. A pair leaves two holes when you serve it. Setting a pair down also takes a try.

**The first winter**

Star #02, the other oak. Try #05 with #02 for Victor. Adèle would recognise pear and oak, but she might like pear and hay. Serve #04 with #06 to save #03. Choose **Henri’s birthday** to pass the key back to him. This time Adèle needs that exact barrel. You have three tries to serve everyone. **Same winter** repeats the layout. **New winter** changes it.

**Teach an apprentice in your own brewery**

Open **Family** or **Journal → Family**. Nominate a successor through their portrait or name an apprentice in the journal. Open **Pass It On** to teach with samples. Pick **Free rehearsal** for the birthday story. Only **Save lesson** records your choice once per generation. A career lesson changes the apprentice’s next completed sale to Adèle.

- **Familiar glass** opens the reserve in the exercise. The apprentice earns an extra Fr 60 for a blend she accepts.
- **Fresh eyes** keeps it. Adèle considers a wider range of blends and pays an extra Fr 20. A different mix may leave a favourite barrel intact.

Switch to that person when Adèle visits. A custom apprentice can use the lesson after inheriting the keys. Renaming them won’t transfer the lesson. Training with samples never drains the actual barrels, moves the calendar or replaces the three existing requirements for taking over after fifteen years. The rehearsal and each farm have separate drafts. Return in the same browser to pick up a game. The Night Cellar keeps its own local 5 a.m. clock.

**Development checks**

Run `node --test --test-isolation=none *.test.js`, `node pass-players.mjs 1000`, `node pass-tradeoffs.mjs` and `npm run standalone`. Run `BUILD=dist FLAT=1 node pass-phone.test.mjs` for the six-size layout and saved-game suite. Omit `FLAT` for the WebGL replay. Set `LEGACY` to the prior release’s dist folder to begin on that version. Run `node pass-screen-players.mjs` to compare three tap strategies using only visible information.

## The Last Rack · version 36

[Rehearse in the bottle room](https://coolship-cellar.new-charter-3438.chatgpt.site/#last-rack) or open **Cellar → Bottle room → The Last Rack** in your ongoing brewery. On foot, follow the long cellar to **House racks**. Walk up to a rack and tap the cases themselves. Mieke and Léa have already booked four cases. Victor needs room for two more.

**Try it in a minute**

Stack the first three cases on the left. Mieke must be able to lift hers off at dawn. Victor comes at noon and Léa at dusk. Tap **Park one** to set Victor’s second case aside. Load Léa on the right, tap the cart, then tap the right stack twice. Reserve the rack and jump to pickup in rehearsal. Tap the tops to hand out each pair. Try the same wagon without parking Victor. Where does his case end up?

**When they come back**

Two cases on time earn a regular. On the next wagon, load Léa first, then ask Mieke to move her case to the back. Her pickup time stays the same. A favour costs that regular’s Fr 10 bonus. With three regulars, can you earn Fr 90 using just the handcart? Each incoming order has a solution on one rack. Drag or tap, undo freely and practise as long as you like.

**The real bottle room**

A booking occupies the racks you used until you collect payment. Advance one in-game season and come back at your convenience. Each on-time case earns Fr 10. The evening wagon takes any buried cases for free. A house release needs a whole rack, so using fewer stacks can leave space for your own blend. Extra racks cost Fr 1,400 and Fr 2,800. Once bought, the wood and iron become permanent shelves in the walkable brewery. Prior purchases count. Your neighbours bring their own bottles.

The free rehearsal uses an independent budget, wagon and save. No career or Night Cellar time passes there. The local 5 a.m. tasting works on its own clock.

**Development checks**

Run `node --test --test-isolation=none *.test.js`, `node rack-players.mjs`, `node rack-replays.mjs`, `node rack-favours.mjs` and `npm run standalone`. Test with Chromium using `node rack-phone.test.mjs`, `FLAT=1 node rack-phone.test.mjs` and `node rack-walk.test.mjs`. Set `LEGACY` to a v35 dist folder to exercise an update with an occupied rack. Set `BUILD` to override the candidate dist folder.

## Many Hands · version 35

[Blend for the valley](https://coolship-cellar.new-charter-3438.chatgpt.site/#many-hands) or choose **Game modes → Many Hands**. In this fictional 2009 gathering, three houses are making a bottle together. They have twelve measures between them. Six go into the blend. Six months later, the inn serves three pairs of glasses from what’s left.

**Your first minute.** Drag the brass tap on Orchard down to the jug. Tap Orchard twice more, Loft twice and Chapel once. Taste the result. Tap **More oak** beside the jug. One measure moves from Loft to Chapel and the finish gets spicier. Now there are only two pours of oak left for the inn. Who booked them? Check **Orders** before you bottle.

**Try to save the last bottle.** With the oakier blend, give Nina Pear and Hay. Piet will take Hay and Oak, but then Ken will be a glass short. Give Piet two Hay instead. If you get stuck, tap the reserve bottle beside the glasses. It covers one missing pour. You can undo any draft before serving. A full win means the requested note leads, all three guests enjoy their pairs and a bottle stays in the family archive. Try **Same vintage** to compare or **New vintage** for different casks and bookings.

**The trial jug.** Pear, hay and oak describe what the casks taste like. Each house needs a place in the blend. In this puzzle the leading cask should contribute three measures. Tap any measure to take it out. Once the balance is right, the small glass lets you compare the two supporting casks in one tap. The ratios and scoring are game rules.

**A familiar face.** A full win puts a sample of the latest signed blend in **Saturday Rush → Choose bottle** before the first pour of a shift. If someone enjoyed the House glass in your last completed Saturday, open **Orders** before bottling in Many Hands and invite that person. The inn has a glass of their favourite waiting. Tap **Saturday** at the first table to substitute it for either pour. Losing a later game leaves your last signed blend available.

The vintage and its most recent winning recipe save separately as `coolship-hands-1` and `coolship-hands-archive-1`. Playing here never spends stock or advances the 1900 story, the real 5 a.m. tasting or rehearsal. You can stop between pours.

Run `node --test --test-isolation=none *.test.js`, `node hands-players.mjs 1000` and `npm run standalone`. Use `node hands-phone.test.mjs` and `FLAT=1 node hands-phone.test.mjs` with Playwright and Chromium. Set `LEGACY` to a v34 dist directory for the previous-version check. Use `node hands-roundtrip.test.mjs` to follow the sample to Saturday and back, or prefix it with `PORTABLE=1` for the single-file version.

## Saturday Rush · version 34

[Take a shift at the inn](https://coolship-cellar.new-charter-3438.chatgpt.site/#saturday-rush) or choose **Game modes → Saturday Rush**. Nine glasses. Two Saturdays. The coach party has booked a particular beer, and Victor needs a regular to keep his amber on the menu. Make eight guests happy, serve that promised glass and find someone who orders Victor twice.

**Your first minute.** Slide Victor’s amber from the right to Ella on the left. Give Piet Gold and Nina House. You can drag the glass or its label, or tap a guest and a glass in either order. Tap **Next Saturday**. Who’s in Ella’s old seat? Everyone who liked their first drink now wants the same one. **Check orders** lets you look at the tab for the price of the memory star. There’s no timer.

**One glass left.** A regular sends a friend to try their favourite. Watch the late coach’s order before serving the guest who likes either beer. Once per shift, you can trade two glasses at a full table if it would make more guests happy. Swapping at the memory table costs the star too. At closing, choose **Same crowd** to change a decision and compare your result, or **New crowd** for a different puzzle.

**Your own house pour.** The first shift starts with the latest successful kriek from Harvest Before Rain, or the inn’s Red Gate. Tap **Choose bottle** before serving to use a sample of a named release from your active farm or a sealed Night Cellar bottle. Guests remember the house pour and the closing tab names everyone who enjoyed it. The label changes what you serve. The puzzle uses its own nine samples. Your brewery stock, harvest and real 5 a.m. tasting stay untouched. The separate `coolship-saturday-1` save resumes a shift, even after a week away.

Run `node --test --test-isolation=none *.test.js`, `node saturday-players.mjs 1000` and `npm run standalone`. With Playwright and Chromium, run `node saturday-phone.test.mjs` for WebGL or `FLAT=1 node saturday-phone.test.mjs` for the fallback and smaller screens. Set `LEGACY` to a v33 dist folder for the harvest upgrade check.

## Harvest Before Rain · version 33

[Visit Léa’s orchard](https://coolship-cellar.new-charter-3438.chatgpt.site/#harvest-before-rain) or choose **Game modes → Harvest Before Rain**. Two summers, seven handfuls of sour cherries each. Can you make kriek from both barrels and keep Léa’s market stall stocked both years?

**Your first minute.** Send the first bright cherries left to The Sparrow. Swipe over the fruit, tap the wooden crate or use the button below it. On a keyboard, press the left or right arrow key. Give Léa the next two dark handfuls. Keep the next two bright ones and send the last dark one to her. Then decide who gets the fruit from the old tree.

**What makes a reserve?** Your beer needs three handfuls including two of the requested shade. Léa needs four including two of hers. Fruit from the old tree has both the tart bite of the bright cherries and the depth of the dark ones. It counts as one handful of either shade. Four or more in the barrel, including old-tree fruit and the right mix, make a reserve. This is a game rule for our fictional orchard.

**A year later.** Fill Léa’s crate in the first summer and she picks an extra handful for Old Chapel. On the first tour try left, right, left, right, left, right, right in summer two. Choose **Same weather**, change just the last throw of the first summer and compare the two releases. **New harvest** changes the crop and requests.

**Your pace.** The first pick waits. In Storm the next five roll faster and faster. Watch the gold line. Léa can catch one slipped handful each summer. The final choice always waits. Tap **Switch to untimed** to sort without the clock. Reduced motion starts untimed. Leaving the page pauses the table. This game saves separately as `coolship-rain-1`, uses no brewery stock and leaves your real 5 a.m. tasting alone.

For the tests run `node --test --test-isolation=none *.test.js`, `node harvest-players.mjs 1000` and `npm run standalone`. Use `node harvest-phone.test.mjs` and `FLAT=1 node harvest-phone.test.mjs` with Playwright and Chromium to repeat the gestures, decisions, interruptions and phone layouts. Set `LEGACY` to the v32 dist directory for the previous-version check.

## Open Doors · version 32

[Play Open Doors](https://coolship-cellar.new-charter-3438.chatgpt.site/#open-doors) or choose **Game modes → Open Doors**. Jump to a fictional October 1997 tour. You have one case of six samples for three hosts. Each needs two orders to open again next year. Win over at least five of the six visitors to bring the coach back.

**Your first minute.** Tap **Send to Farm** for Ella. The inn gives up her sale and keeps the bottle. Try **Night Oak** for Rita, then **May Bell** for Luc. Tap a bottle and Pour, or drag it to the portrait. At the farm, give Ella **Red Gate**. See who came with her.

**Plan your last two stops.** Check the Guest list before giving away the last bottle of a favourite. One introduction per stop lets a visitor bring a friend who will order the next host’s specialty. Save a cherry kriek for the farm or a dry old lambic for the loft. Some guests already have company. Compare the three tables with **Retry this tour**, or choose **New tour** for different requests.

Your tour resumes from `coolship-doors-1` on this device. The 1900 farm, story, other games and real 5 a.m. tasting stay separate. No clock runs here.

For regression checks run `npm test`, `node doors-players.mjs 1000`, then `npm run standalone`. With Playwright Chromium installed, run `node doors-phone.test.mjs` for WebGL and `FLAT=1 node doors-phone.test.mjs` for the fallback and short screens. Set `LEGACY` to an archived v31 dist directory to exercise the upgrade.

## Sunday at the inn · Save the Farm · version 31

[Keep the farm](https://coolship-cellar.new-charter-3438.chatgpt.site/#save-the-farm) or choose **Game modes → Save the Farm**. In 1900 the De Smets have Fr 620 and three winters to cover a Fr 4,050 lease. Mieke offers Fr 690 for the last 40 L of Old Chapel. Selling frees a second barrel for a winter brew. Keeping it can earn Fr 490 extra at the winter fair. Either way, the village blender Victor needs a partner for Sunday at the inn.

**Your first minute.** Keep Old Chapel, tap 01, 02 and 02 again and fill Mieke’s order. In spring tap **Blend with Victor**. Try 01 with May Bell, then tap Night Oak instead. Watch which guests would come back and listen to what Victor tastes. You can try another pair or leave for free. With two regulars, the inn keeps serving lambic on Sundays.

**What you put on the table.** Choose **Share 40 L** to commit one measure of your own beer. Victor supplies the other half. This takes no workday. There is one visit per campaign, from the second season until the last autumn, while you have mature beer to share. Each returning guest pays Fr 60 extra on their future filled orders. Tap the regulars below the order to remember what you served.

**The other cask.** Victor ages the lot you saved at his own blending house. Come the fair, tap his 05 above the guest scores to try it with your own lambic. Try two pours of 03 and two of 05. A cask can turn out differently in another vintage. The lease and the inn’s Sunday tradition have separate endings.

**Planning ahead.** From spring, open Plan and reserve autumn for Fr 120. If you shared 01, try 01, 02, 02 again for your spring sale. In summer choose Fruit & work and put cherries in 01. Use the fruit and reach the customer’s target in autumn to get your deposit back plus Fr 230. A missed booking only costs the deposit. Each season allows one sale or one job. Matching a request adds 13 to the score. Prices include Fr 110 in upkeep.

**A second strategy.** Sell 03 and spend winter splitting a brew. Train Marie in spring. Your two new casks can taste different despite sharing a batch. If stocks run low you can buy Mill Gold when you have an empty barrel and enough money.

**The winter fair.** Mix four 10 L pours. Reach two guest targets with at least two different casks for the large purse. A single barrel earns at most Fr 290. You can also keep the lease through sales alone. Retry the same vintage or take a fresh one. The game uses the existing `coolship-lease-1` save, including unfinished glasses. Skipping Sunday preserves version 30 decisions and payouts. Only game seasons pass here. Your other games and real 5 a.m. tasting stay separate.

[The family roadmap](ROADMAP.md) follows later generations as demand falls and producers work together to keep the tradition alive. [Historical notes](REFERENCE.md) separate documented events from the invented De Smet family.

## Road to Brussels and Last Call · version 29

[Start pouring](https://coolship-cellar.new-charter-3438.chatgpt.site/#brussels) or open [Game modes](https://coolship-cellar.new-charter-3438.chatgpt.site/#games) on the character screen. From a saved brewery use Settings → Game modes or Market → Road to Brussels.

Hold Gold, then let go when the beer reaches the band. Top up a short glass. If you served your first guest, they return for the same glass. Pour from memory for 60 extra points or show the line. Earn two cheers in the family yard to reach the next fair. Learn from Émile for a wider target or Marie for higher scores. Tap Skills on the map to change your mind.

Five stops take you from the family yard to the Brussels Cup. Follow the order on two taps. At the orchard, a guest asks for half Cherry. Fill halfway to the band, then switch taps and match the cherry mark. Later, call a toast before a pour to double the reward inside a narrower band. Win a star for the fair, one for serving everyone and one for hitting the score target. Replay any unlocked venue.

[Last Call](https://coolship-cellar.new-charter-3438.chatgpt.site/#last-call) unlocks after the first fair. Keep serving through three misses. Rush hour starts at guest ten and a short pour then costs a life. On desktop use Space for Gold and C for Cherry. Pause to save and leave. Finish or end an active shift to switch between the tour and Last Call.

The tour, personal bests, family lessons and unfinished shift use the separate browser save `coolship-road-1`. They do not spend your beer, advance a season or change a real morning. The game design plan and next campaign are in [ROADMAP.md](ROADMAP.md).

## Morning rounds · version 28

[Spend a morning in the cellar](https://coolship-cellar.new-charter-3438.chatgpt.site/#morning). The small cask on the table holds **Last Leaves**, a cherry beer from 04. Tap the wood, pick a scent and draw a glass. The gold button does the same thing as tapping the cask. Back at the table, Louise has come to collect six bottles and Henri wants you to try Marie’s version of Red Bell. Open the envelope or tap the glasses in either order.

Each visit leaves a sketch and a note on a journal page. Tap the page to enlarge it, or **Save image** for a copy. The rehearsal lives in this tab until you leave or reload. Replay it from **Journal → Family → Morning rounds**. From the finished page, **Start my night cask** takes you to your own cellar. Choose the wood there to set a real tasting for the next 5 a.m. on your device. If a cask is already underway, **Visit my night cask** returns to it.

In a saved brewery, open the game in the same browser after dawn. When a visit from Louise or a family tasting is due, your waiting glasses and guests share the table. Close a visit early and the item stays there. **Later** lets you leave everything for another day. Use **Morning rounds** at the rack or in **Journal** to return. A lone night cask still opens directly. Tap **My page** after drawing your glass to see its sketch.

Today’s page collects visits completed between two local dawns. It uses the sample’s name and chalk at the time of drawing. Save the picture before the next dawn if you want to keep that particular page. The actual tasting notes, signed recipes and sales stay in their own books. Missing days never costs a tasting.

## The second signature · version 27

[Take a seat at the family table](https://coolship-cellar.new-charter-3438.chatgpt.site/#second-signature). Louise kept the cork from **Red Bell**. Henri wants another name on the next label. Choose Émile or Marie, then decide whether to get as close as possible to the old glass or change one flavour.

Tap either bottle to pour. You have four measures. Aim for the gold mark, ask Henri for a clue, or tap a filled circle to swap that pour. The cask on the old cork may have changed. **Make it mine** asks for a specific balance using both samples. **Stay close** looks for the closest match the cellar can make today. The best version can fall short of 100%.

Sign, skip to dawn and compare your recipe with Henri’s. When both of you agreed, he’ll show you his other attempt. Tap **Recipe** to read the signed card. **Try again** lets you test a different promise. Replay this rehearsal from **Journal → Family → The second signature**. It keeps your brewery, story and night tasting untouched.

In your own brewery, give Louise the six bottles you saved for Adèle, then choose **Pass on this recipe**. A past supper can also open the lesson for breweries without a birthday visit. You need two different unreserved casks with at least a year in oak and 40 L available in each. Look in **Family** or **Journal**.

The relative you choose earns experience at the next **5 a.m. local time** tasting. You can return any time after that, even if several days have passed. The glasses and signatures stay with the original release under **Journal → Releases**. The lesson leaves your active character in place. Both relatives keep their own notes.

Review the signed blend at the bench while the original fills are still available. A review is free. The suggested release scales each measure to 10 L. The beer can change if you advance seasons. Scaling the same proportions retains both names. A new ratio keeps the original inspiration and credits the new maker. Selling, delivering or laying down the batch commits the beer.

## Louise’s last case · version 26

[Open the birthday letter](https://coolship-cellar.new-charter-3438.chatgpt.site/#last-case). Adèle kept the cork from Cherry Sunday. Her sister wants six bottles from that same barrel for a birthday toast. A merchant wants the entire vintage. Turn the cork over, compare **Sunday Lace** and **Red Bell**, then decide whether to save six. Drag the display bottle to turn it.

**Skip to dawn** works only in this rehearsal. You can replay it from **Cellar → Bottle room → Louise’s last case**. Try a different sale the second time. Can you pay for two barrels of Old Rafters tonight? Can you get the village café to ask for your beer? The rehearsal resets its own cellar each time, keeping your last result for comparison until you leave.

In a saved brewery, release a beer, lay down a batch on a bottle rack and let it finish for a year. Once Louise knows your beer and the batch is ready, look in **Market** or open the batch in **Bottle room**. You can compare offers and back out until you confirm a sale. Saving six takes them from that vintage. The merchant pays for the rest immediately.

Come back to **Market** from **5 a.m. local time** onward for Louise’s visit or her answer. A late return keeps the same deal. Her payment goes onto the original release. Check **Journal** to revisit her note. She can ask again after four brewery seasons and remembers a bottle she actually took home. Her visit runs independently of your Night Cellar tasting.

## The red thread · version 25

[Find The Sparrow in the cellar](https://coolship-cellar.new-charter-3438.chatgpt.site/#red-thread). In this one-minute rehearsal, Léa has left a note on **04 · The Sparrow**. Drag to look around or use **Face my barrel** to find it again. Tap the paper hanging from the red cord. Read her note, come back in summer and choose one basket. In autumn, touch the wax seal, open the brass tap and taste the glass. Try the other fruit on exactly the same beer. Which one brings the family beer back? Which would you rather drink?

You can replay this walk from **Cellar → The red thread**. The rehearsal has a private farm, no real clock and no effect on brewery inventory, story progress or the Night Cellar. Phones without WebGL can use the paper tag on the flat rack and the glass controls.

In your own brewery, make a fruit request with Léa. A blossom marks that fill until harvest. Her illustration changes to fruit, then a stain when the fruit goes in, then a seal when you can taste. Tap the paper early to check the plan. Tap the wood for normal barrel actions. **Cellar → Find Léa’s tag** takes you close to the oak. Your newest orchard tasting stays on its barrel while the beer lasts. A current harvest plan gets the tag first.

After tasting with Léa, **Save a sample for dawn** and choose your wood to start a Night Cellar experiment. A blue moon marks a sample resting overnight. When the sun appears at **5 a.m. local time**, tap the same tag to continue. A late visit costs nothing. The sample stays safe in the Night Cellar if you sell the beer, switch farms or start another orchard plan. Older night samples keep working there. Only new samples record which fill they came from.

## Léa’s promise · version 24

[Spend a season with Léa](https://coolship-cellar.new-charter-3438.chatgpt.site/#leas-promise). Your family is trying to bring back Cherry Sunday. One spring glass tastes closer. The other smells of meadow flowers. Pick **First Light** or **Last Leaves**, meet Léa at harvest and choose one basket. Come back in autumn, tap the brass tap and taste the result. Try the other barrel and see which glass gets closer. This one-minute rehearsal uses a separate farm and leaves your saves alone.

In an ongoing brewery, open a fruity bottle on the **Night Cellar** shelf and tap **Ask Léa for fruit**. You can also ask from the **Market**. Léa remembers the glass you voted for, even if it was the original. Choose a filled barrel without fruit or a family letter. The request is free. You can keep using the beer or change your plans.

- Look for **Léa’s promise** in the market, calendar and the barrel. Cherries and raspberries arrive in summer. Pears and plums arrive in autumn. These are game seasons. A week away from your phone costs you nothing.
- Compare the fruit set aside with the usual harvest. You can buy one lot. Your chosen fruit goes into the entire remaining fill. Sorting saves money on the crop you sorted. If your cask is gone, choose another. If you let the game season pass, Léa will take another request.
- One game season later, taste it together. Tap **Taste before fruit** to compare with the plain beer on harvest day. Flavour match measures resemblance to your bottle. Quality is how well the beer stands on its own.
- Your latest tasting with Léa stays in **Journal**. If you still have the beer and your night cask is free, choose **Save a sample for dawn** and pick the oak. Your next taste will be ready at the next local 5 a.m. You can return later at no cost.

## Six pours · version 23

[Try the winter fair](https://coolship-cellar.new-charter-3438.chatgpt.site/#six-pours). Marie promised 80 bottles of Cherry Sunday and wants 10 L of cherry beer left for winter. Tap **01, 02, 02, 04, 04, 04**. Tap **Compare**, then **Swap 04 for 01**. Taste the difference before you serve. Or try your own six pours and ask Marie what she’d pour next. This rehearsal has a private copy of the barrels.

In your ongoing brewery, open a bottle on your [Night Cellar shelf](https://coolship-cellar.new-charter-3438.chatgpt.site/#night-cellar) and tap **Try at bench**. Or open **Blend → Match a shelf bottle**. If you voted for the original, that’s the glass on the left. Each tap on a barrel adds a 10 L measure on the right. Compare after any pour. Your match measures resemblance to the old bottle across seven flavours and its recorded fruit. A different blend could earn a higher quality score or bring in more francs.

**Save recipe** keeps the proportions for that bottle in this browser. Let a game season pass, then recall the recipe and see how the match has changed. Moving or refilling the oak can take it out of contention. If you run short and a half batch still works with exactly the same barrels and proportions, you can try it without replacing your saved recipe.

**Review release** lets you adjust the volume. Only selling, delivering or laying down the bottles spends the beer. You’ll see your inspiration again in the archive. A family story in progress stays separate. You can test a blend during the story and release it once you run your own brewery.

## The family wager · version 22

[Sit down with Marie](https://coolship-cellar.new-charter-3438.chatgpt.site/#family-table). She thinks Cherry Sunday will smell fruitier without the cherries. Her red cork is already on the table. Tap either glass to put down your brass token, then **Sleep until dawn** and **Pour the new glass**. Whoever guessed wrong washes up. Pick the glass you would serve, name the new bottle and try a rematch. This is a rehearsal. You can play several mornings in a minute, and everything stays separate from your saved cask.

For a real wager, open your [Night Cellar](https://coolship-cellar.new-charter-3438.chatgpt.site/#night-cellar) when your little cask is free. Pick a shelf bottle, tap **Change one thing** or **Try one more season**, choose a treatment and **Invite family**. Tap a portrait to change partners before you commit. Henri follows the finish, Émile the wood, and Marie the fruit. They can disagree with you and each other. **Set aside until dawn** saves both guesses for the next 5 a.m. on your device. A missed morning costs nothing.

Each relative remembers your choice when you seal a bottle. A rematch changes the recipe and keeps the original bottle at the table. **Ask for a clue** draws on your previous result. After a second bottle together your partner keeps their guess hidden until you pour. Tap **Show guess** to see it earlier. The next morning, their letter recalls your glass. Use **Taste side by side** and **Remember the wager** to revisit old results. No money or stock changes hands.

## Two glasses at dawn · version 21

[Try two glasses now](https://coolship-cellar.new-charter-3438.chatgpt.site/#two-glasses). Leave **Cherry Sunday** plain this time. Tap **Try this change**, guess an aroma, sleep until dawn and pour. The original is on the left. Tap a glass to choose which you would serve. You can try another change to the same beer or label your new bottle. This rehearsal uses its own sample and clock. You can also find **Compare two glasses** at the start of a Night Cellar rehearsal.

In the [Night Cellar](https://coolship-cellar.new-charter-3438.chatgpt.site/#night-cellar), pick a bottle on your family shelf when your small cask is free. **Change one thing** repeats that bottle’s experiment with the original starting beer and wild yeast. Swap the wood, fruit or final blend. Leave it until 5 a.m. local time, then open the same browser to taste both. Nothing is lost if you miss a morning. If you like the original better, you can keep that preference and still name the new bottle. Tap **Taste side by side** on the new bottle to remember the pair. The family writes back the following dawn.

Earlier bottles only recorded the finished beer. **Try one more season** treats a glass of that saved beer and keeps the old label, chalk and surviving notes. An experiment started before this update follows the same rule once bottled. These trials leave the main brewery, barrel stock, money and family story untouched.

## The brass key and the steam · version 20

[Stand beside the cellar key](https://coolship-cellar.new-charter-3438.chatgpt.site/#cellar-key) or [visit the coolship](https://coolship-cellar.new-charter-3438.chatgpt.site/#coolship). The first link puts you in free play, facing the key beside the arch. You can leave it hanging until you want to inspect it.

- During the family story, tap the brass itself for a brief description. The family keeps the note for later. On a free walk you can tap from a distance to approach, inspect up close, then read it again whenever you like. Dragging across it turns the camera. The watch, bell and card also respond when discovered early.
- In the loft, choose **See a fill**, then **Pan view**. Follow the first streaks of foam out of the hop basket and across the surface. At about 90 seconds you can see the valve through the steam but barely make out the far shutters. Turn toward the door, walk down to the cellar and come back. Steam hangs in the room after the pump stops, then the air clears and the foam breaks up before dawn. The night still lasts three minutes.

## The Night Cellar · version 19

[Start a little cask](https://coolship-cellar.new-charter-3438.chatgpt.site/#night-cellar) or [rehearse three mornings now](https://coolship-cellar.new-charter-3438.chatgpt.site/#night-rehearsal). To carry on tomorrow, use the first link in your usual browser. You can also set aside a sample at the chalk heart in the story, from a barrel in your brewery, or from the opening screen.

- **Tonight** draw a free sample. Compare its aroma with the wood you are considering, pick your cask, and guess what you’ll smell in the morning. Drag to turn the cask. The next tasting is at the next 5 a.m. on your device. Save a calendar file if you want a date to put on your own calendar.
- **Tomorrow** open the game in the same browser on the same device. Tap the cask or draw a glass. Look for a change from your first impression. The little cask ages a season with each chosen treatment. Only one tasting comes due at a time. If you go away for a week the sample waits. No stock, cash or seasons pass in your main game.
- **Three mornings** give you a chance to try fruit, follow a fleeting scent of blossom and decide whether to blend. The small casks run at a fictional accelerated pace. Rehearsals use a separate sample, end when you leave and cannot reveal the outcome of the real cask.
- **Make it yours.** Name a bottle. Your three most recent labels sit on the cellar table. Walk over to see them or tap **See it in the cellar**. The Family shelf keeps the last 48 bottles and their notes. On the dawn after your first bottle, a note from the family opens up orchard pears on the second night of future experiments. You can start the next cask immediately.
- **One little cask per browser.** This shelf is shared across your saved breweries and family story. Your sample remembers the beer and the chalk you picked even if you sell the rest. Private browsing or clearing site data may erase the shelf.
- **Louise’s table** follows the main brewery’s seasonal calendar. After your first sale and guided handover, visit Market. Louise remembers a bottle’s name and asks for a different flavour for supper. Try free blends, choose which cask gets the extra measure, then decide whether to fill her 40-bottle order. Come back the next season to read the reply. Her notebook has room for twelve dishes.

## The second glass · version 18

[Jump to barrel 04](https://coolship-cellar.new-charter-3438.chatgpt.site/#second-glass) to rehearse as Henri, or choose **The second glass** in Settings. Practice lasts in this tab, including across reloads. **Pause** lets you restart at the tap or leave. Your main story and established breweries have separate saves. To carry a recipe into your own brewery, [play the family story](https://coolship-cellar.new-charter-3438.chatgpt.site/#start).

- **At the chalk heart** tap the brass handle or hold and release to pour a little at a time. Swirl the glass to hear what your character remembers. Try equal parts 04 and 01 or 03. The other jug is always free to try. Save a tasting note, draw on the wood, then decide whether to wait or take the money.
- **In the loft** drag the wheel or tap to start the three-minute fill. During the first brew, visit the cellar and turn over the paper tags on 05 and 06. Mark your hunch. At dawn, filling both gives you a blind tasting next winter. Leave 06 empty and follow the changing aroma of 05 before choosing the second brew.
- **At the fair** your first sample comes back into the conversation. Make five pours, starting with a single flavour to follow. Tap a pour to rewind or open all barrels at once. You can still put your name on a beer that tastes different from Lucie’s. Stamp the label with her heart if you like.
- **After the fair** finish the first customer visit and open the folded recipe on 04 or in the journal. Share a trial with a relative. Return two seasons later to see how the beer has changed and which recipe they pass on. No beer is reserved, so your cellar decisions in between matter.

## Walking on a phone · version 17

[Resume your game](https://coolship-cellar.new-charter-3438.chatgpt.site/) or [try a walk in the long cellar](https://coolship-cellar.new-charter-3438.chatgpt.site/#cellar). Try turning with a swipe while holding the left stick forward.

**Walking graphics** is under **Pause** in the story and **Settings** at the barrel rack. The browser remembers it across breweries and reloads.

- **Auto** starts at a lighter resolution on phones. It adjusts if the game keeps missing frames while you move.
- **Smooth** keeps the 3D view softer to make movement easier on the phone.
- **Detail** keeps the walking view sharp and may make turns less smooth.

All three keep text, barrel close-ups and saved photos at their usual resolution.

## A winter in the loft · version 16

[Resume your game](https://coolship-cellar.new-charter-3438.chatgpt.site/) in the browser you used before. To try the new night by itself, [go to the loft](https://coolship-cellar.new-charter-3438.chatgpt.site/#coolship) and tap **See a fill**. The replay costs nothing and leaves the barrels alone.

- The night lasts three real minutes. Watch the first film spread across the copper, then follow the rising level on the brass marks beside the basket. The pump stops at 2:01 and the last drops reach the pan at 2:02. Steam hangs over the full pan and thins until dawn. Move and turn as usual, switch between **Pan view** and **Inlet view**, or use **Visit cellar** and **Back to pan**. **Skip to dawn** or Escape ends the wait.
- A paid brew remembers when it began, even if you close the tab. Resume that brewery or story in the same browser. WebGL 2 is needed to walk around the live pan. The stills version takes you straight to the next step.
- Left 06 empty? Look in on 05 in summer. Taste it again in winter before picking its partner. The family explains one affordable suggestion based on your own beer. You can compare the others before you pay. If you filled both, compare the same batch in different wood. An older save paused at the winter choice resumes at the winter tasting.
- The summer before the fair, mix a practice glass. Try more of 05, more of 06 or equal shares. The experiment costs no beer or money. At the bench you can follow the first two pours or pick your own barrels.

## Choose your character

[Play from the beginning](https://coolship-cellar.new-charter-3438.chatgpt.site/#start) or use **Settings → Begin a new game**. A first visit to [Coolship](https://coolship-cellar.new-charter-3438.chatgpt.site/) starts at the same character screen. Returning players can resume their chapter or open a saved brewery.

1. Choose Henri, Émile or Marie. Each has a different relationship with Lucie, a different specialty and their own account of the missing recipe. Press **Play** to watch the 22.5-second film. Pause it to read, mute the score or skip to the cellar.
2. Tap Lucie’s bottle. Uncork it, then find the same chalk heart on the wood. Walk with the sticks or keyboard and drag to turn. You can also use the labelled shortcuts. Browsers without WebGL 2 use stills and touch controls.
3. Decide the fate of the young beer, brew in the loft and see what time does to your barrels. Take samples to the taproom, try a blend and sign the release. The original family story below describes the main puzzle.
4. Stay with your chosen character after the fair. Spend a craft point, make a sample for Adèle and see exactly what a new season will cost. The book opens your brewery tools. Use **Settings → Show all controls** for the full rack.
5. The chapter and established breweries save separately on this device. Starting over asks before replacing an unfinished chapter. You can keep a new farm even when you already have two, then switch in **Settings**. **Reset free play** explicitly clears the active brewery after confirmation.

In the ongoing brewery, a 95-point release and 100 reputation can make the farm a destination for beer lovers. There is no time limit in free play.

## Market lane · version 13

[Meet Adèle](https://coolship-cellar.new-charter-3438.chatgpt.site/#adele) in your current brewery. To play her story from the beginning, finish **The Last Bottle** and continue with your character. Adèle comes from Brussels looking for your beer. She remembers the name and taste of your latest release on her first sale. If you have no releases yet she asks for a dry pear beer.

- Make a free sample with two casks. Tap a side to choose which cask to change. Slide the knob toward the barrel you want to taste more of. Ask Adèle for a clue at any time. If the beer she remembers is out of reach, offer her the closest glass your cellar can make. You can still earn her camera.
- Review the litres and francs, sign the case, then choose **Bottle & sell**. The name you give the beer appears on the chalkboard outside. Adèle is back next season with her sister. After two sales, choose between 80 local bottles with a six-month wait and 160 bottles for the Brussels café with a year’s wait. A café sale puts the enamel plaque above your board.
- [Walk to the market](https://coolship-cellar.new-charter-3438.chatgpt.site/#street). You can walk out through the taproom’s front door in either direction. Find Adèle by the chalkboard and Léa under her striped awning. Use **Walk → Map → Market lane** for a shortcut.
- [Try Léa’s fruit tray](https://coolship-cellar.new-charter-3438.chatgpt.site/#orchard). Pick eight ripe fruits in three taps. Touching clusters come away together and the rest fall. During a harvest, the basket saves up to Fr 30 off the offer. You can undo a pick or ask for a hint. You pay only when you confirm which barrel gets the fruit. Without an offer you can practise for free.
- Use the camera in **Walk** after selling to Adèle. Frame the view with the two sticks or drag to look, try 1.8×, take a photograph and give it a title. Collect the oak rack, long cellar, bottle room, brewhouse, attic, taproom and lane to unlock an exhibition poster. **Journal → Family album** holds up to ten prints per farm in this browser. Download favourites before clearing site data.

## The night in the loft · version 12

- [Watch the coolship](https://coolship-cellar.new-charter-3438.chatgpt.site/#coolship). **Brew** makes an actual batch and spends the price you confirm. The transfer also plays in **The Last Bottle** and **First Day**. Sound is optional.
- [Walk in the bottle room](https://coolship-cellar.new-charter-3438.chatgpt.site/#bottle-room). From the oak rack, turn through the arch, then follow the long cellar straight through the doorway. There is a shortcut on the map. Open the racks for the batch list or the archive to recall old releases. The bottling table opens the existing blend controls. The press is decorative. The bins show sample stacks. Read the signs for current numbers.
- [Find the customer door](https://coolship-cellar.new-charter-3438.chatgpt.site/#taproom). Open and close the glazed street door opposite the houses. Since version 13 the door opens onto Market lane.
- The cellar cases now have separate full bottles inside slatted crates. The new doorway geometry separates the masonry, timber and iron. Dust particles no longer swell to bright squares as you pass through.
- The opening optional challenge is to find Lucie’s taste using a pour from one of your own new barrels. Marie will suggest this if your successful glass uses only inherited beer.

## The Last Bottle · version 11

[Play The Last Bottle](https://coolship-cellar.new-charter-3438.chatgpt.site/#last-bottle). This shortcut opens the earlier chapter directly. You can also use **Settings → The Last Bottle**. Your career stays separate while you play.

Henri’s late wife Lucie left one bottle and no recipe. His granddaughter Marie wants to bring the beer back for the winter fair in 1902. You have two winters.

- Open the bottle and look for its mark on the oak. Tap the barrel itself. You can taste the others too.
- Keep Lucie’s sharp young beer and see what time does, or sell it to give Marie a chance to make her first brew in that barrel. The family has already set aside the money for two years of upkeep.
- Walk up to the kettle and climb the iron stairs to the coolship. Turn the valve beside the strainer. Watch as foam spreads out across the copper. At the shutters, try to catch the wind on gold or use step mode. Decide whether to fill two barrels side by side or leave room for next winter.
- Bring your samples to the taproom. Make a glass in five pours. Marie tells you what she tastes. Try swapping a pour, ask her for a hint or recall your best glass. The recipe match measures how close the taste is to Lucie’s. The release score measures quality. Can you find her three ages too?
- Sign the label, choose how much of your stock to sell and take over as Marie. Visit the bottle archive to see the recipe. Look for the ace of hearts in the taproom to start Marie’s next search.

The chapter saves in this browser, including unfinished blends. **Free play** or **My brewery** returns you to your regular game. Reopen the chapter to resume it. Finishing lets you keep the new brewery in an available slot. **Try a different vintage** restarts the chapter.

## Three winters · version 10

[Play Three winters](https://coolship-cellar.new-charter-3438.chatgpt.site/#opening-night). This alternate story opens in the taproom with a customer waiting. With an existing save, use the link or choose **Settings → Three winters**.

- Give Mieke a taste. Tap a barrel once per pour. Follow her reaction and tap a filled circle to take a pour back. Name your first release.
- Decide whether to trust Marie. Choose a winter brew and open the shutters when the needle swings into gold. **By turns** lets you take your time. Émile can earn you an extra taste at the fair.
- Follow Old Chapel as Clara shuffles the glasses. If she catches you out, the next pass is slower.
- Take the summer fruit or wait for a cheaper surprise. At the fair, the judges give clues about the last glass they tasted. You can change more than one pour before the next round. An encore can still win their order.
- After the fair, follow your label into the taproom and look for Mieke’s clue. Lucie left a trail through the brewery.

The story condenses two years into three winters. The cellar pays upkeep as the seasons pass. Your sales fill the neighbours’ actual letters, the family gains experience and the casks age. The stars are for serving the first glass without a rejected sample, winning the wager on the first attempt and winning the fair within the allotted tastes. You can keep playing after missing any of them.

With no previous brewery, leaving the story takes your progress into the regular game. With an existing brewery, **My brewery** returns to it. At the end you can keep the new farm in a second slot. Switch between them in **Settings**. Once both slots are occupied you can replay for a better record without replacing either one. Progress and records are local to your browser.

In later years, open a neighbour’s letter. If the available barrels can make a suitable four- or five-pour glass, **Pour a glass** lets you solve the order by taste. The full blending bench remains available. Check the proposed quantities and price before sending.

## Explore

Open the [public playtest](https://coolship-cellar.new-charter-3438.chatgpt.site/) in a recent browser with WebGL 2. Sound starts muted. From the rack, drag to change your view, pinch or scroll to zoom, and tap a chalk number to inspect that barrel.

Try [**First Day**](https://coolship-cellar.new-charter-3438.chatgpt.site/#first-day), a replayable walk through the opening winter. Choose **Settings → First Day** or **Walk → Map → First Day**. A separate practice brewery opens with four inherited barrels and two empty ones. You can wander for as long as you like. Choose **Leave** to return to the same spot in your brewery. Practice never writes to your save.

Walk toward the marker until it turns gold, then tap it. Tap a direction arrow to turn toward the next stop or **Go closer** to skip the walk. Try all three family members at Barrel 02, adjust the blend and look for your own label on the taproom counter. Choose **One winter later** to taste the two barrels you filled or **Walk again** for a fresh vintage.

Watch the 25-second opening film from **Settings → Opening film**. Choose **Sound on** for the score, **Pause** to read a caption or **Skip tour** to go straight to the cellar. The hosted phone version uses a portrait movie. On a wide screen or in the standalone file, Three.js performs the camera moves live.

Choose **Walk** to step away from the barrel rack.

Choose **Long cellar** or [start in the aisle](https://coolship-cellar.new-charter-3438.chatgpt.site/#cellar). You can also turn around and walk through the arch behind the rack. Turn toward a nearby foeder to read its ledger entry. The neighbours rent these vats. Choose **Oak rack** to walk back among your six barrels.

- **Phone** — Move with the left stick. Hold the right stick sideways to turn all the way around, or push it up and down to change where you look. Use both at once to round a corner. You can also drag the scene to look around.
- **Computer** — Move with WASD and drag to look. The left and right arrows turn, the up and down arrows walk, and Page Up and Page Down tilt the view.
- **Travel** — Walk straight through the doorways and up or down the stairs. The brewhouse connects the cellar, taproom and attic. The room buttons start an assisted walk. Touch a stick or drag to take over. Use **Map** for fast travel. Choose **Return to rack** or press Escape to go back to your six numbered barrels.

## Three glasses · version 6

Choose the round portrait or visit the framed photographs above the taproom fire. Press **Switch** to step into another family member’s shoes. Switch back in the same season to return to their previous spot. New games start as Henri. Older saves keep their cellar master, apprentice and stock.

Open Barrel 02 and taste as the person shown on the card. **Taste again** reveals their second impression immediately, without spending time or earning extra XP. **Set reminder** schedules a future visit. The flavour chart belongs to the barrel and each person has their own tasting notes.

Choose **Three glasses** on any filled barrel. Tap each family member to taste that beer this season. Tap their portrait again for the finish. Henri looks ahead, Émile estimates the cost of waiting and Marie looks for a blend. Try her proposed pair at the bench. Your first shared tasting earns two extra experience points per participant.

Tap a photograph to read a personal diary, assign seasonal work, or spend craft points. Each person has five levels and can learn four of the six skills. For a first point, try sampling a barrel and brewing a vintage, or finish the family tasting. Skills apply when that person is active. Seasonal tasks continue when you play someone else. Only one person can host the taproom.

For a longer story, play as Henri and choose **Leave a letter** on Barrel 04. Write to Marie and set a date two years away. The letter reserves that fill while the beer ages. You can sample it and test blends. Only the writer can take the letter back. When the date arrives, switch to Marie, choose the letter in the family book and break the seal. Compare the tasting with Henri’s earlier glass. The first bottling from this fill carries both names, even after a year on a house rack. You can revisit the message in **Journal → Releases**.

**Train as successor** in a relative’s portrait starts the apprenticeship. You can also name an apprentice in the journal. Passing the keys changes who runs the brewery. The previous director remains playable. Ages advance with the calendar. The portraits show the family in 1900 and there is no automatic retirement or death in this prototype.

## Lucie’s keepsakes · version 4

Try turning around in the cellar. The key behind you belongs to a family story that spans all four rooms. Open **Keepsakes** for clues. Look around and tap a glint up close. **Show me** will walk you to that keepsake. Find all four to unlock **Lucie’s Vigil**, an old family brew available on coolship nights.

At Jules’s workbench in the brewhouse you can buy a cask or swap an empty one for a cask in storage. The history and name stay with the wood. The number on the rack tells you where it sits. In the coolship attic, check the weather dial for next season’s outlook. In the taproom, read a letter at the whist table, try the blind tasting and look for your own releases on the shelf.

## The fourth chair · version 3

Read **From Mieke** at the foot of the cellar. The innkeeper needs something fragrant for her card table. Choose **Try a blend**, experiment with the chalk-numbered measures, and watch the checkmarks against her request. **Pin trial** remembers the present mix while you try another. **Swap** compares them. Leaving the bench clears the trial. To see a past recipe again, go to **Journal → Releases** and choose **Try these pours**. The pours draw on the current barrels, so they can taste different years later.

Choose **Review release**. A matching request unlocks a named sale with a bonus and a personal reply. The regular merchant still buys ordinary releases. A letter lasts through autumn. Another neighbour writes each winter. Missing a request costs nothing and the story resumes on their next visit. Mieke, Jules and Léa each have four chapters, followed by repeat orders. Open **Neighbours** from any letter to check progress.

**Blind tasting** at the café gives a new puzzle each season, drawn from the current stock. Two casks at least one season old are enough. The figures under each glass are strengths, not quality ratings. A streak earns larger prizes and two-part clues. You can revisit the result from **Cellar**.

**Cellar → Bottle room** keeps track of house releases. In the review screen choose **Lay down** on batches of at least 60 bottles and 55 points. Pay for glass and corks now, then open the finished beer a year later. A quiet year can leave the beer a little flat. Keeping it longer after it is ready is safe. Your blend can go to a waiting neighbour if it fits their current letter. Extra racks can be bought for the family. The merchant remains available for immediate payment.

## Try a first year in free play

1. Open **Journal → Family** to name an apprentice. The family story is optional.
2. Sample barrel 04. Use the pencil to chalk a name onto the wood. Choose **Taste again** to notice the finish immediately. Use **Set reminder** for a return visit in two years. A gold star will appear on that cask when the time comes. The chart compares your two latest visits.
3. Choose **Brew**. Fill 05 and 06 with the same vintage. Compare them each spring.
4. At **Blend**, try 01, 02 and 03 together. Compare the score with a single barrel. You can change the measures until you release the bottles.
5. Advance a season at a time. Check the market for fruit in summer and autumn. The farm offers paid work when funds run low.

To train an apprentice, brew a vintage, taste the same fill at least two years apart and release a blend of two or more casks scoring 85 or higher. After 15 years as cellar master, you can pass on the keys with the stock, savings, reputation and records intact. Open the Family page to check progress.

Each game has a seed. The fictional flavor model combines vintage effects with separate barrel histories. Reloading a save cannot reroll a tasting. The inherited stock is a hand-designed opening puzzle. Sales settle immediately. The calendar and prices represent game time and game money.

## Save data

The browser saves progress locally for this address. Use the same browser, normal tab and address to resume. A downloaded file, a different browser or a different device has a separate save. Clearing site data removes progress. The game reads the original prototype's save format. Year 1 becomes 1900 and currency labels change to Belgian francs while keeping the same numerical amounts.

## Build and test

Use Node.js 22.12+ or 24 and npm. Run `npm ci`, then `npm run dev` for the development server on port 3000. Run `npm run standalone` for a ready-to-host dist directory and a portable HTML file with all dependencies, fonts and artwork embedded. Some mobile file viewers restrict JavaScript. Use the hosted version on mobile.

- `npm test` runs the simulation suite. Use `node --test --test-isolation=none *.test.js` with Node 24 to see individual cases.
- Run `node welcome.test.mjs` after the standalone build for character choice, story, reload and first customer on phone and desktop layouts. Run `node handover.test.mjs` for the fair, first skill, order, spring and saved breweries. Add `FLAT=1` for that test without WebGL. Run `node quiet.test.mjs` to play the accessible chapter across four viewport sizes.
- `node film/prologue.mjs --render` records the five original camera moves from the game with Chromium and FFmpeg. In the game, the player’s captions and music play over this silent master.
- After a standalone build, run `node last-bottle.test.mjs` for a mobile WebGL playthrough. It tests a wrong cask, the sale, interrupted navigation, an expensive brew, a third brew by Marie, a named release, resuming after a reload, Adèle recognising the fair release, finding the card and returning to an existing save.
- Run `node lane.test.mjs` after the standalone build for three customer orders, a saved photograph across reload, the summer picking game, a fruit purchase, a café sale in landscape and the walk through the front door. Set `DIST=1` to exercise the hosting files directly instead of the bundled HTML.
- Run `node darkroom.test.mjs` for a seven-place photo walk, the poster, downloads and print management. The screenshots and poster are generated from an automated test save.
- `node flow-visual.test.mjs` checks the 3D waterline, the pipe and the strainer every tenth of a second. It measures the area covered by the rendered liquid at 19 points in the night. The model uses a valve flow curve, a one-second transit through the strainer and an 18 cm working depth. These are gameplay assumptions.
- `REALTIME=1 node fill.test.mjs` runs the entire three-minute night, including leaving and returning, viewing the full pan after the flow stops, and waiting for dawn.
- After a standalone build, run `node fill.test.mjs` for the transfer in portrait and landscape, replay isolation, opening the street door, skipping and charging just once. `MOTION=1 node last-bottle.test.mjs` includes the animated fill in the main story.
- Run `node walk.test.mjs` for a continuous swipe, held touch input through every door in both directions, both ways on the iron flight and assisted walking between all four rooms. It builds a temporary instrumented game in memory.
- Run `node performance.test.mjs` to count 3D pixels, draw calls and triangles in five repeatable dual-touch views. It uses Chromium with software WebGL and the hardware rendering settings at a 390 × 844 viewport with 3× device pixel ratio. These counts measure rendering work. Actual frame rates require a device test. Set `PERF_QUALITY=smooth` or `PERF_QUALITY=detail` to try a manual setting.
- After a standalone build, `node graphics.test.mjs` checks phone graphics controls, rotation, persistence and saved progress in the story and brewery.
- After a standalone build, run `GL=1 node opening.test.mjs` for the story through the 3D taproom clue. Use `RETURNING=1 SMALL=1 node opening.test.mjs` and `RETURNING=1 WIDE=1 node opening.test.mjs` to check reduced motion, a retry, a letter, the second farm and the original save. These tests use Chromium and intercept all network requests.
- `LONGCELLAR=1 OFFLINE=1 GL=1 npm run test:ui` checks both entrances to the long cellar, the ledger, the walk back through the arch, phone and desktop screens, and save isolation.
- `FIRSTDAY=1 OFFLINE=1 GL=1 npm run test:ui` walks the opening route after a standalone build. It checks the direct link, all entry points, both endings, returning to the same spot, small and wide screens, and save isolation across replay and reload.
- `npm run simulate -- 250 15 1900 --train` plays 15 years under six scripts with the same 250 seeds for each. The scripts rotate family members each season and spend points. Add `--solo` to stay with the founder or `--json` to inspect individual careers. These scripts compare outcomes. They cannot tell you how a player feels about a decision.
- `FAMILY=1 OFFLINE=1 GL=1 npm run test:ui` exercises the portraits, shared tasting, skills, duties, letter, signed bottle, saved game and room switching after the standalone build.
- `TASTERS=1 OFFLINE=1 GL=1 npm run test:ui` checks switching at Barrel 02, first and second sips, reminder timing, reload, Three Glasses and the next season.
- With Chromium at /usr/bin/chromium and the development server running, `GL=1 npm run test:ui` exercises the game at phone and desktop sizes. The Playwright script uses software WebGL. Without GL it tests the compatibility view.
- After a standalone build, `OFFLINE=1 GL=1 npm run test:ui` serves the portable document to Playwright and fails on any external requests.
- `ROOMS=1 OFFLINE=1 GL=1 npm run test:ui` checks four-room travel, keepsakes, cask storage, two simultaneous touch inputs and opening tour replay.
- `node movie.test.mjs` tests the built portrait MP4 from dist at phone size, including sound, pause, entering the game, replay and reloading. `FULL_FILE=1 node movie.test.mjs` tests the Apple download path against a host that ignores range requests. Both run in Chromium.

## Render the film again

The regular build uses the finished files in public. To change the movie, edit the camera positions and captions in cinema.js. The film directory includes a dedicated offline renderer, which uses the room models from the game, and the original score generator. Run these commands from the project root after installing dependencies. The renderer needs Chromium at /usr/bin/chromium. Audio generation uses Python with NumPy and SciPy. Encoding requires FFmpeg.

```sh
FRAMES=24 node film/capture.mjs
python3 film/score.py
ffmpeg -framerate 24 -i scratch/film/%04d.jpg -i film/score.wav -c:v libx264 -preset medium -crf 16 -pix_fmt yuv420p -vf scale=in_range=full:out_range=tv:out_color_matrix=bt709 -colorspace bt709 -color_primaries bt709 -color_trc bt709 -c:a aac -b:a 192k -t 25 -movflags +faststart Coolship.mp4
```

For a phone copy, change the output to public/Coolship.mp4 and add `-maxrate 1750k -bufsize 2500k` before it. To update the matching in-game soundtrack, encode film/score.wav as public/tour.mp3. Rebuild with `npm run standalone` after changing the media.

The standalone short clip is a new camera pass through the same Three.js attic. Run `python3 film/fill-audio.py`, then `node film/fill.mjs --render` for a 14-second MP4 with a separate synthesized stereo track. This clip is independent of the optional 25-second in-game introduction.

## Playtest notes

- For v30, `node --test --test-isolation=none lease*.test.js` covers the lease, stock, same-seed replay and booking. `node lease-players.mjs 200` compares 10 strategies, each keeping and selling on 200 paired vintages. These are decision rules, not human ratings.
- After `npm run standalone`, `node farm-phone.test.mjs` exercises the WebGL opening in Chromium. `FLAT=1 node farm-phone.test.mjs` plays three complete campaigns, including reloads, old saves and missed dawn. Add `PORTABLE=1` to test the portable HTML. `node lease-plan.test.mjs` exercises an actual reservation, two tabs and the cherry order.

- `node --test --test-isolation=none fair.test.js` covers tour rules. `node road-players.mjs` pairs timings, memory error and mixing strategies over the same requests.
- After `npm run standalone`, `node road-entry.test.mjs` tests the entrances. `node road-phone.test.mjs` plays the first fair in WebGL. `FLAT=1 node road-phone.test.mjs` uses Chromium touch events for the full campaign, skills, cup and Last Call. Add `PORTABLE=1` for the single HTML version. These tests use a clock for precision plus a free-running first shift in the fallback.

For version 28, `TZ=America/New_York node morning-players.mjs 600` simulates all six orders of three visits, at dawn and one week later, reloading between each. Repeat with `TZ=Europe/Brussels` to exercise different daylight saving dates. After `npm run standalone`, run `node morning-room.test.mjs` for the three pickable objects, drag cancellation, scent, comparison, illustrated PNG and a return to the real cask. Use `FLAT=1 EMPTY=1 PORTABLE=1 node morning-room.test.mjs` for a first visit through a week-late tasting. Run `FLAT=1 node morning-farm.test.mjs` for active farms, an older save, pending and interrupted actions, the bench, a family wager and resuming the story. Omit `FLAT` for the WebGL walk through the main visit order. Screenshots, automated results and AI reviews cannot tell us whether people return voluntarily or how the game performs on an actual iPhone.

For version 27, `TZ=America/New_York node heir-players.mjs 600` compares each goal across five proportions, three makers and 600 farms against the real blending bench. After `npm run standalone`, run `node heir-room.test.mjs` for the WebGL rehearsal and `FLAT=1 node heir-room.test.mjs` for compact portrait and landscape layouts. `FLAT=1 node heir-farm.test.mjs` checks the real family lesson with synthetic saves, stale tabs, daylight saving time, missed mornings, recipe adjustments, a sale and archived signatures. Both tests support `PORTABLE=1`. `FLAT=1 node last-case-farm.test.mjs` also checks the handoff after a birthday delivery.

For version 26, run `TZ=America/New_York node case-players.mjs 600` for scripted merchant and family strategies on the same vintages, including the next birthday, a late return and repayment checks. After `npm run standalone`, run `node last-case-room.test.mjs` to exercise the 3D rehearsal. Use `FLAT=1 node last-case-room.test.mjs` for compact portrait and landscape layouts. `FLAT=1 node last-case-farm.test.mjs` exercises saved farms with a local clock, including daylight saving time, a changed tab, a mixed blend, a pre-cooper save and the next birthday. Use `IDLE=1 node last-case-farm.test.mjs` to check the WebGL handover and confirm the tableau stops drawing while you read. Both tests support `PORTABLE=1`. These are Chromium tests with synthetic saves.

For version 25, run `TZ=America/New_York node tag-players.mjs 600` to compare matched crops, a surprise harvest, an extra in-game year, missed real mornings and replacement fills. After the standalone build, `node red-thread.test.mjs` checks the rack, both baskets, brass tap, glass, real farm, reloads and first light. Use `SIDE=1` for the landscape route from Cellar, `FLAT=1` for fallback and `PORTABLE=1 FLAT=1` for the single-file build. `PERF_TAG=1 node performance.test.mjs` checks touch alignment at each of the six rack positions and the additional draw calls. These use simulated saves and phone-sized Chromium. Device frame rates and player enjoyment still need human testing.

For version 24, run `TZ=America/New_York node orchard-players.mjs 600` to compare 2,400 seasonal fixtures across four fruits. Build with `npm run standalone`. Run `node orchard-room.test.mjs` for WebGL phone play, `FLAT=1 node orchard-room.test.mjs` for the canvas fallback through the real morning, and `FLAT=1 EDGE=1 node orchard-room.test.mjs` for stale stock, rebooking, alternate crops and the sorting tray. Add `PORTABLE=1` to test the single-file game. For a human playtest, see whether a player notices the scent clue, understands why the percentages change and remembers the cask’s name when they come back to the cellar.

For version 23, run `TZ=America/New_York node bottle-players.mjs 600` to compare choices across 3,600 scripted cellar states, including 600 with no eligible stock. After `npm run standalone`, run `node six-pours.test.mjs` and `FLAT=1 node six-pours.test.mjs` for the WebGL and canvas phone paths. Set `PORTABLE=1` for the single-file build. Testers can check whether they noticed both fair goals before serving, whether they can recover after emptying 04, and which real bottle they want to revisit after a season.

For version 22, run `TZ=America/New_York node mentor-players.mjs 600` for 907,200 scripted wagers. Compare backing the original, following the family, and remembering the result of similar treatments across prior vintages. Build with `npm run standalone`, then run `node mentor-room.test.mjs` and `FLAT=1 node mentor-room.test.mjs`. These drive the game on phone-sized Chromium through a rehearsal, a changed recipe, a clue, blind play, stored predictions across dawn and a missed week, family mail, changing partners and an older bottle without a starting sample. The memory tests cover stale tabs, malformed optional data, a failed write and the 48-bottle shelf limit. For a human test ask what their partner learned and what they want to try on a different barrel.

For version 21, run `TZ=America/New_York node pair-players.mjs 600` for 302,400 simulated comparisons including old saves. Build with `npm run standalone`, then run `node pair-room.test.mjs` and `FLAT=1 node pair-room.test.mjs`. The phone tests cover rehearsal, a protected active cask, paired pours and votes, early and late returns, reloads, a family letter, an incomplete old journal and a selection held across the 5 a.m. pear delivery. Run `node night-room.test.mjs` for the original three-morning path. These are scripted checks. For a human playtest, ask which glass they would serve, why, and what they would change tomorrow.

For version 20, run `node keepsake.test.mjs` against the latest build. It taps the brass directly in portrait and landscape, turns away and checks the later discovery. Run `node flow-visual.test.mjs` for the actual liquid and foam coverage, and `node loft-air.test.mjs` for contrast through the steam looking down the side aisle, back toward the passage and across the pan. After `npm run standalone`, `REALTIME=1 node fill.test.mjs` includes a return visit at peak heat.

For version 19, `TZ=America/New_York node night-players.mjs 600 --clock` follows eight approaches to a small cask across six barrels and two ages per seed. It checks 57,600 recipes on 7,200 initial samples. The 21,600 three-night campaigns compare returning exactly at dawn, three hours later and one week late. Reloading a page, visiting too early, or missing a day should never cost a tasting. Unit tests cover the fruit unlock separately. After building, run `node night-room.test.mjs` to exercise the calendar download, rehearsal, real-time saves, 3D pour and shelf. Use `FLAT=1 node night-room.test.mjs` for the lighter view and the subsequent pear gift. Use `node supper.test.mjs` for Louise’s order, saved recipe and reply.

For a human test, ask a new player what they expect to find when they next open the game. See whether they remember the barrel or their prediction before they look at the screen. Ask what brought them back before offering a walkthrough. These simulated results cannot tell us how many people return on their own.

Version 18 uses six scripted play styles in `players18.mjs`. Run `node players18.mjs 100 --forks` for 100 seeds, three family members and six brewing histories. The scripts supply the choices and the game computes the consequences. This compares two strategies on the same 1,800 cellars. Following the visible flavour cue yielded 1,449 first-try matches at the fair. Always picking the left option yielded 882. The scripts tried all eight guided paths per cellar, for 14,400 blends. Each cellar allowed a match and a miss. Those figures measure recipe outcomes. To learn whether a second pour is enticing, watch an actual newcomer.

After building, run `node second-glass.test.mjs` for the tap, orientation changes, chalk and save isolation. Use `DRAG=1 node visits18.test.mjs` for the loft, a reload during the fill, blind tasting and the two-season letter. `FLIGHT=1 node visits18.test.mjs` starts at the blind tasting and also exercises the three paired choices at the fair. These touch tests use the local Chromium installation and the built files.

Three AI agents tried local builds from screenshots, visible text and touch or keyboard inputs without reading game code or a walkthrough. Ana followed the family story, Jules went straight into exploration and Rob compared the same brew in different barrels. Their observations guided changes to the chalk search, choice to sell, barrel histories, age clues, map and handoff to Marie. They played different development builds. These sessions can uncover friction and generate hypotheses. They cannot measure human enjoyment.

For a human first-play test, give a new player the link and no instructions. Ask them who they are and what they want after the opening. Watch where they hesitate, whether they discover a door on foot, and whether they decide to try another blend without being prompted. At the fair, ask what they would do differently in a second vintage.

## Design and credits

Three.js renders the vaulted room, iron supports, racks, chalked casks, copper, furniture and bottles. Hardware acceleration enables animated lighting and particles. Software WebGL uses lighter shading. Browsers without WebGL 2 keep the ledger and stock controls in a fixed view. Web Audio synthesizes the soundscape.

The building is fictional. See [reference notes](REFERENCE.md) for the historical sources and [materials](MATERIALS.md) for the CC0 textures. The barrel faces, attic illustration, cutaway map, three family portraits and illustrated letterheads are original generated artwork. The characters and their correspondence are fictional. Prices, score thresholds, the three-age style rule and the time required for a house release simplify the trade for play. The build includes licenses for Three.js and the typefaces in the standalone file and dist/licenses.txt.
