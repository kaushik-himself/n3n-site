import snapshot from "../../content/ai-news.json";
import highlights from "../../content/ai-news-highlights.json";
import { groupStoriesByMonth } from "./news-browse.js";
export { storyMonth, monthLabel, groupStoriesByMonth } from "./news-browse.js";

export const companies: Record<string, string> = {
  openai: "OpenAI",
  anthropic: "Anthropic",
  google: "Google & DeepMind",
  meta: "Meta",
  microsoft: "Microsoft",
  amazon: "Amazon & AWS",
  nvidia: "NVIDIA",
  apple: "Apple",
  alibaba: "Alibaba & Qwen",
  deepseek: "DeepSeek",
  tencent: "Tencent",
  bytedance: "ByteDance",
  minimax: "MiniMax",
  cursor: "Cursor",
  "hugging-face": "Hugging Face",
  ai2: "Ai2",
  "black-forest-labs": "Black Forest Labs",
  stepfun: "StepFun",
  "boson-ai": "Boson AI",
  "together-ai": "Together AI",
  baseten: "Baseten",
  cerebras: "Cerebras",
  tsmc: "TSMC",
  industry: "AI industry",
  "independent-research": "Research teams",
  "other-labs": "Other labs & builders",
};
export const topics: Record<string, string> = {
  "coding-agents": "Coding agents",
  "language-models": "Language models",
  "agents-and-automation": "Agents & automation",
  "safety-and-security": "Safety & security",
  infrastructure: "Infrastructure",
  "image-and-vision": "Image & vision",
  "video-and-3d": "Video & 3D",
  "audio-and-speech": "Audio & speech",
  robotics: "Robotics",
  "research-and-evaluation": "Research & evaluation",
  "business-and-policy": "Business & policy",
};
export const stories = snapshot.stories;
export const weeks = snapshot.weeks;
export type DailyEdition = { date: string; storyIds: string[] };
export const days: DailyEdition[] =
  (snapshot as { days?: DailyEdition[] }).days ?? [];
export const dayStories = (day: DailyEdition) =>
  day.storyIds
    .map((id) => stories.find((s) => s.id === id))
    .filter((s): s is (typeof stories)[number] => Boolean(s));
export const newsTypes: Record<string, string> = {
  hardware: "Hardware projects",
  github: "Trending GitHub repos",
  "hacker-news": "Hacker News & launches",
};
export const sectionStories = (section: string) =>
  stories
    .filter((s) => s.section === section)
    .sort(
      (a, b) =>
        b.coveredDates[0].localeCompare(a.coveredDates[0]) ||
        ((a as any).sectionRank ?? 999) - ((b as any).sectionRank ?? 999),
    );
export const monthGroups = groupStoriesByMonth(stories);
export function topStoriesForWeek(week: (typeof weeks)[number]) {
  const picks =
    (
      highlights as Record<
        string,
        { id: string; reason: string; shortTitle?: string }[]
      >
    )[week.slug] ?? [];
  if (
    picks.length > 3 ||
    new Set(picks.map((p) => p.id)).size !== picks.length
  ) {
    throw new Error(`Invalid weekly highlights: ${week.slug}`);
  }
  return picks.map((pick) => {
    const story = stories.find((s) => s.id === pick.id);
    if (!story || !week.storyIds.includes(pick.id) || !pick.reason.trim()) {
      throw new Error(`Highlight outside its weekly edition: ${pick.id}`);
    }
    return {
      story,
      reason: pick.reason,
      title: pick.shortTitle || story.title,
    };
  });
}
export const storyPath = (story: (typeof stories)[number]) =>
  `/ai-news/story/${story.slug}/`;
export const date = (value: string) =>
  new Date(value + "T12:00:00Z").toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });
export const weekLabel = (week: (typeof weeks)[number]) =>
  `${date(week.start)} – ${date(week.end)}`;
export const weekCoverageNote = (week: (typeof weeks)[number]) => {
  const missing = (week as { missingDates?: string[] }).missingDates ?? [];
  if (!missing.length) return "";
  const dates = missing.map((value) => new Date(value + "T12:00:00Z").toLocaleDateString("en-US", {
    month: "long",
    day: "numeric",
    timeZone: "UTC",
  }));
  const labels = new Intl.ListFormat("en-US").format(dates);
  return `Coverage: ${7 - missing.length} of 7 daily editions. Missing: ${labels}.`;
};
export const companyGroups = Object.entries(companies)
  .map(([slug, name]) => ({
    slug,
    name,
    stories: stories.filter((s) => s.classification.companies.includes(slug)),
  }))
  .filter((g) => g.stories.length)
  .sort((a, b) => b.stories.length - a.stories.length);
export const topicGroups = Object.entries(topics)
  .map(([slug, name]) => ({
    slug,
    name,
    stories: stories.filter((s) => s.classification.topic === slug),
  }))
  .filter((g) => g.stories.length)
  .sort((a, b) => b.stories.length - a.stories.length);

export function newsRoutes() {
  return [
    { path: undefined, kind: "home" },
    { path: "companies", kind: "companies" },
    { path: "topics", kind: "topics" },
    { path: "archive", kind: "archive" },
    ...days.map((day) => ({
      path: `day/${day.date}`,
      kind: "day",
      key: day.date,
    })),
    ...Object.keys(newsTypes).map((slug) => ({
      path: `section/${slug}`,
      kind: "section",
      key: slug,
    })),
    ...monthGroups.map((g) => ({
      path: `month/${g.slug}`,
      kind: "month",
      key: g.slug,
    })),
    ...weeks.map((w) => ({ path: w.slug, kind: "week", key: w.slug })),
    ...companyGroups.map((g) => ({
      path: `company/${g.slug}`,
      kind: "company",
      key: g.slug,
    })),
    ...topicGroups.map((g) => ({
      path: `topic/${g.slug}`,
      kind: "topic",
      key: g.slug,
    })),
    ...stories.map((s) => ({
      path: `story/${s.slug}`,
      kind: "story",
      key: s.id,
    })),
  ];
}
