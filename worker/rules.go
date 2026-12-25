package main

// The rules, apart from the screen and the server. ui/rules/rules.js plays by
// the same ones, and tests/climbs.json holds the two to each other: change
// both or neither. What cards, keepsakes, foes and meetings do is data, read
// in rules_tower.go. Here a climb is played again from its seed and its moves,
// to know that they could be made.

import (
	"slices"
	"strconv"
	"strings"
)

// rulesVersion goes up with every change of the rules or of a number in
// tower.json: a climb begun by others can't be played on.
const rulesVersion = 2

const (
	handful = 9   // cards in a hand
	crowd   = 5   // foes in a fight
	fewest  = 5   // cards in a deck that can still be cut, or grow no more
	swarm   = 99  // moths
	chain   = 300 // triggers in one move
)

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
	if below <= 0 {
		return 0
	}
	return int((t ^ t>>14) % uint32(below))
}

func shuffle[T any](list []T, c *chance) {
	for i := len(list) - 1; i > 0; i-- {
		j := c.roll(i + 1)
		list[i], list[j] = list[j], list[i]
	}
}

func pick[T any](list []T, c *chance) (one T) {
	at := c.roll(len(list))
	if len(list) == 0 {
		return one
	}
	return list[at]
}

// part is so many parts of n; never below nothing.
func part(n, much, of int) int {
	if n <= 0 {
		return 0
	}
	return floorDiv(n*much, of)
}

func floorDiv(n, by int) int {
	whole := n / by
	if n%by < 0 {
		whole--
	}
	return whole
}

func without[T any](list []T, at int) []T { return slices.Delete(list, at, at+1) }

// filtered is a new list of those that are kept.
func filtered[T any](list []T, keep func(T) bool) []T {
	left := make([]T, 0, len(list))
	for _, each := range list {
		if keep(each) {
			left = append(left, each)
		}
	}
	return left
}

/* What a climb is. */

type light struct{ c string }

type foe struct {
	kind                                                              string
	is                                                                *foeKind // what it is, on this night
	hp, most, guard, wound, dim, smoulder, might, thorns, step, phase int
	asleep, took, counted, loot, same                                 int
	prev, move                                                        string
}

type freeing struct {
	n int
	c string
}

type toll struct {
	in, target int
	do         []*deed
}

type lasting struct {
	*trigger
	n, turn int
}

// aim is what steps are done with: whom "one" means, the oil spent, whether
// might, dim and firm count, and what strikes. Flames they light wait in adds
// till the rest is done.
type aim struct {
	target, x int
	strong    bool
	by        string
	adds      []add
	later     *[]*deed // where what asks waits till the hand is there
}

type add struct {
	op, c string
	n     int
}

type job struct {
	card   string
	steps  []*deed
	on     aim
	lights int
}

type choice struct {
	op, from, to string
	n            int
}

type fight struct {
	s                                                  chance
	kind                                               string
	second, turn, shone, blazes, mixed                 int
	due                                                []int
	theirs, ending                                     bool
	oil, guard, might, surge, firm, thorns, dim, frail int
	sun, eye, halo, lamp, moths, glass                 int
	stay                                               bool
	twice, hurts, fired, played, red, blue, gold, fell int
	nextCards, nextOil, size                           int
	free                                               []freeing
	nexts                                              [][]*deed
	always                                             []*lasting
	tolls                                              []*toll
	did                                                map[string]int
	within                                             []string
	job                                                *job
	ask                                                *choice
	draw, hand, spent, burnt                           []string
	lights                                             []light
	foes                                               []*foe
}

type ware struct {
	name string
	cost int
}

type shop struct {
	cards, keeps, vials []ware
	cut                 int
}

// setting is what a climb begins with.
type setting struct {
	climb, hero string
	night       int
	twists      []string
	free        bool // a twist is chosen, of three
}

type climb struct {
	done                       bool // left where the floor was already won
	seed                       uint32
	kind, hero                 string
	night                      int
	twists                     []string
	path                       []int
	floor                      int
	at                         string
	hp, most, coins            int
	deck, keeps, vials         []string
	offer, shown, given        []string
	todo                       []*deed
	back                       string
	shop                       *shop
	event, choose              string
	last                       []string
	embers, risen, cuts, luck  int
	sparks                     []int
	tally                      map[string]int
	fight                      *fight
	turns, shines, best, moves int
	won                        bool
	within                     []string // what sets off keepsakes on the way now

	plan  *climbPlan
	is    *heroKind
	dark  *nightKind
	sums  map[string]int // of what keepsakes and twists change for good; nil when they changed
	drawn [][]place
	again int // how many times round the drawn map goes
}

type place struct {
	kind string
	to   []int
}

/* Cards. A card in a deck is its name, with a + once polished. */

func nameOf(card string) string { return strings.TrimSuffix(card, "+") }

var noFace = &cardFace{}

func face(card string) *cardFace {
	if is := tower.faces[card]; is != nil {
		return is
	}
	return noFace
}

func canPolish(card string) bool { return face(card).polishes }

/* What a climb is made of. */

// actOf answers which act a floor lies in, and how many floors came before that act.
func (r *climb) actOf(floor int) (act, before int) {
	before = r.roundOf(floor) * r.around()
	for _, each := range r.plan.acts {
		if floor <= before+each[1] {
			return each[0], before
		}
		before += each[1]
	}
	return 1, 0
}

// around is how many floors come round again and again where the tower has no
// top: the parts below the last. 0 where it has one.
func (r *climb) around() int {
	sum := 0
	if r.plan.acts != nil && r.more("endless") > 0 {
		for _, each := range r.plan.acts[:len(r.plan.acts)-1] {
			sum += each[1]
		}
	}
	return sum
}

// roundOf is how many times all of them were climbed before this floor.
func (r *climb) roundOf(floor int) int {
	if n := r.around(); n > 0 {
		return (max(1, floor) - 1) / n
	}
	return 0
}

// floors is how high it goes: the last act opens only to one who brings all three embers.
func (r *climb) floors() int {
	if r.around() > 0 {
		return 1 << 30
	}
	all := max(len(r.plan.rows), len(r.plan.floors))
	if r.plan.sparks && len(r.sparks) < 3 {
		return all - r.plan.acts[len(r.plan.acts)-1][1]
	}
	return all
}

// more is what keepsakes and twists change for good, added up.
func (r *climb) more(what string) int {
	if r.sums == nil {
		r.sums = map[string]int{}
		for _, name := range r.keeps {
			for key, n := range tower.keep(name).more {
				r.sums[key] += n
			}
		}
		for _, name := range r.twists {
			for key, n := range tower.twist(name).more {
				r.sums[key] += n
			}
		}
	}
	return r.sums[what]
}

// newClimb begins a climb. What it begins with must be there in the tower.
func newClimb(seed uint32, with setting) *climb {
	r := &climb{seed: seed, kind: with.climb, hero: with.hero, night: with.night, tally: map[string]int{}}
	r.find()
	r.hp = r.plan.hp
	if r.hp == 0 {
		r.hp = r.is.hp
	}
	r.most, r.coins = r.hp, r.plan.coins
	if r.plan.start != nil {
		r.deck = slices.Clone(r.plan.start)
	} else {
		r.deck = slices.Clone(r.is.start)
		if r.is.keep != "" {
			r.keeps = append(r.keeps, r.is.keep)
		}
	}
	if with.free {
		c, three := mix(seed, 1), filtered(tower.twists.names, func(name string) bool { return !tower.twist(name).own && fitsClimb(r.kind, name) })
		shuffle(three, &c)
		r.offer, r.at = three[:min(3, len(three))], "twist"
		return r
	}
	// One of the cards of the climb before comes along into the next.
	if last := tower.climbs.of[r.plan.bring]; last != nil {
		names := last.pool
		if names == nil {
			names = last.cards
		}
		r.offer = slices.Clone(names)
		for _, name := range names {
			r.offer = append(r.offer, name+"+")
		}
	}
	for _, twist := range with.twists {
		r.turnTo(twist)
	}
	// A deck of another kind is laid out before anything is added to it.
	slices.SortStableFunc(r.todo, func(a, b *deed) int { return layOut(a) - layOut(b) })
	r.onward()
	return r
}

// fitsClimb tells whether a twist changes anything there: the short tower has one boss alone, and its top.
func fitsClimb(kind, twist string) bool {
	is := tower.twist(twist)
	return kind == "tower" || is.more["two"] == 0 && is.more["endless"] == 0
}

func layOut(step *deed) int {
	switch step.op {
	case "heap":
		return 0
	case "draft":
		return 1
	}
	return 2
}

// find looks up what the climb's words stand for.
func (r *climb) find() {
	r.plan, r.is, r.dark = tower.climbs.of[r.kind], tower.heroes.of[r.hero], &tower.nights[r.night]
}

// turnTo is what a twist changes from the start.
func (r *climb) turnTo(twist string) {
	r.twists, r.sums = append(r.twists, twist), nil
	r.todo = append(r.todo, tower.twist(twist).start...)
}

/* The map. */

// tree is the tower's map: for each floor what its places are, and which of the next floor's each leads to.
func (r *climb) tree() [][]place {
	n := r.around()
	if n == 0 {
		if r.drawn == nil {
			r.drawn = r.treeFor(r.plan.rows, 0)
		}
		return r.drawn
	}
	for r.again <= len(r.path)/n {
		if r.again > 0 {
			r.drawn[len(r.drawn)-1][0].to = []int{0, 1, 2, 3}
		}
		r.drawn = append(r.drawn, r.treeFor(r.plan.rows[:n], r.again)...)
		r.drawn[len(r.drawn)-1][0].to = []int{0, 1, 2, 3}
		r.again++
	}
	return r.drawn
}

func (r *climb) treeFor(rows [][][]string, round int) [][]place {
	c := mix(r.seed, 2)
	if round > 0 {
		c = mix(r.seed, 2, round)
	}
	all := make([][]place, 0, len(rows))
	for _, row := range rows {
		kinds := row[0]
		if len(row) > 1 {
			kinds = pick(row, &c)
		} else if r.plan.chosen[len(all)] {
			c.roll(1)
		}
		kinds = slices.Clone(kinds)
		shuffle(kinds, &c)
		places := make([]place, len(kinds))
		for i, kind := range kinds {
			places[i].kind = kind
		}
		all = append(all, places)
	}
	for floor, row := range all[:len(all)-1] {
		next := all[floor+1]
		if len(next) == 1 {
			for lane := range row {
				row[lane].to = []int{0}
			}
			continue
		}
		if len(row) == 1 {
			for lane := range next {
				row[0].to = append(row[0].to, lane)
			}
			continue
		}
		for lane := range row {
			row[lane].to = append(make([]int, 0, 3), lane)
		}
		for lane := range len(row) - 1 {
			way := c.roll(5-r.plan.across) + r.plan.across // one way across between two lanes, so that no two cross
			if way == 1 || way == 2 {
				row[lane].to = append(row[lane].to, lane+1)
			}
			if way == 3 || way == 4 {
				row[lane+1].to = slices.Insert(row[lane+1].to, 0, lane)
			}
		}
	}
	// Some places of a fight are a strong foe's, from the sixth floor of each part.
	if strong := r.more("strong"); strong > 0 {
		other := mix(r.seed, 13, round)
		for floor, row := range all {
			for lane := range row {
				if row[lane].kind == "fight" && floor%16 >= 5 && other.roll(100) < strong {
					row[lane].kind = "elite"
				}
			}
		}
	}
	return all
}

