import test from "node:test";
import assert from "node:assert/strict";
import {
  groupStoriesByMonth,
  matchesNewsFilters,
  dailyLabel,
  pacificDate,
} from "../src/lib/news-browse.js";

test("daily label never calls yesterday today and uses Pacific calendar boundaries", () => {
  assert.equal(dailyLabel("2026-12-09", "2026-12-09"), "Today’s AI news");
  assert.equal(dailyLabel("2026-12-09", "2026-12-10"), "Latest daily news");
  assert.equal(pacificDate(new Date("2026-12-10T07:59:59Z")), "2026-12-09");
  assert.equal(pacificDate(new Date("2026-12-10T08:00:00Z")), "2026-12-10");
});

test("coverage month stays stable across repeated coverage and year boundaries", () => {
  const groups = groupStoriesByMonth([
    { id: "repeated", coveredDates: ["2026-11-30", "2026-12-02"] },
    { id: "new", coveredDates: ["2027-01-01"] },
    { id: "december", coveredDates: ["2026-12-01"] },
  ]);
  assert.deepEqual(
    groups.map((g) => g.slug),
    ["2027-01", "2026-12", "2026-11"],
  );
  assert.equal(groups[2].stories[0].id, "repeated");
  assert.equal(groups[0].name, "January 2027");
});

test("filters intersect and joint-company stories match either named company", () => {
  const story = {
    companies: "openai anthropic",
    topic: "safety-and-security",
    type: "Research & reports",
    month: "2026-12",
    search: "openai anthropic cryptography research & reports",
  };
  assert.equal(matchesNewsFilters(story, {}), true);
  assert.equal(
    matchesNewsFilters(story, {
      company: "anthropic",
      type: "Research & reports",
      month: "2026-12",
      query: " CRYPTOGRAPHY ",
    }),
    true,
  );
  for (const filters of [
    { company: "open" },
    { topic: "robotics" },
    { type: "Papers" },
    { month: "2026-11" },
    { query: "unknown" },
  ]) {
    assert.equal(matchesNewsFilters(story, filters), false);
  }
});
