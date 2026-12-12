// Reads a photo of a mess menu into a structured weekly menu.
//
// Two engines:
//  - Ollama (default): a free vision model running locally. No API key.
//      Install Ollama, then: ollama pull qwen2.5vl:3b
//      Settings in server/.env: OLLAMA_URL (default http://localhost:11434), OLLAMA_MODEL.
//  - Claude: set MENU_READER=claude and ANTHROPIC_API_KEY in server/.env.
import Anthropic from "@anthropic-ai/sdk";

const MODEL = "claude-opus-5-5";
const OLLAMA_URL = (process.env.OLLAMA_URL || "http://localhost:11434").replace(/\/$/, "");
const OLLAMA_MODEL = process.env.OLLAMA_MODEL || "qwen2.5vl:3b";
const ENGINE = (process.env.MENU_READER || "ollama").toLowerCase();

const MENU_SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["hostel", "days"],
  properties: {
    hostel: { type: "string", description: "Hostel or mess name if visible, else empty string" },
    days: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["day", "meals"],
        properties: {
          day: { type: "string", enum: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"] },
          meals: {
            type: "array",
            items: {
              type: "object",
              additionalProperties: false,
              required: ["meal", "dishes"],
              properties: {
                meal: { type: "string", enum: ["breakfast", "lunch", "snacks", "dinner"] },
                dishes: { type: "array", items: { type: "string" } },
              },
            },
          },
        },
      },
    },
  },
};

const PROMPT = `This is a photo of an Indian college hostel mess menu.
Extract the weekly menu. For each day (Mon–Sun) list each meal (breakfast, lunch, snacks, dinner) and its dishes.
- Write dish names in plain English/Hinglish as commonly spoken (e.g. "Lauki Chana", "Dal Tadka", "Jeera Rice").
- Split combined cells into separate dishes ("Dal / Rice / Roti" → three dishes).
- If a day or meal is not shown, leave it out. Don't invent dishes.
- If the menu is in Hindi or another script, translate dish names to their common Roman-script names.`;

let client = null;
const getClient = () => (client ??= new Anthropic());

export async function readMenuPhoto(buffer, mediaType) {
  const menu = ENGINE === "claude" ? await readWithClaude(buffer, mediaType) : await readWithOllama(buffer);
  return { source: "photo", engine: ENGINE === "claude" ? MODEL : OLLAMA_MODEL, ...clean(menu) };
}

// Small local models sometimes repeat a day or return empty meals; tidy that up.
const DAY_ORDER = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
function clean(menu) {
  const byDay = new Map();
  for (const d of menu.days || []) {
    const day = DAY_ORDER.find((x) => String(d.day).toLowerCase().startsWith(x.toLowerCase()));
    if (!day) continue;
    const meals = (d.meals || [])
      .map((m) => ({ meal: String(m.meal).toLowerCase(), dishes: (m.dishes || []).map((x) => String(x).trim()).filter(Boolean) }))
      .filter((m) => ["breakfast", "lunch", "snacks", "dinner"].includes(m.meal) && m.dishes.length);
    if (meals.length && !byDay.has(day)) byDay.set(day, { day, meals });
  }
  return { hostel: menu.hostel || "", days: DAY_ORDER.filter((d) => byDay.has(d)).map((d) => byDay.get(d)) };
}

async function readWithOllama(buffer) {
  let res;
  try {
    res = await fetch(`${OLLAMA_URL}/api/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      signal: AbortSignal.timeout(5 * 60_000), // local models on a laptop can take a few minutes
      body: JSON.stringify({
        model: OLLAMA_MODEL,
        stream: false,
        format: MENU_SCHEMA, // Ollama structured outputs: the reply must match this JSON schema
        options: { temperature: 0, num_ctx: 8192 },
        messages: [{ role: "user", content: `${PROMPT}
Reply with JSON only.`, images: [buffer.toString("base64")] }],
      }),
    });
  } catch (e) {
    if (e.name === "TimeoutError") throw new Error(`Ollama took more than 5 minutes. Try a smaller photo or a smaller model (OLLAMA_MODEL).`);
    throw new Error(`Can't reach Ollama at ${OLLAMA_URL}. Is Ollama installed and running? (${e.cause?.code || e.message})`);
  }
  const body = await res.json().catch(() => ({}));
  if (!res.ok) {
    if (/not found/i.test(body.error || "")) throw new Error(`Ollama model "${OLLAMA_MODEL}" isn't downloaded. Run: ollama pull ${OLLAMA_MODEL}`);
    throw new Error(`Ollama error: ${body.error || res.status}`);
  }
  try {
    return JSON.parse(body.message?.content || "{}");
  } catch {
    throw new Error("The model's answer wasn't valid JSON. Try again, or use a clearer photo.");
  }
}

async function readWithClaude(buffer, mediaType) {
  const response = await getClient().beta.messages.create({
    model: MODEL,
    max_tokens: 16000,
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default",
    output_config: { effort: "low", format: { type: "json_schema", schema: MENU_SCHEMA } },
    messages: [{
      role: "user",
      content: [
        { type: "image", source: { type: "base64", media_type: mediaType, data: buffer.toString("base64") } },
        { type: "text", text: PROMPT },
      ],
    }],
  });

  if (response.stop_reason === "refusal") throw new Error("The model declined to read this image.");
  if (response.stop_reason === "max_tokens") throw new Error("Menu was too long to read in one go.");
  const text = response.content.filter((b) => b.type === "text").map((b) => b.text).join("");
  return JSON.parse(text);
}

export const menuEngine = () => (ENGINE === "claude" ? { engine: "claude", model: MODEL } : { engine: "ollama", model: OLLAMA_MODEL, url: OLLAMA_URL });

/** Is the menu reader ready? Used by the menu screen before upload. */
export async function engineStatus() {
  if (ENGINE === "claude") return { engine: "claude", model: MODEL, ready: !!process.env.ANTHROPIC_API_KEY, hint: process.env.ANTHROPIC_API_KEY ? "" : "Set ANTHROPIC_API_KEY in server/.env" };
  try {
    const r = await fetch(`${OLLAMA_URL}/api/tags`, { signal: AbortSignal.timeout(2000) });
    const { models = [] } = await r.json();
    const has = models.some((m) => m.name === OLLAMA_MODEL || m.name === `${OLLAMA_MODEL}:latest` || m.model === OLLAMA_MODEL);
    return { engine: "ollama", model: OLLAMA_MODEL, ready: has, hint: has ? "" : `Run: ollama pull ${OLLAMA_MODEL}` };
  } catch {
    return { engine: "ollama", model: OLLAMA_MODEL, ready: false, hint: "Ollama isn't running. Install it from ollama.com and start it." };
  }
}
