const WINDOW_MS = 60_000;
const MAX_REQUESTS_PER_WINDOW = 3;
const MAX_MESSAGE_LENGTH = 2_000;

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

  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return Response.json({ error: "Send a valid feedback note." }, { status: 400 });
  }

  if (!payload || typeof payload !== "object") {
    return Response.json({ error: "Send a valid feedback note." }, { status: 400 });
  }

  const { type, message, website } = payload as { type?: unknown; message?: unknown; website?: unknown };
  if (typeof website === "string" && website.trim()) return Response.json({ ok: true });
  if (type !== "idea" && type !== "bug") {
    return Response.json({ error: "Choose an idea or bug report." }, { status: 400 });
  }
  if (typeof message !== "string" || message.trim().length < 4 || message.length > MAX_MESSAGE_LENGTH) {
    return Response.json({ error: "Write a note between 4 and 2,000 characters." }, { status: 400 });
  }

  const botToken = process.env.TELEGRAM_BOT_TOKEN;
  const chatId = process.env.TELEGRAM_CHAT_ID;
  if (!botToken || !chatId) {
    return Response.json({ error: "Telegram feedback is not configured yet." }, { status: 503 });
  }

  const text = `${type === "idea" ? "💡 Fudge suggestion" : "🐛 Fudge bug report"}\n\n${message.trim()}`;
  try {
    const telegramResponse = await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ chat_id: chatId, text, disable_web_page_preview: true }),
      cache: "no-store",
      signal: AbortSignal.timeout(8_000),
    });
    const result = await telegramResponse.json() as { ok?: boolean };
    if (!telegramResponse.ok || !result.ok) {
      return Response.json({ error: "Telegram could not deliver your note. Try again later." }, { status: 502 });
    }
  } catch {
    return Response.json({ error: "Telegram could not be reached. Try again later." }, { status: 502 });
  }

  return Response.json({ ok: true });
}
