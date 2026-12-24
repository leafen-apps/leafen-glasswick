package main

// Shared by games, with nothing of this one in it: which week and which day a
// result counts for, both in UTC.

import "time"

// weekOf names a week by its Monday: "2026-12-21".
func weekOf(now time.Time) string {
	now = now.UTC()
	return now.AddDate(0, 0, -(int(now.Weekday())+6)%7).Format(time.DateOnly)
}

// dayOf names a day, so many after now's or, below zero, before it.
func dayOf(now time.Time, after int) string {
	return now.UTC().AddDate(0, 0, after).Format(time.DateOnly)
}
