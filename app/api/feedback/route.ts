const WINDOW_MS = 60_000;
const MAX_REQUESTS_PER_WINDOW = 3;
const MAX_MESSAGE_LENGTH = 2_000;
const MAX_IMAGE_SIZE = 5 * 1024 * 1024;
const ALLOWED_IMAGE_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);

const rateLimit = new Map<string, { count: number; resetAt: number }>();

export async function POST(request: Request) {
  const origin = request.headers.get("origin");
  if (origin && origin !== new URL(request.url).origin) {
    return Response.json({ error: "Invalid request origin." }, { status: 403 });
  }

  const forwardedFor = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  const clientKey = forwardedFor || request.headers.get("x-real-ip") || "unknown";
  const now = Date.now();
  for (const [key, entry] of rateLimit) {
    if (entry.resetAt <= now) rateLimit.delete(key);
  }
  const entry = rateLimit.get(clientKey);
  if (entry && entry.count >= MAX_REQUESTS_PER_WINDOW && entry.resetAt > now) {
    return Response.json({ error: "Too many notes. Try again in a minute." }, { status: 429 });
  }
  rateLimit.set(clientKey, entry && entry.resetAt > now
    ? { ...entry, count: entry.count + 1 }
    : { count: 1, resetAt: now + WINDOW_MS });

  let type: FormDataEntryValue | null;
  let message: FormDataEntryValue | null;
  let website: FormDataEntryValue | null;
  let image: FormDataEntryValue | null;
  try {
    const form = await request.formData();
    type = form.get("type");
    message = form.get("message");
    website = form.get("website");
    image = form.get("image");
  } catch {
    return Response.json({ error: "Send a valid feedback note." }, { status: 400 });
  }

  if (typeof website === "string" && website.trim()) return Response.json({ ok: true });
  if (type !== "idea" && type !== "bug") {
    return Response.json({ error: "Choose an idea or bug report." }, { status: 400 });
  }
  if (typeof message !== "string" || message.trim().length < 4 || message.length > MAX_MESSAGE_LENGTH) {
    return Response.json({ error: "Write a note between 4 and 2,000 characters." }, { status: 400 });
  }
  if (image && !(image instanceof File && image.size === 0 && !image.name)) {
    if (!(image instanceof File) || !ALLOWED_IMAGE_TYPES.has(image.type)) {
      return Response.json({ error: "Attach a JPG, PNG, or WebP image." }, { status: 400 });
    }
    if (image.size > MAX_IMAGE_SIZE) {
      return Response.json({ error: "Images must be 5 MB or smaller." }, { status: 400 });
    }
  } else {
    image = null;
  }
  if (image instanceof File && message.trim().length > 900) {
    return Response.json({ error: "Keep notes with an image to 900 characters or fewer." }, { status: 400 });
  }

  const botToken = process.env.TELEGRAM_BOT_TOKEN;
  const chatId = process.env.TELEGRAM_CHAT_ID;
  if (!botToken || !chatId) {
    return Response.json({ error: "Telegram feedback is not configured yet." }, { status: 503 });
  }

  const text = `${type === "idea" ? "💡 Fudge suggestion" : "🐛 Fudge bug report"}\n\n${message.trim()}`;
  try {
    const body = image instanceof File
      ? (() => {
        const form = new FormData();
        form.set("chat_id", chatId);
        form.set("caption", text);
        form.set("photo", image);
        return form;
      })()
      : JSON.stringify({ chat_id: chatId, text, disable_web_page_preview: true });
    const telegramResponse = await fetch(`https://api.telegram.org/bot${botToken}/${image instanceof File ? "sendPhoto" : "sendMessage"}`, {
      method: "POST",
      headers: image instanceof File ? undefined : { "Content-Type": "application/json" },
      body,
      cache: "no-store",
      signal: AbortSignal.timeout(8_000),
    });
    const result = await telegramResponse.json() as { ok?: boolean; description?: string };
    if (!telegramResponse.ok || !result.ok) {
      if (telegramResponse.status === 401 || telegramResponse.status === 404) {
        console.error("[feedback] Telegram rejected the configured bot token.");
        return Response.json({ error: "Telegram rejected the bot token. Check TELEGRAM_BOT_TOKEN in .env and restart the dev server." }, { status: 502 });
      }
      if (result.description?.toLowerCase().includes("chat not found")) {
        console.error("[feedback] Telegram could not find the configured destination chat.");
        return Response.json({ error: "Telegram could not find that chat. Check TELEGRAM_CHAT_ID and make sure the bot has been started or added to the group." }, { status: 502 });
      }
      console.error("[feedback] Telegram rejected a feedback message.");
      return Response.json({ error: "Telegram could not deliver your note. Check the bot token and destination chat ID." }, { status: 502 });
    }
  } catch {
    console.error("[feedback] Telegram could not be reached.");
    return Response.json({ error: "Telegram could not be reached. Try again later." }, { status: 502 });
  }

  return Response.json({ ok: true });
}
