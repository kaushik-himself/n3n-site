// A story belongs to the month of its first digest coverage, as shown on its card.
export const storyMonth = (story) => story.coveredDates[0].slice(0, 7);

export const monthLabel = (slug) =>
  new Date(`${slug}-01T12:00:00Z`).toLocaleDateString("en-US", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });

export function groupStoriesByMonth(stories) {
  const groups = new Map();
  for (const story of stories) {
    const slug = storyMonth(story);
    if (!groups.has(slug))
      groups.set(slug, { slug, name: monthLabel(slug), stories: [] });
    groups.get(slug).stories.push(story);
  }
  return [...groups.values()].sort((a, b) => b.slug.localeCompare(a.slug));
}

export function matchesNewsFilters(story, filters) {
  return (
    (!filters.company ||
      story.companies.split(" ").includes(filters.company)) &&
    (!filters.topic || story.topic === filters.topic) &&
    (!filters.type || story.type === filters.type) &&
    (!filters.month || story.month === filters.month) &&
    (!filters.query ||
      story.search.includes(filters.query.trim().toLowerCase()))
  );
}

export const dailyLabel = (editionDate, currentDate) =>
  editionDate === currentDate ? "Today’s AI news" : "Latest daily news";

export const pacificDate = (now = new Date()) => {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en", {
      timeZone: "America/Los_Angeles",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    })
      .formatToParts(now)
      .map(({ type, value }) => [type, value]),
  );
  return `${parts.year}-${parts.month}-${parts.day}`;
};
