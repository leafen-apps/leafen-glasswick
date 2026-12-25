package main

// What there is to see and to do in the tower, looked for as a climb is played
// again: the cards, keepsakes, vials and foes met, and the deeds done.

import "strings"

// feat is a deed: so much of what, at least or at most, where, and by whom.
type feat struct {
	name, what, when, kind, hero, climb string // when: "move", "fight" (one won), "end" or "top"
	least, most, night                  int    // most is -1 where there is no such bound
}

func readFeats(from value) []feat {
	all := []feat{}
	for i, name := range from.keys {
		is := from.all[i]
		all = append(all, feat{name, is.at("what").word, is.at("when").word, is.at("kind").word, is.at("hero").word, is.at("climb").word,
			is.at("least").n, is.at("most").or(-1), is.at("night").n})
	}
	return all
}

// watch looks on while a climb is played.
type watch struct {
	found map[string]bool
	did   map[string]bool
	news  []string // what was found, in order, and not known before
	deeds []string
	hero  bool // deeds count here
}

func newWatch(found, deeds string, counts bool) *watch {
	w := &watch{found: map[string]bool{}, did: map[string]bool{}, hero: counts}
	for _, each := range strings.Fields(found) {
		w.found[each] = true
	}
	for _, each := range strings.Fields(deeds) {
		w.did[each] = true
	}
	return w
}

func (w *watch) find(name string) {
	if name = nameOf(name); name != "" && !w.found[name] {
		w.found[name] = true
		w.news = append(w.news, name)
	}
}

func (w *watch) wares(all []ware) {
	for _, each := range all {
		w.find(each.name)
	}
}

// look sees what stands before the climber.
func (w *watch) look(r *climb) {
	for _, list := range [][]string{r.deck, r.keeps, r.vials, r.given} {
		for _, each := range list {
			w.find(each)
		}
	}
	for _, each := range r.offer {
		if tower.faces[each] != nil { // or it is a twist
			w.find(each)
		}
	}
	if r.shop != nil {
		w.wares(r.shop.cards)
		w.wares(r.shop.keeps)
		w.wares(r.shop.vials)
	}
	if f := r.fight; f != nil {
		for _, one := range f.foes {
			w.find(one.kind)
		}
		for _, list := range [][]string{f.hand, f.draw, f.spent, f.burnt} {
			for _, each := range list {
				w.find(each)
			}
		}
	}
}

func (w *watch) deed(r *climb, f *fight, when string, blow int) {
	if !w.hero {
		return
	}
	for i := range tower.feats {
		is := &tower.feats[i]
		if is.when != when || w.did[is.name] || (is.hero != "" && is.hero != r.hero) || (is.climb != "" && is.climb != r.kind) || r.night < is.night {
			continue
		}
		if is.kind != "" && (f == nil || f.kind != is.kind) {
			continue
		}
		if n := measure(r, f, is.what, blow); n >= is.least && (is.most < 0 || n <= is.most) {
			w.did[is.name] = true
			w.deeds = append(w.deeds, is.name)
		}
	}
}

// measure answers how much of something there is now.
func measure(r *climb, f *fight, what string, blow int) int {
	of := func(has func(is *cardFace, card string) bool) (n int) {
		for _, card := range r.deck {
			if has(face(card), card) {
				n++
			}
		}
		return n
	}
	switch what {
	case "act":
		act, _ := r.actOf(max(1, r.floor))
		return act
	case "floor":
		return r.floor
	case "life":
		return r.hp
	case "most":
		return r.most
	case "vials":
		return len(r.vials)
	case "whole":
		return r.hp * 100 / max(1, r.most)
	case "light":
		return r.best
	case "blow":
		return blow
	case "coins":
		return r.coins
	case "keeps":
		return len(r.keeps)
	case "deck":
		return len(r.deck)
	case "turns":
		return r.turns
	case "burdens":
		return of(func(is *cardFace, _ string) bool { return is.kind == "burden" })
	case "dull":
		return of(func(is *cardFace, card string) bool { return is.kind == "" && !strings.HasSuffix(card, "+") })
	case "polished":
		return of(func(_ *cardFace, card string) bool { return strings.HasSuffix(card, "+") })
	case "reds":
		return of(func(is *cardFace, _ string) bool { return is.c == "r" })
	case "rare":
		return of(func(is *cardFace, _ string) bool { return is.tier == 3 })
	}
	if f == nil {
		return 0
	}
	most := func(of func(*foe) int) (n int) {
		for _, one := range f.foes {
			if one.hp > 0 {
				n = max(n, of(one))
			}
		}
		return n
	}
	switch what {
	case "hurts":
		return f.hurts
	case "turn":
		return f.turn
	case "shone":
		return f.shone
	case "oil":
		return f.oil
	case "fell":
		return f.fell
	case "dim":
		return most(func(one *foe) int { return one.dim })
	case "guard":
		return f.guard
	case "might":
		return f.might
	case "thorns":
		return f.thorns
	case "played":
		return f.played
	case "hand":
		return len(f.hand)
	case "burnt":
		return len(f.burnt)
	case "lit":
		return len(f.lights)
	case "moths":
		return f.moths
	case "glass":
		return f.glass
	case "tolls":
		return len(f.tolls)
	case "smoulder":
		return most(func(one *foe) int { return one.smoulder })
	case "wound":
		return most(func(one *foe) int { return one.wound })
	}
	return 0
}

// play makes a move under watch: false where it can't be made.
func (w *watch) play(r *climb, move string) bool {
	f, had := r.fight, []int{}
	if f != nil {
		for _, one := range f.foes {
			had = append(had, one.hp)
		}
	}
	if !r.act(move) {
		return false
	}
	w.look(r)
	blow, fell := 0, 0
	if f != nil {
		for i, was := range had {
			blow = max(blow, was-max(0, f.foes[i].hp))
			if was > 0 && f.foes[i].hp <= 0 {
				fell++
			}
		}
	}
	if f != nil {
		f.fell = fell
	}
	w.deed(r, f, "move", blow)
	if f != nil && r.fight != f && move != "x" && (r.at != "over" || r.won) {
		w.deed(r, f, "fight", blow)
	}
	if r.at == "over" {
		w.deed(r, f, "end", blow)
		if r.won {
			w.deed(r, f, "top", blow)
		}
	}
	return true
}

// by is who ended the climb: the greatest of those still standing, or "".
func by(f *fight) string {
	name, most := "", 0
	if f != nil {
		for _, one := range f.foes {
			if one.hp > 0 && one.most > most {
				name, most = one.kind, one.most
			}
		}
	}
	return name
}
