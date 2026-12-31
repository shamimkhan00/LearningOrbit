import { NextResponse } from "next/server";
import { adminAuth } from "@/lib/firebase-admin";
import {
  CASHFREE_API_URL,
  CASHFREE_API_VERSION,
  PASS_90D_PRICE_INR,
  getCashfreeCredentials,
} from "@/lib/cashfree";

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    const authHeader = request.headers.get("authorization");
    if (!authHeader?.startsWith("Bearer ")) {
      return NextResponse.json(
        { message: "Authentication required." },
        { status: 401 },
      );
    }

    const idToken = authHeader.substring(7);
    const decodedToken = await adminAuth.verifyIdToken(idToken);
    const uid = decodedToken.uid;
    const email = decodedToken.email;
    const phone = decodedToken.phone_number ?? "9999999999";

    if (!email) {
      return NextResponse.json(
        { message: "Your account does not have an email address." },
        { status: 400 },
      );
    }

    const requestUrl = new URL(request.url);
    const host = request.headers.get("x-forwarded-host") ?? requestUrl.host;
    const protocol =
      request.headers.get("x-forwarded-proto") ?? requestUrl.protocol.replace(":", "");

    const { clientId, clientSecret } = getCashfreeCredentials();
    const orderId = `LO90_${uid}_${Date.now()}`;

    // Fixed server-side price: NEVER accept an amount from the client body.
    const response = await fetch(CASHFREE_API_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-client-id": clientId,
        "x-client-secret": clientSecret,
        "x-api-version": CASHFREE_API_VERSION,
        "x-idempotency-key": crypto.randomUUID(),
      },
      body: JSON.stringify({
        order_id: orderId,
        order_amount: PASS_90D_PRICE_INR,
        order_currency: "INR",
        customer_details: {
          customer_id: uid,
          customer_email: email,
          customer_phone: phone,
        },
        order_meta: {
          return_url: `${protocol}://${host}/payment/success?order_id={order_id}`,
          notify_url: `${protocol}://${host}/api/webhooks/cashfree`,
        },
        order_tags: {
          firebase_uid: uid,
          plan: "pass_90d",
        },
        order_note: "LearningOrbit 90-Day Hard Pass (One-Time)",
      }),
    });

    const data = await response.json();
    if (!response.ok) {
      console.error("Cashfree create order error:", data);
      return NextResponse.json(
        { message: "Unable to create payment order." },
        { status: response.status },
      );
    }

    // Return only payment_session_id to the client.
    return NextResponse.json({
      payment_session_id: data.payment_session_id,
      paymentSessionId: data.payment_session_id,
      orderId,
    });
  } catch (error) {
    console.error("Create Cashfree order error:", error);
    return NextResponse.json(
      { message: "Unable to create payment order." },
      { status: 500 },
    );
  }
}
