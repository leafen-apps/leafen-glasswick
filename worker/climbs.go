//go:build wasip1

package main

// The climbs being made, kept move by move. The screen plays by the same rules
// and sends the moves after; here each climb is played again from its seed,
// so that only what can be done is kept, and the score is the worker's own.
//
// A person has three climbs at most: one that counts, the day's, and one in
// their own way, which is kept so that it can go on elsewhere and counts nowhere.

import (
	"errors"
	"math"
	"math/rand/v2"
	"slices"
	"strconv"
	"strings"
	"time"
)

const (
	mostMoves  = 6000 // of a climb: the whole tower takes some 2000, up to 4000
	daysKept   = 8
	dayTwists  = 3
	wholeTower = "tower"
	shortTower = "full"
)

type climbing struct {
	Ticket string `json:"ticket"`
	Seed   uint32 `json:"seed"`
	Climb  string `json:"climb"`
	Hero   string `json:"hero"`
	Night  int    `json:"night"`
	Twists string `json:"twists"` // with commas between
	Free   bool   `json:"free"`
	Day    string `json:"day"`
	Moves  string `json:"moves"`
	slot   string
	rules  int
	score  int
	floors int
	mark   string // how it stood on the map, the last time it did
	marked int    // after so many moves
}

func (is *climbing) setting() setting {
	return setting{climb: is.Climb, hero: is.Hero, night: is.Night, twists: listed(is.Twists), free: is.Free}
}

// listed takes words with commas between apart.
func listed(words string) []string {
	return strings.FieldsFunc(words, func(sign rune) bool { return sign == ',' })
}

type daily struct {
	Day       string   `json:"day"`
	Seed      uint32   `json:"seed"`
	Climb     string   `json:"climb"`
	Hero      string   `json:"hero"`
	Night     int      `json:"night"`
	Twists    []string `json:"twists"`
	Done      bool     `json:"done"`      // begun counts too: it is climbed once
	Score     int      `json:"score"`     // one's own
	Best      int      `json:"best"`      // of all the days: it is in no other record
	Board     board    `json:"board"`     // today's
	Yesterday *placed  `json:"yesterday"` // who was first
	Days      []int    `json:"days"`      // floors climbed on each of the last seven, today's last; -1 where not
}

// plays are the climbs a person is on, by slot.
type plays struct {
	Run *climbing `json:"run"`
	Day *climbing `json:"day"`
	Own *climbing `json:"own"`
}

type standing struct {
	Records records  `json:"records"`
	Learned int      `json:"learned"` // how many of the four learning climbs are done
	Met     []string `json:"met"`     // what was told of already
	Plays   plays    `json:"plays"`
	Day     daily    `json:"day"`
	Tickets []ticket `json:"tickets,omitempty"`
	Screen  string   `json:"screen,omitempty"`
	Changed []ending `json:"changed,omitempty"` // the climbs the new rules ended
}

// ending is a climb that was under way when the rules changed. It counts as it stood,
// but for a day's tower whose day is not over: that one can be climbed again.
type ending struct {
	Slot  string `json:"slot"`
	Climb string `json:"climb"`
	Score int    `json:"score"`
	Again bool   `json:"again,omitempty"`
}

var learning = []string{"first", "second", "third", "fourth"}

// openScreen makes the person's newest screen the one that goes on, and gives it tickets.
func openScreen(person string, today time.Time) (standing, error) {
	screen := randomName()
	steps := []sqlStep{sqlExec(`INSERT INTO players (person, screen) VALUES (?, ?)
		ON CONFLICT (person) DO UPDATE SET screen = excluded.screen`, person, screen)}
	given, more := newTickets(person, ticketsInHand)
	steps = append(steps, more...)
	// The day's tower is made by whoever comes first; and tomorrow's with it, for a screen left open past midnight.
	for after := range 2 {
		seed := rand.Uint32()
		hero, twists := dayFrom(seed)
		steps = append(steps, sqlExec(`INSERT INTO days (day, seed, climb, hero, twist) VALUES (?, ?, ?, ?, ?) ON CONFLICT (day) DO NOTHING`, dayOf(today, after), seed, wholeTower, hero, strings.Join(twists, ",")))
	}
	steps = append(steps,
		sqlExec(`DELETE FROM days WHERE day < ?`, dayOf(time.Now(), -daysKept)),
		sqlExec(`DELETE FROM dailies WHERE day < ?`, dayOf(time.Now(), -daysKept)))
	changed := []ending{}
	for _, slot := range []string{"run", "day", "own"} {
		is, err := readClimb(person, slot)
		if err != nil {
			return standing{}, err
		}
		if is != nil && is.rules != rulesVersion {
			told := ending{Slot: slot, Climb: is.Climb, Score: is.score, Again: slot == "day" && is.Day >= dayOf(today, 0)}
			if told.Again {
				steps = append(steps,
					sqlExec(`DELETE FROM climbs WHERE person = ? AND slot = 'day' AND ticket = ?`, person, is.Ticket),
					sqlExec(`DELETE FROM dailies WHERE day = ? AND person = ?`, is.Day, person))
			} else {
				steps = append(steps, endSteps(person, *is, result{Score: is.score, Floor: is.floors})...)
			}
			changed = append(changed, told)
		}
	}
	if _, err := sqlBatch(steps...); err != nil {
		return standing{}, err
	}
	now, err := readStanding(person, today)
	now.Screen, now.Tickets, now.Changed = screen, given, changed
	return now, err
}

