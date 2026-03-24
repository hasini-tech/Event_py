"""
Payment Service — Routes.
Replaces paymentController.js + paymentRoutes.js.
Creates Stripe checkout sessions and handles webhooks.
Publishes payment.success / payment.failed to Kafka.
"""
import os, stripe
from fastapi import APIRouter, Depends, HTTPException, Request
from sqlalchemy.orm import Session
import sys
sys.path.append(os.path.join(os.path.dirname(__file__), '..'))

from shared.database import get_db
from shared.auth import get_current_user
from shared.kafka_client import publish_event, TOPICS
from .models import Payment
from .schemas import CreateSessionRequest, PaymentResponse

router = APIRouter()

STRIPE_SECRET = os.getenv("STRIPE_SECRET_KEY", "")
STRIPE_WEBHOOK_SECRET = os.getenv("STRIPE_WEBHOOK_SECRET", "")
FRONTEND_URL = os.getenv("FRONTEND_URL", "http://localhost:3000")

stripe.api_key = STRIPE_SECRET


# ── POST /api/payments/create-session ──────────────────────────────────────────
@router.post("/create-session")
async def create_checkout_session(
    payload: CreateSessionRequest,
    current_user: dict = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    if not STRIPE_SECRET or "your_stripe" in STRIPE_SECRET:
        raise HTTPException(status_code=500, detail="Stripe is not configured on this server")

    try:
        session = stripe.checkout.Session.create(
            payment_method_types=["card"],
            line_items=[{
                "price_data": {
                    "currency": "usd",
                    "product_data": {
                        "name": payload.event_title,
                        "description": f"Ticket Ref: {payload.ticket_ref}",
                    },
                    "unit_amount": int(payload.amount * 100),  # cents
                },
                "quantity": 1,
            }],
            mode="payment",
            success_url=f"{FRONTEND_URL}/payment-success?session_id={{CHECKOUT_SESSION_ID}}",
            cancel_url=f"{FRONTEND_URL}/payment-failed",
            metadata={
                "ticket_ref": payload.ticket_ref,
                "event_id": payload.event_id,
                "user_id": current_user["user_id"],
            }
        )

        # Record pending payment
        payment = Payment(
            user_id=current_user["user_id"],
            ticket_ref=payload.ticket_ref,
            event_id=payload.event_id,
            stripe_session_id=session.id,
            amount=payload.amount,
            status="pending",
        )
        db.add(payment)
        db.commit()

        return {"success": True, "url": session.url}

    except stripe.StripeError as e:
        raise HTTPException(status_code=400, detail=str(e))


# ── POST /api/payments/webhook ──────────────────────────────────────────────────
@router.post("/webhook")
async def stripe_webhook(request: Request, db: Session = Depends(get_db)):
    payload = await request.body()
    sig = request.headers.get("stripe-signature", "")

    try:
        event = stripe.Webhook.construct_event(payload, sig, STRIPE_WEBHOOK_SECRET)
    except stripe.SignatureVerificationError:
        raise HTTPException(status_code=400, detail="Invalid Stripe signature")
    except Exception:
        event = {"type": request.headers.get("x-stripe-event", ""), "data": {"object": {}}}

    if event["type"] == "checkout.session.completed":
        session_obj = event["data"]["object"]
        ticket_ref = session_obj.get("metadata", {}).get("ticket_ref")
        event_id = session_obj.get("metadata", {}).get("event_id")
        user_id = session_obj.get("metadata", {}).get("user_id")
        amount_total = session_obj.get("amount_total", 0) / 100

        # Update Payment record
        payment = db.query(Payment).filter(Payment.stripe_session_id == session_obj.get("id")).first()
        if payment:
            payment.status = "succeeded"
            payment.stripe_intent_id = session_obj.get("payment_intent")
            db.commit()

        # Publish to Kafka → Ticket Service will confirm the ticket
        if ticket_ref:
            await publish_event(TOPICS["PAYMENT_SUCCESS"], {
                "ticket_ref": ticket_ref,
                "event_id": event_id,
                "user_id": user_id,
                "amount": amount_total,
            })

    elif event["type"] == "checkout.session.expired":
        session_obj = event["data"]["object"]
        payment = db.query(Payment).filter(Payment.stripe_session_id == session_obj.get("id")).first()
        if payment:
            payment.status = "failed"
            db.commit()

        await publish_event(TOPICS["PAYMENT_FAILED"], {
            "ticket_ref": session_obj.get("metadata", {}).get("ticket_ref"),
        })

    return {"received": True}


# ── GET /api/payments/my-payments ──────────────────────────────────────────────
@router.get("/my-payments")
def get_my_payments(current_user: dict = Depends(get_current_user), db: Session = Depends(get_db)):
    payments = db.query(Payment).filter(Payment.user_id == current_user["user_id"]).all()
    return {"success": True, "data": [PaymentResponse.model_validate(p) for p in payments]}


@router.get("/health")
def health():
    return {"status": "ok", "service": "payment-service"}