// canGo answers whether a lane can be gone to from here.
func (r *climb) canGo(lane int) bool {
	all := r.tree()
	if r.more("wings") > 0 && len(r.path) < len(all) {
		return lane < len(all[len(r.path)])
	}
	if len(r.path) == 0 {
		return lane < len(all[0])
	}
	return slices.Contains(all[len(r.path)-1][r.path[len(r.path)-1]].to, lane)
}

func (r *climb) groups(key string, act int) [][]string {
	if r.plan.acts != nil {
		if groups, are := tower.acts[act][key]; are {
			return groups
		}
	}
	return tower.groups[key]
}

// bossGroup is who waits at the top of an act: known from the start.
func (r *climb) bossGroup(act, second int) []string {
	all := r.groups("boss", act)
	return all[(uint64(mix(r.seed, 8, act))+uint64(second))%uint64(len(all))]
}

// place is what the floor being played is.
func (r *climb) place() floorPlan {
	if r.plan.rows == nil {
		return r.plan.floors[r.floor-1]
	}
	is := r.plan.all
	is.at = r.tree()[r.floor-1][r.path[len(r.path)-1]].kind
	is.without = r.plan.without[r.floor]
	return is
}

/* On the way. What is still to be done there waits in todo; a choice stops it, and its answer goes on with it. */

func (r *climb) onward() {
	for {
		if len(r.given) > 0 {
			r.at = "keep"
			return
		}
		if len(r.offer) > 0 {
			r.at = "cards"
			return
		}
		if r.choose != "" {
			for at := range r.deck {
				if r.takes(r.choose, at) {
					r.at = "choose"
					return
				}
			}
			r.choose = ""
		}
		if len(r.todo) == 0 {
			break
		}
		step := r.todo[0]
		r.todo = r.todo[1:]
		r.wayStep(step)
		if r.hp <= 0 && r.fight == nil {
			r.hp = 0
			if !r.saved() {
				r.at = "over"
				return
			}
		}
		if r.fight != nil || step.op == "go" {
			return
		}
	}
	if r.back != "" {
		r.at = r.back
		return
	}
	r.event, r.shop = "", nil
	if r.floor > 0 && r.floor == r.floors() {
		r.at, r.won = "over", true
		return
	}
	// What has no top ends where no more of it can be kept.
	if r.around() > 0 && r.moves >= endlessMoves {
		r.at, r.won = "over", true
		return
	}
	if r.plan.rows != nil {
		r.at = "map"
		return
	}
	r.arrive()
}

// endlessMoves is after how many a tower without a top ends: one is kept up to 6,000, which leaves room for a last fight.
const endlessMoves = 5600

// first puts steps before what is still to be done.
func (r *climb) first(does []*deed) { r.todo = slices.Concat(does, r.todo) }

// wayChance is the chance of this place. Several of one place's draws differ by how much was drawn before.
func (r *climb) wayChance(what int) chance { return mix(r.seed, what, r.floor, r.moves) }

// spots are the places in the deck of cards that are so.
func spots(cards []string, are func(string) bool) []int {
	left := make([]int, 0, len(cards))
	for at, card := range cards {
		if are(card) {
			left = append(left, at)
		}
	}
	return left
}

func (r *climb) wayStep(step *deed) {
	c, n := r.wayChance(7), step.n.n
	switch step.op {
	case "hp":
		r.hp -= min(r.hp, -n)
	case "lose":
		r.hp -= min(r.hp, n)
	case "heal":
		r.heal(n)
	case "healall":
		r.heal(r.most)
	case "healpart":
		r.heal(part(r.most, n, 100))
	case "most":
		r.growMost(n)
	case "mostpart":
		r.most = max(1, part(r.most, n, 100))
		r.hp = min(r.hp, r.most)
	case "coins":
		r.gainCoins(n)
	case "vials":
		for range max(0, n) {
			r.takeVial(r.pickVial(&c))
		}
	case "vial":
		r.takeVial(step.n.word)
	case "polish":
		for range max(0, n) {
			if left := spots(r.deck, canPolish); len(left) > 0 {
				r.polish(pick(left, &c))
			}
		}
	case "polishall":
		polishAll(r.deck)
	case "swap": // some of the first cards are others
		for range max(0, n) {
			firsts := spots(r.deck, func(card string) bool { return face(card).tier == 0 })
			if len(firsts) > 0 {
				at := pick(firsts, &c)
				if found := r.offerOf(&c, tower.odds["fight"], 1, false); len(found) > 0 {
					r.deck[at] = found[0]
				}
			}
		}
	case "rare":
		r.offer = r.offerOf(&c, tower.odds["boss"], 3, false)
	case "cards":
		odds := tower.odds["fight"]
		if n > 0 {
			odds = [3]int{}
			odds[min(n, 3)-1] = 100
		}
		r.offer = r.offerOf(&c, odds, 3, false)
	case "anycards":
		r.offer = r.offerOf(&c, [3]int{0, 100, 0}, 3, true)
	case "card":
		r.gainCard(step.n.word)
	case "keep":
		r.given = r.keepOffer(&c, keepsFrom(step), 3)
	case "gain":
		if step.n.word != "" && step.n.word != "boss" {
			r.takeKeep(step.n.word)
			break
		}
		times := step.n.or(1)
		if step.n.word == "boss" {
			times = 1
		}
		for range max(0, times) {
			if one := r.keepOffer(&c, keepsFrom(step), 1); len(one) > 0 {
				r.takeKeep(one[0])
			}
		}
	case "losekeep":
		if left := filtered(r.keeps, func(keep string) bool { return tower.keep(keep).tier > 0 }); len(left) > 0 {
			gone := pick(left, &c)
			r.keeps, r.sums = filtered(r.keeps, func(keep string) bool { return keep != gone }), nil
		}
	case "choose":
		if times := step.a.or(1); times > 1 {
			again := *step
			again.a = arg{is: aNumber, n: times - 1}
			r.first([]*deed{&again})
		}
		r.choose = step.n.word
	case "cutburdens":
		r.deck = filtered(r.deck, func(card string) bool { return face(card).kind != "burden" })
	case "fight":
		kind := step.a.word
		if kind == "" {
			kind = "event"
		}
		r.begin(step.n.words, kind)
	case "odds":
		if c.roll(100) < n {
			r.first(step.a.does)
		} else {
			r.first(step.b.does)
		}
	case "go":
		r.event, r.at = step.n.word, "event"
	case "draft":
		if !slices.ContainsFunc(r.twists, func(twist string) bool {
			start := tower.twist(twist).start
			return len(start) > 0 && start[0].op == "heap"
		}) {
			r.deck = nil
		}
		for range max(0, n) {
			r.first([]*deed{{op: "cards"}})
		}
	case "heap":
		r.deck = nil
		for range max(0, n) {
			r.deck = append(r.deck, r.offerOf(&c, tower.odds["fight"], 1, false)...)
		}
	case "embers":
		r.embers = n
	}
}

func keepsFrom(step *deed) string {
	if step.n.word == "boss" {
		return "boss"
	}
	return "chest"
}

func polishAll(cards []string) {
	for at, card := range cards {
		if canPolish(card) {
			cards[at] = card + "+"
		}
	}
}

// fireWay is what keepsakes do on the way.
func (r *climb) fireWay(on string) {
	if slices.Contains(r.within, on) {
		return // what it did can't set it off again
	}
	r.within = append(r.within, on)
	// Keepsakes first, then the rules of this climb.
	all := [][]*trigger{}
	for _, keep := range r.keeps {
		all = append(all, tower.keep(keep).does)
	}
	for _, twist := range r.twists {
		all = append(all, tower.twist(twist).does)
	}
	for _, does := range all {
		for _, each := range does {
			if each.on != on || !r.counts(each) {
				continue
			}
			for _, step := range each.do {
				r.wayStep(step)
			}
		}
	}
	r.within = r.within[:len(r.within)-1]
}

// counts answers whether what comes each so many times, or only so many times, comes now.
func (r *climb) counts(each *trigger) bool {
	if each.every == 0 && each.uses == 0 {
		return true
	}
	n := r.tally[each.key] + 1
	if each.uses > 0 && n > each.uses {
		return false
	}
	if each.every == 0 {
		r.tally[each.key] = n
		return true
	}
	r.tally[each.key] = n % each.every
	return n%each.every == 0
}

func (r *climb) takeKeep(keep string) {
	r.keeps, r.sums = append(r.keeps, keep), nil
	for _, each := range tower.keep(keep).does {
		if each.on == "take" {
			r.first(each.do)
		}
	}
}

// leaves answers which card of the deck one that is taken stands in the place
// of, in the first towers: a plain one of its color, or -1.
func (r *climb) leaves(card string) int {
	if !r.plan.trade {
		return -1
	}
	many := func(name string) (n int) {
		for _, each := range r.deck {
			if each == name {
				n++
			}
		}
		return n
	}
	name := "slash"
	if many("ward") > many("slash") {
		name = "ward"
	}
	switch c := face(card).c; {
	case c == "r" && many("slash") > 0:
		name = "slash"
	case c == "s" && many("ward") > 0:
		name = "ward"
	}
	return slices.Index(r.deck, name)
}

func (r *climb) gainCard(card string) {
	r.deck = append(r.deck, card)
	r.fireWay("card")
}

func (r *climb) gainCoins(n int) {
	if n > 0 {
		if r.more("nocoins") != 0 {
			return
		}
		n += part(n, max(-100, r.more("coins")), 100)
	}
	r.coins += max(n, -r.coins)
}

func (r *climb) growMost(n int) {
	r.most = max(1, r.most+n)
	if n > 0 {
		r.hp += n
	}
	r.hp = min(r.hp, r.most)
}

func (r *climb) vialRoom() int {
	room := r.plan.vials + r.more("vials")
	return max(1, room)
}

func (r *climb) pickVial(c *chance) string {
	at, tier := c.roll(100), 3
	if at < 60 {
		tier = 1
	} else if at < 88 {
		tier = 2
	}
	own, all := r.plan.vialsOf, r.plan.vialsOf
	if own == nil {
		for _, vial := range tower.vials.names {
			if is := tower.vials.of[vial]; is.hero == "" || is.hero == r.hero {
				own = append(own, vial)
				if is.tier == tier {
					all = append(all, vial)
				}
			}
		}
	}
	if len(all) > 0 {
		return pick(all, c)
	}
	return pick(own, c)
}

