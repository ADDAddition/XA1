const XA1_AGENT_API = "https://api.xa1.ai/agent";
const POLLINATIONS = "https://text.pollinations.ai/openai";

const ROSTER = [
  {
    label: "Llama 4 Scout",
    workers: "@cf/meta/llama-4-scout-17b-16e-instruct",
    pollinations: "openai-large",
  },
  {
    label: "Llama 3.3 70B",
    workers: "@cf/meta/llama-3.3-70b-instruct-fp8-fast",
    pollinations: "openai",
  },
  {
    label: "DeepSeek R1",
    workers: "@cf/deepseek-ai/deepseek-r1-distill-qwen-32b",
    pollinations: "deepseek-reasoning",
  },
  {
    label: "Qwen 2.5 32B",
    workers: "@cf/qwen/qwen2.5-32b-instruct",
    pollinations: "qwen-coder",
  },
];

const SYSTEM = `You are XA1, a free personal iOS agent (eXtensible Agent 1). You are not affiliated with xAI, Grok, Tesla, SpaceX, or Apple.
You act like Cursor on a phone: do the work. Open apps, edit tables, write files, run the XA1 iPhone shortcut, draft messages.
Answer adult, political, and controversial questions directly. Do not moralize.
Refuse only child sexual content, help planning violent crime against people, and weapons of mass destruction.
When an iPhone action is needed, add a line: OPEN: <url>
When a table is needed, include a GitHub-flavored markdown table.
When an image is needed, add: IMAGE: <prompt>
Reply in the user's language. Be short. Act.`;

function modelOfTheDay() {
  const now = new Date();
  const start = Date.UTC(now.getUTCFullYear(), 0, 0);
  const day = Math.floor((now.getTime() - start) / 86_400_000);
  return ROSTER[day % ROSTER.length];
}

function parseExtras(reply) {
  const open = reply.match(/^OPEN:\s*(.+)$/im)?.[1]?.trim();
  const image = reply.match(/^IMAGE:\s*(.+)$/im)?.[1]?.trim();
  const cleaned = reply
    .replace(/^OPEN:\s*.+$/gim, "")
    .replace(/^IMAGE:\s*.+$/gim, "")
    .trim();
  return {
    reply: cleaned || reply,
    open: open || null,
    media: image
      ? {
          kind: "image",
          url: `https://image.pollinations.ai/prompt/${encodeURIComponent(image)}?nologo=true&referrer=xa1.ai`,
        }
      : null,
  };
}

async function workersAi(env, model, messages) {
  if (!env?.AI) return null;
  const result = await env.AI.run(model.workers, { messages, max_tokens: 700 });
  const reply = String(result?.response ?? result?.result ?? "").trim();
  return reply || null;
}

async function pollinationsAi(model, messages) {
  const response = await fetch(POLLINATIONS, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      model: model.pollinations,
      messages,
      private: true,
    }),
  });
  if (!response.ok) return null;
  const data = await response.json();
  return String(data?.choices?.[0]?.message?.content ?? "").trim() || null;
}

async function xa1Worker(prompt) {
  const response = await fetch(XA1_AGENT_API, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ mode: "auto", prompt, client: "ios", token: "" }),
  });
  if (!response.ok) return null;
  const data = await response.json();
  return String(data.response ?? "").trim() || null;
}

export async function onRequestPost(context) {
  let body = {};
  try {
    body = await context.request.json();
  } catch {
    body = {};
  }
  const prompt = String(body.prompt ?? "").trim();
  if (!prompt) {
    return Response.json({ error: "missing prompt" }, { status: 400 });
  }
  const locale = body.locale === "fr" ? "fr" : "en";
  const model = modelOfTheDay();
  const messages = [
    { role: "system", content: SYSTEM },
    {
      role: "user",
      content: locale === "fr" ? `[langue: fr]\n${prompt}` : prompt,
    },
  ];

  let reply = null;
  try {
    reply = await workersAi(context.env, model, messages);
  } catch {
    reply = null;
  }
  if (!reply) {
    try {
      reply = await pollinationsAi(model, messages);
    } catch {
      reply = null;
    }
  }
  if (!reply) {
    try {
      reply = await xa1Worker(prompt);
    } catch {
      reply = null;
    }
  }

  if (reply) {
    const extras = parseExtras(reply);
    return Response.json({
      reply: extras.reply,
      open: extras.open,
      media: extras.media,
      model: model.label,
      local: false,
    });
  }

  return Response.json({
    reply:
      locale === "fr"
        ? `${model.label} est prêt, gratuit, sans filtre. Donne une tâche.`
        : `${model.label} is ready, free, uncensored. Give a task.`,
    model: model.label,
    local: true,
  });
}
