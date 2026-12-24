package main

// The rules, apart from the screen and the server. ui/rules/rules.js plays by
// the same ones, and tests/climbs.json holds the two to each other: change
// both or neither. The numbers are in tower.json. Here a climb is played again
// from its seed and its moves, to know that they could be made.

import (
	"bytes"
	_ "embed"
	"encoding/json"
	"slices"
	"strconv"
	"strings"
)

// rulesVersion goes up with every change of the rules or of a number in
// tower.json: a climb begun by others can't be played on.
const rulesVersion = 1

//go:embed tower.json
var towerFile []byte

// named keeps an object's entries in the order they are written in.
type named[T any] struct {
	names []string
	of    map[string]T
}

func (n *named[T]) UnmarshalJSON(data []byte) error {
	if err := json.Unmarshal(data, &n.of); err != nil {
		return err
	}
	from := json.NewDecoder(bytes.NewReader(data))
	if _, err := from.Token(); err != nil {
		return err
	}
	for from.More() {
		name, err := from.Token()
		if err != nil {
			return err
		}
		n.names = append(n.names, name.(string))
		var skipped json.RawMessage
		if err := from.Decode(&skipped); err != nil {
			return err
		}
	}
	return nil
}

// deed is one step of what a card, a foe, a vial or an event does: its name
// and up to three words or numbers.
type deed struct {
	op   string
	n    [3]int
	word [3]string
}

func (d *deed) UnmarshalJSON(data []byte) error {
	parts := []any{}
	if err := json.Unmarshal(data, &parts); err != nil {
		return err
	}
	d.op = parts[0].(string)
	for i, part := range parts[1:] {
		switch part := part.(type) {
		case float64:
			d.n[i] = int(part)
		case string:
			d.word[i] = part
		}
	}
	return nil
}

type cardKind struct {
	C    string `json:"c"`
	Cost int    `json:"cost"`
	Tier int    `json:"tier"`
	Once int    `json:"once"`
	Do   []deed `json:"do"`
	Up   struct {
		Do   []deed `json:"do"`
		Cost *int   `json:"cost"`
	} `json:"up"`
}

type foeKind struct {
	HP     [2]int            `json:"hp"`
	Thorns int               `json:"thorns"`
	Rage   int               `json:"rage"`
	Moves  map[string][]deed `json:"moves"`
	Plan   []string          `json:"plan"`
	After  []string          `json:"after"`
	Half   *struct {
		Do   []deed   `json:"do"`
		Plan []string `json:"plan"`
	} `json:"half"`
}

type floorPlan struct {
	At      string    `json:"at"`
	Group   []string  `json:"group"`
	Lantern *int      `json:"lantern"`
	Hand    int       `json:"hand"`
	Order   []string  `json:"order"`
	Offer   *[]string `json:"offer"`
	Set     int       `json:"set"`
	Ease    *int      `json:"ease"`
	Might   *int      `json:"might"`
	Without string    `json:"without"`
}

// rowPlan is a floor's places, or some of which a tower has one.
type rowPlan [][]string

func (r *rowPlan) UnmarshalJSON(data []byte) error {
	if json.Unmarshal(data, (*[][]string)(r)) == nil {
		return nil
	}
	one := []string{}
	if err := json.Unmarshal(data, &one); err != nil {
		return err
	}
	*r = rowPlan{one}
	return nil
}

// byFloor is one word for all floors, or one for each of some.
type byFloor struct {
	all  string
	some map[string]string
}

func (b *byFloor) UnmarshalJSON(data []byte) error {
	if json.Unmarshal(data, &b.all) == nil {
		return nil
	}
	return json.Unmarshal(data, &b.some)
}

type climbPlan struct {
	HP      int               `json:"hp"`
	Revive  int               `json:"revive"`
	NoVials int               `json:"novials"`
	Start   []string          `json:"start"`
	Pool    []string          `json:"pool"`
	Floors  []floorPlan       `json:"floors"`
	Rows    []rowPlan         `json:"rows"`
	Foes    []string          `json:"foes"`
	Elites  *byFloor          `json:"elites"`
	Early   map[string]int    `json:"early"`
	Without map[string]string `json:"without"`
	All     floorPlan         `json:"all"`
}

var tower = func() (t struct {
	Cards  named[cardKind]       `json:"cards"`
	Shine  map[string][]int      `json:"shine"`
	Whole  map[string]deed       `json:"whole"`
	Foes   map[string]foeKind    `json:"foes"`
	Groups map[string][][]string `json:"groups"`
	Climbs map[string]climbPlan  `json:"climbs"`
	Nights []struct {
		HP      int `json:"hp"`
		Hit     int `json:"hit"`
		Pay     int `json:"pay"`
		Shade   int `json:"shade"`
		Guard   int `json:"guard"`
		Deepens int `json:"deepens"`
	} `json:"nights"`
	Twists []string          `json:"twists"`
	Tiers  [][]int           `json:"tiers"`
	Keeps  []string          `json:"keeps"`
	Vials  named[[]deed]     `json:"vials"`
	Events named[[][]deed]   `json:"events"`
	Coins  map[string][2]int `json:"coins"`
	Prices struct {
		Card []int `json:"card"`
		Keep int   `json:"keep"`
		Vial int   `json:"vial"`
		Cut  int   `json:"cut"`
	} `json:"prices"`
	Deepens int `json:"deepens"`
}) {
	if err := json.Unmarshal(towerFile, &t); err != nil {
		panic(err)
	}
	return t
}()