func (r *climb) takeVial(vial string) {
	if vial != "" && len(r.vials) < r.vialRoom() {
		r.vials = append(r.vials, vial)
	}
}

// foesOn are the foes who can stand on this floor.
func (r *climb) foesOn() string {
	if n := r.around(); n > 0 {
		return r.plan.foes[(r.floor-1)%n]
	}
	return r.plan.foes[r.floor-1]
}

// found is what one finds on a floor: where nobody knows what waits, now and
// then it is a fight, a chest or a shop.
func (r *climb) found() floorPlan {
	floor := r.place()
	if floor.at != "event" || r.plan.acts == nil {
		return floor
	}
	c := mix(r.seed, 14, r.floor)
	switch at := c.roll(100); {
	case at < 9 && r.foesOn() != "":
		floor.at = "fight"
	case at < 14:
		floor.at = "chest"
	case at < 18:
		floor.at = "shop"
	}
	return floor
}

func (r *climb) arrive() {
	r.floor++
	r.back = ""
	floor, c := r.found(), mix(r.seed, 6, r.floor)
	act, _ := r.actOf(r.floor)
	r.fireWay("floor")
	switch floor.at {
	case "rest":
		if r.more("cold") != 0 {
			r.chest(&c)
			break
		}
		r.fireWay("rest")
		r.at = "rest"
		return
	case "chest":
		r.chest(&c)
	case "shop":
		if r.more("noshop") != 0 {
			break
		}
		r.fireWay("shop")
		r.stock(&c)
		r.at, r.back = "shop", "shop"
		return
	case "event":
		r.fireWay("event")
		open := filtered(tower.events.names, func(name string) bool {
			is := tower.events.of[name]
			here := slices.Contains(is.acts, min(3, act)) // the last part has none of its own
			if r.plan.events != nil {
				here = slices.Contains(r.plan.events, name)
			}
			return !is.page && here && (is.when == nil || r.wayHolds(is.when))
		})
		left := filtered(open, func(name string) bool { return !slices.Contains(r.last, name) })
		if len(left) == 0 {
			left = open
		}
		r.event = pick(left, &c)
		r.last = append(r.last, r.event)
		r.at = "event"
		return
	default:
		group := floor.group
		if group == nil && floor.at == "boss" {
			group = r.bossGroup(act, 0)
		}
		if group == nil {
			key := floor.at
			if key == "fight" {
				key = r.foesOn()
			} else if elites := r.plan.elites.on(r.floor); elites != "" {
				key = elites
			}
			from := r.groups(key, act)
			left := filtered(from, func(each []string) bool { return !slices.Contains(r.last, strings.Join(each, "+")) })
			if len(left) == 0 {
				left = from
			}
			group = pick(left, &c)
			r.last = append(r.last, strings.Join(group, "+"))
		}
		r.begin(group, floor.at)
		return
	}
	r.onward()
}

func (r *climb) chest(c *chance) {
	r.fireWay("chest")
	r.given = r.keepOffer(c, "chest", 3)
}

// wayHolds answers what a way of a meeting asks for.
func (r *climb) wayHolds(is *cond) bool {
	switch is.what {
	case "coins":
		return r.coins >= is.n
	case "hp":
		return r.hp >= is.n
	case "keeps":
		found := 0
		for _, keep := range r.keeps {
			if tower.keep(keep).tier > 0 {
				found++
			}
		}
		return found >= is.n
	case "burdens":
		return slices.ContainsFunc(r.deck, func(card string) bool { return face(card).kind == "burden" })
	case "vials":
		return len(r.vials) >= is.n
	}
	return true
}

/* Offers. */

func (r *climb) keepOffer(c *chance, from string, count int) []string {
	only, offer := r.plan.keeps, []string{}
	names := only
	if only == nil {
		names = tower.keeps.names
	}
	all := filtered(names, func(keep string) bool {
		is := tower.keep(keep)
		return !slices.Contains(r.keeps, keep) && (is.hero == "" || is.hero == r.hero) &&
			!slices.ContainsFunc(is.not, func(other string) bool { return slices.Contains(r.keeps, other) })
	})
	for tries := 0; len(offer) < count && tries < 60; tries++ {
		at, tier := 0, 3
		if from == "chest" && only == nil {
			at = c.roll(100)
		}
		switch {
		case from == "boss":
			tier = 4
		case from == "shop":
			tier = 5
		case at < 50:
			tier = 1
		case at < 84:
			tier = 2
		}
		left := filtered(all, func(keep string) bool {
			return !slices.Contains(offer, keep) && (only != nil || tower.keep(keep).tier == tier)
		})
		if len(left) > 0 {
			offer = append(offer, pick(left, c))
		}
	}
	return offer
}

// cardsOf are the cards of a tier that can come. any: those that are nobody's.
func (r *climb) cardsOf(tier int, any bool) []string {
	if r.plan.cards != nil {
		return filtered(r.plan.cards, func(name string) bool { return face(name).tier == tier })
	}
	strangers := r.more("strangers") > 0
	return filtered(tower.cards, func(name string) bool {
		is := face(name)
		if is.tier != tier || is.kind != "" {
			return false
		}
		if any {
			return is.hero == ""
		}
		return is.hero == r.hero || (strangers && is.hero != "")
	})
}

func (r *climb) offerOf(c *chance, odds [3]int, count int, any bool) []string {
	offer := []string{}
	for tries := 0; len(offer) < count && tries < 90; tries++ {
		luck := 0
		if odds[2] < 100 && odds[2] > 0 {
			luck = r.luck
		}
		at, tier := c.roll(100), 1
		if at < odds[2]+luck {
			tier = 3
		} else if at < odds[2]+luck+odds[1] {
			tier = 2
		}
		strange := any || (r.plan.cards == nil && tier > 1 && c.roll(100) < tower.any)
		list := r.cardsOf(tier, strange)
		if len(list) == 0 {
			continue
		}
		name, act := pick(list, c), 1
		if r.plan.acts != nil {
			act, _ = r.actOf(max(1, r.floor))
		}
		if slices.ContainsFunc(offer, func(card string) bool { return nameOf(card) == name }) {
			continue
		}
		// Where one learns, what was offered once comes again only when there is nothing newer.
		if r.plan.cards != nil && tries < 60 && slices.Contains(r.shown, name) {
			continue
		}
		if luck > 0 || odds[2] < 100 {
			switch tier {
			case 3:
				r.luck = 0
			case 1:
				r.luck = min(20, r.luck+1)
			}
		}
		up := tower.polished[act-1]
		if up > 0 && tier < 3 && canPolish(name) && c.roll(100) < up {
			name += "+"
		}
		offer = append(offer, name)
	}
	return offer
}

func (r *climb) cardOffer(c *chance, kind string) []string {
	if floor := r.place(); floor.offer != nil {
		return slices.Clone(floor.offer)
	}
	if named := r.plan.offers[r.floor]; named != nil {
		return r.shownNow(filtered(named, r.lacks))
	}
	if r.plan.pool != nil {
		return r.poolOf(c, 3)
	}
	odds, are := tower.odds[kind]
	if !are {
		odds = tower.odds["fight"]
	}
	if r.more("rares") != 0 {
		odds = tower.odds["boss"]
	}
	offer := r.offerOf(c, odds, max(1, 3+r.more("offer")), false)
	if r.plan.cards != nil {
		for _, card := range offer {
			r.shown = append(r.shown, nameOf(card))
		}
	}
	return offer
}

func (r *climb) poolOf(c *chance, count int) []string {
	left := filtered(r.plan.pool, r.lacks)
	if fresh := filtered(left, func(name string) bool { return !slices.Contains(r.shown, name) }); len(fresh) >= count {
		left = fresh
	}
	shuffle(left, c)
	// One of each color first, so that none is learned alone.
	colors, first, others := "", []string{}, []string{}
	for _, name := range left {
		if color := face(name).c; strings.Contains(colors, color) {
			others = append(others, name)
		} else {
			colors, first = colors+color, append(first, name)
		}
	}
	first = append(first, others...)
	return r.shownNow(first[:min(count, len(first))])
}

// shownNow remembers what was offered: it comes again only when there is nothing newer.
func (r *climb) shownNow(names []string) []string {
	r.shown = append(r.shown, names...)
	return names
}

func (r *climb) lacks(name string) bool {
	return !slices.ContainsFunc(r.deck, func(card string) bool { return nameOf(card) == name })
}

func (r *climb) stock(c *chance) {
	prices, plan, simple := &tower.prices, r.plan, r.plan.start != nil
	own, strange, keeps, vials := plan.stock[0], plan.stock[1], plan.stock[2], plan.stock[3]
	much := max(20, 100+r.more("price"))
	cost := func(n int) int {
		if !simple {
			n = part(n, 90+c.roll(21), 100)
		}
		return part(n, much, 100)
	}
	names, found := []string{}, []string{}
	if plan.pool != nil {
		names = r.poolOf(c, own)
	} else {
		names = r.offerOf(c, tower.odds["shop"], own, false)
		if strange > 0 {
			names = append(names, r.offerOf(c, [3]int{0, 70, 30}, strange, true)...)
		}
	}
	if keeps > 0 && simple {
		found = r.keepOffer(c, "chest", keeps)
	} else if keeps > 0 {
		found = r.keepOffer(c, "chest", keeps-1)
		found = append(found, r.keepOffer(c, "shop", 1)...)
	}
	is := &shop{}
	for _, name := range names {
		is.cards = append(is.cards, ware{name, cost(prices.card[face(name).tier])})
	}
	for _, name := range found {
		is.keeps = append(is.keeps, ware{name, cost(prices.keep[tower.keep(name).tier])})
	}
	for range vials {
		is.vials = append(is.vials, ware{name: r.pickVial(c)})
	}
	for i := range is.vials {
		is.vials[i].cost = cost(prices.vial[tower.vials.of[is.vials[i].name].tier])
	}
	is.cut = part(prices.cut+r.cuts*prices.cutMore, much, 100)
	// The first shop anyone sees has cards alone, and one of them can be paid.
	if plan.noVials {
		is.cut = 0
		if len(is.cards) > 0 {
			is.cards[0].cost = min(is.cards[0].cost, max(1, r.coins))
		}
	}
	r.shop = is
}

/* A fight. kind: "fight", "elite", "boss", or "event" for one met by the way. */

