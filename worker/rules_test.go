package main

import (
	"encoding/json"
	"fmt"
	"hash/fnv"
	"math/rand/v2"
	"os"
	"slices"
	"strings"
	"testing"
)

func (r *climb) sum() uint32 {
	list := func(all []string) string { return strings.Join(all, ",") }
	numbers := func(all ...int) []string {
		said := []string{}
		for _, n := range all {
			said = append(said, fmt.Sprint(n))
		}
		return said
	}
	shop, fighting := "", ""
	if r.shop != nil {
		wares := []string{}
		for _, some := range [][]ware{r.shop.cards, r.shop.keeps, r.shop.vials} {
			for _, each := range some {
				wares = append(wares, fmt.Sprint(each.name, each.cost))
			}
		}
		shop = list(wares) + fmt.Sprint(r.shop.cut)
	}
	if f := r.fight; f != nil {
		lights, asked, tolls := "", "", []int{}
		for _, each := range f.lights {
			lights += each.c
		}
		for _, each := range f.tolls {
			tolls = append(tolls, each.in)
		}
		if f.ask != nil {
			asked = fmt.Sprint(f.ask.op, f.ask.from, f.ask.n)
		}
		parts := numbers(f.turn, f.oil, f.guard, f.might, f.dim, f.sun, f.eye, f.halo, f.nextCards, f.nextOil, f.firm, f.surge, f.frail, f.lamp,
			f.moths, f.glass, f.twice, f.hurts, len(f.free), len(f.nexts), len(f.always))
		parts = append(parts, list(numbers(tolls...)), asked, list(f.burnt), lights, list(f.hand), list(f.draw), list(f.spent))
		for _, one := range f.foes {
			move := ""
			if one.hp > 0 {
				move = one.move
			}
			parts = append(parts, list(append(append([]string{one.kind}, numbers(one.hp, one.guard, one.wound, one.dim, one.might, one.thorns,
				one.smoulder, one.asleep, one.counted, one.loot)...), move)))
		}
		fighting = strings.Join(parts, ";")
	}
	parts := append([]string{r.at}, numbers(r.floor, r.hp, r.most, r.coins)...)
	parts = append(parts, list(r.deck), list(r.keeps), list(r.vials), list(r.offer), list(r.given), r.event, r.choose)
	parts = append(parts, numbers(r.turns, r.shines, r.best, r.score())...)
	parts = append(parts, list(numbers(r.sparks...)), fmt.Sprint(len(r.todo)))
	h := fnv.New32a()
	h.Write([]byte(strings.Join(append(parts, shop, fighting), "|")))
	return h.Sum32()
}

type played struct {
	Seed   uint32
	Climb  string
	Hero   string
	Night  int
	Twists []string
	Free   bool
	Long   bool
	Moves  string
	Sums   []uint32
	Score  int
}

func (was *played) begin() *climb {
	r := newClimb(was.Seed, setting{climb: was.Climb, hero: was.Hero, night: was.Night, twists: was.Twists, free: was.Free})
	if was.Long {
		r.hp, r.most = 900, 900
	}
	return r
}

func readPlayed(t testing.TB) (all []played) {
	file, err := os.ReadFile("../tests/climbs.json")
	if err == nil {
		err = json.Unmarshal(file, &all)
	}
	if err != nil {
		t.Fatal(err)
	}
	return all
}

// The screen's rules and these come to the same after every move.
func TestSameAsTheScreen(t *testing.T) {
	for i, was := range readPlayed(t) {
		r := was.begin()
		if r.sum() != was.Sums[0] {
			t.Errorf("climb %d (%s, %s) begins otherwise", i, was.Climb, was.Hero)
			continue
		}
		for n, move := range strings.Fields(was.Moves) {
			if at := r.at; !r.act(move) || r.sum() != was.Sums[n+1] {
				t.Errorf("climb %d (%s, %s) differs after move %d, %s at %s, floor %d", i, was.Climb, was.Hero, n, move, at, r.floor)
				break
			}
		}
		if !t.Failed() && r.score() != was.Score {
			t.Errorf("climb %d ends with %d, not %d", i, r.score(), was.Score)
		}
	}
}

// A climb gone on with from the map is the same one.
func TestGoesOnFromAMark(t *testing.T) {
	for i, was := range readPlayed(t) {
		if i%3 > 0 {
			continue
		}
		r, stops := was.begin(), 0
		for n, move := range strings.Fields(was.Moves) {
			if mark := r.marked(); mark != "" {
				stops++
				if r = climbAt(was.Seed, setting{climb: was.Climb, hero: was.Hero, night: was.Night}, mark); r.marked() != mark {
					t.Fatalf("climb %d is marked otherwise", i)
				}
			}
			if !r.act(move) || r.sum() != was.Sums[n+1] {
				t.Fatalf("climb %d (%s) goes on otherwise after move %d, %s", i, was.Climb, n, move)
			}
		}
		if stops == 0 && tower.climbs.of[was.Climb].rows != nil {
			t.Errorf("climb %d was never on the map", i)
		}
	}
}

