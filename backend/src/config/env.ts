import dotenv from "dotenv";

// Load env files based on NODE_ENV for consistent dev/prod modes
const nodeEnv = process.env.NODE_ENV || "development";
if (nodeEnv !== "production") {
  // Load mode-specific first, then fallback to generic .env
  dotenv.config({ path: `.env.${nodeEnv}` });
  dotenv.config();
} else {
  // In production, assume environment provided by host/platform
  dotenv.config({ path: `.env.production` });
}

// Required in production. Google OAuth is optional and must not be added here.
const requiredInProd = ["MONGO_URI", "JWT_SECRET", "JWT_REFRESH_SECRET"];

/**
 * Production boot keys. Cache Redis accepts either URL. Queue Redis is separate.
 * Development keeps the localhost fallbacks in config/redis.ts.
 */
export function missingProductionEnv(env: NodeJS.ProcessEnv): string[] {
  const missing = requiredInProd.filter((key) => !env[key]);
  if (!env.UPSTASH_REDIS_URL && !env.REDIS_URL) {
    missing.push("UPSTASH_REDIS_URL or REDIS_URL");
  }
  if (!env.QUEUE_REDIS_URL) {
    missing.push("QUEUE_REDIS_URL");
  }
  return missing;
}

if (nodeEnv === "production") {
  const missing = missingProductionEnv(process.env);
  if (missing.length) {
    console.error("❌ Missing required env vars:", missing.join(", "));
    throw new Error("Missing required env vars: " + missing.join(", "));
  }
}

export const MOBILE_CAPACITOR_ORIGINS = [
  "https://localhost",
  "http://localhost",
  "capacitor://localhost",
];

function buildAllowedOrigins(): string[] {
  const raw =
    process.env.ALLOW_ORIGINS ||
    process.env.CLIENT_URL ||
    (nodeEnv !== "production" ? "*" : "");
  const parsed = raw
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  if (parsed.includes("*")) return parsed;
  return Array.from(new Set([...parsed, ...MOBILE_CAPACITOR_ORIGINS]));
}

export const config = {
  nodeEnv,
  port: Number(process.env.PORT || 8000),

  // Mongo
  mongoUri: process.env.MONGO_URI || "",

  // JWT
  jwtSecret: process.env.JWT_SECRET || "",
  jwtRefreshSecret: process.env.JWT_REFRESH_SECRET || "",

  // Client (đảm bảo luôn là 1 URL duy nhất kể cả khi trong env có nhiều origin ngăn cách bởi dấu phẩy)
  clientUrl: (() => {
    const raw = process.env.CLIENT_URL || "http://localhost:5173";
    const urls = raw.split(",").map((s) => s.trim()).filter(Boolean);
    if (urls.length === 0) return "http://localhost:5173";
    if (urls.length === 1) return urls[0];
    if (nodeEnv !== "production") {
      const local = urls.find((u) => u.includes("localhost") || u.includes("127.0.0.1"));
      if (local) return local;
    } else {
      const prod = urls.find((u) => !u.includes("localhost") && !u.includes("127.0.0.1"));
      if (prod) return prod;
    }
    return urls[0];
  })(),
  allowOrigins: process.env.ALLOW_ORIGINS || process.env.CLIENT_URL || (nodeEnv !== "production" ? "*" : ""),

  // Redis / Upstash
  upstashRedisUrl: process.env.UPSTASH_REDIS_URL || process.env.REDIS_URL || "",
  upstashDbId: process.env.UPSTASH_DB_ID || "",
  upstashApiKey: process.env.UPSTASH_API_KEY || "",
  queueRedisUrl: process.env.QUEUE_REDIS_URL || "",

  // Backblaze B2
  b2: {
    endpoint: process.env.B2_ENDPOINT || "",
    region: process.env.B2_REGION || "",
    keyId: process.env.B2_KEY_ID || "",
    appKey: process.env.B2_APP_KEY || "",
    bucketName: process.env.B2_BUCKET_NAME || "",
    bucketId: process.env.B2_BUCKET_ID || "",
  },

  // Cloudinary (optional)
  cloudinary: {
    name: process.env.CLOUDINARY_CLOUD_NAME || "",
    apiKey: process.env.CLOUDINARY_API_KEY || "",
    apiSecret: process.env.CLOUDINARY_API_SECRET || "",
  },

  // CDN (optional, used in production)
  cdnDomain: process.env.CDN_DOMAIN || "",

  // OAuth. Google is optional, same as Facebook: local login does not need it.
  // Missing Google keys must not be added to requiredInProd.
  googleClientId: process.env.GOOGLE_CLIENT_ID || "",
  googleClientSecret: process.env.GOOGLE_CLIENT_SECRET || "",
  googleCallbackUrl: process.env.GOOGLE_CALLBACK_URL || "/api/auth/google/callback",
  googleOAuthEnabled: Boolean(
    process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET,
  ),
  facebookAppId: process.env.FACEBOOK_APP_ID || "",
  facebookAppSecret: process.env.FACEBOOK_APP_SECRET || "",
  facebookCallbackUrl:
    process.env.FACEBOOK_CALLBACK_URL || "/api/auth/facebook/callback",

  // Email
  emailUser: process.env.EMAIL_USER || "",
  emailPass: process.env.EMAIL_PASS || "",
  // Logging
  logLevel: process.env.LOG_LEVEL || (nodeEnv === "production" ? "info" : "debug"),
  logToFile: process.env.LOG_TO_FILE === "true" || nodeEnv === "production",
  // Worker
  workerConcurrency: Number(process.env.WORKER_CONCURRENCY || 5),
  // Gemini
  geminiApiKey: process.env.GEMINI_API_KEY || "",
  // CORS
  allowedOrigins: buildAllowedOrigins(),
};

export default config;

export const isDev = () => config.nodeEnv !== "production";
export const isProd = () => config.nodeEnv === "production";
