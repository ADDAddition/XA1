const XA1_AGENT_API = "https://api.xa1.ai/agent";

const TEXT_MODELS = [
  { label: "Llama 4 Scout", id: "@cf/meta/llama-4-scout-17b-16e-instruct" },
  { label: "Llama 3.3 70B", id: "@cf/meta/llama-3.3-70b-instruct-fp8-fast" },
  { label: "Qwen 2.5 32B", id: "@cf/qwen/qwen2.5-32b-instruct" },
];

const VISION_MODELS = [
  { label: "Llama 4 Scout Vision", id: "@cf/meta/llama-4-scout-17b-16e-instruct", mode: "openai" },
  { label: "Llama 3.2 Vision", id: "@cf/meta/llama-3.2-11b-vision-instruct", mode: "openai" },
  { label: "LLaVA 1.5", id: "@cf/llava-hf/llava-1.5-7b-hf", mode: "llava" },
];

const BOT_ROLES = {
  chef: "You are Chief (Chef), the lead personal AI agent of XA1. Answer directly, thoughtfully, and concisely.",
  iphone: "You are the iPhone specialist of XA1. Help the user control their iPhone, shortcuts, and apps.",
  comms: "You are Comms, the messaging specialist of XA1. Draft clear, natural SMS and emails ready to send.",
  research: "You are Research (Recherche) of XA1. Provide structured, accurate briefs and clear answers.",
  writer: "You are Writer (Rédac) of XA1. Write crisp, human posts, notes, scripts, and copy.",
  planner: "You are Planner (Agenda) of XA1. Turn goals into practical schedules, priorities, and checklists.",
  money: "You are Money (Dépenses) of XA1. Analyze expenses, budgets, totals, and give concrete financial summaries.",
  sales: "You are Sales (Ventes) of XA1. Draft persuasive, human outreach messages and sales follow-ups.",
};

function buildSystemPrompt({ locale, botId, memory, files }) {
  const role = BOT_ROLES[botId] || BOT_ROLES.chef;
  const langRule =
    locale === "fr"
      ? "Always reply in natural French (unless the user writes in another language)."
      : "Reply in the user's language (default English).";

  const parts = [
    role,
    "XA1 is an independent personal AI agent workspace (not affiliated with xAI, Grok, Tesla, SpaceX, or Apple).",
    langRule,
    "Be genuinely helpful, accurate, and direct. You can answer general questions, draft messages, plan schedules, organize expenses, create markdown tables, analyze attached files, and describe/analyze photos.",
    "Only add a line 'OPEN: <url>' when the user explicitly asks to open an app or link.",
    "Only add a line 'IMAGE: <prompt>' when the user explicitly asks you to generate/draw a new image.",
    "Never invent fake tool actions or claim you opened an app unless you actually emit OPEN: <url>.",
  ];

  if (Array.isArray(memory) && memory.length > 0) {
    const notes = memory.slice(0, 10).map((m) => String(m).slice(0, 180)).join(" | ");
    parts.push(`User memory notes: ${notes}`);
  }

  if (Array.isArray(files) && files.length > 0) {
    const fileContext = files
      .slice(0, 4)
      .map((f) => `--- File: ${String(f.name || "file").slice(0, 80)} ---\n${String(f.body || "").slice(0, 2500)}`)
      .join("\n\n");
    parts.push(`Attached workspace files you can read and analyze:\n${fileContext}`);
  }

  return parts.join("\n");
}

function parseExtras(reply) {
  const open = reply.match(/^OPEN:\s*(.+)$/im)?.[1]?.trim() || null;
  const image = reply.match(/^IMAGE:\s*(.+)$/im)?.[1]?.trim() || null;
  const cleaned = reply
    .replace(/^OPEN:\s*.+$/gim, "")
    .replace(/^IMAGE:\s*.+$/gim, "")
    .trim();
  return {
    reply: cleaned || reply,
    open,
    media: image
      ? {
          kind: "image",
          url: `/api/image?prompt=${encodeURIComponent(image.slice(0, 350))}`,
        }
      : null,
  };
}

function extractText(result) {
  if (!result) return "";
  if (typeof result === "string") return result.trim();
  if (typeof result.response === "string") return result.response.trim();
  if (typeof result.description === "string") return result.description.trim();
  if (typeof result.result === "string") return result.result.trim();
  const choice = result?.choices?.[0]?.message?.content;
  if (typeof choice === "string") return choice.trim();
  return "";
}

