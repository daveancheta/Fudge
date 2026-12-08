import { downloadEventsTable } from "@/db/schema";
import { createHmac } from "node:crypto";
import { drizzle } from "drizzle-orm/neon-http";
import { isIP } from "node:net";
import { NextResponse, type NextRequest } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const installers = {
  exe: {
    fileName: "fudge_0.1.0_x64-setup.exe",
    version: "0.1.0",
  },
  msi: {
    fileName: "fudge_0.1.0_x64_en-US.msi",
    version: "0.1.0",
  },
} as const;

function limit(value: string | null, maxLength: number) {
  return value?.trim().slice(0, maxLength) || null;
}

function decodeHeader(value: string | null, maxLength: number) {
  if (!value) return null;
  try {
    return decodeURIComponent(value).trim().slice(0, maxLength) || null;
  } catch {
    return value.trim().slice(0, maxLength) || null;
  }
}

function classifyAgent(userAgent: string | null) {
  const value = userAgent ?? "";
  const browser = /Edg\//.test(value) ? "Edge"
    : /Firefox\//.test(value) ? "Firefox"
      : /Chrome\//.test(value) ? "Chrome"
        : /Safari\//.test(value) ? "Safari"
          : value ? "Other" : null;
  const operatingSystem = /Windows/.test(value) ? "Windows"
    : /Android/.test(value) ? "Android"
      : /iPhone|iPad|iPod/.test(value) ? "iOS"
        : /Mac OS X/.test(value) ? "macOS"
          : /Linux/.test(value) ? "Linux"
            : value ? "Other" : null;
  const deviceType = /iPad|Tablet/.test(value) ? "tablet"
    : /Mobile|Android|iPhone|iPod/.test(value) ? "mobile"
      : value ? "desktop" : null;
  return { browser, operatingSystem, deviceType };
}

function getTrustedClientIp(request: NextRequest) {
  const isCloudflareRequest = Boolean(request.headers.get("cf-ray"));
  const forwarded = isCloudflareRequest
    ? request.headers.get("cf-connecting-ip")
    : process.env.VERCEL === "1"
      ? request.headers.get("x-forwarded-for") ?? request.headers.get("x-real-ip")
      : null;
  const ip = forwarded?.split(",", 1)[0]?.trim();
  return ip && isIP(ip) ? ip : null;
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ installer: string }> },
) {
  const { installer } = await params;
  if (installer !== "exe" && installer !== "msi") {
    return NextResponse.json({ error: "Unknown installer." }, { status: 404 });
  }

  const file = installers[installer];
  const userAgent = limit(request.headers.get("user-agent"), 1024);
  const { browser, operatingSystem, deviceType } = classifyAgent(userAgent);
  const rawCountry = request.headers.get("x-vercel-ip-country")
    ?? (request.headers.get("cf-ray") ? request.headers.get("cf-ipcountry") : null);
  const country = rawCountry && /^[A-Za-z]{2}$/.test(rawCountry) ? rawCountry.toUpperCase() : null;
  const referrer = request.headers.get("referer");
  let referrerOrigin: string | null = null;
  let referrerPath: string | null = null;
  if (referrer) {
    try {
      const parsedReferrer = new URL(referrer);
      referrerOrigin = parsedReferrer.origin;
      referrerPath = parsedReferrer.pathname.slice(0, 512);
    } catch {
      // Ignore malformed referrer values.
    }
  }

  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) {
    return NextResponse.json({ error: "Download tracking is unavailable." }, { status: 503 });
  }

  const clientIp = getTrustedClientIp(request);
  // HMAC keeps raw addresses out of the database. The dedicated key can be
  // rotated independently; DATABASE_URL is a server-only fallback so tracking
  // still works when that optional key has not been configured yet.
  const ipHashKey = process.env.DOWNLOAD_IP_HASH_SECRET || databaseUrl;
  const ipHash = clientIp
    ? createHmac("sha256", ipHashKey).update(`fudge-download-ip-v1:${clientIp}`).digest("hex")
    : null;

  try {
    const db = drizzle(databaseUrl);
    await db.insert(downloadEventsTable).values({
      installer,
      fileName: file.fileName,
      version: file.version,
      country,
      countryRegion: limit(request.headers.get("x-vercel-ip-country-region"), 32),
      city: decodeHeader(request.headers.get("x-vercel-ip-city"), 256),
      ipHash,
      referrerOrigin,
      referrerPath,
      acceptLanguage: limit(request.headers.get("accept-language"), 255),
      userAgent,
      browser,
      operatingSystem,
      deviceType,
      requestId: limit(request.headers.get("x-vercel-id") ?? request.headers.get("cf-ray"), 128),
    });
  } catch (error) {
    console.error("Could not record installer download:", error);
    return NextResponse.json({ error: "Download tracking is temporarily unavailable." }, { status: 503 });
  }

  return NextResponse.redirect(new URL(`/downloads/${file.fileName}`, request.url), 302);
}
