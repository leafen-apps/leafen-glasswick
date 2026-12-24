//go:build wasip1

package main

// The climbs being made, kept move by move. The screen plays by the same rules
// and sends the moves after; here each climb is played again from its seed,
// so that only what can be done is kept, and the score is the worker's own.
//
// A person has two climbs at most: one of their own, and the day's.

import (
	"errors"
	"math/rand/v2"
	"slices"
	"strings"
	"time"
)

const (
	mostMoves = 1500 // of a climb; the longest anyone needs is a fifth of it
	daysKept  = 8
)

type climbing struct {
	Ticket string `json:"ticket"`
	Seed   uint32 `json:"seed"`
	Climb  string `json:"climb"`
	Night  int    `json:"night"`
	Twist  string `json:"twist"`
	Free   bool   `json:"free"`
	Day    string `json:"day"`
	Moves  string `json:"moves"`
	slot   string
	rules  int
	score  int
	floors int
}

type daily struct {
	Day       string  `json:"day"`
	Seed      uint32  `json:"seed"`
	Twist     string  `json:"twist"`
	Done      bool    `json:"done"`      // begun counts too: it is climbed once
	Score     int     `json:"score"`     // one's own
	Board     board   `json:"board"`     // today's
	Yesterday *placed `json:"yesterday"` // who was first
	Days      []int   `json:"days"`      // floors climbed on each of the last seven, today's last; -1 where not
}

// plays are the climbs a person is on, by slot.
type plays struct {
	Run *climbing `json:"run"`
	Day *climbing `json:"day"`
}

type standing struct {
	Records records  `json:"records"`
	Learned int      `json:"learned"` // how many of the four learning climbs are done
	Met     []string `json:"met"`     // what was told of already
	Plays   plays    `json:"plays"`
	Day     daily    `json:"day"`
	Tickets []ticket `json:"tickets,omitempty"`
	Screen  string   `json:"screen,omitempty"`
	Changed *result  `json:"changed,omitempty"` // a climb the new rules ended, as it stood
}

var learning = []string{"first", "second", "third", "fourth"}

// openScreen makes the person's newest screen the one that goes on, and gives it tickets.
func openScreen(person string) (standing, error) {
	screen := randomName()
	steps := []sqlStep{sqlExec(`INSERT INTO players (person, screen) VALUES (?, ?)
		ON CONFLICT (person) DO UPDATE SET screen = excluded.screen`, person, screen)}
	given, more := newTickets(person, ticketsInHand)
	steps = append(steps, more...)
	// The day's tower is made by whoever comes first.
	today := dayOf(time.Now(), 0)
	steps = append(steps,
		sqlExec(`INSERT INTO days (day, seed, twist) VALUES (?, ?, ?) ON CONFLICT (day) DO NOTHING`, today, rand.Uint32(), tower.Twists[rand.IntN(len(tower.Twists))]),
		sqlExec(`DELETE FROM days WHERE day < ?`, dayOf(time.Now(), -daysKept)),
		sqlExec(`DELETE FROM dailies WHERE day < ?`, dayOf(time.Now(), -daysKept)))
	var changed *result
	for _, slot := range []string{"run", "day"} {
		is, err := readClimb(person, slot)
		if err != nil {
			return standing{}, err
		}
		if is != nil && is.rules != rulesVersion {
			ended := result{Score: is.score, Floor: is.floors}
			steps, changed = append(steps, endSteps(person, *is, ended)...), &ended
		}
	}
	if _, err := sqlBatch(steps...); err != nil {
		return standing{}, err
	}
	now, err := readStanding(person)
	now.Screen, now.Tickets, now.Changed = screen, given, changed
	return now, err
}

func readClimb(person, slot string) (*climbing, error) {
	found, err := rows(`SELECT ticket, seed, climb, night, twist, free, day, moves, rules, score, floors FROM climbs WHERE person = ? AND slot = ?`, person, slot)
	if err != nil || len(found) == 0 {
		return nil, err
	}
	row := found[0]
	return &climbing{Ticket: text(row[0]), Seed: uint32(number(row[1])), Climb: text(row[2]), Night: number(row[3]), Twist: text(row[4]),
		Free: number(row[5]) == 1, Day: text(row[6]), Moves: text(row[7]), slot: slot, rules: number(row[8]), score: number(row[9]), floors: number(row[10])}, nil
}

func readStanding(person string) (standing, error) {
	now := standing{Met: []string{}}
	var err error
	if now.Records, err = readRecords(person); err != nil {
		return now, err
	}
	found, err := rows(`SELECT learned, met FROM players WHERE person = ?`, person)
	if err != nil {
		return now, err
	}
	if len(found) == 1 {
		now.Learned, now.Met = number(found[0][0]), append(now.Met, strings.Fields(text(found[0][1]))...)
	}
	if now.Plays.Run, err = readClimb(person, "run"); err != nil {
		return now, err
	}
	if now.Plays.Day, err = readClimb(person, "day"); err != nil {
		return now, err
	}
	now.Day, err = readDay(person)
	return now, err
}