func (r *climb) begin(group []string, kind string) {
	floor := floorPlan{}
	if kind != "event" {
		floor = r.place()
	}
	again := 0
	if r.at == "fight" {
		again = 1
	}
	f := &fight{s: mix(r.seed, 4, r.floor, again), kind: kind, did: map[string]int{}}
	if !floor.unlit {
		f.size = r.lanternSize()
	}
	r.fight = f
	c := mix(r.seed, 3, r.floor, r.moves)
	for _, each := range group {
		f.foes = append(f.foes, r.newFoe(each, kind, &floor, &c))
	}
	if floor.order != nil {
		f.draw = slices.Clone(floor.order)
		slices.Reverse(f.draw)
	} else {
		f.draw = filtered(r.deck, func(card string) bool { return card != floor.without || card == "" })
		shuffle(f.draw, &f.s)
		if first := filtered(f.draw, func(card string) bool { return face(card).first }); len(first) > 0 {
			f.draw = append(filtered(f.draw, func(card string) bool { return !face(card).first }), first...)
		}
	}
	r.at = "fight"
	if f.size > 0 {
		for ; r.embers > 0; r.embers-- {
			if len(f.lights) < f.size-1 {
				f.lights = append(f.lights, light{"p"})
			}
		}
		_, before := r.actOf(r.floor)
		shades := 0
		if kind == "boss" && r.dark.gloom > 0 {
			shades = r.dark.gloom
		} else if r.more("shade") > 0 || (kind != "event" && r.floor-before >= r.dark.shade) {
			shades = 1
		}
		for range shades {
			if len(f.lights) < f.size-1 {
				f.lights = append(f.lights, light{"k"})
			}
		}
	}
	r.startTurn()
}

func (r *climb) lanternSize() int {
	size := 4
	if r.plan.start == nil {
		size = r.is.size
	}
	return max(2, min(7, size+r.more("size")))
}

func (r *climb) newFoe(kind, how string, floor *floorPlan, c *chance) *foe {
	night, hard := r.dark, 0
	if how == "elite" {
		hard = 1
	} else if how == "boss" {
		hard = 2
	}
	is := tower.foes[kind]
	if night.hard > hard && tower.hards[kind] != nil {
		is = tower.hards[kind]
	}
	hp, ease, might := is.hp[0], night.hp, night.hit
	if c != nil {
		hp += c.roll(is.hp[1] - is.hp[0] + 1)
	}
	if floor.ease != nil {
		ease = *floor.ease
	}
	if floor.might != nil {
		might = *floor.might
	}
	hp = part(hp, ease, 100)
	if how == "elite" {
		early, are := r.plan.early[r.floor]
		if !are {
			early = 100
		}
		hp = part(hp, early+night.elite, 100)
	}
	if how == "boss" {
		hp = part(hp, 100+night.boss, 100)
	}
	round := r.roundOf(r.floor)
	hp = max(1, part(part(hp, 100+r.more("foehp"), 100), 100+80*round, 100))
	one := &foe{kind: kind, is: is, hp: hp, most: hp, guard: is.shell + night.guard, might: might + r.more("foemight") + 4*round, thorns: is.thorns, asleep: is.sleep}
	if c != nil && floor.order == nil && !floor.set {
		one.step = is.firstStep(c)
	}
	return one
}

// turn is what comes next at a part of its life, or nil.
func (one *foe) turn() *foeTurn {
	if one.phase < len(one.is.turns) {
		return &one.is.turns[one.phase]
	}
	return nil
}

func (r *climb) aim(one *foe) {
	if one.asleep > 0 {
		one.move = ""
		return
	}
	is, plan := one.is, []string(nil)
	if one.phase > 0 {
		plan = is.turns[one.phase-1].plan
	}
	if plan == nil && is.odds != nil {
		// By chance, but never the same three times on end.
		sum, first, next := 0, "", ""
		for _, each := range is.odds {
			if !(one.same >= 2 && each.name == one.prev) {
				sum += each.n
				if first == "" {
					first = each.name
				}
			}
		}
		at := r.fight.s.roll(sum)
		next = first
		if one.step == 0 && is.open != "" {
			next = is.open
		} else {
			for _, each := range is.odds {
				if one.same >= 2 && each.name == one.prev {
					continue
				}
				if at < each.n {
					next = each.name
					break
				}
				at -= each.n
			}
		}
		if next == one.prev {
			one.same++
		} else {
			one.same = 1
		}
		one.prev, one.move = next, next
		return
	}
	if plan == nil {
		plan = is.plan
		if one.step >= len(is.plan) && is.after != nil {
			plan = is.after
		}
	}
	one.move = plan[one.step%len(plan)]
}

// firstStep is any place in what it does by turns, but never right after it drew breath, nor as it runs.
func (is *foeKind) firstStep(c *chance) int {
	if is.odds != nil || is.sleep > 0 {
		return 0
	}
	all := make([]int, 0, len(is.plan))
	for i := range is.plan {
		if i > 0 {
			if before := is.moves[is.plan[i-1]]; len(before) > 0 && (before[0].op == "charge" || before[0].op == "call") {
				continue
			}
		}
		if does := is.moves[is.plan[i]]; len(does) > 0 && does[0].op == "flee" {
			continue
		}
		all = append(all, i)
	}
	return pick(all, c)
}

func dimmed(n, dim int) int {
	if dim > 0 {
		return part(n, 3, 4)
	}
	return max(0, n)
}

func (f *fight) standing() []*foe {
	up := make([]*foe, 0, len(f.foes))
	for _, one := range f.foes {
		if one.hp > 0 {
			up = append(up, one)
		}
	}
	return up
}

func (f *fight) stands() bool {
	for _, one := range f.foes {
		if one.hp > 0 {
			return true
		}
	}
	return false
}

func (r *climb) startTurn() {
	f, hand := r.fight, 5
	if f.kind != "event" {
		if floor := r.place(); floor.hand > 0 {
			hand = floor.hand
		}
	}
	f.turn++
	r.turns++
	f.shone, f.played, f.red, f.blue, f.gold, f.twice, f.free, f.mixed, f.ending = 0, 0, 0, 0, 0, 0, nil, 0, false
	f.guard = min(f.guard, r.more("keepguard"))
	oil := 3 + r.more("oil") + f.lamp + f.nextOil
	if r.more("keepoil") != 0 {
		oil += f.oil
	}
	if f.turn == 1 {
		oil -= r.dark.damp
	}
	f.oil = max(0, oil)
	count := hand + r.more("hand") + f.eye + f.nextCards
	if f.turn == 1 {
		count += r.more("first")
	}
	f.nextCards, f.nextOil = 0, 0
	// A fight can't be drawn out: past some turns the dark deepens, and all that is in it grows.
	deepens, are := r.plan.deepens[f.kind]
	if !are {
		deepens = tower.deepens
	}
	deep := f.turn > deepens-r.dark.deepens
	for _, one := range f.foes {
		if one.hp > 0 {
			if deep {
				one.might += 2
			}
			one.took = 0
			r.aim(one)
		}
	}
	if r.plan.trade {
		f.mingle(max(1, count))
	}
	r.draw(max(1, count), true)
	f.mixed = 0
	// On windy nights a flame goes out now and then.
	if r.dark.gust > 0 && f.turn%r.dark.gust == 0 && len(f.lights) > 0 {
		f.lights = slices.Clone(f.lights[:len(f.lights)-1])
	}
	if len(f.tolls) > 0 {
		r.nearer(1)
	}
	nexts := f.nexts
	f.nexts = nil
	for _, does := range nexts {
		r.resolve(does, aim{target: -1, by: "keep"})
	}
	later := []*deed{}
	if f.turn == 1 {
		r.fireThen("fight", &later)
	}
	r.fireThen("turn", &later)
	if len(f.due) > 0 {
		r.halve()
	}
	// What a keepsake asks for as the turn begins is asked once all of the hand is there.
	if len(later) == 0 || !f.stands() || r.hp <= 0 {
		return
	}
	f.job = &job{steps: later, on: aim{target: -1, by: "keep"}}
	r.work()
}

func (r *climb) draw(count int, start bool) {
	f := r.fight
	if !start && r.more("nodraw") != 0 {
		return
	}
	if f.theirs { // in the foes' turn it waits for the next of one's own
		f.nextCards += count
		return
	}
	for i := 0; i < count && len(f.hand) < handful; i++ {
		if len(f.draw) == 0 {
			// Once in a turn, so that no hand goes round for ever.
			if len(f.spent) == 0 || f.mixed > 0 {
				return
			}
			f.draw, f.spent = f.spent, nil
			f.mixed++
			shuffle(f.draw, &f.s)
			r.fire("shuffle")
			if len(f.draw) == 0 || len(f.hand) >= handful {
				return // what that set off may have drawn them
			}
		}
		last := len(f.draw) - 1
		f.hand = append(f.hand, f.draw[last])
		f.draw = f.draw[:last]
	}
}

func (r *climb) pour(n int) {
	if f := r.fight; f.theirs {
		f.nextOil += n
	} else {
		f.oil = max(0, f.oil+n)
	}
}

func (r *climb) guardUp(n int) {
	if n > 0 {
		r.fight.guard += n
		r.fire("guarded")
	}
}

func (r *climb) heal(n int) {
	if r.more("noheal") == 0 {
		r.hp += max(0, min(n, r.most-r.hp))
	}
}

func (r *climb) burnAway(card string) {
	r.fight.burnt = append(r.fight.burnt, card)
	r.fire("burnt")
}

/* Blows. by: "card", "light", "vial", "keep", "bell", "moth", "glass", "thorns", "smoulder" */

func (r *climb) strike(one *foe, n int, by string) int {
	f, is := r.fight, one.is
	if one.hp <= 0 {
		return 0
	}
	at, plain, whole, held := slices.Index(f.foes, one), by == "moth" || by == "smoulder", max(0, n), 0
	if !plain {
		whole += one.wound
		if is.shy > 0 {
			whole = min(whole, is.shy)
		}
	}
	if by != "smoulder" {
		held = min(one.guard, whole)
	}
	lost := min(one.hp, whole-held)
	if is.hide > 0 {
		lost = min(lost, max(0, is.hide-one.took))
	}
	one.guard -= held
	one.hp -= lost
	one.took += lost
	down := one.hp == 0 // what its thorns bring about can fell it too, and it falls once
	if one.thorns > 0 && by == "card" {
		r.hurt(one.thorns, at)
	}
	if one.asleep > 0 && lost > 0 && one.hp > 0 {
		one.asleep, one.step = 0, 0
	}
	if down {
		r.fell(one, at)
	} else if one.hp > 0 {
		if next := one.turn(); next != nil && one.hp*100 <= one.most*next.hp && !slices.Contains(f.due, at) {
			f.due = append(f.due, at)
		}
	}
	return lost
}

// fell is what comes of a foe's fall.
func (r *climb) fell(one *foe, at int) {
	f := r.fight
	if one.loot > 0 {
		r.coins += one.loot
		one.loot = 0
	}
	for _, step := range one.is.last {
		r.foeStep(one, at, step)
	}
	for _, each := range f.foes {
		if each.hp > 0 {
			each.might += each.is.wrath + r.dark.wrath
		}
	}
	if one.is.split != "" {
		r.call(one, one.is.split)
		r.call(one, one.is.split)
	}
	if one.is.great && !slices.ContainsFunc(f.foes, func(each *foe) bool { return each.hp > 0 && each.is.great }) {
		for _, each := range f.foes {
			each.hp = min(each.hp, 0)
		}
	}
	r.fire("kill")
}