// dayFrom is who climbs the day's tower and how it is turned, from its seed.
// Kept with the day, so that a day begun stays as it is when the tower grows.
func dayFrom(seed uint32) (hero string, twists []string) {
	c, all := mix(seed, 11), filtered(tower.twists.names, func(name string) bool { return !tower.twist(name).own })
	hero = pick(tower.heroes.names, &c)
	shuffle(all, &c)
	given := []string{}
	for _, twist := range all {
		if len(twists) == dayTwists {
			break
		}
		// Not two keepsakes that are never found together, nor another hero's.
		fits, gives := true, []string{}
		for _, step := range tower.twist(twist).start {
			keep := tower.keep(step.n.word)
			if step.op != "gain" || keep == nil {
				continue
			}
			gives = append(gives, step.n.word)
			fits = fits && (keep.hero == "" || keep.hero == hero) && !slices.ContainsFunc(given, func(other string) bool {
				return other == step.n.word || slices.Contains(keep.not, other) || slices.Contains(tower.keep(other).not, step.n.word)
			})
		}
		if fits {
			twists, given = append(twists, twist), append(given, gives...)
		}
	}
	return hero, twists
}

func readClimb(person, slot string) (*climbing, error) {
	found, err := rows(`SELECT ticket, seed, climb, night, twist, free, day, moves, rules, score, floors, hero, mark, marked FROM climbs WHERE person = ? AND slot = ?`, person, slot)
	if err != nil || len(found) == 0 {
		return nil, err
	}
	row := found[0]
	return &climbing{Ticket: text(row[0]), Seed: uint32(number(row[1])), Climb: text(row[2]), Night: number(row[3]), Twists: text(row[4]),
		Free: number(row[5]) == 1, Day: text(row[6]), Moves: text(row[7]), slot: slot, rules: number(row[8]), score: number(row[9]), floors: number(row[10]),
		Hero: text(row[11]), mark: text(row[12]), marked: number(row[13])}, nil
}

