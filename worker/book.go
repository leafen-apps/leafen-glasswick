//go:build wasip1

package main

// A person's book: what they met in the tower, the deeds they did, and the
// climbs that lie behind them, with the deck and the keepsakes of each.

import (
	"slices"
	"strings"
	"time"
)

const pastKept = 50

type pastClimb struct {
	Slot   string   `json:"slot"`
	Seed   uint32   `json:"seed"`
	Climb  string   `json:"climb"`
	Hero   string   `json:"hero"`
	Night  int      `json:"night"`
	Twists []string `json:"twists"`
	Score  int      `json:"score"`
	Floor  int      `json:"floor"`
	Won    bool     `json:"won"`
	Foe    string   `json:"foe"` // who ended it
	Turns  int      `json:"turns"`
	Deck   []string `json:"deck"`
	Keeps  []string `json:"keeps"`
}

type book struct {
	Found []string    `json:"found"`
	Deeds []string    `json:"deeds"`
	Past  []pastClimb `json:"past"` // the newest first
}

func words(said string) []string { return append([]string{}, strings.Fields(said)...) }

func readBook(person string) (book, error) {
	is := book{Found: []string{}, Deeds: []string{}, Past: []pastClimb{}}
	found, err := rows(`SELECT found, deeds FROM players WHERE person = ?`, person)
	if err != nil {
		return is, err
	}
	if len(found) == 1 {
		is.Found, is.Deeds = words(text(found[0][0])), words(text(found[0][1]))
	}
	found, err = rows(`SELECT slot, seed, climb, hero, night, twists, score, floor, won, foe, turns, deck, keeps FROM past WHERE person = ? ORDER BY id DESC`, person)
	for _, row := range found {
		is.Past = append(is.Past, pastClimb{Slot: text(row[0]), Seed: uint32(number(row[1])), Climb: text(row[2]), Hero: text(row[3]), Night: number(row[4]),
			Twists: append([]string{}, listed(text(row[5]))...), Score: number(row[6]), Floor: number(row[7]), Won: number(row[8]) == 1, Foe: text(row[9]), Turns: number(row[10]),
			Deck: words(text(row[11])), Keeps: words(text(row[12]))})
	}
	return is, err
}

// openWatch begins to look on, knowing what the person has.
func openWatch(person, slot string) (*watch, error) {
	found, err := rows(`SELECT found, deeds FROM players WHERE person = ?`, person)
	if err != nil || len(found) == 0 {
		return newWatch("", "", false), err
	}
	return newWatch(text(found[0][0]), text(found[0][1]), slot != "own"), nil
}

// seenSteps keep what was seen that wasn't known before.
func seenSteps(person string, w *watch) []sqlStep {
	steps := []sqlStep{}
	if len(w.news) > 0 {
		steps = append(steps, sqlExec(`UPDATE players SET found = trim(found || ' ' || ?) WHERE person = ?`, strings.Join(w.news, " "), person))
	}
	if len(w.deeds) > 0 {
		steps = append(steps, sqlExec(`UPDATE players SET deeds = trim(deeds || ' ' || ?) WHERE person = ?`, strings.Join(w.deeds, " "), person))
	}
	return steps
}

// untop takes back the deeds of a top reached just now.
func (w *watch) untop() {
	w.deeds = slices.DeleteFunc(w.deeds, func(name string) bool {
		return slices.ContainsFunc(tower.feats, func(is feat) bool { return is.name == name && is.when == "top" })
	})
}

// lifeDeeds are those done over many climbs: this one is counted already in runs, where it counts.
func lifeDeeds(person string, w *watch, runs int, is *climbing, floors int, today time.Time) error {
	if !w.hero {
		return nil
	}
	// Seven days up to this one; the day's tower that ends here isn't written down yet.
	last, days := dayOf(today, 0), 0
	if is.slot == "day" {
		last = is.Day
		if floors > 0 {
			days = 1
		}
	}
	end, _ := time.Parse(time.DateOnly, last)
	found, err := rows(`SELECT count(*) FROM dailies WHERE person = ? AND floors > 0 AND day > ? AND day <= ?`, person, dayOf(end, -7), last)
	if err != nil {
		return err
	}
	had := map[string]int{"runs": runs, "days": days + number(found[0][0]), "found": len(w.found)}
	for _, is := range tower.feats {
		if is.when == "life" && !w.did[is.name] && had[is.what] >= is.least {
			w.did[is.name] = true
			w.deeds = append(w.deeds, is.name)
		}
	}
	return nil
}

func pastSteps(person string, is *climbing, run *climb, foe string) []sqlStep {
	return []sqlStep{
		sqlExec(`INSERT INTO past (person, ticket, slot, seed, climb, hero, night, twists, score, floor, won, foe, turns, deck, keeps) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
			ON CONFLICT (person, ticket) DO NOTHING`, person, is.Ticket, is.slot, is.Seed, is.Climb, is.Hero, is.Night, strings.Join(run.twists, ","), run.score(), run.climbed(),
			asNumber(run.won), foe, run.turns, strings.Join(run.deck, " "), strings.Join(run.keeps, " ")),
		sqlExec(`DELETE FROM past WHERE person = ? AND id NOT IN (SELECT id FROM past WHERE person = ? ORDER BY id DESC LIMIT ?)`, person, person, pastKept),
	}
}
