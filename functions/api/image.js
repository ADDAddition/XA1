const IMAGE_MODEL = "@cf/black-forest-labs/flux-1-schnell";

function base64ToUint8Array(b64) {
  const clean = b64.replace(/^data:image\/\w+;base64,/, "");
  const binary = atob(clean);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

async function generateImage(env, prompt) {
  const clean = String(prompt || "").trim().slice(0, 400);
  if (!clean) {
    return Response.json({ error: "missing prompt" }, { status: 400 });
  }
  if (!env?.AI) {
    return Response.json({ error: "AI binding unavailable" }, { status: 503 });
  }

  try {
    const result = await env.AI.run(IMAGE_MODEL, { prompt: clean, steps: 4 });
    if (result && typeof result === "object" && typeof result.image === "string") {
      const bytes = base64ToUint8Array(result.image);
      return new Response(bytes, {
        status: 200,
        headers: {
          "content-type": "image/jpeg",
          "cache-control": "public, max-age=86400",
        },
      });
    }
    if (result instanceof Uint8Array || result instanceof ArrayBuffer) {
      return new Response(result, {
        status: 200,
        headers: {
          "content-type": "image/png",
          "cache-control": "public, max-age=86400",
        },
      });
    }
    if (result && typeof result.getReader === "function") {
      return new Response(result, {
        status: 200,
        headers: {
          "content-type": "image/png",
          "cache-control": "public, max-age=86400",
        },
      });
    }
    return Response.json({ error: "unexpected image response" }, { status: 502 });
  } catch (err) {
    return Response.json(
      { error: "image generation failed", detail: String(err?.message || err).slice(0, 200) },
      { status: 502 },
    );
  }
}

export async function onRequestGet(context) {
  const url = new URL(context.request.url);
  const prompt = url.searchParams.get("prompt") || "";
  return generateImage(context.env, prompt);
}

export async function onRequestPost(context) {
  let body = {};
  try {
    body = await context.request.json();
  } catch {
    body = {};
  }
  return generateImage(context.env, body.prompt || "");
}