/* Chance: one stream for each purpose, so that how a fight went changes no offer. */

type chance uint32

func mix(seed uint32, parts ...int) chance {
	h := seed
	for _, part := range parts {
		h = (h ^ uint32(part)) * 0x9e3779b1
		h = (h ^ h>>15) * 0x85ebca6b
		h ^= h >> 13
	}
	return chance(h)
}

func (c *chance) roll(below int) int {
	*c += 0x6d2b79f5
	t := uint32(*c)
	t = (t ^ t>>15) * (t | 1)
	t ^= t + (t^t>>7)*(t|61)
	return int((t ^ t>>14) % uint32(below))
}

func shuffle[T any](list []T, c *chance) {
	for i := len(list) - 1; i > 0; i-- {
		j := c.roll(i + 1)
		list[i], list[j] = list[j], list[i]
	}
}

func pick[T any](list []T, c *chance) T { return list[c.roll(len(list))] }

/* A card in a deck is its name, with a + once polished. */

type cardFace struct {
	name  string
	c     string
	light int
	once  bool
	cost  int
	do    []deed
}

func face(card string) cardFace {
	name, polished := strings.CutSuffix(card, "+")
	base := tower.Cards.of[name]
	is := cardFace{name: name, c: base.C, light: max(1, base.Cost), once: base.Once == 1, cost: base.Cost, do: base.Do}
	if polished {
		if base.Up.Cost != nil {
			is.cost = *base.Up.Cost
		}
		if base.Up.Do != nil {
			is.do = base.Up.Do
		}
	}
	return is
}

func aimed(card string) bool {
	seen := map[string]bool{}
	for _, d := range face(card).do {
		switch d.op {
		case "hit":
			if d.word[2] == "one" {
				return true
			}
		case "hitwounds", "hitlights":
			return true
		case "wound", "dim":
			if !seen[d.op] && d.word[1] == "one" {
				return true
			}
			seen[d.op] = true
		}
	}
	return false
}

type light struct{ c string }

type foe struct {
	kind                                             string
	hp, most, guard, wound, dim, might, thorns, step int
	half                                             bool
	move                                             string
}

type fight struct {
	s                                               chance
	elite                                           bool
	turn, shone, mixed, due, oil, guard, might, dim int
	sun, eye, halo, nextCards, nextOil, size        int
	theirs                                          bool
	draw, hand, spent                               []string
	lights                                          []light
	foes                                            []*foe
}

type ware struct {
	name string
	cost int
}

type shop struct {
	cards, keeps, vials []ware
	cut                 int
}

type climb struct {
	seed                       uint32
	kind                       string
	night                      int
	twist                      string
	path                       []int
	floor                      int
	at                         string
	hp, most, coins            int
	deck, keeps, vials         []string
	offer, given               []string
	shop                       *shop
	event, choose              string
	last                       []string
	embers, risen              int
	fight                      *fight
	turns, shines, best, moves int
	won                        bool
}

func (r *climb) plan() climbPlan        { return tower.Climbs[r.kind] }
func (r *climb) keepsake(k string) bool { return slices.Contains(r.keeps, k) }

// newClimb begins a climb. free lets the twist be chosen, of three.
func newClimb(seed uint32, kind string, night int, twist string, free bool) *climb {
	plan, c := tower.Climbs[kind], mix(seed, 1)
	r := &climb{seed: seed, kind: kind, night: night, hp: plan.HP, most: plan.HP, deck: slices.Clone(plan.Start)}
	if free {
		three := slices.Clone(tower.Twists)
		shuffle(three, &c)
		r.offer, r.at = three[:3], "twist"
		return r
	}
	r.turnTo(twist, &c)
	r.climbOn()
	return r
}

func (r *climb) turnTo(twist string, c *chance) {
	r.twist = twist
	switch twist {
	case "thin":
		r.hp, r.most = 42, 42
	case "small":
		r.keeps = append(r.keeps, "smalllantern")
	case "great":
		r.keeps = append(r.keeps, "greatlantern")
	case "gift":
		r.keeps = append(r.keeps, r.keepOffer(c)[0])
	case "mixed":
		r.hp, r.most = 46, 46
		r.deck = append(slices.Clone(r.deck[:3]), r.deck[4:7]...)
		colors := []string{"r", "s", "a", []string{"r", "s", "a"}[c.roll(3)]}
		for _, color := range colors {
			r.deck = append(r.deck, pick(cardsWhere(func(k cardKind) bool { return k.Tier > 0 && k.C == color }), c))
		}
	}
}

