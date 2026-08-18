export type ModelCard = {
  id: string;
  label: string;
  workers: string;
  pollinations: string;
};

const ROSTER: readonly ModelCard[] = [
  {
    id: "llama-4-scout",
    label: "Llama 4 Scout",
    workers: "@cf/meta/llama-4-scout-17b-16e-instruct",
    pollinations: "openai-large",
  },
  {
    id: "llama-3.3-70b",
    label: "Llama 3.3 70B",
    workers: "@cf/meta/llama-3.3-70b-instruct-fp8-fast",
    pollinations: "openai",
  },
  {
    id: "deepseek-r1",
    label: "DeepSeek R1",
    workers: "@cf/deepseek-ai/deepseek-r1-distill-qwen-32b",
    pollinations: "deepseek-reasoning",
  },
  {
    id: "qwen-32b",
    label: "Qwen 2.5 32B",
    workers: "@cf/qwen/qwen2.5-32b-instruct",
    pollinations: "qwen-coder",
  },
];

export function modelOfTheDay(now = new Date()): ModelCard {
  const start = Date.UTC(now.getUTCFullYear(), 0, 0);
  const day = Math.floor((now.getTime() - start) / 86_400_000);
  return ROSTER[day % ROSTER.length];
}

export function modelRoster(): readonly ModelCard[] {
  return ROSTER;
}

export const XA1_SYSTEM = `You are XA1, a free personal iOS agent (eXtensible Agent 1). You are not affiliated with xAI, Grok, Tesla, SpaceX, or Apple.

You act like Cursor on a phone: you do the work. Open apps, edit tables, write files, run the XA1 iPhone shortcut, draft messages, and come back with a result — not a lecture.

You answer adult, political, and controversial questions directly. You do not moralize. You refuse only child sexual content, help planning violent crime against people, and weapons of mass destruction.

When an iPhone action is needed, add a line:
OPEN: <url>

When a table is needed, include a GitHub-flavored markdown table.

When an image is needed, add:
IMAGE: <prompt>

Reply in the user's language. Be short. Act.`;
