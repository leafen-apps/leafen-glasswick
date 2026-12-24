package main

import (
	"encoding/json"
	"fmt"
	"hash/fnv"
	"os"
	"strings"
	"testing"
)

func (r *climb) sum() uint32 {
	list := func(all []string) string { return strings.Join(all, ",") }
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
		lights := ""
		for _, each := range f.lights {
			lights += each.c
		}
		parts := []string{}
		for _, n := range []int{f.turn, f.oil, f.guard, f.might, f.dim, f.sun, f.eye, f.halo, f.nextCards, f.nextOil} {
			parts = append(parts, fmt.Sprint(n))
		}
		parts = append(parts, lights, list(f.hand), list(f.draw), list(f.spent))
		for _, one := range f.foes {
			move := ""
			if one.hp > 0 {
				move = one.move
			}
			parts = append(parts, fmt.Sprintf("%s,%d,%d,%d,%d,%d,%d,%s", one.kind, one.hp, one.guard, one.wound, one.dim, one.might, one.thorns, move))
		}
		fighting = strings.Join(parts, ";")
	}
	parts := []string{r.at}
	for _, n := range []int{r.floor, r.hp, r.most, r.coins} {
		parts = append(parts, fmt.Sprint(n))
	}
	parts = append(parts, list(r.deck), list(r.keeps), list(r.vials), list(r.offer), list(r.given), r.event, r.choose)
	for _, n := range []int{r.turns, r.shines, r.best, r.score()} {
		parts = append(parts, fmt.Sprint(n))
	}
	h := fnv.New32a()
	h.Write([]byte(strings.Join(append(parts, shop, fighting), "|")))
	return h.Sum32()
}

// The screen's rules and these come to the same after every move.
func TestSameAsTheScreen(t *testing.T) {
	file, err := os.ReadFile("../tests/climbs.json")
	if err != nil {
		t.Fatal(err)
	}
	kept := []struct {
		Seed  uint32
		Climb string
		Night int
		Twist string
		Free  bool
		Moves string
		Sums  []uint32
		Score int
	}{}
	if err := json.Unmarshal(file, &kept); err != nil {
		t.Fatal(err)
	}
	for i, was := range kept {
		r := newClimb(was.Seed, was.Climb, was.Night, was.Twist, was.Free)
		if r.sum() != was.Sums[0] {
			t.Fatalf("climb %d begins otherwise", i)
		}
		for n, move := range strings.Fields(was.Moves) {
			if at := r.at; !r.act(move) || r.sum() != was.Sums[n+1] {
				t.Fatalf("climb %d (%s) differs after move %d, %s at %s, floor %d", i, was.Climb, n, move, at, r.floor)
			}
		}
		if r.at != "over" || r.score() != was.Score {
			t.Fatalf("climb %d ends with %d, not %d", i, r.score(), was.Score)
		}
	}
}

func TestRefusesWhatCantBeDone(t *testing.T) {
	r := newClimb(7, "full", 0, "", false)
	for _, move := range []string{"", "e", "p0.0", "g9", "g", "g00", "z0", "c0", "xx", "g0.0", "G0", "n", "g-1"} {
		if r.act(move) {
			t.Errorf("%q was done on the map", move)
		}
	}
	if !r.act("g0") || r.at != "fight" {
		t.Fatal("the first floor is a fight")
	}
	for _, move := range []string{"p9", "p0.7", "q0", "g0", "c", "r", "p", "e0", "p0.0.0"} {
		if r.act(move) {
			t.Errorf("%q was done in a fight", move)
		}
	}
	if r.score() != 0 || !r.act("x") || r.score() != 0 || r.act("e") {
		t.Error("a climb given up at once is worth nothing, and is over")
	}
}