func cardsWhere(is func(cardKind) bool) []string {
	names := []string{}
	for _, name := range tower.Cards.names {
		if is(tower.Cards.of[name]) {
			names = append(names, name)
		}
	}
	return names
}

func (r *climb) floors() int {
	if rows := r.plan().Rows; rows != nil {
		return len(rows)
	}
	return len(r.plan().Floors)
}

func (r *climb) lanternSize() int {
	switch {
	case r.keepsake("smalllantern"):
		return 3
	case r.keepsake("greatlantern"):
		return 5
	}
	return 4
}

type place struct {
	kind string
	to   []int
}

// towerMap is the climb's map: each floor's places and which of the next each leads to.
func (r *climb) towerMap() [][]place {
	c, rows := mix(r.seed, 2), r.plan().Rows
	made := make([][]place, len(rows))
	for i, row := range rows {
		kinds := row[0]
		if len(row) > 1 {
			kinds = pick(row, &c)
		}
		kinds = slices.Clone(kinds)
		shuffle(kinds, &c)
		for _, kind := range kinds {
			made[i] = append(made[i], place{kind: kind})
		}
	}
	for i := range len(made) - 1 {
		row := made[i]
		if len(made[i+1]) == 1 {
			for lane := range row {
				row[lane].to = []int{0}
			}
			continue
		}
		for lane := range row {
			row[lane].to = []int{lane}
		}
		for lane := range 2 {
			switch c.roll(5) {
			case 1, 2:
				row[lane].to = append(row[lane].to, lane+1)
			case 3, 4:
				row[lane+1].to = append([]int{lane}, row[lane+1].to...)
			}
		}
	}
	return made
}

func (r *climb) ways() []int {
	if r.at != "map" {
		return nil
	}
	at := r.towerMap()
	if len(r.path) == 0 {
		all := []int{}
		for lane := range at[0] {
			all = append(all, lane)
		}
		return all
	}
	return at[len(r.path)-1][r.path[len(r.path)-1]].to
}

func (r *climb) floorNow() floorPlan {
	plan := r.plan()
	if plan.Rows == nil {
		return plan.Floors[r.floor-1]
	}
	floor := plan.All
	floor.At = r.towerMap()[r.floor-1][r.path[len(r.path)-1]].kind
	floor.Without = plan.Without[strconv.Itoa(r.floor)]
	return floor
}

func (r *climb) climbOn() {
	r.offer, r.given, r.shop, r.event, r.choose = nil, nil, nil, "", ""
	switch {
	case r.floor == r.floors():
		r.at, r.won = "over", true
	case r.plan().Rows != nil:
		r.at = "map"
	default:
		r.arrive()
	}
}

func (r *climb) arrive() {
	r.floor++
	floor, c := r.floorNow(), mix(r.seed, 6, r.floor)
	switch floor.At {
	case "rest":
		if r.twist == "cold" {
			r.giveKeeps(&c)
		} else {
			r.at = "rest"
		}
	case "chest":
		r.giveKeeps(&c)
	case "shop":
		r.stock(&c)
		r.at = "shop"
	case "event":
		left := []string{}
		for _, name := range tower.Events.names {
			if !slices.Contains(r.last, name) {
				left = append(left, name)
			}
		}
		r.event = pick(left, &c)
		r.last = append(r.last, r.event)
		r.at = "event"
	default:
		group := floor.Group
		if floor.At == "boss" {
			bosses := tower.Groups["boss"]
			group = bosses[int(uint32(mix(r.seed, 8))%uint32(len(bosses)))]
		}
		if group == nil {
			from := floor.At
			if from == "fight" {
				from = r.plan().Foes[r.floor-1]
			} else if elites := r.plan().Elites; elites != nil {
				if elites.some == nil {
					from = elites.all
				} else if name, ok := elites.some[strconv.Itoa(r.floor)]; ok {
					from = name
				}
			}
			left := [][]string{}
			for _, each := range tower.Groups[from] {
				if !slices.Contains(r.last, strings.Join(each, "+")) {
					left = append(left, each)
				}
			}
			if len(left) == 0 {
				left = tower.Groups[from]
			}
			group = pick(left, &c)
			r.last = append(r.last, strings.Join(group, "+"))
		}
		r.begin(group, floor.At == "elite")
	}
}

func (r *climb) keepOffer(c *chance) []string {
	sized := r.keepsake("smalllantern") || r.keepsake("greatlantern")
	left := []string{}
	for _, keep := range tower.Keeps {
		if !r.keepsake(keep) && !(sized && (keep == "smalllantern" || keep == "greatlantern")) {
			left = append(left, keep)
		}
	}
	shuffle(left, c)
	return left[:min(3, len(left))]
}

func (r *climb) giveKeeps(c *chance) {
	r.given = r.keepOffer(c)
	r.toReward()
}

func offerOf(c *chance, common, rare, count int) []string {
	offer := []string{}
	for len(offer) < count {
		at, tier := c.roll(100), 3
		if at < common {
			tier = 1
		} else if at < common+rare {
			tier = 2
		}
		if name := pick(cardsWhere(func(k cardKind) bool { return k.Tier == tier }), c); !slices.Contains(offer, name) {
			offer = append(offer, name)
		}
	}
	return offer
}