func TestRefusesWhatCantBeDone(t *testing.T) {
	r := newClimb(7, setting{climb: "full", hero: tower.heroes.names[0]})
	for _, move := range []string{"", "e", "p0.0", "g9", "g", "g00", "z0", "c0", "xx", "g0.0", "G0", "n", "g-1", "g+1", "g0.", "g.0", "g 0", "g0 ", "g100", "o0", "h0", "f", "d0", "ģ0", "x0"} {
		if r.act(move) {
			t.Errorf("%q was done on the map", move)
		}
	}
	if !r.act("g0") || r.at != "fight" {
		t.Fatal("the first floor is a fight")
	}
	for _, move := range []string{"p9", "p0.7", "q0", "g0", "c", "r", "p", "e0", "p0.0.0", "p99", "p0.10", "q99.9", "h0", "n", "f"} {
		if r.act(move) {
			t.Errorf("%q was done in a fight", move)
		}
	}
	if r.moves != 1 {
		t.Error("what was refused was counted")
	}
	if r.score() != 0 || !r.act("x") || r.score() != 0 || r.act("e") || r.act("x") || r.act("d0") {
		t.Error("a climb given up at once is worth nothing, and is over")
	}
}

func TestRefusesWhatCantBePaidOrPlayed(t *testing.T) {
	r := newClimb(7, setting{climb: "full", hero: tower.heroes.names[0]})
	r.act("g0")
	r.fight.oil = 0
	for at, card := range r.fight.hand {
		if is := face(card); is.cost > 0 && (r.act(fmt.Sprintf("p%d", at)) || r.act(fmt.Sprintf("p%d.0", at))) {
			t.Errorf("%s was played with no oil", card)
		}
	}
	r.fight, r.at, r.coins = nil, "shop", 10
	r.shop = &shop{cards: []ware{{r.deck[0], 11}, {r.deck[0], 0}, {r.deck[0], 10}}, cut: 11}
	for _, move := range []string{"b0", "b1", "b3", "b", "w0", "v0", "t0", "c0", "n0"} {
		if r.act(move) {
			t.Errorf("%q was done in the shop", move)
		}
	}
	if !r.act("b2") || r.coins != 0 || r.act("b2") {
		t.Error("a card is bought once, for what it costs")
	}
}

// No move brings the rules down, whatever is sent, and none that is refused changes anything.
func TestNothingSentBreaksIt(t *testing.T) {
	c := rand.New(rand.NewPCG(1, 2))
	kinds, heroes, twists := tower.climbs.names, tower.heroes.names, tower.twists.names
	const signs = "pqdegckrusfzbwvtnohxpppppee09.-+ "
	for i := range 400 {
		with := setting{climb: kinds[i%len(kinds)], hero: heroes[i%len(heroes)], night: c.IntN(len(tower.nights)), free: i%5 == 0}
		if i%2 == 0 && !with.free && tower.climbs.of[with.climb].start == nil {
			with.twists = []string{twists[c.IntN(len(twists))], twists[c.IntN(len(twists))]}
		}
		r := newClimb(c.Uint32(), with)
		if i%3 == 0 {
			r.hp, r.most = 5000, 5000
		}
		for range 3000 {
			move := ""
			if c.IntN(8) == 0 {
				for range c.IntN(8) {
					move += string(signs[c.IntN(len(signs))])
				}
			} else {
				move = string("pppppqdegckrusfzbwvtnohe"[c.IntN(24)])
				if c.IntN(6) > 0 {
					move += fmt.Sprint(c.IntN(12))
				}
				if (move[0] == 'p' || move[0] == 'q') && c.IntN(3) > 0 {
					move += fmt.Sprintf(".%d", c.IntN(5))
				}
			}
			if before := r.moves; !r.act(move) && r.moves != before {
				t.Fatalf("%q was refused and yet counted", move)
			}
			if r.at == "over" {
				break
			}
			if r.hp <= 0 {
				t.Fatalf("one goes on at %s with no life after %q", r.at, move)
			}
		}
	}
}

// What the rules take for granted of the tower, wherever it grows.
func TestTowerHoldsWhatTheRulesNeed(t *testing.T) {
	for name, hero := range tower.heroes.of {
		for _, c := range []string{"r", "s", "a"} {
			if len(hero.shine[c]) != 6 {
				t.Errorf("%s: a run of %s can be 0 to 5 long", name, c)
			}
		}
	}
	for _, kinds := range []map[string]*foeKind{tower.foes, tower.hards} {
		for name, is := range kinds {
			if len(is.plan) == 0 && len(is.odds) < 2 {
				t.Errorf("%s has nothing to do", name)
			}
		}
	}
	for name, plan := range tower.climbs.of {
		if !slices.Contains(tower.climbs.names, name) || (plan.rows == nil) == (plan.floors == nil) {
			t.Errorf("%s has rows or floors", name)
		}
		for act := range plan.acts {
			if plan.start == nil && !slices.ContainsFunc(tower.events.names, func(event string) bool { return slices.Contains(tower.events.of[event].acts, plan.acts[act][0]) }) && act < 3 {
				t.Errorf("%s: act %d has no meetings", name, act+1)
			}
		}
	}
}

func BenchmarkClimb(b *testing.B) {
	longest := played{}
	for _, was := range readPlayed(b) {
		if len(was.Moves) > len(longest.Moves) {
			longest = was
		}
	}
	moves := strings.Fields(longest.Moves)
	b.ReportMetric(float64(len(moves)), "moves")
	for b.Loop() {
		r := longest.begin()
		for _, move := range moves {
			r.act(move)
		}
	}
}

func BenchmarkReadTower(b *testing.B) {
	for b.Loop() {
		readTower(towerFile)
	}
}
