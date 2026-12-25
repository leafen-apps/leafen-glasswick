package main

// What there is in the tower, read once from tower.json as the worker starts:
// tower/README.md says what all of it means. Where chance picks among things by
// their names, they keep the order they are written in, as they do on the screen.

import (
	_ "embed"
	"strconv"
)

//go:embed tower.json
var towerFile string

/* The file, as it is. */

const (
	aNumber = 'n'
	aWord   = 's'
	aList   = 'l'
	aThing  = 'o' // with names for what it holds
)

// value is a piece of the file. One that isn't there is 0, "" and empty.
type value struct {
	is   byte
	n    int
	word string
	keys []string
	all  []value
}

func (v value) at(key string) value {
	for i, each := range v.keys {
		if each == key {
			return v.all[i]
		}
	}
	return value{}
}

func (v value) item(at int) value {
	if v.is != aList || at >= len(v.all) {
		return value{}
	}
	return v.all[at]
}

func (v value) there() bool { return v.is != 0 }

func (v value) or(n int) int {
	if v.is == aNumber {
		return v.n
	}
	return n
}

// words are a list's, or nil where there is no list.
func (v value) words() []string {
	if v.is != aList {
		return nil
	}
	all := make([]string, len(v.all))
	for i, each := range v.all {
		all[i] = each.word
	}
	return all
}

func (v value) numbers() []int {
	all := make([]int, len(v.all))
	for i, each := range v.all {
		all[i] = each.n
	}
	return all
}

func (v value) byName() map[string]int {
	all := make(map[string]int, len(v.keys))
	for i, key := range v.keys {
		all[key] = v.all[i].n
	}
	return all
}

// reader reads JSON of names, whole numbers, lists and things, which is all the
// file has. Go's own is much slower, forgets the order, and this is read at each start.
type reader struct {
	from string
	at   int
}

func (r *reader) next() byte {
	for r.from[r.at] <= ' ' || r.from[r.at] == ',' || r.from[r.at] == ':' {
		r.at++
	}
	return r.from[r.at]
}

func (r *reader) text() string {
	start := r.at + 1
	for r.at = start; r.from[r.at] != '"'; r.at++ {
		if r.from[r.at] == '\\' {
			panic("tower.json: a name with a sign in it")
		}
	}
	r.at++
	return r.from[start : r.at-1]
}

func (r *reader) value() value {
	switch r.next() {
	case '"':
		return value{is: aWord, word: r.text()}
	case '[':
		r.at++
		is := value{is: aList}
		for r.next() != ']' {
			is.all = append(is.all, r.value())
		}
		r.at++
		return is
	case '{':
		r.at++
		is := value{is: aThing}
		for r.next() != '}' {
			is.keys = append(is.keys, r.text())
			is.all = append(is.all, r.value())
		}
		r.at++
		return is
	}
	start := r.at
	for r.from[r.at] == '-' || (r.from[r.at] >= '0' && r.from[r.at] <= '9') {
		r.at++
	}
	n, err := strconv.Atoi(r.from[start:r.at])
	if err != nil {
		panic("tower.json: neither a name nor a whole number at " + strconv.Itoa(r.at))
	}
	return value{is: aNumber, n: n}
}

/* What it says. */

// named keeps things in the order they are written in.
type named[T any] struct {
	names []string
	of    map[string]T
}

func readNamed[T any](from value, read func(name string, is value) T) named[T] {
	all := named[T]{from.keys, make(map[string]T, len(from.keys))}
	for i, name := range from.keys {
		all.of[name] = read(name, from.all[i])
	}
	return all
}

// deed is one step of what a card, a keepsake, a foe or a meeting does.
type deed struct {
	op      string
	n, a, b arg
}

// arg is what a step is told: a number, or a sum (n, and per for each of what
// word says), a word, words, more steps, a condition, or when a lasting card acts.
type arg struct {
	is     byte
	n, per int
	word   string
	words  []string
	does   []*deed
	cond   *cond
	more   *trigger
}

func (a *arg) or(n int) int {
	if a.is == aNumber {
		return a.n
	}
	return n
}