func (r *climb) cardOffer(c *chance, elite bool) []string {
	if floor := r.floorNow(); floor.Offer != nil {
		return slices.Clone(*floor.Offer)
	}
	if r.plan().Pool != nil {
		return r.poolOf(c, 3)
	}
	odds := tower.Tiers[0]
	if elite {
		odds = tower.Tiers[1]
	}
	return offerOf(c, odds[0], odds[1], 3)
}

func (r *climb) poolOf(c *chance, count int) []string {
	left := []string{}
	for _, name := range r.plan().Pool {
		if !slices.Contains(r.deck, name) {
			left = append(left, name)
		}
	}
	shuffle(left, c)
	// One of each color first, so that none is learned alone.
	first, rest, had := []string{}, []string{}, ""
	for _, name := range left {
		if color := tower.Cards.of[name].C; strings.Contains(had, color) {
			rest = append(rest, name)
		} else {
			first, had = append(first, name), had+color
		}
	}
	left = append(first, rest...)
	return left[:min(count, len(left))]
}

func (r *climb) stock(c *chance) {
	r.shop = &shop{cut: tower.Prices.Cut}
	offer := []string{}
	if r.plan().Pool != nil {
		offer = r.poolOf(c, 4)
	} else {
		offer = offerOf(c, 45, 40, 4)
	}
	for _, name := range offer {
		r.shop.cards = append(r.shop.cards, ware{name, tower.Prices.Card[tower.Cards.of[name].Tier]})
	}
	keeps := r.keepOffer(c)
	for _, name := range keeps[:min(2, len(keeps))] {
		r.shop.keeps = append(r.shop.keeps, ware{name, tower.Prices.Keep})
	}
	if r.plan().NoVials == 0 {
		for range 2 {
			r.shop.vials = append(r.shop.vials, ware{pick(tower.Vials.names, c), tower.Prices.Vial})
		}
	} else {
		// The first shop anyone sees has cards alone, and one of them can be paid.
		r.shop.keeps, r.shop.cut = nil, 0
		r.shop.cards[0].cost = min(r.shop.cards[0].cost, max(1, r.coins))
	}
}

/* A fight. */

func (r *climb) begin(group []string, elite bool) {
	floor, night, c := r.floorNow(), tower.Nights[r.night], mix(r.seed, 3, r.floor)
	f := &fight{s: mix(r.seed, 4, r.floor), elite: elite, due: -1, size: r.lanternSize()}
	if floor.Lantern != nil && *floor.Lantern == 0 {
		f.size = 0
	}
	r.fight = f
	for _, kind := range group {
		is := tower.Foes[kind]
		ease, might := night.HP, night.Hit
		if floor.Ease != nil {
			ease = *floor.Ease
		}
		if floor.Might != nil {
			might = *floor.Might
		}
		hp := (is.HP[0] + c.roll(is.HP[1]-is.HP[0]+1)) * ease / 100
		if elite {
			if early, ok := r.plan().Early[strconv.Itoa(r.floor)]; ok {
				hp = hp * early / 100
			}
		}
		if r.twist == "shaded" {
			hp = hp * 90 / 100
		}
		if r.twist == "bright" {
			might += 2
		}
		one := &foe{kind: kind, hp: hp, most: hp, guard: night.Guard, might: might, thorns: is.Thorns}
		if floor.Order == nil && floor.Set == 0 {
			one.step = firstStep(is, &c)
		}
		f.foes = append(f.foes, one)
	}
	if floor.Order != nil {
		f.draw = slices.Clone(floor.Order)
		slices.Reverse(f.draw)
	} else {
		for _, card := range r.deck {
			if card != floor.Without {
				f.draw = append(f.draw, card)
			}
		}
		shuffle(f.draw, &f.s)
	}
	if r.keepsake("whetstone") {
		f.might = 1
	}
	r.at = "fight"
	if r.keepsake("whitewax") {
		f.lights = append(f.lights, light{"p"})
	}
	if r.keepsake("greatlantern") {
		f.lights = append(f.lights, light{"p"}, light{"p"})
	}
	for ; r.embers > 0; r.embers-- {
		if len(f.lights) < f.size-1 {
			f.lights = append(f.lights, light{"p"})
		}
	}
	if (r.twist == "shaded" || (night.Shade > 0 && r.floor >= night.Shade)) && len(f.lights) < f.size-1 {
		f.lights = append(f.lights, light{"k"})
	}
	r.startTurn()
	if r.keepsake("bluecloak") {
		f.guard += 8
	}
}

func (one *foe) aim() {
	of := tower.Foes[one.kind]
	plan := of.Plan
	if one.half {
		plan = of.Half.Plan
	} else if one.step >= len(plan) && of.After != nil {
		plan = of.After
	}
	one.move = plan[one.step%len(plan)]
}