func readStanding(person string, at time.Time) (standing, error) {
	now := standing{Met: []string{}}
	var err error
	if now.Records, err = readRecords(person, wholeTower, shortTower); err != nil {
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
	if now.Plays.Own, err = readClimb(person, "own"); err != nil {
		return now, err
	}
	now.Day, err = readDay(person, at)
	return now, err
}

func readDay(person string, at time.Time) (daily, error) {
	today := dayOf(at, 0)
	is := daily{Day: today, Days: []int{}, Twists: []string{}}
	found, err := rows(`SELECT seed, twist, climb, hero FROM days WHERE day = ?`, today)
	if err != nil {
		return is, err
	}
	if len(found) == 1 {
		is.Seed, is.Climb, is.Hero = uint32(number(found[0][0])), text(found[0][2]), text(found[0][3])
		is.Twists = append(is.Twists, listed(text(found[0][1]))...)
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
		if climbed, was := floors[dayOf(at, before)]; was {
			is.Days = append(is.Days, climbed)
		} else {
			is.Days = append(is.Days, -1)
		}
	}
	if found, err = rows(`SELECT coalesce(max(best), 0) FROM bests WHERE person = ? AND climb = 'day'`, person); err != nil {
		return is, err
	}
	is.Best = number(found[0][0])
	if is.Board, err = readBoard(person, `dailies WHERE day = ? AND done = 1 AND score > 0`, today); err != nil {
		return is, err
	}
	before, err := readBoard(person, `dailies WHERE day = ? AND done = 1 AND score > 0`, dayOf(at, -1))
	if err == nil && len(before.First) > 0 {
		is.Yesterday = &before.First[0]
	}
	return is, err
}

// endSteps take a climb away and keep what it came to. Learning climbs count for
// nothing but being done, and one in a person's own way for nothing at all: of
// those only the last ticket stays, to know one that is sent again.
func endSteps(person string, is climbing, ended result) []sqlStep {
	steps := []sqlStep{sqlExec(`DELETE FROM climbs WHERE person = ? AND slot = ? AND ticket = ?`, person, is.slot, is.Ticket)}
	if at := slices.Index(learning, is.Climb); at >= 0 {
		// The fourth ends where it ends; the others are done only at their top.
		if ended.Won || is.Climb == "fourth" {
			steps = append(steps, sqlExec(`UPDATE players SET learned = max(learned, ?) WHERE person = ?`, at+1, person))
		}
	}
	if is.slot == "own" || slices.Contains(learning, is.Climb) {
		return append(steps, sqlExec(`UPDATE players SET ended = ? WHERE person = ?`, is.Ticket, person))
	}
	ended.Climb, ended.Hero, ended.night = is.Climb, is.Hero, is.Night
	if is.slot == "day" {
		ended.Climb = "day"
		steps = append(steps, sqlExec(`UPDATE dailies SET score = ?, floors = ?, done = 1 WHERE day = ? AND person = ?`, ended.Score, ended.Floor, is.Day, person))
	}
	return append(steps, resultSteps(person, is.Ticket, ended)...)
}

type asked struct {
	Screen  string   `json:"screen"`
	Slot    string   `json:"slot"` // "run", "day" for the day's tower, or "own"
	Ticket  string   `json:"ticket"`
	Climb   string   `json:"climb"`
	Hero    string   `json:"hero"` // the first of them where left out
	Night   int      `json:"night"`
	Twists  string   `json:"twists"`  // with commas between: only for one's own
	Seed    *int64   `json:"seed"`    // only for one's own: the ticket's where left out
	Instead string   `json:"instead"` // the climbs of one's own this one was begun in place of, each with how many of its moves the server was known to have, and those it wasn't: "ticket:12:p1_e,…"
	From    int      `json:"from"`    // how many moves came before these
	Moves   []string `json:"moves"`
	Tickets int      `json:"tickets"` // how many more the screen would have in hand
	Today   string   `json:"today"`   // the day where it is played
}

type kept struct {
	Kept     bool      `json:"kept"`
	Tickets  []ticket  `json:"tickets,omitempty"`
	Why      string    `json:"why,omitempty"` // "elsewhere", "other", "ticket", "day", "moves", "rules"
	Made     int       `json:"made"`
	Over     bool      `json:"over,omitempty"`     // the climb ended with these moves
	Deeds    []string  `json:"deeds,omitempty"`    // done with these moves, for the first time
	Climb    *climbing `json:"climb,omitempty"`    // what the server has, where it goes on from that
	Standing *standing `json:"standing,omitempty"` // how things stand, at a climb's end
}

// saved keeps the moves, and gives the screen more tickets where it has few left.
func saved(person string, ask asked) (kept, error) {
	answer, err := saveMoves(person, ask)
	if err != nil || !answer.Kept || ask.Tickets <= 0 {
		return answer, err
	}
	given, steps := newTickets(person, min(ask.Tickets, ticketsInHand))
	if _, err := sqlBatch(steps...); err == nil {
		answer.Tickets = given
	}
	return answer, nil
}

// saveMoves plays a climb again with the new moves at its end, and keeps them where all can be made.
func saveMoves(person string, ask asked) (kept, error) {
	today := todayOf(time.Now(), ask.Today)
	found, err := rows(`SELECT screen FROM players WHERE person = ?`, person)
	if err != nil {
		return kept{}, err
	}
	if len(found) == 0 || text(found[0][0]) != ask.Screen {
		return kept{Why: "elsewhere"}, nil
	}
	if (ask.Slot != "run" && ask.Slot != "day" && ask.Slot != "own") || ask.From < 0 || len(ask.Moves) > mostMoves {
		return kept{Why: "moves"}, nil
	}
	is, err := readClimb(person, ask.Slot)
	if err != nil {
		return kept{}, err
	}
	steps, begun, aside := []sqlStep{}, false, (*climbing)(nil)
	if is == nil || is.Ticket != ask.Ticket {
		// It may have ended already, and only the answer was lost.
		if found, err = rows(`SELECT 1 FROM results WHERE person = ? AND ticket = ?
			UNION ALL SELECT 1 FROM players WHERE person = ? AND ended = ? AND ended <> ''`, person, ask.Ticket, person, ask.Ticket); err != nil {
			return kept{}, err
		}
		if len(found) > 0 {
			now, err := readStanding(person, today)
			return kept{Kept: true, Made: ask.From + len(ask.Moves), Over: true, Standing: &now}, err
		}
		// One's own way may be begun anew at any time, in place of the one before. Of any
		// other only the end is taken in, beside the climb that is under way on another screen.
		if is != nil && (ask.Slot != "own" || !givesWay(is, ask.Instead)) {
			aside = is
			if ask.Slot == "day" || ask.From > 0 {
				return kept{Why: "other", Climb: is}, nil
			}
		}
		why, before := "", is
		if is, steps, why, err = beginClimb(person, ask, before); err != nil || why != "" {
			if aside != nil && err == nil {
				why = "other"
			}
			return kept{Why: why, Climb: aside}, err
		}
		begun = true
	}
	if !begun && is.rules != rulesVersion {
		return kept{Why: "rules"}, nil // it ends as the screen opens again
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
	// One can still be given up, however long.
	if len(before)+len(added) > mostMoves && !(len(before) <= mostMoves && slices.Equal(added, []string{"x"})) {
		return kept{Why: "moves", Made: len(before), Climb: is}, nil
	}
	eye, err := openWatch(person, is.slot)
	if err != nil {
		return kept{}, err
	}
	run := climbAt(is.Seed, is.setting(), is.mark)
	all, foe := slices.Concat(before, added), ""
	for at := is.marked; at < len(all); at++ {
		if run.fight != nil {
			foe = by(run.fight)
		}
		if !eye.play(run, all[at]) {
			// What is kept can't be played again: given up, it ends as it stood, so that it is never in the way.
			if !begun && at < len(before) && slices.Equal(added, []string{"x"}) {
				if _, err := sqlBatch(endSteps(person, *is, result{Score: is.score, Floor: is.floors})...); err != nil {
					return kept{}, err
				}
				now, err := readStanding(person, today)
				return kept{Kept: true, Made: len(all), Over: true, Standing: &now}, err
			}
			no := kept{Why: "moves", Made: len(before)}
			if !begun {
				no.Climb = is
			}
			return no, nil
		}
		if mark := run.marked(); mark != "" {
			is.mark, is.marked = mark, at+1
		}
	}
	made := len(all)
	if run.at == "over" {
		found, err := rows(`SELECT coalesce(sum(runs), 0) FROM bests WHERE person = ?`, person)
		if err != nil {
			return kept{}, err
		}
		runs := number(found[0][0])
		if slices.Contains(learning, is.Climb) {
			eye.untop() // the small towers that teach have no top to have reached
		} else {
			runs++
		}
		steps = append(steps, endSteps(person, *is, result{Score: run.score(), Floor: run.climbed(), Won: run.won})...)
		if all[len(all)-1] == "x" || run.won {
			foe = ""
		}
		if err := lifeDeeds(person, eye, runs, is, run.climbed(), today); err != nil {
			return kept{}, err
		}
		steps = append(append(steps, pastSteps(person, is, run, foe)...), seenSteps(person, eye)...)
		if _, err := sqlBatch(steps...); err != nil {
			return kept{}, err
		}
		now, err := readStanding(person, today)
		return kept{Kept: true, Made: made, Over: true, Deeds: eye.deeds, Standing: &now}, err
	}
	if aside != nil {
		return kept{Why: "other", Climb: aside}, nil
	}
	is.Moves = strings.Join(all, " ")
	steps = append(steps, sqlExec(`INSERT INTO climbs (person, slot, ticket, seed, climb, hero, night, twist, free, day, rules, moves, score, floors, mark, marked) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
		ON CONFLICT (person, slot) DO UPDATE SET moves = excluded.moves, score = excluded.score, floors = excluded.floors, mark = excluded.mark, marked = excluded.marked`,
		person, is.slot, is.Ticket, is.Seed, is.Climb, is.Hero, is.Night, is.Twists, asNumber(is.Free), is.Day, rulesVersion, is.Moves, run.score(), run.climbed(), is.mark, is.marked))
	steps = append(steps, seenSteps(person, eye)...)
	_, err = sqlBatch(steps...)
	return kept{Kept: err == nil, Made: made, Deeds: eye.deeds}, err
}

func asNumber(yes bool) int {
	if yes {
		return 1
	}
	return 0
}

// givesWay tells whether a climb of one's own is one that another was begun in place of,
// and hasn't been gone on with since on another screen.
func givesWay(is *climbing, instead string) bool {
	for _, each := range listed(instead) {
		if parts := strings.Split(each, ":"); len(parts) == 3 && parts[0] == is.Ticket {
			// What is kept past those the server was known to have are moves of that screen, whose answer was lost.
			sent, err := strconv.Atoi(parts[1])
			made, more := strings.Fields(is.Moves), strings.FieldsFunc(parts[2], func(r rune) bool { return r == '_' })
			past := len(made) - sent
			return err == nil && sent >= 0 && (past <= 0 || past <= len(more) && slices.Equal(made[sent:], more[:past]))
		}
	}
	return false
}

// beginClimb answers the climb asked for with the steps that begin it, or why it can't be.
func beginClimb(person string, ask asked, before *climbing) (*climbing, []sqlStep, string, error) {
	if ask.Slot == "day" {
		// Named by the day it was begun on, where it was begun. What was climbed without a line may be heard of days later: it counts for its own day.
		today, named := strings.CutPrefix(ask.Ticket, "day-")
		if !named || today > dayOf(time.Now(), 1) || today < dayOf(time.Now(), -daysKept) {
			return nil, nil, "day", nil
		}
		found, err := rows(`SELECT seed, twist, (SELECT count(*) FROM dailies d WHERE d.day = days.day AND person = ?), climb, hero FROM days WHERE day = ?`, person, today)
		if err != nil {
			return nil, nil, "", err
		}
		if len(found) == 0 || number(found[0][2]) > 0 {
			return nil, nil, "day", nil
		}
		is := &climbing{Ticket: ask.Ticket, slot: "day", Day: today, Seed: uint32(number(found[0][0])), Twists: text(found[0][1]), Climb: text(found[0][3]), Hero: text(found[0][4])}
		return is, []sqlStep{sqlExec(`INSERT INTO dailies (day, person) VALUES (?, ?)`, today, person)}, "", nil
	}
	is := &climbing{Ticket: ask.Ticket, slot: ask.Slot, Climb: ask.Climb, Hero: ask.Hero, Night: ask.Night}
	if is.Hero == "" {
		is.Hero = tower.heroes.names[0]
	}
	whole := ask.Climb == wholeTower || ask.Climb == shortTower
	if tower.heroes.of[is.Hero] == nil || ask.Night < 0 || ask.Night >= len(tower.nights) || !(whole || (ask.Slot == "run" && slices.Contains(learning, ask.Climb))) {
		return nil, nil, "moves", nil
	}
	if ask.Slot == "own" {
		twists := listed(ask.Twists)
		for at, twist := range twists {
			if tower.twist(twist) == nil || slices.Contains(twists[:at], twist) {
				return nil, nil, "moves", nil
			}
		}
		if ask.Seed != nil && (*ask.Seed < 0 || *ask.Seed > math.MaxUint32) {
			return nil, nil, "moves", nil
		}
		is.Twists = strings.Join(twists, ",")
	} else if whole {
		is.Free = true
	} else {
		is.Night, is.Hero = 0, tower.heroes.names[0]
	}
	seed, err := ticketSeed(person, ask.Ticket)
	if errors.Is(err, errTicket) {
		return nil, nil, "ticket", nil
	}
	if err != nil {
		return nil, nil, "", err
	}
	is.Seed = seed
	steps := []sqlStep{sqlExec(`DELETE FROM tickets WHERE ticket = ? AND person = ?`, ask.Ticket, person).changing(1)}
	if ask.Slot == "own" {
		if ask.Seed != nil {
			is.Seed = uint32(*ask.Seed)
		}
		if before != nil && givesWay(before, ask.Instead) {
			steps = append(steps, sqlExec(`DELETE FROM climbs WHERE person = ? AND slot = 'own' AND ticket = ?`, person, before.Ticket))
		}
	}
	return is, steps, "", nil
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
// the day's tower, which is climbed once, and what they met.
func clearRecords(person string) error {
	_, err := sqlBatch(
		sqlExec(`DELETE FROM results WHERE person = ?`, person),
		sqlExec(`DELETE FROM bests WHERE person = ?`, person),
		sqlExec(`DELETE FROM weekly WHERE person = ?`, person),
		sqlExec(`DELETE FROM climbs WHERE person = ?`, person),
		sqlExec(`DELETE FROM past WHERE person = ?`, person),
		sqlExec(`UPDATE players SET deeds = '' WHERE person = ?`, person),
		sqlExec(`DELETE FROM dailies WHERE person = ? AND day < ?`, person, dayOf(time.Now(), -1)), // it may still be yesterday where they are
		sqlExec(`UPDATE dailies SET score = 0, floors = 0, done = 1 WHERE person = ?`, person),
	)
	return err
}

// sound answers whether the moves are a list of short words, as any are.
func (ask *asked) sound() bool {
	return !slices.ContainsFunc(ask.Moves, func(move string) bool { return len(move) > 5 }) && len(ask.Ticket) < 64
}