func readArg(from value) arg {
	is := arg{is: from.is, n: from.n, word: from.word}
	if from.is != aList || len(from.all) == 0 {
		return is
	}
	switch from.all[0].is {
	case aNumber:
		is.n, is.per, is.word = from.item(0).n, from.item(1).n, from.item(2).word
	case aWord:
		is.words, is.cond = from.words(), readCond(from)
	default:
		is.does = readDoes(from)
	}
	return is
}

func readDoes(from value) []*deed {
	if len(from.all) == 0 {
		return nil
	}
	held, does := make([]deed, len(from.all)), make([]*deed, len(from.all))
	for i, step := range from.all {
		held[i] = deed{op: step.item(0).word, n: readArg(step.item(1)), a: readArg(step.item(2)), b: readArg(step.item(3))}
		if held[i].op == "always" {
			held[i].b.more = readTrigger(held[i].n.word, "", step.item(3), held[i].a.does)
		}
		does[i] = &held[i]
	}
	return does
}

type cond struct {
	what, of string
	n        int
}

func readCond(from value) *cond {
	if from.is != aList {
		return nil
	}
	is := &cond{what: from.item(0).word, of: from.item(1).word, n: from.item(1).n}
	if is.what == "below" {
		is.n = from.item(2).n
	}
	return is
}

type trigger struct {
	on, key       string // key: what its times are counted by
	do            []*deed
	every, uses   int
	once, fightly bool
	when          *cond
}

func readTrigger(on, key string, from value, does []*deed) *trigger {
	return &trigger{on: on, key: key, do: does, every: from.at("every").n, uses: from.at("uses").n,
		once: from.at("once").n != 0, fightly: from.at("fightly").n != 0, when: readCond(from.at("if"))}
}

// readTriggers are what a keepsake or a twist does, and when.
func readTriggers(name string, from value) (all []*trigger) {
	each := from.at("does").all
	if !from.at("does").there() && from.at("on").there() {
		each = []value{from}
	}
	for i, is := range each {
		all = append(all, readTrigger(is.at("on").word, name+strconv.Itoa(i), is, readDoes(is.at("do"))))
	}
	return all
}

// cardFace is a card as it is played: polished ones have their own.
type cardFace struct {
	name, c, kind, hero                    string
	tier, cost, lights                     int
	lit                                    bool // lights a count of its own
	x, stuck, once, fleeting, keeps, first bool
	polishes, aimed, lasts                 bool
	do, held                               []*deed
	when                                   *cond
}

func readFace(name string, base, up value) *cardFace {
	now := func(key string) value {
		if is := up.at(key); is.there() {
			return is
		}
		return base.at(key)
	}
	is := &cardFace{
		name: name, c: base.at("c").word, kind: base.at("kind").word, hero: base.at("hero").word,
		tier: base.at("tier").n, cost: now("cost").n, lights: base.at("lights").or(max(1, base.at("cost").n)), lit: base.at("lights").there(),
		x: base.at("cost").word == "x", stuck: base.at("stuck").n == 1, once: now("once").n == 1, fleeting: now("fleeting").n == 1,
		keeps: now("keeps").n == 1, first: now("first").n == 1, do: readDoes(now("do")), held: readDoes(now("held")), when: readCond(now("when")),
		polishes: base.at("up").there() && !up.there(),
	}
	if is.c == "n" {
		is.lights = 0
	}
	is.aimed = aims(is.do)
	for _, step := range is.do {
		is.lasts = is.lasts || step.op == "power" || step.op == "always"
	}
	return is
}

// aims answers whether steps are for one foe.
func aims(does []*deed) bool {
	for _, step := range does {
		who := ""
		switch step.op {
		case "again":
			return true
		case "hit":
			who = step.b.word
		case "wound", "dim", "smoulder", "sap", "shatter":
			who = step.a.word
		case "strip":
			who = step.n.word
		case "toll":
			if aims(step.a.does) {
				return true
			}
		case "if":
			if aims(step.a.does) || aims(step.b.does) {
				return true
			}
		}
		if who == "one" {
			return true
		}
	}
	return false
}