func firstStep(is foeKind, c *chance) int {
	all := []int{}
	for i := range is.Plan {
		if i > 0 {
			if before := is.Moves[is.Plan[i-1]]; len(before) > 0 && before[0].op == "charge" {
				continue
			}
		}
		all = append(all, i)
	}
	return pick(all, c)
}

func dimmed(n, dim int) int {
	if dim > 0 {
		return n * 3 / 4
	}
	return n
}

func (r *climb) startTurn() {
	f, first := r.fight, 0
	f.turn++
	r.turns++
	f.shone, f.guard = 0, 0
	if f.turn == 1 && r.keepsake("longwick") {
		first = 1
	}
	f.oil = 3 + first + f.nextOil
	more := f.nextCards
	f.nextCards, f.nextOil = 0, 0
	deepens := tower.Deepens
	if own := tower.Nights[r.night].Deepens; own > 0 {
		deepens = own
	}
	for _, one := range f.standing() {
		if f.turn > deepens {
			one.might += 2
		}
		one.aim()
	}
	hand := r.floorNow().Hand
	if hand == 0 {
		hand = 5
	}
	f.mixed = 0
	f.take(hand + f.eye + more + first)
	f.mixed = 0
}

func (f *fight) take(count int) {
	for i := 0; i < count && len(f.hand) < 9; i++ {
		if len(f.draw) == 0 {
			if len(f.spent) == 0 || f.mixed > 0 {
				return
			}
			f.draw, f.spent = f.spent, nil
			f.mixed++
			shuffle(f.draw, &f.s)
		}
		f.hand = append(f.hand, f.draw[len(f.draw)-1])
		f.draw = f.draw[:len(f.draw)-1]
	}
}

func (f *fight) standing() []*foe {
	all := []*foe{}
	for _, one := range f.foes {
		if one.hp > 0 {
			all = append(all, one)
		}
	}
	return all
}

func (r *climb) strike(one *foe, n int, card bool) int {
	if one.hp <= 0 {
		return 0
	}
	whole := n + one.wound
	held := min(one.guard, whole)
	lost := min(one.hp, whole-held)
	one.guard -= held
	one.hp -= lost
	if one.thorns > 0 && card {
		r.hurt(one.thorns)
	}
	if half := tower.Foes[one.kind].Half; half != nil {
		if one.hp == 0 {
			for _, each := range r.fight.standing() {
				each.hp = 0
			}
		} else if !one.half && one.hp*2 <= one.most {
			one.half = true
			r.fight.due = slices.Index(r.fight.foes, one)
		}
	}
	return lost
}

// halve does what comes of the boss's half once what brought it there is over.
func (r *climb) halve() {
	f := r.fight
	if f.due < 0 {
		return
	}
	one := f.foes[f.due]
	f.due = -1
	if one.hp <= 0 {
		return
	}
	one.step = 0
	for _, d := range tower.Foes[one.kind].Half.Do {
		switch d.op {
		case "eclipse":
			f.lights = nil
		case "might":
			one.might += d.n[0]
		}
	}
	one.aim()
}

func (r *climb) hurt(n int) {
	held := min(r.fight.guard, n)
	r.fight.guard -= held
	r.hp -= min(r.hp, n-held)
}

func (r *climb) put(c string) {
	f := r.fight
	if f.size == 0 {
		return
	}
	f.lights = append(f.lights, light{c})
	if len(f.lights) >= f.size {
		r.shine()
	}
}

type joined struct {
	c string
	n int
}

func runsOf(lights []light) []joined {
	colors := []string{}
	for _, each := range lights {
		colors = append(colors, each.c)
	}
	for i := 1; i < len(colors); i++ {
		if colors[i] == "p" && colors[i-1] != "k" {
			colors[i] = colors[i-1]
		}
	}
	for i := len(colors) - 2; i >= 0; i-- {
		if colors[i] == "p" && colors[i+1] != "k" {
			colors[i] = colors[i+1]
		}
	}
	runs := []joined{}
	for _, c := range colors {
		if c == "p" {
			c = "a"
		}
		if last := len(runs) - 1; last >= 0 && runs[last].c == c {
			runs[last].n++
		} else {
			runs = append(runs, joined{c, 1})
		}
	}
	return runs
}

func (r *climb) longOf(run joined) int {
	long := run.n
	if run.n > 1 && r.keepsake(map[string]string{"r": "ruby", "s": "sapphire", "a": "amber"}[run.c]) {
		long++
	}
	if run.n == 3 && r.keepsake("smalllantern") {
		long++
	}
	return min(5, long)
}

func (r *climb) gives(run joined) int {
	if run.c == "k" {
		return 0
	}
	much := tower.Shine[run.c][r.longOf(run)]
	if r.twist == "bright" && run.c != "a" {
		much = much * 3 / 2
	}
	if run.c == "r" {
		much = dimmed(much+r.fight.might, r.fight.dim)
	}
	return much
}