// halve is what comes at a part of a foe's life, once what brought it there is
// over, so that a lantern about to shine still does.
func (r *climb) halve() {
	f := r.fight
	for len(f.due) > 0 {
		at := f.due[0]
		f.due = f.due[1:]
		one := f.foes[at]
		for next := one.turn(); one.hp > 0 && next != nil && one.hp*100 <= one.most*next.hp; next = one.turn() {
			one.phase++
			one.step, one.asleep = 0, 0
			for _, step := range next.do {
				if one.hp > 0 {
					r.foeStep(one, at, step)
				}
			}
		}
		if one.hp > 0 {
			r.aim(one)
		}
	}
}

func (r *climb) hurt(n, from int) {
	f := r.fight
	held := min(f.guard, n)
	broke := min(f.glass, n-held)
	lost := min(r.hp, n-held-broke)
	f.guard -= held
	f.glass -= broke
	r.hp -= lost
	if one := f.foeAt(from); broke > 0 && one != nil {
		r.strike(one, broke, "glass")
	}
	if lost > 0 {
		f.hurts++
		if r.hp > 0 {
			r.fire("hurt")
		}
	} else if n > 0 {
		r.fire("held")
	}
}

// foeAt is the foe standing at a place, or nil.
func (f *fight) foeAt(at int) *foe {
	if at < 0 || at >= len(f.foes) || f.foes[at].hp <= 0 {
		return nil
	}
	return f.foes[at]
}

/* The lantern. */

func (r *climb) put(c string) {
	f := r.fight
	if f.size == 0 || !f.stands() || r.hp <= 0 {
		return
	}
	f.lights = append(f.lights, light{c})
	if len(f.lights) >= f.size {
		r.shine()
	}
}

type run struct {
	c     string
	at, n int
}

// runsOf are the lantern's runs of one color. A white one takes the color before
// it, or after it where it is first, and burns gold where it has neither; a shade parts them.
func runsOf(lights []light) []run {
	var held [16]string
	colors := held[:0]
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
	runs := make([]run, 0, len(colors))
	for at, c := range colors {
		if c == "p" {
			c = "a"
		}
		if last := len(runs) - 1; last >= 0 && runs[last].c == c {
			runs[last].n++
		} else {
			runs = append(runs, run{c, at, 1})
		}
	}
	return runs
}

// longOf is how long a run counts as, with what makes its color's longer.
func (r *climb) longOf(each run) int {
	n := each.n
	if each.n > 1 {
		n += r.more(longWord[each.c])
	}
	if each.n == 3 && r.more("long3") > 0 {
		n++
	}
	return max(0, min(5, n))
}

// Words made once, so that none is put together at each blaze.
var (
	longWord  = map[string]string{"r": "long:r", "s": "long:s", "a": "long:a", "k": "long:k"}
	blazeWord = map[string]string{"r": "blaze:r", "s": "blaze:s", "a": "blaze:a"}
	shineWord = map[string]string{"r": "shine:r", "s": "shine:s", "a": "shine:a"}
	playWord  = map[string]string{"r": "play:r", "s": "play:s", "a": "play:a"}
)

// gives is what a run of the lantern gives as it shines.
func (r *climb) gives(each run) int {
	if each.c == "k" {
		return 0
	}
	f, much := r.fight, r.is.shine[each.c][r.longOf(each)]
	if each.c != "a" {
		much = part(much, 100+r.more("blaze")+r.more(blazeWord[each.c])-r.dark.spill, 100)
	}
	if each.c == "r" {
		much = dimmed(much+f.might+f.surge+(f.moths+1)/2, f.dim)
	}
	return much
}

// embers is so little life that it goes out by itself after a red blaze.
const embers = 3

// mingle sees to it that no hand comes that is all but one color: the lowest of
// those gives way to the next of another.
func (f *fight) mingle(count int) {
	from := len(f.draw) - count
	if from <= 0 {
		return
	}
	many, out := map[string]int{}, -1
	for _, card := range f.draw[from:] {
		many[face(card).c]++
	}
	for i, card := range f.draw[from:] {
		if many[face(card).c] >= max(3, count-1) {
			out = from + i
			break
		}
	}
	if out < 0 {
		return
	}
	for at := from - 1; at >= 0; at-- {
		if face(f.draw[at]).c != face(f.draw[out]).c {
			f.draw[at], f.draw[out] = f.draw[out], f.draw[at]
			return
		}
	}
}

func (r *climb) shine() {
	f := r.fight
	lights := f.lights
	runs := runsOf(lights)
	much := make([]int, len(runs))
	for i, each := range runs {
		much[i] = r.gives(each)
	}
	f.lights = nil
	f.shone++
	f.blazes++
	r.shines++
	if f.stay {
		f.stay, f.lights = false, []light{lights[len(lights)-1]}
	}
	f.moths -= (f.moths + 1) / 2
	sum, whole := 0, false
	for i, each := range runs {
		if each.c == "k" {
			continue
		}
		long := r.longOf(each)
		switch each.c {
		case "r":
			for _, one := range f.standing() {
				sum += r.strike(one, much[i], "light")
			}
		case "s":
			r.guardUp(much[i])
			sum += much[i]
			if r.is.rule == "glass" {
				r.blow(much[i] / 2)
			}
		case "a":
			r.draw(much[i], false)
			if long >= 4 {
				r.pour(2)
			} else if long > 1 {
				r.pour(1)
			}
		}
		for _, one := range f.standing() {
			if n := one.is.flameEater[each.c]; n != 0 {
				one.heal(n * each.n)
			}
		}
		// Four of one color give something of their own.
		if long >= 4 {
			whole = true
			if each.c == "r" {
				for _, one := range f.standing() {
					one.dimBy(2)
				}
			}
			if each.c == "s" {
				for _, one := range f.standing() {
					sum += r.strike(one, tower.whole, "light")
				}
			}
		}
		r.fire(shineWord[each.c])
	}
	if f.sun != 0 {
		for _, one := range f.standing() {
			sum += r.strike(one, f.sun, "light")
		}
	}
	if f.halo != 0 {
		r.guardUp(f.halo)
		sum += f.halo
	}
	r.best = max(r.best, sum)
	// Whom a red blaze leaves with next to no life burns out.
	if slices.ContainsFunc(runs, func(each run) bool { return each.c == "r" }) {
		for _, one := range f.standing() {
			if one.hp > 0 && one.hp <= embers {
				r.strike(one, one.hp+one.guard, "light")
			}
		}
	}
	for _, one := range f.foes {
		if one.hp > 0 {
			one.might += one.is.rage
		}
	}
	if r.dark.soot > 0 && slices.ContainsFunc(runs, func(each run) bool { return each.c == "k" }) {
		for _, one := range f.standing() {
			one.heal(r.dark.soot)
		}
	}
	// The ember of a part goes to one whose blaze ends the fight with a strong foe or a boss.
	if r.sparkHere() && !f.stands() {
		act, _ := r.actOf(r.floor)
		r.sparks = append(r.sparks, act)
	}
	if len(f.tolls) > 0 {
		r.nearer(1)
	}
	r.fire("shine")
	if whole {
		r.fire("whole")
	}
}

/* What the heroes have of their own. */

func (r *climb) bite(times int) {
	f := r.fight
	bites, up := f.moths*times, f.standing()
	if bites == 0 || len(up) == 0 {
		return
	}
	on := make([]int, len(up))
	for range max(0, bites) {
		on[f.s.roll(len(up))]++
	}
	for i, one := range up {
		if on[i] > 0 {
			r.strike(one, on[i], "moth")
		}
	}
}

func (r *climb) blow(n int) {
	f := r.fight
	f.glass += max(0, min(n, 30+r.more("glassmost")-f.glass))
}

// nearer brings all bells nearer; those whose time it is sound together.
func (r *climb) nearer(n int) {
	f := r.fight
	now, left := []*toll{}, []*toll{}
	for _, each := range f.tolls {
		each.in -= n
		if each.in <= 0 {
			now = append(now, each)
		} else {
			left = append(left, each)
		}
	}
	if len(now) == 0 {
		return
	}
	f.tolls = left
	for _, each := range now {
		r.resolve(each.do, aim{target: each.target, strong: true, by: "bell"})
		r.fire("ring")
	}
	if len(now) > 1 {
		for _, one := range f.standing() {
			one.dimBy(1)
		}
	}
}

/* What is done to foes. */

func (one *foe) dimBy(n int) {
	if one.hp > 0 && n > 0 {
		one.dim += n
	}
}

func (one *foe) heal(n int) {
	if one.hp > 0 {
		one.hp += max(0, min(n, one.most-one.hp))
	}
}

/* Counts and conditions. */

func (r *climb) countOf(what string, on *aim) int {
	f := r.fight
	switch what {
	case "r", "s", "a", "p", "k":
		n := 0
		for _, each := range f.lights {
			if each.c == what {
				n++
			}
		}
		return n
	case "lit":
		return len(f.lights)
	case "room":
		return f.size - len(f.lights)
	case "hand":
		return len(f.hand)
	case "draw":
		return len(f.draw)
	case "spent":
		return len(f.spent)
	case "burnt":
		return len(f.burnt)
	case "tolls":
		return len(f.tolls)
	case "foes":
		return len(f.standing())
	case "x":
		return on.x
	case "wound", "dim", "smoulder":
		if on.target < 0 || on.target >= len(f.foes) {
			return 0
		}
		one := f.foes[on.target]
		switch what {
		case "wound":
			return one.wound
		case "dim":
			return one.dim
		}
		return one.smoulder
	case "guard":
		return f.guard
	case "might":
		return f.might
	case "oil":
		return f.oil
	case "shone":
		return f.shone
	case "blazes":
		return f.blazes
	case "played":
		return f.played
	case "red":
		return f.red
	case "blue":
		return f.blue
	case "gold":
		return f.gold
	case "moths":
		return f.moths
	case "glass":
		return f.glass
	case "turn":
		return f.turn
	case "hurt":
		return f.hurts
	case "gone":
		return floorDiv(r.most-r.hp, 10)
	case "deck":
		return len(r.deck)
	case "keeps":
		return len(r.keeps)
	}
	return 0
}

// much is a number, or so much and so much more for each of something.
func (r *climb) much(n *arg, on *aim) int {
	if n.per == 0 {
		return n.n
	}
	return n.n + n.per*r.countOf(n.word, on)
}

var atNobody = aim{target: -1}