type keepKind struct {
	tier int
	hero string
	not  []string
	more map[string]int
	does []*trigger
}

type twistKind struct {
	more  map[string]int
	does  []*trigger
	start []*deed
	own   bool // only for a climb one sets up oneself
}

type vialKind struct {
	tier, life int
	hero, auto string
	do         []*deed
	aimed      bool
}

type eventWay struct {
	need *cond
	do   []*deed
}

type eventKind struct {
	page bool
	acts []int
	when *cond
	ways []eventWay
}

type weighed struct {
	name string
	n    int
}

type foeTurn struct {
	hp   int
	do   []*deed
	plan []string
}

type foeKind struct {
	hp                                                 [2]int
	thorns, rage, idle, hide, shy, shell, wrath, sleep int
	split, open                                        string
	great                                              bool // the fight is over with it
	flameEater                                         map[string]int
	count                                              int
	whenCounted, last                                  []*deed
	moves                                              map[string][]*deed
	plan, after                                        []string
	odds                                               []weighed
	turns                                              []foeTurn
}

func readFoe(_ string, from value) *foeKind {
	is := &foeKind{
		hp: [2]int{from.at("hp").item(0).n, from.at("hp").item(1).n}, thorns: from.at("thorns").n, rage: from.at("rage").n, idle: from.at("idle").n,
		hide: from.at("hide").n, shy: from.at("shy").n, shell: from.at("shell").n, wrath: from.at("wrath").n, sleep: from.at("sleep").n,
		split: from.at("split").word, open: from.at("open").word, flameEater: from.at("flameeater").byName(),
		count: from.at("count").n, whenCounted: readDoes(from.at("counted")), last: readDoes(from.at("last")),
		moves: readNamed(from.at("moves"), func(_ string, is value) []*deed { return readDoes(is) }).of,
		plan:  from.at("plan").words(), after: from.at("after").words(),
	}
	for i, name := range from.at("odds").keys {
		is.odds = append(is.odds, weighed{name, from.at("odds").all[i].n})
	}
	for _, each := range from.at("turns").all {
		is.turns = append(is.turns, foeTurn{each.at("hp").n, readDoes(each.at("do")), each.at("plan").words()})
		is.great = is.great || each.at("half").n != 0
	}
	return is
}

type heroKind struct {
	hp, size   int
	start      []string
	keep, rule string
	shine      map[string][]int
}

// floorPlan is what a floor is, where it differs from others.
type floorPlan struct {
	at, without  string
	group, order []string
	offer        []string // nil where chance offers
	unlit, set   bool
	hand         int
	ease, might  *int
}

func readFloor(from value) floorPlan {
	number := func(is value) *int {
		if !is.there() {
			return nil
		}
		return &is.n
	}
	return floorPlan{at: from.at("at").word, group: from.at("group").words(), order: from.at("order").words(), offer: from.at("offer").words(),
		unlit: from.at("lantern").or(1) == 0, set: from.at("set").n != 0, hand: from.at("hand").n, ease: number(from.at("ease")), might: number(from.at("might"))}
}

// byFloor is one word for all floors, or one for each of some.
type byFloor struct {
	all  string
	some map[int]string
}

func (b *byFloor) on(floor int) string {
	if b.some != nil {
		return b.some[floor]
	}
	return b.all
}

func readByFloor(from value) byFloor {
	is := byFloor{all: from.word}
	if from.is == aThing {
		is.some = map[int]string{}
		for i, key := range from.keys {
			is.some[atoi(key)] = from.all[i].word
		}
	}
	return is
}

func atoi(from string) int { n, _ := strconv.Atoi(from); return n }