func (r *climb) shine() {
	f := r.fight
	runs := runsOf(f.lights)
	f.lights = nil
	f.shone++
	r.shines++
	sum := 0
	all := func(n int) {
		for _, one := range f.standing() {
			sum += r.strike(one, n, false)
		}
	}
	for _, run := range runs {
		if run.c == "k" {
			continue
		}
		much, long := r.gives(run), r.longOf(run)
		switch run.c {
		case "r":
			all(much)
			if r.keepsake("needle") {
				for _, one := range f.standing() {
					one.wound += 2
				}
			}
			if long >= 4 {
				for _, one := range f.standing() {
					one.dim += tower.Whole["r"].n[0]
				}
			}
		case "s":
			f.guard += much
			sum += much
			if long >= 4 {
				all(tower.Whole["s"].n[0])
			}
		case "a":
			oil := 0
			if long > 1 {
				oil = 1
			}
			if long >= 4 {
				oil += tower.Whole["a"].n[0]
			}
			if f.theirs { // it waits for the next turn of one's own
				f.nextCards += much
				f.nextOil += oil
			} else {
				f.take(much)
				f.oil += oil
			}
		}
	}
	if f.sun > 0 {
		all(f.sun)
	}
	if f.halo > 0 {
		f.guard += f.halo
		sum += f.halo
	}
	if f.shone == 1 && r.keepsake("bell") {
		f.guard += 4
		sum += 4
	}
	r.best = max(r.best, sum)
	for _, one := range f.standing() {
		one.might += tower.Foes[one.kind].Rage
	}
}

func (r *climb) play(index, target int) {
	f := r.fight
	card := f.hand[index]
	is := face(card)
	f.hand = slices.Delete(slices.Clone(f.hand), index, index+1)
	f.oil -= is.cost
	adds := r.perform(is.do, target, true)
	if !is.once && !slices.ContainsFunc(is.do, func(d deed) bool { return d.op == "power" }) {
		f.spent = append(f.spent, card)
	}
	own := []deed{}
	for range is.light {
		own = append(own, deed{op: "add", word: [3]string{is.c}})
	}
	r.kindle(append(own, adds...))
	r.halve()
}

func (f *fight) count(c string) int {
	n := 0
	for _, each := range f.lights {
		if each.c == c {
			n++
		}
	}
	return n
}

func (r *climb) perform(does []deed, target int, card bool) (adds []deed) {
	f := r.fight
	var at *foe
	if target >= 0 && target < len(f.foes) {
		at = f.foes[target]
	}
	those := func(who string) []*foe {
		if who == "one" {
			return []*foe{at}
		}
		return f.standing()
	}
	hit := func(one *foe, n int) {
		if card {
			n = dimmed(n+f.might, f.dim)
		}
		r.strike(one, n, card)
	}
	for _, d := range does {
		n := d.n[0]
		switch d.op {
		case "hit":
			for range d.n[1] {
				for _, one := range those(d.word[2]) {
					hit(one, n)
				}
			}
		case "again":
			if f.shone > 0 {
				hit(at, n)
			}
		case "hitwounds":
			hit(at, n+d.n[1]*at.wound)
		case "hitlights":
			hit(at, n+d.n[1]*f.count(d.word[2]))
		case "snuff":
			if len(f.lights) > 0 {
				f.lights = f.lights[:len(f.lights)-1]
			}
		case "white":
			if len(f.lights) > 0 {
				f.lights[len(f.lights)-1].c = "p"
			}
		case "cleanse":
			for i := range f.lights {
				if f.lights[i].c == "k" {
					f.lights[i].c = "s"
				}
			}
		case "now":
			if len(f.lights) > 0 {
				r.shine()
			}
		case "guard":
			f.guard += n
		case "guardlights":
			f.guard += n + d.n[1]*f.count(d.word[2])
		case "draw":
			f.take(n)
		case "oil":
			f.oil += n
		case "might":
			f.might += n
		case "heal":
			r.heal(n)
		case "wound":
			for _, one := range those(d.word[1]) {
				if one.hp > 0 {
					one.wound += n
				}
			}
		case "dim":
			for _, one := range those(d.word[1]) {
				if one.hp > 0 {
					one.dim += n
				}
			}
		case "power":
			switch d.word[0] {
			case "might":
				f.might += d.n[1]
			case "sun":
				f.sun += d.n[1]
			case "halo":
				f.halo += d.n[1]
			case "eye":
				f.eye += d.n[1]
			}
		default:
			adds = append(adds, d)
		}
	}
	return adds
}

func (r *climb) kindle(adds []deed) {
	f := r.fight
	for _, d := range adds {
		if len(f.standing()) == 0 || r.hp == 0 {
			return
		}
		switch d.op {
		case "add":
			r.put(d.word[0])
		case "copy":
			c := "p"
			if len(f.lights) > 1 {
				c = f.lights[len(f.lights)-2].c
			}
			r.put(c)
		case "fill":
			for len(f.lights) > 0 {
				r.put("a")
			}
		}
	}
}

func (r *climb) heal(n int) { r.hp += min(n, r.most-r.hp) }