func readDay(person string) (daily, error) {
	today := dayOf(time.Now(), 0)
	is := daily{Day: today, Days: []int{}}
	found, err := rows(`SELECT seed, twist FROM days WHERE day = ?`, today)
	if err != nil {
		return is, err
	}
	if len(found) == 1 {
		is.Seed, is.Twist = uint32(number(found[0][0])), text(found[0][1])
	}
	if found, err = rows(`SELECT day, floors, score FROM dailies WHERE person = ?`, person); err != nil {
		return is, err
	}
	floors := map[string]int{}
	for _, row := range found {
		floors[text(row[0])] = number(row[1])
		if text(row[0]) == today {
			is.Done, is.Score = true, number(row[2])
		}
	}
	for before := -6; before <= 0; before++ {
		if climbed, was := floors[dayOf(time.Now(), before)]; was {
			is.Days = append(is.Days, climbed)
		} else {
			is.Days = append(is.Days, -1)
		}
	}
	if is.Board, err = readBoard(`dailies WHERE day = ? AND done = 1 AND score > 0`, today, person); err != nil {
		return is, err
	}
	before, err := readBoard(`dailies WHERE day = ? AND done = 1 AND score > 0`, dayOf(time.Now(), -1), person)
	if err == nil && len(before.First) > 0 {
		is.Yesterday = &before.First[0]
	}
	return is, err
}

// endSteps take a climb away and keep what it came to. Learning climbs count for nothing but being done.
func endSteps(person string, is climbing, ended result) []sqlStep {
	steps := []sqlStep{sqlExec(`DELETE FROM climbs WHERE person = ? AND slot = ?`, person, is.slot)}
	if at := slices.Index(learning, is.Climb); at >= 0 {
		// The fourth ends where it ends; the others are done only at their top.
		if ended.Won || is.Climb == "fourth" {
			steps = append(steps, sqlExec(`UPDATE players SET learned = max(learned, ?) WHERE person = ?`, at+1, person))
		}
		return steps
	}
	if is.slot == "day" {
		steps = append(steps, sqlExec(`UPDATE dailies SET score = ?, floors = ?, done = 1 WHERE day = ? AND person = ?`, ended.Score, ended.Floor, is.Day, person))
	}
	return append(steps, resultSteps(person, is.Ticket, ended, is.slot == "run")...)
}

type asked struct {
	Screen string   `json:"screen"`
	Slot   string   `json:"slot"` // "run", or "day" for the day's tower
	Ticket string   `json:"ticket"`
	Climb  string   `json:"climb"`
	Night  int      `json:"night"`
	From   int      `json:"from"` // how many moves came before these
	Moves  []string `json:"moves"`
}

type kept struct {
	Kept     bool      `json:"kept"`
	Why      string    `json:"why,omitempty"` // "elsewhere", "other", "ticket", "day", "moves"
	Made     int       `json:"made"`
	Climb    *climbing `json:"climb,omitempty"`    // what the server has, where it goes on from that
	Standing *standing `json:"standing,omitempty"` // how things stand, at a climb's end
}

// saveMoves plays a climb again with the new moves at its end, and keeps them where all can be made.
func saveMoves(person string, ask asked) (kept, error) {
	found, err := rows(`SELECT screen FROM players WHERE person = ?`, person)
	if err != nil {
		return kept{}, err
	}
	if len(found) == 0 || text(found[0][0]) != ask.Screen {
		return kept{Why: "elsewhere"}, nil
	}
	if (ask.Slot != "run" && ask.Slot != "day") || ask.From < 0 || len(ask.Moves) > mostMoves {
		return kept{Why: "moves"}, nil
	}
	is, err := readClimb(person, ask.Slot)
	if err != nil {
		return kept{}, err
	}
	steps, begun := []sqlStep{}, false
	if is == nil || is.Ticket != ask.Ticket {
		// It may have ended already, and only the answer was lost.
		if found, err = rows(`SELECT 1 FROM results WHERE person = ? AND ticket = ?`, person, ask.Ticket); err != nil {
			return kept{}, err
		}
		if len(found) > 0 {
			now, err := readStanding(person)
			return kept{Kept: true, Made: ask.From + len(ask.Moves), Standing: &now}, err
		}
		if is != nil {
			return kept{Why: "other", Climb: is}, nil
		}
		why := ""
		if is, steps, why, err = beginClimb(person, ask); err != nil || why != "" {
			return kept{Why: why}, err
		}
		begun = true
	}
	before := strings.Fields(is.Moves)
	if ask.From > len(before) {
		return kept{Why: "moves", Made: len(before), Climb: is}, nil
	}
	// What was sent before and is here already must be the same.
	again := min(len(ask.Moves), len(before)-ask.From)
	if !slices.Equal(before[ask.From:ask.From+again], ask.Moves[:again]) {
		return kept{Why: "moves", Made: len(before), Climb: is}, nil
	}
	added := ask.Moves[again:]
	if len(before)+len(added) > mostMoves {
		return kept{Why: "moves", Made: len(before), Climb: is}, nil
	}
	run := newClimb(is.Seed, is.Climb, is.Night, is.Twist, is.Free)
	for _, move := range slices.Concat(before, added) {
		if !run.act(move) {
			no := kept{Why: "moves", Made: len(before)}
			if !begun {
				no.Climb = is
			}
			return no, nil
		}
	}
	made := len(before) + len(added)
	if run.at == "over" {
		steps = append(steps, endSteps(person, *is, result{Score: run.score(), Floor: run.climbed(), Won: run.won})...)
		if _, err := sqlBatch(steps...); err != nil {
			return kept{}, err
		}
		now, err := readStanding(person)
		return kept{Kept: true, Made: made, Standing: &now}, err
	}
	is.Moves = strings.Join(slices.Concat(before, added), " ")
	steps = append(steps, sqlExec(`INSERT INTO climbs (person, slot, ticket, seed, climb, night, twist, free, day, rules, moves, score, floors) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
		ON CONFLICT (person, slot) DO UPDATE SET moves = excluded.moves, score = excluded.score, floors = excluded.floors`,
		person, is.slot, is.Ticket, is.Seed, is.Climb, is.Night, is.Twist, asNumber(is.Free), is.Day, rulesVersion, is.Moves, run.score(), run.climbed()))
	_, err = sqlBatch(steps...)
	return kept{Kept: err == nil, Made: made}, err
}

