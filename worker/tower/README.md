# The tower's contents

Everything there is to meet in the tower is a line of data in this folder. `node tests/tower.mjs` joins the files into `worker/tower.json` (read by the server) and `ui/rules/tower.js` (read by the screen). Adding a card, a keepsake, a foe or a meeting needs no code. A name may be used once. The joiner also says what is not made as this page tells, and brings the words in `words/` into `ui/locales/`.

| File | Holds |
|---|---|
| `base.json` | shine, nights, prices, odds, climbs, twists |
| `hero-<name>.json` | one hero: `heroes`, their `cards`, their own `keeps` |
| `wayfarer.json` | cards any hero may find, burdens, and cards made in fights |
| `keeps.json`, `vials.json`, `events.json` | what is found on the way |
| `act-<n>.json` | one act: `foes`, and which of them stand together: `acts` |
| `words/*.json` | the names, in English and Korean: `{"en":{"card":{"slash":"Slash"},"keep":{…},"vial":{…},"foe":{…},"event":{…}},"ko":{…}}` |

Everything has a name of lower-case letters. Its words are in `ui/locales/`, its picture is found by its name.

## Cards

`"slash": {"c":"r","cost":1,"tier":0,"hero":"wick","do":[["hit",7,1,"one"]],"up":{"do":[["hit",11,1,"one"]]}}`

- `c`: the flame it lights: `r` red, `s` blue, `a` gold, `p` white, `k` shadow, or `n`: it lights none.
- `cost`: oil. It lights as many flames as it costs, at least one. `"x"`: spends all oil; count it with `"x"`. `lights`: a number, where it lights another count.
- `tier`: 0 first cards, 1 common, 2 uncommon, 3 rare, 9 never offered.
- `hero`: whose it is; left out: anyone's. `kind`: `"burden"` (a bad card that stays in the deck) or `"made"` (lives for one fight).
- `once`: 1 burns away when played. `fleeting`: 1 burns away if still in hand when the turn ends. `keeps`: 1 stays in hand between turns. `first`: 1 is in the first hand. `stuck`: 1 can't be played. `held`: steps done if it is in hand when the turn ends. `when`: a condition without which it can't be played.
- `up`: what polishing changes: any of `do`, `cost`, `once`, `fleeting`, `keeps`, `first`, `held`, `when`.

## Steps

A step is `[op, ...]`. `n` is a number, or a sum `[base, per, what]`: base and per for each of `what` (see counts). `who`: `one` (the foe aimed at), `all`, `any` (one by chance), `low` (the one with least life).

| Step | Does |
|---|---|
| `["hit", n, times, who]` | hits; might, wound and dim count |
| `["guard", n]` `["draw", n]` `["oil", n]` `["heal", n]` | |
| `["lose", n]` | lose life; guard doesn't hold it |
| `["might", n]` `["thorns", n]` | for this fight; a number below 0 takes away |
| `["surge", n]` | might for this turn |
| `["firm", n]` | is added to every guard from a card, for this fight |
| `["wound", n, who]` `["dim", n, who]` | |
| `["smoulder", n, who]` | loses n life when its turn begins, then one less |
| `["sap", n, who]` | its might drops by n |
| `["strip", who]` | its guard is gone |
| `["add", c, n]` | lights n flames (1 where left out) after the card's own |
| `["copy"]` | one more like the last |
| `["fill", c]` | every free place, gold where left out |
| `["snuff", n]` | puts out the last n (1 where left out; `"all"`) |
| `["white"]` | the last flame turns white |
| `["tint", from, to]` | flames of a color turn into another; `from` may be `"any"` |
| `["cleanse"]` | shadow flames turn blue |
| `["now"]` | blazes at once |
| `["stay"]` | the next blaze leaves the lantern's last flame lit |
| `["make", card, n, where]` | puts new cards in `hand`, `draw` (shuffled in) or `spent` |
| `["burn", n]` `["throw", n]` | choose n cards in hand to burn away, or to throw to the spent pile. `"all"`, `"any"` (one by chance) and a color (all of it) don't ask |
| `["pick", from, n, to]` | choose n cards from `spent`, `draw`, `burnt` or `hand` and put them in `hand`, `top` (of the draw pile), or `copy` (a copy in hand) |
| `["shape"]` / `["shape","all"]` | choose a card in hand to polish for this fight / all of them |
| `["free", n]` / `["free", n, c]` | the next n cards (of a color) this turn cost nothing |
| `["again", n]` | an old step: hits once more for n if the lantern blazed this turn |
| `["twice", n]` | the next n cards this turn do what they do twice |
| `["next", steps]` | when your next turn begins |
| `["always", trigger, steps, more]` | for the rest of the fight (see triggers); `more` is `{"every":3}`, `{"once":1}` a turn, `{"if":cond}` |
| `["power", what, n]` | lasting: `might`, `eye` (cards each turn), `sun`, `halo`, `lamp` (oil each turn), `room` (one more place in the lantern) |
| `["if", cond, steps, else]` | |
| `["bite", n]` | all moths bite n times now |
| `["endturn"]` | ends the turn |
| `["coins", n]` `["most", n]` | kept after the fight |
| `["moth", n]` `["glass", n]` `["shatter", times, who]` `["toll", turns, steps]` `["ring", n]` | the heroes' own, below |