func (r *climb) foesAct() {
	f := r.fight
	for _, one := range slices.Clone(f.foes) {
		if one.hp <= 0 {
			continue
		}
		one.guard = 0
		for _, d := range tower.Foes[one.kind].Moves[one.move] {
			if one.hp <= 0 || r.hp <= 0 {
				break
			}
			n := d.n[0]
			switch d.op {
			case "hit":
				for i := 0; i < d.n[1] && r.hp > 0; i++ {
					r.hurt(dimmed(n+one.might, one.dim))
				}
			case "guard":
				one.guard += n
			case "call":
				kind := d.word[0]
				hp := tower.Foes[kind].HP[0]
				young := &foe{kind: kind, hp: hp, most: hp, might: one.might}
				free := slices.IndexFunc(f.foes, func(each *foe) bool { return each.hp <= 0 && each.kind == kind })
				if free >= 0 {
					f.foes[free] = young
				} else if len(f.foes) < 3 {
					f.foes = append(f.foes, young)
				} else {
					continue
				}
				young.aim()
			case "might":
				one.might += n
			case "thorns":
				one.thorns += n
			case "dim":
				f.dim += n
			case "shade":
				for i := 0; i < n && len(f.standing()) > 0; i++ {
					r.put("k")
				}
			}
		}
		one.step++
		if one.dim > 0 {
			one.dim--
		}
		one.wound = one.wound * 2 / 3
	}
}

// settle ends the fight where it is over, and answers whether it is.
func (r *climb) settle() bool {
	if r.hp <= 0 {
		again := r.plan().Revive // 1: always, 2: once
		if again == 0 || (again == 2 && r.risen > 0) {
			r.at = "over"
			return true
		}
		r.risen++
		r.hp = r.most / 2
	}
	if len(r.fight.standing()) > 0 {
		return false
	}
	if r.keepsake("bread") {
		r.heal(5)
	}
	if r.twist == "thin" {
		r.heal(8)
	}
	c, elite := mix(r.seed, 5, r.floor), r.fight.elite
	r.fight = nil
	mapped, top := r.plan().Rows != nil, r.floor == r.floors()
	if mapped && !top {
		coins := tower.Coins["fight"]
		if elite {
			coins = tower.Coins["elite"]
		}
		r.coins += coins[0] + c.roll(coins[1]-coins[0]+1)
		if r.plan().NoVials == 0 && c.roll(100) < 35 && len(r.vials) < 2 {
			r.vials = append(r.vials, pick(tower.Vials.names, &c))
		}
	}
	r.given, r.offer = nil, nil
	if elite && mapped && !top {
		r.given = r.keepOffer(&c)
	}
	if !top {
		r.offer = r.cardOffer(&c, elite)
	}
	r.toReward()
	return true
}

func (r *climb) toReward() {
	switch {
	case len(r.given) > 0:
		r.at = "keep"
	case len(r.offer) > 0:
		r.at = "cards"
	default:
		r.climbOn()
	}
}

func (r *climb) happen(does []deed) {
	c := mix(r.seed, 7, r.floor)
	for _, d := range does {
		n := d.n[0]
		switch d.op {
		case "hp":
			r.hp += n
		case "heal":
			r.heal(n)
		case "most":
			r.most += n
			if n > 0 {
				r.hp += n
			}
			r.hp = min(r.hp, r.most)
		case "coins":
			r.coins += n
		case "vials":
			for range n {
				if vial := pick(tower.Vials.names, &c); len(r.vials) < 2 {
					r.vials = append(r.vials, vial)
				}
			}
		case "polish":
			for range n {
				left := []int{}
				for at, card := range r.deck {
					if !strings.HasSuffix(card, "+") {
						left = append(left, at)
					}
				}
				if len(left) > 0 {
					r.deck[pick(left, &c)] += "+"
				}
			}
		case "rare":
			r.offer, r.at = offerOf(&c, 0, 0, 3), "cards"
			return
		case "keep":
			r.giveKeeps(&c)
			return
		case "choose":
			r.choose, r.at = d.word[0], "choose"
			return
		}
	}
	r.climbOn()
}

const fewest = 5

func (r *climb) takes(what string, at int) bool {
	if at < 0 || at >= len(r.deck) {
		return false
	}
	switch what {
	case "polish":
		return !strings.HasSuffix(r.deck[at], "+")
	case "cut":
		return len(r.deck) > fewest
	}
	return true
}

func (r *climb) change(what string, at int) {
	switch what {
	case "polish":
		r.deck[at] += "+"
	case "cut":
		r.deck = slices.Delete(r.deck, at, at+1)
	case "copy":
		r.deck = append(r.deck, r.deck[at])
	}
}

/* Moves: a letter and up to two numbers, as rules.js tells them. */

func readMove(move string) (what byte, a, b int, ok bool) {
	if move == "" || move[0] < 'a' || move[0] > 'z' {
		return 0, 0, 0, false
	}
	what, a, b = move[0], -1, -1
	first, second, two := strings.Cut(move[1:], ".")
	number := func(text string, longest int) (int, bool) {
		n, err := strconv.Atoi(text)
		return n, err == nil && n >= 0 && len(text) <= longest && strconv.Itoa(n) == text
	}
	if move[1:] != "" {
		if a, ok = number(first, 2); !ok {
			return 0, 0, 0, false
		}
	}
	if two {
		if b, ok = number(second, 1); !ok {
			return 0, 0, 0, false
		}
	}
	return what, a, b, true
}