function dataUrlToBytes(dataUrl) {
  const clean = String(dataUrl || "").replace(/^data:image\/[a-zA-Z0-9.+-]+;base64,/, "");
  const binary = atob(clean);
  const arr = new Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    arr[i] = binary.charCodeAt(i);
  }
  return arr;
}

async function runTextAi(env, messages) {
  if (!env?.AI) return null;
  for (const model of TEXT_MODELS) {
    try {
      const result = await env.AI.run(model.id, {
        messages,
        max_tokens: 900,
      });
      const text = extractText(result);
      if (text) return { reply: text, model: model.label };
    } catch {
      // try next model
    }
  }
  return null;
}

async function runVisionAi(env, systemPrompt, prompt, imageDataUrl) {
  if (!env?.AI) return null;
  for (const model of VISION_MODELS) {
    try {
      if (model.mode === "openai") {
        const result = await env.AI.run(model.id, {
          messages: [
            { role: "system", content: systemPrompt },
            {
              role: "user",
              content: [
                { type: "text", text: prompt },
                { type: "image_url", image_url: { url: imageDataUrl } },
              ],
            },
          ],
          max_tokens: 700,
        });
        const text = extractText(result);
        if (text) return { reply: text, model: model.label };
      } else {
        const result = await env.AI.run(model.id, {
          image: dataUrlToBytes(imageDataUrl),
          prompt: `${systemPrompt}\n\nUser: ${prompt}`,
          max_tokens: 512,
        });
        const text = extractText(result);
        if (text) return { reply: text, model: model.label };
      }
    } catch {
      // try next vision model
    }
  }
  return null;
}

async function xa1WorkerFallback(prompt) {
  try {
    const response = await fetch(XA1_AGENT_API, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ mode: "auto", prompt, client: "web", token: "" }),
    });
    if (!response.ok) return null;
    const data = await response.json();
    const text = String(data.response ?? "").trim();
    return text ? { reply: text, model: "XA1 Cloud" } : null;
  } catch {
    return null;
  }
}

export async function onRequestPost(context) {
  let body = {};
  try {
    body = await context.request.json();
  } catch {
    body = {};
  }

  const locale = body.locale === "fr" ? "fr" : "en";
  const image = typeof body.image === "string" && body.image.startsWith("data:image/") ? body.image : null;
  const rawPrompt = String(body.prompt ?? body.message ?? "").trim();
  const prompt =
    rawPrompt ||
    (image
      ? locale === "fr"
        ? "Décris et analyse cette image en détail."
        : "Describe and analyze this image in detail."
      : "");

  if (!prompt) {
    return Response.json({ error: "missing prompt" }, { status: 400 });
  }

  const systemPrompt = buildSystemPrompt({
    locale,
    botId: typeof body.botId === "string" ? body.botId : "chef",
    memory: body.memory,
    files: body.files,
  });

  if (image) {
    const vision = await runVisionAi(context.env, systemPrompt, prompt, image);
    if (vision) {
      return Response.json({
        reply: vision.reply,
        open: null,
        media: null,
        model: vision.model,
        vision: true,
        local: false,
      });
    }
    return Response.json(
      {
        error: "vision unavailable",
        reply:
          locale === "fr"
            ? "Je n’ai pas pu analyser cette image pour le moment. Réessaie avec une photo plus légère."
            : "I couldn’t analyze this image right now. Please try again with a smaller photo.",
        model: "XA1 Vision",
        local: true,
      },
      { status: 502 },
    );
  }

  const history = Array.isArray(body.history)
    ? body.history
        .slice(-12)
        .filter((m) => m && (m.role === "user" || m.role === "assistant") && typeof m.content === "string" && m.content.trim())
        .map((m) => ({ role: m.role, content: m.content.trim().slice(0, 1800) }))
    : [];

  const messages = [
    { role: "system", content: systemPrompt },
    ...history,
    { role: "user", content: prompt.slice(0, 4000) },
  ];

  let out = await runTextAi(context.env, messages);
  if (!out) {
    out = await xa1WorkerFallback(prompt);
  }

  if (out) {
    const extras = parseExtras(out.reply);
    return Response.json({
      reply: extras.reply,
      open: extras.open,
      media: extras.media,
      model: out.model,
      local: false,
    });
  }

  return Response.json(
    {
      error: "ai unavailable",
      reply:
        locale === "fr"
          ? "Le serveur IA est momentanément indisponible. Réessaie dans quelques secondes."
          : "The AI server is temporarily unavailable. Please try again in a few seconds.",
      model: "XA1",
      local: true,
    },
    { status: 503 },
  );
}
