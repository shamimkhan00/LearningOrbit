import "server-only";
import crypto from "crypto";

export const CASHFREE_API_URL = "https://api.cashfree.com/pg/orders";
export const CASHFREE_API_VERSION = "2025-01-01";
export const PASS_90D_PRICE_INR = 149;
export const PASS_90D_DURATION_MS = 90 * 24 * 60 * 60 * 1000;

export function getCashfreeCredentials() {
  const clientId = process.env.CASHFREE_CLIENT_ID;
  const clientSecret = process.env.CASHFREE_CLIENT_SECRET;
  if (!clientId || !clientSecret) {
    throw new Error("Missing server-only CASHFREE_CLIENT_ID or CASHFREE_CLIENT_SECRET.");
  }
  return { clientId, clientSecret };
}

/**
 * Verifies Cashfree webhook signature using constant-time HMAC-SHA256 comparison.
 * Expected format: Base64(HMAC_SHA256(timestamp + rawBody, clientSecret))
 */
export function verifyCashfreeWebhookSignature(
  rawBody: string,
  timestamp: string | null,
  signature: string | null,
): boolean {
  if (!timestamp || !signature) return false;
  try {
    const { clientSecret } = getCashfreeCredentials();
    const expected = crypto
      .createHmac("sha256", clientSecret)
      .update(`${timestamp}${rawBody}`)
      .digest("base64");

    const sigBuf = Buffer.from(signature, "utf8");
    const expBuf = Buffer.from(expected, "utf8");
    if (sigBuf.length !== expBuf.length) return false;
    return crypto.timingSafeEqual(sigBuf, expBuf);
  } catch {
    return false;
  }
}