func (r *climb) can(move string) bool {
	what, a, b, ok := readMove(move)
	if !ok {
		return false
	}
	bare, single := a < 0, a >= 0 && b < 0
	if what == 'x' {
		return bare && r.at != "over"
	}
	switch r.at {
	case "fight":
		f := r.fight
		aims := false
		switch what {
		case 'e':
			return bare
		case 'p':
			if bare || a >= len(f.hand) || face(f.hand[a]).cost > f.oil {
				return false
			}
			aims = aimed(f.hand[a])
		case 'q':
			if bare || a >= len(r.vials) {
				return false
			}
			aims = tower.Vials.of[r.vials[a]][0].word[2] == "one"
		default:
			return false
		}
		if aims {
			return b >= 0 && b < len(f.foes) && f.foes[b].hp > 0
		}
		return single
	case "twist":
		return what == 'z' && single && a < len(r.offer)
	case "map":
		return what == 'g' && single && slices.Contains(r.ways(), a)
	case "cards":
		return what == 'c' && (bare || (single && a < len(r.offer)))
	case "keep":
		return what == 'k' && single && a < len(r.given)
	case "rest":
		return ((what == 'r' || what == 's') && bare) || (what == 'u' && single && r.takes("polish", a))
	case "shop":
		if what == 'n' {
			return bare
		}
		if !single {
			return false
		}
		if what == 't' {
			return r.shop.cut > 0 && r.shop.cut <= r.coins && r.takes("cut", a)
		}
		wares := map[byte][]ware{'b': r.shop.cards, 'w': r.shop.keeps, 'v': r.shop.vials}[what]
		return a < len(wares) && wares[a].cost > 0 && wares[a].cost <= r.coins && (what != 'v' || len(r.vials) < 2)
	case "event":
		choices := tower.Events.of[r.event]
		if what != 'o' || !single || a >= len(choices) {
			return false
		}
		for _, d := range choices[a] {
			if d.op == "hp" && r.hp+d.n[0] <= 0 {
				return false
			}
		}
		return true
	case "choose":
		return what == 'h' && single && r.takes(r.choose, a)
	}
	return false
}

func (r *climb) buy(wares []ware, at int) string {
	r.coins -= wares[at].cost
	wares[at].cost = 0
	return wares[at].name
}

// act makes one move, and answers whether it could be made.
func (r *climb) act(move string) bool {
	if !r.can(move) {
		return false
	}
	what, a, b, _ := readMove(move)
	r.moves++
	switch what {
	case 'x':
		r.at, r.fight = "over", nil
	case 'p':
		r.play(a, b)
		r.settle()
	case 'q':
		vial := r.vials[a]
		r.vials = slices.Delete(slices.Clone(r.vials), a, a+1)
		r.kindle(r.perform(tower.Vials.of[vial], b, false))
		r.halve()
		r.settle()
	case 'e':
		f := r.fight
		f.spent, f.hand = append(f.spent, f.hand...), nil
		if f.dim > 0 {
			f.dim--
		}
		f.theirs = true
		r.foesAct()
		f.theirs = false
		r.halve()
		if !r.settle() {
			r.startTurn()
		}
	case 'g':
		r.path = append(r.path, a)
		r.arrive()
	case 'k':
		r.keeps = append(r.keeps, r.given[a])
		r.given = nil
		r.toReward()
	case 'c':
		if a >= 0 {
			r.deck = append(r.deck, r.offer[a])
		}
		r.climbOn()
	case 'r':
		r.heal(r.most * 3 / 10)
		r.climbOn()
	case 's':
		r.heal(r.most / 10)
		r.embers = 2
		r.climbOn()
	case 'z':
		c, twist := mix(r.seed, 9), r.offer[a]
		r.offer = nil
		r.turnTo(twist, &c)
		r.climbOn()
	case 'u':
		r.change("polish", a)
		r.climbOn()
	case 'b':
		r.deck = append(r.deck, r.buy(r.shop.cards, a))
	case 'w':
		r.keeps = append(r.keeps, r.buy(r.shop.keeps, a))
	case 'v':
		r.vials = append(r.vials, r.buy(r.shop.vials, a))
	case 't':
		r.coins -= r.shop.cut
		r.shop.cut = 0
		r.change("cut", a)
	case 'n':
		r.climbOn()
	case 'o':
		r.happen(tower.Events.of[r.event][a])
	case 'h':
		r.change(r.choose, a)
		r.climbOn()
	}
	return true
}

func (r *climb) climbed() int {
	if r.won {
		return r.floor
	}
	return max(0, r.floor-1)
}

func (r *climb) score() int {
	base := r.climbed()*100 + min(r.best, 150)*2
	if r.won {
		base += 500 + r.hp*10 + max(0, 60-r.turns)*10
	}
	return base * tower.Nights[r.night].Pay / 100
}
