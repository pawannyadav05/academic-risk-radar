import rateLimit, { Options } from "express-rate-limit";

/**
 * Creates a rate-limiter configured for reverse-proxy deployments (Vercel/Render)
 * where both X-Forwarded-For and Forwarded headers are present.
 */
export function createRateLimiter(options: Partial<Options>) {
  return rateLimit({
    standardHeaders: true,
    legacyHeaders: false,
    validate: { forwardedHeader: false },
    ...options,
  });
}