func asNumber(yes bool) int {
	if yes {
		return 1
	}
	return 0
}

func beginClimb(person string, ask asked) (*climbing, []sqlStep, string, error) {
	if ask.Night < 0 || ask.Night >= len(tower.Nights) {
		return nil, nil, "moves", nil
	}
	is := &climbing{Ticket: ask.Ticket, Climb: ask.Climb, Night: ask.Night, slot: ask.Slot}
	if ask.Slot == "day" {
		// Named by its day; one begun before midnight goes on after it, but isn't begun then.
		today := dayOf(time.Now(), 0)
		if ask.Ticket != "day-"+today {
			return nil, nil, "day", nil
		}
		found, err := rows(`SELECT seed, twist, (SELECT count(*) FROM dailies d WHERE d.day = days.day AND person = ?) FROM days WHERE day = ?`, person, today)
		if err != nil {
			return nil, nil, "", err
		}
		if len(found) == 0 || number(found[0][2]) > 0 {
			return nil, nil, "day", nil
		}
		is.Seed, is.Twist, is.Day, is.Climb = uint32(number(found[0][0])), text(found[0][1]), today, "full"
		return is, []sqlStep{sqlExec(`INSERT INTO dailies (day, person) VALUES (?, ?)`, today, person)}, "", nil
	}
	if _, known := tower.Climbs[ask.Climb]; !known {
		return nil, nil, "moves", nil
	}
	if ask.Climb == "full" {
		is.Free = true
	} else {
		is.Night = 0
	}
	seed, err := ticketSeed(person, ask.Ticket)
	if errors.Is(err, errTicket) {
		return nil, nil, "ticket", nil
	}
	if err != nil {
		return nil, nil, "", err
	}
	is.Seed = seed
	return is, []sqlStep{sqlExec(`DELETE FROM tickets WHERE ticket = ? AND person = ?`, ask.Ticket, person).changing(1)}, "", nil
}

// keepLearned keeps what the person was told of, so that no other screen tells it again.
func keepLearned(person string, met []string, all bool) error {
	found, err := rows(`SELECT met FROM players WHERE person = ?`, person)
	if err != nil {
		return err
	}
	have := []string{}
	if len(found) == 1 {
		have = strings.Fields(text(found[0][0]))
	}
	for _, each := range met {
		plain := each != "" && len(each) <= 20 && strings.Trim(each, "abcdefghijklmnopqrstuvwxyz0123456789-") == ""
		if plain && !slices.Contains(have, each) && len(have) < 60 {
			have = append(have, each)
		}
	}
	learned := 0
	if all {
		learned = len(learning)
	}
	return exec(`INSERT INTO players (person, met, learned) VALUES (?, ?, ?)
		ON CONFLICT (person) DO UPDATE SET met = excluded.met, learned = max(learned, excluded.learned)`, person, strings.Join(have, " "), learned)
}

// clearRecords deletes the person's results and the climbs they are on. What they
// learned stays, and whether their name is shown; and so does that they climbed
// the day's tower, which is climbed once.
func clearRecords(person string) error {
	_, err := sqlBatch(
		sqlExec(`DELETE FROM results WHERE person = ?`, person),
		sqlExec(`DELETE FROM weeks WHERE person = ?`, person),
		sqlExec(`DELETE FROM climbs WHERE person = ?`, person),
		sqlExec(`DELETE FROM dailies WHERE person = ? AND day < ?`, person, dayOf(time.Now(), 0)),
		sqlExec(`UPDATE dailies SET score = 0, floors = 0, done = 1 WHERE person = ?`, person),
		sqlExec(`UPDATE players SET best = 0, runs = 0, wins = 0 WHERE person = ?`, person),
	)
	return err
}

// sound answers whether the moves are a list of short words, as any are.
func (ask *asked) sound() bool {
	return !slices.ContainsFunc(ask.Moves, func(move string) bool { return len(move) > 6 }) && len(ask.Ticket) < 64
}
