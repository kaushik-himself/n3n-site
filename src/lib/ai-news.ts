import snapshot from "../../content/ai-news.json";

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
  "other-labs": "Other labs",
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
