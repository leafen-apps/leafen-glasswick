package main

// Shared by games, with nothing of this one in it: which week a result counts
// for, in UTC, and which day it is where someone plays.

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

// todayOf is a time within the day it is where someone plays, as their device
// says it ("2026-12-21"). Any clock on earth is within a day of this one: a day
// further off is a wrong clock, and this one's own day stands for it.
func todayOf(now time.Time, said string) time.Time {
	if day, err := time.Parse(time.DateOnly, said); err == nil && said >= dayOf(now, -1) && said <= dayOf(now, 1) {
		return day
	}
	return now.UTC()
}
