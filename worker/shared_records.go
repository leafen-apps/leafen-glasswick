//go:build wasip1

package main

// Shared by games, with nothing of this one in it: tickets, a person's
// records, and the week's and the day's rankings.
//
// A run is played on a ticket, which carries the seed the worker chose for it.
// A screen has a few in hand, so that the next run starts at once and one can
// be begun while the connection is gone. A ticket is good for one run.

import (
	"encoding/json"
	"errors"
	"math/rand/v2"
	"strconv"
	"time"
)

const (
	ticketsInHand = 5  // what a screen is given as it opens
	ticketsKept   = 50 // of one person's, on all their screens; the oldest go first
	resultsKept   = 10
	ranked        = 10
)

type ticket struct {
	Ticket string `json:"ticket"`
	Seed   uint32 `json:"seed"`
}

type placed struct {
	Place int    `json:"place"`
	Name  string `json:"name"` // "" for one who left it out, or whom the reader can't be told
	Score int    `json:"score"`
	Mine  bool   `json:"mine"`
}

// board is a ranking: its first ten, and the reader's own place where they have one.
type board struct {
	First []placed `json:"first"`
	Mine  *placed  `json:"mine"`
}

type result struct {
	Score int  `json:"score"`
	Floor int  `json:"floor"`
	Won   bool `json:"won"`
}

type records struct {
	Best     int      `json:"best"`
	Runs     int      `json:"runs"`
	Wins     int      `json:"wins"`
	Last     []result `json:"last"` // the newest first
	Nameless bool     `json:"nameless"`
	Week     board    `json:"week"`
	Together int      `json:"together"` // floors all of them climbed this week
}

var errTicket = errors.New("no such ticket")

// randomName is unlike any other. Its numbers are ChaCha8's, begun anew in each
// run from the system's own chance; crypto/rand would make the worker a
// third of a megabyte larger, and a name here opens nothing to anyone but its person.
func randomName() string {
	return strconv.FormatUint(rand.Uint64(), 36) + "-" + strconv.FormatUint(rand.Uint64(), 36)
}

func number(from json.RawMessage) int {
	n := 0
	_ = json.Unmarshal(from, &n)
	return n
}

func text(from json.RawMessage) string {
	said := ""
	_ = json.Unmarshal(from, &said)
	return said
}

func newTickets(person string, count int) ([]ticket, []sqlStep) {
	given, steps := []ticket{}, []sqlStep{}
	for range count {
		each := ticket{Ticket: randomName(), Seed: rand.Uint32()}
		given = append(given, each)
		steps = append(steps, sqlExec(`INSERT INTO tickets (ticket, person, seed) VALUES (?, ?, ?)`, each.Ticket, person, each.Seed))
	}
	return given, append(steps, sqlExec(`DELETE FROM tickets WHERE person = ? AND id NOT IN
		(SELECT id FROM tickets WHERE person = ? ORDER BY id DESC LIMIT ?)`, person, person, ticketsKept))
}

// ticketSeed reads the seed of a ticket not used yet.
func ticketSeed(person, name string) (seed uint32, err error) {
	found, err := rows(`SELECT seed FROM tickets WHERE ticket = ? AND person = ?`, name, person)
	if err != nil {
		return 0, err
	}
	if len(found) == 0 {
		return 0, errTicket
	}
	_ = json.Unmarshal(found[0][0], &seed)
	return seed, nil
}

// resultSteps keep a checked result, and count it for the week where it is for that.
func resultSteps(person, name string, of result, forWeek bool) []sqlStep {
	week, won := weekOf(time.Now()), 0
	if of.Won {
		won = 1
	}
	steps := []sqlStep{
		sqlExec(`INSERT INTO results (ticket, person, score, floor, won) VALUES (?, ?, ?, ?, ?)`, name, person, of.Score, of.Floor, won),
		sqlExec(`DELETE FROM results WHERE person = ? AND id NOT IN
			(SELECT id FROM results WHERE person = ? ORDER BY id DESC LIMIT ?)`, person, person, resultsKept),
		sqlExec(`INSERT INTO players (person, best, runs, wins) VALUES (?, ?, 1, ?)
			ON CONFLICT (person) DO UPDATE SET best = max(best, excluded.best), runs = runs + 1, wins = wins + excluded.wins`, person, of.Score, won),
		sqlExec(`DELETE FROM weeks WHERE week < ?`, week),
	}
	score := of.Score
	if !forWeek {
		score = 0
	}
	if of.Score > 0 {
		steps = append(steps, sqlExec(`INSERT INTO weeks (week, person, score, floors) VALUES (?, ?, ?, ?)
			ON CONFLICT (week, person) DO UPDATE SET score = max(score, excluded.score), floors = floors + excluded.floors`, week, person, score, of.Floor))
	}
	return steps
}

func leaveNameOut(person string, out bool) error {
	nameless := 0 // the app's data has whole numbers, no yes and no
	if out {
		nameless = 1
	}
	return exec(`INSERT INTO players (person, nameless) VALUES (?, ?)
		ON CONFLICT (person) DO UPDATE SET nameless = excluded.nameless`, person, nameless)
}

func readRecords(person string) (records, error) {
	now := records{Last: []result{}}
	found, err := rows(`SELECT best, runs, wins, nameless FROM players WHERE person = ?`, person)
	if err != nil {
		return now, err
	}
	if len(found) == 1 {
		now.Best, now.Runs, now.Wins, now.Nameless = number(found[0][0]), number(found[0][1]), number(found[0][2]), number(found[0][3]) == 1
	}
	if found, err = rows(`SELECT score, floor, won FROM results WHERE person = ? ORDER BY id DESC`, person); err != nil {
		return now, err
	}
	for _, row := range found {
		now.Last = append(now.Last, result{number(row[0]), number(row[1]), number(row[2]) == 1})
	}
	week := weekOf(time.Now())
	if found, err = rows(`SELECT coalesce(sum(floors), 0) FROM weeks WHERE week = ?`, week); err != nil {
		return now, err
	}
	now.Together = number(found[0][0])
	now.Week, err = readBoard(`weeks WHERE week = ? AND score > 0`, week, person)
	return now, err
}

// readBoard ranks the rows of a table for a week or a day: the first ten and
// the reader's own. Those with the same score share a place.
func readBoard(from, when, person string) (board, error) {
	is := board{First: []placed{}}
	found, err := rows(`SELECT place, w.person, score, coalesce(nameless, 0), first FROM (
			SELECT person, score, rank() OVER (ORDER BY score DESC) AS place,
				row_number() OVER (ORDER BY score DESC, person) AS first
			FROM `+from+`) w LEFT JOIN players p ON p.person = w.person
		WHERE first <= ? OR w.person = ? ORDER BY first`, when, ranked, person)
	if err != nil {
		return is, err
	}
	people := []string{}
	for _, row := range found {
		who := text(row[1])
		each := placed{Place: number(row[0]), Score: number(row[2]), Mine: who == person}
		if number(row[3]) == 0 {
			each.Name = who // its ID, till the names are read below
			people = append(people, who)
		}
		if each.Mine {
			mine := each
			is.Mine = &mine
		}
		if number(row[4]) <= ranked {
			is.First = append(is.First, each)
		}
	}
	names := map[string]string{}
	if len(people) > 0 {
		if names, err = peopleNames(people...); err != nil {
			return is, err
		}
	}
	for index := range is.First {
		is.First[index].Name = names[is.First[index].Name]
	}
	if is.Mine != nil {
		is.Mine.Name = names[is.Mine.Name]
	}
	return is, nil
}