## Counts and conditions

Counts: `r` `s` `a` `p` `k` flames of that color lit now; `lit` flames, `room` free places; `hand` `draw` `spent` `burnt` cards; `x` the oil spent; `wound` `dim` `smoulder` of the foe aimed at; `guard` `might` `oil`; `shone` blazes this turn, `blazes` this fight; `played` cards before this one this turn, `red` `blue` `gold` of that color; `foes` standing; `hurt` times life was lost this fight; `gone` life missing, in tens; `turn`; `deck` cards in the deck; `keeps` keepsakes; `moths` `glass` `tolls`.

A condition is `[count, k]`: at least k. `["below", count, k]`: fewer. `["joined", k]`: k flames of one color side by side. `["last", c]`: the last flame lit is c. `["will", "hit"]`: the foe aimed at is about to hit; `["half"]`: you have half your life or less.

## Triggers

In a fight: `fight` (it begins), `turn` (your turn begins), `end` (your turn ends), `play`, `play:r` `play:s` `play:a` (a card of that color), `shine` (the lantern blazed), `shine:r` `shine:s` `shine:a` (a run of that color blazed), `whole` (four or more joined blazed), `hurt` (you lost life), `held` (you held a hit whole), `kill`, `burnt` (a card burned away), `shuffle`, `wounded` (you gave a wound), `guarded`, `drink` (a vial), `ring` (a toll sounded), `shattered`, `won` (the fight is won).

On the way: `take` (when it is taken), `floor`, `rest`, `shop`, `event`, `chest`, `polish`, `card` (a card is taken), `boss` (a boss fell).

What a trigger did can't set off the same trigger again within one move.

## Keepsakes

`"bell": {"tier":1,"on":"shine","once":1,"do":[["guard",4]]}`, or several: `"does":[{"on":…,"do":…},…]`.

- `tier`: 0 a hero's first, 1 common, 2 uncommon, 3 rare, 4 from a boss, 5 only in shops, 6 only from meetings. `hero`: only for that one.
- `every`: each so many times, counted over fights; `once`: once a turn; `fightly`: once a fight; `if`: a condition; `uses`: so many times and then it is spent.
- `more`: what it changes for good, added up: `oil` and `hand` each turn, `size` of the lantern, `long:r` `long:s` `long:a` (joined flames of a color count as one longer), `long3` (three joined count as four), `first` cards in the first hand, `offer` cards to choose from, `vials` places, `price` and `rest` in hundredths, `coins` in hundredths, `most`, `keepguard` (so much guard stays between turns), `keepoil`, `glassmost`, `nodraw`, `norest`, `noshop`, `nopolish`, `nocoins`, `noheal`, `foehp` in hundredths, `foemight`, `revive` (life in hundredths, once), `blaze` `blaze:r` `blaze:s` `blaze:a` in hundredths, `keephand`, `shade` (each fight begins with a shadow flame), `cold` (a keepsake lies where one could rest), `strangers` (cards of every hero are offered).
- `not`: keepsakes it is never found beside.

What a keepsake, a vial or a card does is told from its steps, so only its name is written in `words/`.

## Vials

