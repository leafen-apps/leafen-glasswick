//go:build wasip1

// Glasswick's worker. Each action is a function the screen runs by name (the
// manifest's actions); host.go is the SDK's helper. The rules are in rules.go,
// what is kept of the climbs in climbs.go, and the records in shared_records.go.
//
// The screen says what a person reads: a refusal here is for whoever works on it.
package main

import (
	"encoding/json"
	"time"
)

// act runs an action for a person with an account, and answers what it does.
func act(input any, does func(person string) (any, error)) int32 {
	from := readTold()
	if from.Person == nil {
		return fail("Climbs are kept for people with an account.")
	}
	if len(from.Input) > 0 && json.Unmarshal(from.Input, input) != nil {
		return fail("The input isn't as this action takes it.")
	}
	answer, err := does(from.Person.ID)
	if err != nil {
		println(err.Error())
		return fail("The climbs couldn't be reached.")
	}
	return output(answer)
}

// open makes this the person's screen that goes on, and gives it what it starts from.
//
//go:wasmexport open
func open() int32 {
	ask := struct{ Today string }{}
	return act(&ask, func(person string) (any, error) { return openScreen(person, todayOf(time.Now(), ask.Today)) })
}

// look reads how things stand again. It is in the manifest's reads.
//
//go:wasmexport look
func look() int32 {
	ask := struct{ Screen, Today string }{}
	return act(&ask, func(person string) (any, error) {
		now, err := readStanding(person, todayOf(time.Now(), ask.Today))
		if err != nil {
			return nil, err
		}
		found, err := rows(`SELECT screen FROM players WHERE person = ?`, person)
		if err != nil {
			return nil, err
		}
		return map[string]any{"standing": now, "elsewhere": len(found) == 1 && text(found[0][0]) != ask.Screen}, nil
	})
}

// save keeps the moves made since the last time.
//
//go:wasmexport save
func save() int32 {
	ask := asked{}
	return act(&ask, func(person string) (any, error) {
		if !ask.sound() {
			return kept{Why: "moves"}, nil
		}
		return saved(person, ask)
	})
}

// learned keeps what the person was told of already; all is for one who knows games like this.
//
//go:wasmexport learned
func learned() int32 {
	ask := struct {
		Met []string
		All bool
	}{}
	return act(&ask, func(person string) (any, error) {
		return map[string]bool{"kept": true}, keepLearned(person, ask.Met, ask.All)
	})
}

// name leaves the person's name out of the rankings, or puts it back.
//
//go:wasmexport name
func name() int32 {
	ask := struct {
		Out   bool
		Today string
	}{}
	return act(&ask, func(person string) (any, error) {
		if err := leaveNameOut(person, ask.Out); err != nil {
			return nil, err
		}
		return readStanding(person, todayOf(time.Now(), ask.Today))
	})
}

// book reads what the person met, did and climbed. It is in the manifest's reads.
//
//go:wasmexport book
func bookOf() int32 {
	return act(&struct{}{}, func(person string) (any, error) { return readBook(person) })
}

// clear deletes the person's own results, and the climbs they are on.
//
//go:wasmexport clear
func clearAll() int32 {
	ask := struct{ Today string }{}
	return act(&ask, func(person string) (any, error) {
		if err := clearRecords(person); err != nil {
			return nil, err
		}
		return readStanding(person, todayOf(time.Now(), ask.Today))
	})
}

func main() {}
