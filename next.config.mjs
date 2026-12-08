const isProd = process.env.NODE_ENV === 'production';
const isTauriBuild = process.env.TAURI_BUILD === 'true';

const internalHost = process.env.TAURI_DEV_HOST || 'localhost';

/** @type {import('next').NextConfig} */
const nextConfig = {
  // The desktop app ships a static frontend bundle.
  ...(isTauriBuild ? {
    typescript: { tsconfigPath: "tsconfig.tauri.json" },
    // Tauri exports a static frontend; server-only route handlers cannot run there.
    // All App Router pages use .tsx, while the server API handlers use .ts.
    pageExtensions: ["tsx"],
  } : {}),
  // The desktop bundle needs static files.
  output: isTauriBuild ? 'export' : undefined,
  // Note: This feature is required to use the Next.js Image component in SSG mode.
  // See https://nextjs.org/docs/messages/export-image-api for different workarounds.
  images: {
    unoptimized: true,
  },
  // Configure assetPrefix or else the server won't properly resolve your assets.
  assetPrefix: isProd ? undefined : `http://${internalHost}:3000`,
};

export default nextConfig;
