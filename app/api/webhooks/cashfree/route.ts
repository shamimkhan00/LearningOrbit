import { NextResponse } from "next/server";
import { adminDb } from "@/lib/firebase-admin";
import {
  PASS_90D_DURATION_MS,
  verifyCashfreeWebhookSignature,
} from "@/lib/cashfree";

export const runtime = "nodejs";

const PAID_STATUSES = new Set(["PAID", "SUCCESS"]);

export async function POST(request: Request) {
  try {
    // Read exact raw body BEFORE parsing JSON for HMAC verification.
    const rawBody = await request.text();
    const signature = request.headers.get("x-webhook-signature");
    const timestamp = request.headers.get("x-webhook-timestamp");

    if (!verifyCashfreeWebhookSignature(rawBody, timestamp, signature)) {
      return NextResponse.json(
        { message: "Invalid webhook signature." },
        { status: 401 },
      );
    }

    const payload = JSON.parse(rawBody) as {
      data?: {
        order?: {
          order_id?: string;
          order_status?: string;
          order_tags?: { firebase_uid?: string; plan?: string };
        };
        payment?: {
          payment_status?: string;
        };
      };
    };

    const order = payload?.data?.order;
    const orderId = order?.order_id;
    const orderStatus =
      payload?.data?.payment?.payment_status ?? order?.order_status ?? "";

    if (!orderId || !PAID_STATUSES.has(orderStatus)) {
      return NextResponse.json({ ok: true, ignored: true });
    }

    const uid =
      order?.order_tags?.firebase_uid ??
      orderId.match(/^LO90_([^_]+)_/)?.[1] ??
      orderId.match(/^LO_([^_]+)_/)?.[1] ??
      null;

    if (!uid) {
      return NextResponse.json(
        { message: "Unable to resolve user for payment." },
        { status: 400 },
      );
    }

    const entRef = adminDb
      .collection("users")
      .doc(uid)
      .collection("billing")
      .doc("entitlement");

    const processedRef = adminDb
      .collection("webhookEvents")
      .doc(`cashfree_${orderId}`);

    await adminDb.runTransaction(async (tx) => {
      const processedSnap = await tx.get(processedRef);
      if (processedSnap.exists) {
        // Idempotency: already processed this order, do not double-extend.
        return;
      }

      const entSnap = await tx.get(entRef);
      const currentValidUntil =
        typeof entSnap.data()?.validUntil === "number"
          ? entSnap.data()!.validUntil
          : 0;
      const baseMs = Math.max(Date.now(), currentValidUntil);
      const nextValidUntil = baseMs + PASS_90D_DURATION_MS;

      tx.set(
        entRef,
        {
          plan: "pass_90d",
          status: "active",
          validUntil: nextValidUntil,
          cashfreeOrderId: orderId,
          updatedAt: Date.now(),
        },
        { merge: true },
      );

      tx.set(processedRef, {
        orderId,
        uid,
        processedAt: Date.now(),
      });

      tx.set(
        adminDb.collection("users").doc(uid),
        {
          plan: "pass_90d",
          subscriptionStatus: "active",
          subscriptionStartedAt: new Date(),
          subscriptionEndsAt: new Date(nextValidUntil),
          paymentProvider: "cashfree",
          paymentOrderId: orderId,
          updatedAt: new Date(),
        },
        { merge: true },
      );
    });

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Cashfree webhook error:", error);
    return NextResponse.json(
      { message: "Unable to process webhook." },
      { status: 500 },
    );
  }
}
