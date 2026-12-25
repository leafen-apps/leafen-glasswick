package main

// A climb between two floors, in few words: it is kept beside the moves, so that
// a long climb needn't be played again from its first floor at each save. What
// is worked out from the seed isn't in it.

import "encoding/json"

type mark struct {
	Path   []int          `json:"path"`
	Twists []string       `json:"twists"`
	HP     [3]int         `json:"hp"` // life, the most of it, coins
	Deck   []string       `json:"deck"`
	Keeps  []string       `json:"keeps"`
	Vials  []string       `json:"vials"`
	Last   []string       `json:"last"`
	Sparks []int          `json:"sparks"`
	Tally  map[string]int `json:"tally"`
	Counts [9]int         `json:"counts"`
	Shown  []string       `json:"shown,omitempty"`
}

// marked is the climb as it stands on the map, or "" anywhere else.
func (r *climb) marked() string {
	if r.at != "map" || r.fight != nil {
		return ""
	}
	said, err := json.Marshal(mark{r.path, r.twists, [3]int{r.hp, r.most, r.coins}, r.deck, r.keeps, r.vials, r.last, r.sparks, r.tally,
		[9]int{r.floor, r.embers, r.risen, r.cuts, r.luck, r.turns, r.shines, r.best, r.moves}, r.shown})
	if err != nil {
		return ""
	}
	return string(said)
}

// climbAt goes on from a mark, or begins where there is none.
func climbAt(seed uint32, with setting, said string) *climb {
	was := mark{}
	if said == "" || json.Unmarshal([]byte(said), &was) != nil {
		return newClimb(seed, with)
	}
	r := &climb{seed: seed, kind: with.climb, hero: with.hero, night: with.night, at: "map", path: was.Path, twists: was.Twists,
		hp: was.HP[0], most: was.HP[1], coins: was.HP[2], deck: was.Deck, keeps: was.Keeps, vials: was.Vials, last: was.Last, shown: was.Shown, sparks: was.Sparks, tally: was.Tally,
		floor: was.Counts[0], embers: was.Counts[1], risen: was.Counts[2], cuts: was.Counts[3], luck: was.Counts[4],
		turns: was.Counts[5], shines: was.Counts[6], best: was.Counts[7], moves: was.Counts[8]}
	if r.tally == nil {
		r.tally = map[string]int{}
	}
	r.find()
	return r
}