func (r *climb) holds(is *cond, on *aim) bool {
	f := r.fight
	switch is.what {
	case "below":
		return r.countOf(is.of, on) < is.n
	case "joined":
		return slices.ContainsFunc(runsOf(f.lights), func(each run) bool { return each.c != "k" && each.n >= is.n })
	case "last":
		return len(f.lights) > 0 && f.lights[len(f.lights)-1].c == is.of
	case "will":
		if on.target >= 0 && on.target < len(f.foes) {
			return f.foes[on.target].willHit()
		}
		return slices.ContainsFunc(f.foes, (*foe).willHit)
	case "half":
		return r.hp*2 <= r.most
	}
	return r.countOf(is.what, on) >= is.n
}

func (one *foe) willHit() bool {
	return one.hp > 0 && slices.ContainsFunc(one.is.moves[one.move], func(step *deed) bool { return step.op == "hit" })
}

/* Doing steps. */

func (r *climb) resolve(does []*deed, on aim) {
	for _, step := range does {
		r.perform(step, &on)
	}
	r.kindle(on.adds)
}

// those are whom a step is for. One aimed at that has fallen is passed by; what
// no one aimed is for the weakest.
func (r *climb) those(who string, on *aim, aimedAt *foe) []*foe {
	up := r.fight.standing()
	if len(up) == 0 || who == "all" {
		return up
	}
	if who == "any" {
		return []*foe{pick(up, &r.fight.s)}
	}
	if who == "low" || on.target < 0 {
		low := up[0]
		for _, one := range up {
			if one.hp < low.hp {
				low = one
			}
		}
		return []*foe{low}
	}
	if aimedAt != nil {
		return []*foe{aimedAt}
	}
	return nil
}

func (r *climb) blowOf(one *foe, n int, on *aim) {
	if f := r.fight; on.strong {
		n = dimmed(n+f.might+f.surge, f.dim)
	}
	r.strike(one, n, on.by)
}

func (r *climb) perform(step *deed, on *aim) {
	if on.later != nil && asks(step) {
		*on.later = append(*on.later, step)
		return
	}
	f, aimedAt := r.fight, r.fight.foeAt(on.target)
	switch step.op {
	case "hit":
		n, times := r.much(&step.n, on), r.much(&step.a, on)
		for range max(0, times) {
			for _, one := range r.those(step.b.word, on, aimedAt) {
				r.blowOf(one, n, on)
			}
		}
	case "again":
		if f.shone > 0 {
			for _, one := range r.those("one", on, aimedAt) {
				r.blowOf(one, step.n.n, on)
			}
		}
	case "guard":
		n := r.much(&step.n, on)
		if on.strong {
			n += f.firm
			if f.frail > 0 {
				n = part(n, 3, 4)
			}
		}
		r.guardUp(n)
	case "draw":
		r.draw(r.much(&step.n, on), false)
	case "oil":
		r.pour(r.much(&step.n, on))
	case "heal":
		r.heal(r.much(&step.n, on))
	case "lose":
		lost := min(r.hp, r.much(&step.n, on))
		r.hp -= lost
		if lost > 0 {
			f.hurts++
			if r.hp > 0 {
				r.fire("hurt")
			}
		}
	case "might":
		f.might += r.much(&step.n, on)
	case "surge":
		f.surge += r.much(&step.n, on)
	case "firm":
		f.firm += r.much(&step.n, on)
	case "thorns":
		f.thorns += r.much(&step.n, on)
	case "wound", "dim", "smoulder", "sap":
		n := r.much(&step.n, on)
		for _, one := range r.those(step.a.word, on, aimedAt) {
			switch step.op {
			case "wound":
				if one.hp > 0 && n > 0 {
					one.wound += n
					r.fire("wounded")
				}
			case "dim":
				one.dimBy(n)
			case "smoulder":
				if one.hp > 0 && n > 0 {
					one.smoulder += n
				}
			case "sap":
				one.might -= n
			}
		}
	case "strip":
		for _, one := range r.those(step.n.word, on, aimedAt) {
			one.guard = min(one.guard, 0)
		}
	case "add":
		on.adds = append(on.adds, add{"add", step.n.word, step.a.or(1)})
	case "copy":
		on.adds = append(on.adds, add{op: "copy"})
	case "fill":
		c := step.n.word
		if c == "" {
			c = "a"
		}
		on.adds = append(on.adds, add{op: "fill", c: c})
	case "snuff":
		n := step.n.or(1)
		if step.n.word == "all" {
			n = len(f.lights)
		}
		f.lights = f.lights[:len(f.lights)-max(0, min(n, len(f.lights)))]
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
	case "tint":
		for i := range f.lights {
			if step.n.word == "any" || f.lights[i].c == step.n.word {
				f.lights[i].c = step.a.word
			}
		}
	case "now":
		if len(f.lights) > 0 {
			r.shine()
		}
	case "stay":
		f.stay = true
	case "make":
		for range max(0, r.much(&step.a, on)) {
			switch {
			case step.b.word == "hand" && len(f.hand) < handful:
				f.hand = append(f.hand, step.n.word)
			case step.b.word == "draw":
				f.draw = slices.Insert(f.draw, f.s.roll(len(f.draw)+1), step.n.word)
			default:
				f.spent = append(f.spent, step.n.word)
			}
		}
	case "burn", "throw":
		r.discard(step)
	case "pick":
		from := f.pile(step.n.word)
		for i := step.a.n; i > 0 && len(*from) > 0; i-- {
			r.picked(from, f.s.roll(len(*from)), step.b.word)
		}
	case "shape":
		if step.n.word == "all" {
			polishAll(f.hand)
		} else if left := spots(f.hand, canPolish); len(left) > 0 {
			f.hand[pick(left, &f.s)] += "+"
		}
	case "free":
		f.free = append(f.free, freeing{step.n.n, step.a.word})
	case "twice":
		f.twice += step.n.n
	case "next":
		f.nexts = append(f.nexts, step.n.does)
	case "always":
		f.always = append(f.always, &lasting{trigger: step.b.more})
	case "power":
		switch n := step.a.n; step.n.word {
		case "room":
			f.size = min(7, f.size+n)
		case "might":
			f.might += n
		case "eye":
			f.eye += n
		case "sun":
			f.sun += n
		case "halo":
			f.halo += n
		case "lamp":
			f.lamp += n
		}
	case "if":
		does := step.b.does
		if r.holds(step.n.cond, on) {
			does = step.a.does
		}
		for _, each := range does {
			r.perform(each, on)
		}
	case "endturn":
		f.ending = true
	case "coins":
		r.gainCoins(r.much(&step.n, on))
	case "most":
		r.growMost(step.n.n)
	case "moth":
		f.moths = max(0, min(swarm, f.moths+r.much(&step.n, on)))
	case "bite":
		r.bite(r.much(&step.n, on))
	case "glass":
		r.blow(r.much(&step.n, on))
	case "shatter":
		n := f.glass
		if n == 0 {
			break
		}
		f.glass = 0
		for range max(0, step.n.n) {
			for _, one := range r.those(step.a.word, on, aimedAt) {
				r.strike(one, n, "glass")
			}
		}
		r.fire("shattered")
	case "toll":
		f.tolls = append(f.tolls, &toll{in: step.n.n, do: step.a.does, target: on.target})
	case "ring":
		r.nearer(step.n.n)
	}
}

// discard is what asks nobody: all, one by chance, a color; and all that ask where there is nobody to ask.
func (r *climb) discard(step *deed) {
	f := r.fight
	rid := func(card string) {
		if step.op == "burn" {
			r.burnAway(card)
		} else {
			f.spent = append(f.spent, card)
		}
	}
	gone := func(at int) {
		card := f.hand[at]
		f.hand = without(f.hand, at)
		rid(card)
	}
	switch {
	case step.n.word == "all": // what comes in their place stays
		hand := f.hand
		f.hand = nil
		for i := len(hand) - 1; i >= 0; i-- {
			rid(hand[i])
		}
	case step.n.word == "any" || step.n.is == aNumber:
		for i := step.n.or(1); i > 0 && len(f.hand) > 0; i-- {
			gone(f.s.roll(len(f.hand)))
		}
	default:
		for i := len(f.hand) - 1; i >= 0; i-- {
			if i < len(f.hand) && face(f.hand[i]).c == step.n.word {
				gone(i)
			}
		}
	}
}

func (f *fight) pile(name string) *[]string {
	switch name {
	case "draw":
		return &f.draw
	case "spent":
		return &f.spent
	case "burnt":
		return &f.burnt
	}
	return &f.hand
}

// picked brings a card chosen from a pile to where it is wanted.
func (r *climb) picked(from *[]string, at int, to string) {
	f, card := r.fight, (*from)[at]
	if to != "top" && len(f.hand) >= handful {
		return
	}
	if to != "copy" {
		*from = without(*from, at)
	}
	if to == "top" {
		f.draw = append(f.draw, card)
	} else {
		f.hand = append(f.hand, card)
	}
}

func (r *climb) kindle(adds []add) {
	f := r.fight
	for _, each := range adds {
		if !f.stands() || r.hp <= 0 {
			return
		}
		switch each.op {
		case "add":
			for range max(0, each.n) {
				r.put(each.c)
			}
		case "copy":
			c := "p"
			if n := len(f.lights); n > 1 {
				c = f.lights[n-2].c
			}
			r.put(c)
		case "fill":
			for range max(0, f.size-len(f.lights)) {
				r.put(each.c)
			}
		}
	}
}

// fire is what keepsakes, twists and lasting cards do when something happens.
// What a trigger did can't set it off again, and where many set off each other
// it ends somewhere.
func (r *climb) fire(on string) { r.fireThen(on, nil) }

func (r *climb) fireThen(on string, later *[]*deed) {
	f := r.fight
	if slices.Contains(f.within, on) {
		return
	}
	f.within = append(f.within, on)
	for i, all := 0, len(r.keeps); i < all; i++ {
		r.goOff(tower.keep(r.keeps[i]).does, on, later)
	}
	for _, twist := range r.twists {
		r.goOff(tower.twist(twist).does, on, later)
	}
	for _, each := range f.always { // those that come meanwhile aren't among them
		if each.on != on || f.fired >= chain || (on != "won" && !f.stands()) || (each.once && each.turn == f.turn) || (each.when != nil && !r.holds(each.when, &atNobody)) {
			continue
		}
		each.n++
		each.turn = f.turn
		if each.every == 0 || each.n%each.every == 0 {
			f.fired++
			r.resolve(each.do, aim{target: -1, by: "keep"})
		}
	}
	f.within = f.within[:len(f.within)-1]
}

func (r *climb) goOff(does []*trigger, on string, later *[]*deed) {
	f := r.fight
	for _, each := range does {
		if each.on != on || f.fired >= chain || (on != "won" && !f.stands()) || (each.once && f.did[each.key] == f.turn) || (each.fightly && f.did[each.key] > 0) ||
			(each.when != nil && !r.holds(each.when, &atNobody)) || !r.counts(each) {
			continue
		}
		if each.once || each.fightly {
			f.did[each.key] = f.turn
		}
		f.fired++
		r.resolve(each.do, aim{target: -1, by: "keep", later: later})
	}
}