type climbPlan struct {
	hp, coins, vials, revive, par, light int
	noVials, sparks                      bool
	start, pool, cards, keeps, vialsOf   []string // nil where the climb has none of its own
	events, foes                         []string
	floors                               []floorPlan
	rows                                 [][][]string // for each floor its places, or some of which a tower has one
	chosen                               []bool       // whether chance chooses among those
	acts                                 [][2]int     // each act and its floors
	elites                               byFloor
	trade                                bool   // whether a card that is taken stands in the place of a plain one
	across                               int    // 1 where the lanes always meet
	bring                                string // the climb of whose cards one comes along
	offers                               map[int][]string
	early                                map[int]int
	without                              map[int]string
	all                                  floorPlan
	stock                                [4]int
	deepens                              map[string]int
}

func readPlan(_ string, from value) *climbPlan {
	is := &climbPlan{
		hp: from.at("hp").n, coins: from.at("coins").n, vials: from.at("vials").or(2), revive: from.at("revive").n, par: from.at("par").or(60), light: from.at("light").or(150),
		noVials: from.at("novials").n != 0, sparks: from.at("sparks").n != 0,
		start: from.at("start").words(), pool: from.at("pool").words(), cards: from.at("cards").words(), keeps: from.at("keeps").words(), vialsOf: from.at("vialsof").words(),
		events: from.at("events").words(), foes: from.at("foes").words(), elites: readByFloor(from.at("elites")), without: readByFloor(from.at("without")).some,
		trade: from.at("trade").n != 0, across: from.at("across").n, bring: from.at("bring").word, offers: map[int][]string{}, early: map[int]int{}, all: readFloor(from.at("all")), stock: [4]int{4, 0, 2, 2}, deepens: from.at("deepens").byName(),
	}
	for _, each := range from.at("floors").all {
		is.floors = append(is.floors, readFloor(each))
	}
	for _, each := range from.at("rows").all {
		some := each.item(0).is == aList
		if some {
			ways := [][]string{}
			for _, way := range each.all {
				ways = append(ways, way.words())
			}
			is.rows = append(is.rows, ways)
		} else {
			is.rows = append(is.rows, [][]string{each.words()})
		}
		is.chosen = append(is.chosen, some)
	}
	for _, each := range from.at("acts").all {
		is.acts = append(is.acts, [2]int{each.item(0).n, each.item(1).n})
	}
	for i, key := range from.at("offers").keys {
		is.offers[atoi(key)] = from.at("offers").all[i].words()
	}
	for i, key := range from.at("early").keys {
		is.early[atoi(key)] = from.at("early").all[i].n
	}
	for i, n := range from.at("stock").numbers() {
		is.stock[i] = n
	}
	return is
}

type nightKind struct {
	hp, hit, pay, elite, boss, weary, shade, poor, hard, guard, deepens, cold, wrath int
	gust, spill, soot, scant, damp, gloom                                            int
}

func readGroups(from value) map[string][][]string {
	return readNamed(from, func(_ string, is value) [][]string {
		all := make([][]string, len(is.all))
		for i, each := range is.all {
			all[i] = each.words()
		}
		return all
	}).of
}

type towerKind struct {
	cards    []string
	faces    map[string]*cardFace // of the cards, and with a + of the polished
	heroes   named[*heroKind]
	keeps    named[*keepKind]
	twists   named[*twistKind]
	vials    named[*vialKind]
	events   named[*eventKind]
	foes     map[string]*foeKind
	hards    map[string]*foeKind
	climbs   named[*climbPlan]
	groups   map[string][][]string
	acts     map[int]map[string][][]string
	nights   []nightKind
	coins    map[string][2]int
	odds     map[string][3]int
	any      int // in a hundred: how often a card is nobody's
	polished []int
	prices   struct {
		card, keep, vial []int
		cut, cutMore     int
	}
	whole, deepens int
	feats          []feat
}

func (t *towerKind) keep(name string) *keepKind   { return t.keeps.of[name] }
func (t *towerKind) twist(name string) *twistKind { return t.twists.of[name] }

var tower = readTower(towerFile)