`"fire": {"tier":1,"do":[["hit",18,1,"one"]]}`. `"auto":"fall"`: used by itself when life would end; `life` is what comes back, in hundredths. `tier`: 1, 2 or 3. `hero`: only for that one.

## Meetings

`"well": {"acts":[1,2,3],"ways":[[steps],[steps],[]]}`. `when`: a condition on the climb: `["coins",k]`, `["hp",k]`, `["keeps",k]`, `["burdens",1]`. Steps on the way: `hp`, `heal`, `most`, `coins`, `vials`, `vial` (a named one), `polish` (n by chance), `rare`, `cards` (an offer of a tier), `keep` (choose one), `gain` (one by chance, or a named one), `losekeep`, `choose` (`cut`, `polish`, `copy`, `change`), `card` (a named one), `fight` (a group, with what is won after it), `odds` (`["odds",50,steps,steps]`), `go` (`["go","name"]`: on to another page of the meeting), `healall`, `healpart` and `mostpart` in hundredths, `polishall`, `swap` (n first cards become others), `anycards` (an offer of cards that are nobody's), `cutburdens`, `embers`. After a `fight` the steps behind it are what is won; `["fight",group,"elite"]` gives what an elite does. `"page":1`: reached only by `go`. A way may be `{"need":["coins",50],"do":[…]}`.

## Foes

`"gnawer": {"hp":[40,46],"moves":{"a":[["hit",10,1]]},"plan":["a","b"]}`. Steps: `hit` n times, `guard`, `guardall`, `might`, `mightall`, `heal`, `healall`, `dim`, `shade` (shadow flames), `snuff` (puts out your last flame), `charge` (nothing yet: a heavy blow comes), `thorns`, `call` a kind, `give` (a card into your spent pile, `["give","soot",2]`), `steal` coins, `frail` (your guard from cards is a quarter less for n turns), `chain` (one card less next turn), `cleanse` (its own ills), `foul` (turns your last n lit flames to shadow), `flee`, `die` (it falls apart).

- `plan`: moves by turns. `after`: the plan once the first is done. `odds`: `{"a":50,"b":30,"c":20}` in place of a plan: by chance, never three times the same; `open`: its first move.
- `hard`: what is different on harder nights: moves by name, and any of its other traits.
- `half`: `{"do":[…],"plan":[…]}` once at half its life. `at`: `[{"hp":25,"do":[…],"plan":[…]}]` for others.
- What it is: `thorns`; `rage` might at every blaze; `idle` might when your turn ended without a blaze; `hide` (loses at most so much life in one of your turns); `shy` (each hit is at most n); `shell` (guard that doesn't go when its turn begins); `split` a kind it leaves two of when it falls; `last` steps it does as it falls; `wrath` might when another falls; `flameeater` colors that heal it when they blaze; `sleep` n turns unless it is hit; `count` (each n cards you play, it does `counted`); `body` (how it moves: `stand`, `crawl`, `fly`, `float`, `swarm`, `great`).

## Heroes

`"wick": {"hp":60,"start":[…],"keep":"…","rule":"join"}`.

- **Wick, the lamplighter** (`join`): the lantern as it is. Flames of one color side by side burn far stronger. Wins by the order of play and one great blaze.
- **Mora, the moth keeper** (`moths`): `["moth",n]` calls moths. When her turn ends, every flame still lit sends each moth to bite once, a foe by chance, for 1. A blaze burns half the moths, rounded up, and red hits as if that much stronger. The lantern has five places. Wins by keeping a light burning, or by one great fire at the end.
- **Tobin, the bell ringer** (`tolls`): `["toll",turns,steps]` hangs a bell that sounds when so many of his turns have begun. Every blaze brings all bells one turn nearer; `["ring",n]` does too. When two or more sound at once, each foe is dazed: `dim` 1. Wins by having all of it come down in one moment.
- **Isolde, the glassblower** (`glass`): `["glass",n]` blows glass, which holds after guard and stays between turns, up to 30. What a foe breaks of it cuts that foe as much. `["shatter",times,who]` breaks all of it and hits for as much. Blue flames that blaze give half their guard as glass besides. Wins by growing a shell and choosing when to break it.

There are at most 99 moths at once, and at most 300 triggers go off in one move.