/* Playing a card. */

// freeFor is what makes a card cost nothing, or nil.
func (f *fight) freeFor(is *cardFace) *freeing {
	if is.cost > 0 {
		for i := range f.free {
			if each := &f.free[i]; each.n > 0 && (each.c == "" || each.c == is.c) {
				return each
			}
		}
	}
	return nil
}

func (f *fight) costOf(is *cardFace) int {
	if is.x {
		return f.oil
	}
	if f.freeFor(is) != nil {
		return 0
	}
	return is.cost
}

func (r *climb) playable(is *cardFace) bool {
	f := r.fight
	return !is.stuck && f.ask == nil && (is.x || f.costOf(is) <= f.oil) && (is.when == nil || r.holds(is.when, &atNobody))
}

func (r *climb) play(index, target int) {
	f := r.fight
	card := f.hand[index]
	is := face(card)
	free, cost := f.freeFor(is), f.costOf(is)
	f.hand = without(f.hand, index)
	f.oil -= cost
	if free != nil {
		free.n--
	}
	next := &job{card: card, steps: is.do, on: aim{target: target, strong: true, by: "card"}, lights: is.lights}
	if f.twice > 0 {
		f.twice--
		next.steps = slices.Concat(is.do, is.do)
	}
	if is.x {
		next.on.x = cost
		if is.c != "n" && !is.lit {
			next.lights = max(1, cost)
		}
	}
	f.job = next
	r.work()
}

func asks(step *deed) bool {
	switch step.op {
	case "burn", "throw":
		return step.n.is == aNumber
	case "pick":
		return true
	case "shape":
		return step.n.word != "all"
	}
	return false
}

var allOf = map[string]*deed{
	"burn":  {op: "burn", n: arg{is: aWord, word: "all"}},
	"throw": {op: "throw", n: arg{is: aWord, word: "all"}},
}

// work goes on with what is being played, till it is done or asks for a choice.
func (r *climb) work() {
	f := r.fight
	is := f.job
	for len(is.steps) > 0 {
		step := is.steps[0]
		is.steps = is.steps[1:]
		if step.op == "if" {
			does := step.b.does
			if r.holds(step.n.cond, &is.on) {
				does = step.a.does
			}
			is.steps = slices.Concat(does, is.steps)
			continue
		}
		if !asks(step) {
			r.perform(step, &is.on)
			continue
		}
		if !f.stands() || r.hp <= 0 {
			continue
		}
		ask := choice{op: step.op, from: "hand", n: step.n.n}
		if step.op == "pick" {
			ask.from, ask.n, ask.to = step.n.word, step.a.n, step.b.word
		} else if step.op == "shape" {
			ask.n = 1
		}
		from := *f.pile(ask.from)
		left := len(from)
		if step.op == "shape" {
			left = len(spots(from, canPolish))
		}
		if left == 0 || (step.op == "pick" && ask.to != "top" && len(f.hand) >= handful) {
			continue
		}
		// Where there is nothing to choose, it is done.
		if left <= ask.n && step.op != "pick" && step.op != "shape" {
			r.perform(allOf[step.op], &is.on)
			continue
		}
		ask.n = min(ask.n, left)
		f.ask = &ask
		return
	}
	f.job = nil
	if is.card == "" {
		r.kindle(is.on.adds)
		if is.on.by == "vial" {
			r.fire("drink")
		}
		r.after()
		return
	}
	card := face(is.card)
	if !card.lasts {
		if card.once {
			r.burnAway(is.card)
		} else {
			f.spent = append(f.spent, is.card)
		}
	}
	// Its light comes last, so that the lantern follows what the card did.
	adds := is.on.adds
	if is.lights > 0 {
		adds = append([]add{{"add", card.c, is.lights}}, adds...)
	}
	r.kindle(adds)
	f.played++
	switch card.c {
	case "r":
		f.red++
	case "s":
		f.blue++
	case "a":
		f.gold++
	}
	if f.stands() && r.hp > 0 {
		r.fire("play")
		if name := playWord[card.c]; name != "" {
			r.fire(name)
		}
		for _, one := range f.standing() {
			if one.is.count == 0 || one.hp <= 0 || one.asleep > 0 {
				continue
			}
			if one.counted++; one.counted >= one.is.count {
				one.counted = 0
				at := slices.Index(f.foes, one)
				for _, step := range one.is.whenCounted {
					if one.hp > 0 {
						r.foeStep(one, at, step)
					}
				}
			}
		}
	}
	r.after()
}

func (r *climb) after() {
	f := r.fight
	if len(f.due) > 0 {
		r.halve()
	}
	if r.settle() {
		return
	}
	if f.ending {
		r.endTurn()
	}
}

// askable answers whether the choice being asked for can fall on a card.
func (f *fight) askable(at int) bool {
	from := *f.pile(f.ask.from)
	return at < len(from) && (f.ask.op != "shape" || canPolish(from[at]))
}

func (r *climb) answer(at int) {
	f, ask := r.fight, r.fight.ask
	from := f.pile(ask.from)
	switch ask.op {
	case "pick":
		r.picked(from, at, ask.to)
	case "shape":
		f.hand[at] += "+"
	default:
		card := f.hand[at]
		f.hand = without(f.hand, at)
		if ask.op == "burn" {
			r.burnAway(card)
		} else {
			f.spent = append(f.spent, card)
		}
	}
	ask.n--
	if ask.n > 0 && len(*from) > 0 && !(ask.op == "pick" && ask.to != "top" && len(f.hand) >= handful) {
		return
	}
	f.ask = nil
	r.work()
}

func (r *climb) endTurn() {
	f := r.fight
	f.ending = false
	r.fire("end")
	if f.moths > 0 {
		n := 0
		for _, each := range f.lights {
			if each.c != "k" {
				n++
			}
		}
		r.bite(n)
	}
	for _, card := range slices.Clone(f.hand) {
		if held := face(card).held; len(held) > 0 && r.hp > 0 {
			r.resolve(held, aim{target: -1, by: "keep"})
		}
	}
	hand := f.hand
	f.hand = nil
	for _, card := range hand {
		if is := face(card); is.fleeting {
			r.burnAway(card)
		} else if is.keeps || r.more("keephand") != 0 {
			f.hand = append(f.hand, card)
		} else {
			f.spent = append(f.spent, card)
		}
	}
	if f.dim > 0 {
		f.dim--
	}
	if f.frail > 0 {
		f.frail--
	}
	f.surge = 0
	if len(f.due) > 0 {
		r.halve()
	}
	if r.settle() {
		return
	}
	f.theirs = true
	r.foesAct()
	f.theirs = false
	if len(f.due) > 0 {
		r.halve()
	}
	if !r.settle() {
		r.startTurn()
		r.settle()
	}
}

func (r *climb) foesAct() {
	f := r.fight
	for _, one := range slices.Clone(f.foes) {
		at, is := slices.Index(f.foes, one), one.is
		if one.hp <= 0 || at < 0 || r.hp <= 0 {
			continue
		}
		if is.shell == 0 {
			one.guard = 0
		}
		if one.smoulder > 0 {
			r.strike(one, one.smoulder, "smoulder")
			one.smoulder--
			if one.hp <= 0 {
				continue
			}
		}
		if f.shone == 0 && one.asleep == 0 {
			one.might += is.idle
		}
		if one.asleep > 0 {
			one.asleep--
		} else if one.move != "" {
			for _, step := range is.moves[one.move] {
				if one.hp <= 0 || r.hp <= 0 {
					break
				}
				r.foeStep(one, at, step)
			}
			one.step++
		}
		if one.dim > 0 {
			one.dim--
		}
		one.wound = part(one.wound, 2, 3)
	}
}

// foeStep is one thing a foe does, in its turn, at a part of its life, by count, or as it falls.
func (r *climb) foeStep(one *foe, at int, step *deed) {
	f, n := r.fight, step.n.n
	switch step.op {
	case "hit":
		dead := one.hp <= 0
		for i := 0; i < step.a.or(1) && r.hp > 0 && (dead || one.hp > 0); i++ {
			r.hurt(dimmed(n+one.might, one.dim), at)
			if f.thorns > 0 {
				r.strike(one, f.thorns, "thorns")
			}
		}
	case "guard":
		one.guard += n
	case "guardall":
		for _, each := range f.standing() {
			each.guard += n
		}
	case "might":
		one.might += n
	case "mightall":
		for _, each := range f.standing() {
			each.might += n
		}
	case "heal":
		one.heal(n)
	case "healall":
		for _, each := range f.standing() {
			each.heal(n)
		}
	case "thorns":
		one.thorns += n
	case "cleanse":
		one.wound, one.dim, one.smoulder = 0, 0, 0
	case "dim":
		f.dim += n
	case "frail":
		f.frail += n
	case "chain":
		f.nextCards -= n
	case "shade":
		for range max(0, n) {
			r.put("k")
		}
	case "foul":
		for i := len(f.lights) - 1; i >= 0 && n > 0; i-- {
			if f.lights[i].c != "k" {
				f.lights[i].c = "k"
				n--
			}
		}
	case "snuff":
		if step.n.word == "all" {
			n = len(f.lights)
		}
		f.lights = f.lights[:len(f.lights)-max(0, min(n, len(f.lights)))]
	case "call":
		r.call(one, step.n.word)
	case "give":
		for range max(0, step.a.or(1)) {
			f.spent = append(f.spent, step.n.word)
		}
	case "steal":
		if took := min(r.coins, n); took > 0 {
			r.coins -= took
			one.loot += took
		}
	case "flee", "die":
		one.hp = 0
	}
}

func (r *climb) call(by *foe, kind string) {
	f := r.fight
	at := slices.IndexFunc(f.foes, func(each *foe) bool { return each.hp <= 0 })
	if at < 0 && len(f.foes) >= crowd {
		return
	}
	young := r.newFoe(kind, "fight", &floorPlan{}, nil)
	young.might, young.guard = max(young.might, by.might), 0
	if at < 0 {
		f.foes = append(f.foes, young)
	} else {
		f.foes[at] = young
	}
	r.aim(young)
}

// saved is what keeps one from falling, once.
func (r *climb) saved() bool {
	if at := slices.IndexFunc(r.vials, func(name string) bool { return tower.vials.of[name].auto == "fall" }); at >= 0 {
		life := tower.vials.of[r.vials[at]].life
		r.vials = without(r.vials, at)
		r.hp = max(1, part(r.most, life, 100))
		return true
	}
	for _, name := range r.keeps {
		if life := tower.keep(name).more["revive"]; life != 0 && r.tally[name+"!"] == 0 {
			r.tally[name+"!"] = 1
			r.hp = max(1, part(r.most, life, 100))
			return true
		}
	}
	if r.plan.revive == 0 || (r.plan.revive == 2 && r.risen > 0) { // 1: always, 2: once
		return false
	}
	r.risen++
	r.hp = part(r.most, 1, 2)
	return true
}