func readTower(file string) *towerKind {
	from := (&reader{from: file}).value()
	readShine := func(is value) map[string][]int {
		return readNamed(is, func(_ string, is value) []int { return is.numbers() }).of
	}
	shine, cards := readShine(from.at("shine")), from.at("cards")
	t := &towerKind{
		cards: cards.keys, faces: make(map[string]*cardFace, 2*len(cards.keys)),
		heroes: readNamed(from.at("heroes"), func(_ string, is value) *heroKind {
			one := &heroKind{hp: is.at("hp").n, size: is.at("size").or(4), start: is.at("start").words(), keep: is.at("keep").word, rule: is.at("rule").word, shine: shine}
			if is.at("shine").there() {
				one.shine = readShine(is.at("shine"))
			}
			return one
		}),
		keeps: readNamed(from.at("keeps"), func(name string, is value) *keepKind {
			return &keepKind{is.at("tier").n, is.at("hero").word, is.at("not").words(), is.at("more").byName(), readTriggers(name, is)}
		}),
		twists: readNamed(from.at("twists"), func(name string, is value) *twistKind {
			return &twistKind{is.at("more").byName(), readTriggers(name, is), readDoes(is.at("start")), is.at("own").n != 0}
		}),
		vials: readNamed(from.at("vials"), func(_ string, is value) *vialKind {
			does := readDoes(is.at("do"))
			return &vialKind{is.at("tier").n, is.at("life").n, is.at("hero").word, is.at("auto").word, does, aims(does)}
		}),
		events: readNamed(from.at("events"), func(_ string, is value) *eventKind {
			one := &eventKind{page: is.at("page").n != 0, acts: []int{1}, when: readCond(is.at("when"))}
			if is.at("acts").there() {
				one.acts = is.at("acts").numbers()
			}
			for _, way := range is.at("ways").all {
				if way.is == aThing {
					one.ways = append(one.ways, eventWay{readCond(way.at("need")), readDoes(way.at("do"))})
				} else {
					one.ways = append(one.ways, eventWay{do: readDoes(way)})
				}
			}
			return one
		}),
		foes: readNamed(from.at("foes"), readFoe).of, hards: readNamed(from.at("hards"), readFoe).of,
		climbs: readNamed(from.at("climbs"), readPlan), groups: readGroups(from.at("groups")), acts: map[int]map[string][][]string{},
		coins: map[string][2]int{}, odds: map[string][3]int{}, any: from.at("odds").at("any").n, polished: from.at("odds").at("polished").numbers(),
		whole: from.at("whole").n, deepens: from.at("deepens").n,
	}
	for i, name := range cards.keys {
		base := cards.all[i]
		t.faces[name] = readFace(name, base, value{})
		if up := base.at("up"); up.there() {
			t.faces[name+"+"] = readFace(name, base, up)
		}
	}
	for i, act := range from.at("acts").keys {
		t.acts[atoi(act)] = readGroups(from.at("acts").all[i])
	}
	for _, is := range from.at("nights").all {
		n := func(key string) int { return is.at(key).n }
		t.nights = append(t.nights, nightKind{hp: n("hp"), hit: n("hit"), pay: n("pay"), elite: n("elite"), boss: n("boss"),
			weary: n("weary"), shade: is.at("shade").or(99), poor: n("poor"), hard: n("hard"),
			guard: n("guard"), deepens: n("deepens"), cold: n("cold"), wrath: n("wrath"),
			gust: n("gust"), spill: n("spill"), soot: n("soot"), scant: n("scant"), damp: n("damp"), gloom: n("gloom")})
	}
	for i, kind := range from.at("coins").keys {
		is := from.at("coins").all[i].numbers()
		t.coins[kind] = [2]int{is[0], is[1]}
	}
	for i, kind := range from.at("odds").keys {
		if is := from.at("odds").all[i].numbers(); len(is) == 3 {
			t.odds[kind] = [3]int{is[0], is[1], is[2]}
		}
	}
	t.feats = readFeats(from.at("deeds"))
	prices := from.at("prices")
	t.prices.card, t.prices.keep, t.prices.vial = prices.at("card").numbers(), prices.at("keep").numbers(), prices.at("vial").numbers()
	t.prices.cut, t.prices.cutMore = prices.at("cut").n, prices.at("cutmore").n
	return t
}