// settle answers whether the fight is over.
func (r *climb) settle() bool {
	if r.hp <= 0 && !r.saved() {
		r.at = "over"
		return true
	}
	f := r.fight
	if f.stands() {
		return false
	}
	c, kind := mix(r.seed, 5, r.floor, f.second), f.kind
	act, _ := r.actOf(r.floor)
	r.fire("won")
	r.hp = max(1, r.hp) // nobody falls to what they won by
	// On the darkest nights another waits behind the last.
	if kind == "boss" && r.more("two") > 0 && act == 3 && f.second == 0 {
		r.begin(r.bossGroup(act, 1), "boss")
		r.fight.second = 1
		return true
	}
	r.fight = nil
	last, rows := r.floor == r.floors(), r.plan.rows != nil
	if rows && !last {
		coins := tower.coins[kind]
		n := coins[0] + c.roll(coins[1]-coins[0]+1)
		if kind != "event" {
			poor := 0
			if r.plan.start == nil {
				poor = r.dark.poor
			}
			n = part(n, 100-poor, 100)
		}
		r.gainCoins(n)
		if !r.plan.noVials && c.roll(100) < 35 && len(r.vials) < r.vialRoom() {
			r.takeVial(r.pickVial(&c))
		}
	}
	if last || kind == "event" {
		r.onward()
		return true
	}
	if kind == "boss" {
		r.fireWay("boss")
		r.heal(part(r.most-r.hp, 100-r.dark.weary, 100))
		r.given = r.keepOffer(&c, "boss", 3)
	} else if kind == "elite" && rows {
		r.given = r.keepOffer(&c, "chest", 3)
	}
	if kind == "fight" && r.more("hunt") > 0 {
		r.given = r.keepOffer(&c, "chest", 1)
	}
	if len(r.given) == 0 || kind != "fight" {
		r.offer = r.cardOffer(&c, kind)
	}
	r.onward()
	return true
}

func (r *climb) polish(at int) {
	r.deck[at] += "+"
	r.fireWay("polish")
}

// takes answers whether a deck's card can be cut, polished, copied or changed for another.
func (r *climb) takes(what string, at int) bool {
	if at < 0 || at >= len(r.deck) {
		return false
	}
	switch what {
	case "polish":
		return canPolish(r.deck[at])
	case "copy":
		return face(r.deck[at]).kind != "burden"
	case "cut":
		return len(r.deck) > fewest
	}
	return true
}

func (r *climb) change(what string, at int) {
	card := r.deck[at]
	switch what {
	case "polish":
		r.polish(at)
	case "cut":
		r.deck = without(r.deck, at)
	case "copy":
		r.gainCard(card)
	case "change":
		r.deck = without(r.deck, at)
		c, tier := r.wayChance(10), max(1, min(3, face(card).tier))
		if face(card).kind != "" {
			tier = 1
		}
		to := pick(filtered(r.cardsOf(tier, false), func(name string) bool { return name != nameOf(card) }), &c)
		if strings.HasSuffix(card, "+") && canPolish(to) {
			to += "+"
		}
		r.gainCard(to)
	}
}

// sparkHere answers whether a fight as strong as this still has an ember to give, for the way into the last act.
func (r *climb) sparkHere() bool {
	if !r.plan.sparks || r.around() > 0 || r.fight == nil || (r.fight.kind != "elite" && r.fight.kind != "boss") {
		return false
	}
	act, _ := r.actOf(r.floor)
	return act < 4 && !slices.Contains(r.sparks, act)
}

// readMove takes a move apart: a letter and up to two numbers, -1 where there is none.
func readMove(move string) (what byte, a, b int, is bool) {
	if len(move) == 0 || len(move) > 5 || move[0] < 'a' || move[0] > 'z' {
		return 0, 0, 0, false
	}
	first, second, two := strings.Cut(move[1:], ".")
	what, a, b = move[0], -1, -1
	if first == "" {
		return what, a, b, !two
	}
	if len(first) > 2 || (len(first) == 2 && first[0] == '0') || (two && len(second) != 1) {
		return 0, 0, 0, false
	}
	for _, digit := range first + second {
		if digit < '0' || digit > '9' {
			return 0, 0, 0, false
		}
	}
	a, _ = strconv.Atoi(first)
	if two {
		b = int(second[0] - '0')
	}
	return what, a, b, true
}

// bears answers whether a way can be gone: one that might take the last of one's
// life, or more coins than there are, is shut, by chance too.
func (r *climb) bears(does []*deed) bool {
	for _, step := range does {
		switch step.op {
		case "hp":
			if r.hp+step.n.n <= 0 {
				return false
			}
		case "coins":
			if r.coins+step.n.n < 0 {
				return false
			}
		case "odds":
			if !r.bears(step.a.does) || !r.bears(step.b.does) {
				return false
			}
		}
	}
	return true
}

// can answers whether a move can be made now.
func (r *climb) can(what byte, a, b int) bool {
	bare, single, f := a < 0, a >= 0 && b < 0, r.fight
	if r.at == "over" {
		return false
	}
	switch what {
	case 'x':
		return bare
	case 'd':
		return single && a < len(r.vials) && (f == nil || f.ask == nil)
	}
	switch r.at {
	case "fight":
		if f.ask != nil {
			return what == 'h' && single && f.askable(a)
		}
		aims := false
		switch {
		case what == 'e':
			return bare
		case bare:
			return false
		case what == 'p' && a < len(f.hand) && r.playable(face(f.hand[a])):
			aims = face(f.hand[a]).aimed
		case what == 'q' && a < len(r.vials) && tower.vials.of[r.vials[a]].auto == "":
			aims = tower.vials.of[r.vials[a]].aimed
		default:
			return false
		}
		if aims {
			return f.foeAt(b) != nil
		}
		return single
	case "twist":
		return what == 'z' && single && a < len(r.offer)
	case "map":
		return what == 'g' && single && r.canGo(a)
	case "cards":
		return what == 'c' && ((bare && len(r.deck) >= fewest) || (single && a < len(r.offer)))
	case "keep":
		return what == 'k' && (bare || (single && a < len(r.given)))
	case "rest":
		return (what == 'r' && bare && r.more("norest") == 0) || (what == 's' && bare) || (what == 'u' && single && r.more("nopolish") == 0 && r.takes("polish", a))
	case "shop":
		if what == 'n' {
			return bare
		}
		if !single {
			return false
		}
		wares := []ware(nil)
		switch what {
		case 't':
			return r.shop.cut > 0 && r.shop.cut <= r.coins && r.takes("cut", a)
		case 'b':
			wares = r.shop.cards
		case 'w':
			wares = r.shop.keeps
		case 'v':
			wares = r.shop.vials
		}
		return a < len(wares) && wares[a].cost > 0 && wares[a].cost <= r.coins && (what != 'v' || len(r.vials) < r.vialRoom())
	case "event":
		is := tower.events.of[r.event]
		if what != 'o' || !single || is == nil || a >= len(is.ways) {
			return false
		}
		way := &is.ways[a]
		if way.need != nil && !r.wayHolds(way.need) {
			return false
		}
		return r.bears(way.do)
	case "choose":
		return what == 'h' && single && r.takes(r.choose, a)
	}
	return false
}

// act makes a move, and answers whether it could be made.
func (r *climb) act(move string) bool {
	what, a, b, is := readMove(move)
	if !is || !r.can(what, a, b) {
		return false
	}
	r.moves++
	if r.fight != nil {
		r.fight.fired = 0
	}
	pay := func(wares []ware) string {
		r.coins -= wares[a].cost
		wares[a].cost = 0
		return wares[a].name
	}
	switch what {
	case 'x':
		r.done = r.at != "fight"
		r.at, r.fight = "over", nil
	case 'p':
		r.play(a, b)
	case 'q':
		steps := tower.vials.of[r.vials[a]].do
		r.vials = without(r.vials, a)
		r.fight.job = &job{steps: steps, on: aim{target: b, by: "vial"}}
		r.work()
	case 'd':
		r.vials = without(r.vials, a)
	case 'e':
		r.endTurn()
	case 'g':
		r.path = append(r.path, a)
		r.arrive()
	case 'k':
		given := r.given
		r.given = nil
		if a >= 0 {
			r.takeKeep(given[a])
		}
		r.onward()
	case 'c':
		offer := r.offer
		r.offer = nil
		if a >= 0 {
			if at := r.leaves(offer[a]); at >= 0 {
				r.deck = slices.Delete(slices.Clone(r.deck), at, at+1)
			}
			times := 1
			if r.floor > 0 {
				times += r.more("threefold")
			}
			for range times {
				r.gainCard(offer[a])
			}
		}
		r.onward()
	case 'r':
		cold := 0
		if r.plan.start == nil {
			cold = r.dark.cold
		}
		r.heal(part(r.most, max(0, 30+r.more("rest")-cold), 100))
		r.onward()
	case 's':
		r.heal(part(r.most, 1, 10))
		r.embers = 2 - r.dark.scant
		r.onward()
	case 'u':
		r.polish(a)
		r.onward()
	case 'z':
		twist := r.offer[a]
		r.offer = nil
		r.turnTo(twist)
		r.onward()
	case 'b':
		r.gainCard(pay(r.shop.cards))
		r.onward()
	case 'w':
		r.takeKeep(pay(r.shop.keeps))
		r.onward()
	case 'v':
		r.takeVial(pay(r.shop.vials))
	case 't':
		r.coins -= r.shop.cut
		r.shop.cut = 0
		r.cuts++
		r.change("cut", a)
	case 'n':
		r.back = ""
		r.onward()
	case 'o':
		r.todo = slices.Concat(r.todo, tower.events.of[r.event].ways[a].do)
		r.onward()
	case 'h':
		if r.fight != nil {
			r.answer(a)
			break
		}
		chosen := r.choose
		r.choose = ""
		r.change(chosen, a)
		r.onward()
	}
	// A fight can be over as it begins, and one can fall on the way.
	for r.at == "fight" && r.fight.ask == nil && r.settle() {
	}
	if r.hp <= 0 && r.at != "over" && !r.saved() {
		r.at = "over"
	}
	return true
}

func (r *climb) climbed() int {
	// The floor one stands on counts once nothing is left to be fought there.
	if r.won || r.done || r.at != "fight" && r.at != "over" {
		return r.floor
	}
	return max(0, r.floor-1)
}

// score counts floors climbed, the light of the best shine, and at the top what
// is left of life and how few turns it took.
func (r *climb) score() int {
	base := r.climbed()*100 + min(r.best, r.plan.light)*2 + len(r.sparks)*100
	if r.won {
		base += part(r.hp*600, 1, max(1, r.most)) + max(0, r.plan.par-r.turns)*10
		if r.floor > 50 {
			base += 2000
		} else {
			base += 500
		}
	}
	return floorDiv(base*r.dark.pay, 100)
}
