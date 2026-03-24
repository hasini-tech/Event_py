"""
Ticket Service — Routes.
Replaces ticketController.js + ticketRoutes.js.
Produces ticket.purchased events; consumes payment.success events.
"""
import random, string, base64
from io import BytesIO
from datetime import datetime, timezone
import qrcode
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List
import sys, os
sys.path.append(os.path.join(os.path.dirname(__file__), '..'))

from shared.database import get_db
from shared.auth import get_current_user
from shared.kafka_client import publish_event, TOPICS
from .models import Ticket
from .schemas import TicketBook, TicketManage, TicketResponse

router = APIRouter()


def generate_ticket_ref() -> str:
    chars = ''.join(random.choices(string.ascii_uppercase + string.digits, k=8))
    return f"EVTLY-{chars}"


def build_qr_code(ticket_ref: str, event_id: str, user_id: str) -> str:
    """Generate a QR code as a base64 data URL."""
    data = f"ticket:{ticket_ref}|event:{event_id}|user:{user_id}"
    img = qrcode.make(data)
    buf = BytesIO()
    img.save(buf, format="PNG")
    encoded = base64.b64encode(buf.getvalue()).decode()
    return f"data:image/png;base64,{encoded}"


# ── POST /api/tickets/book ──────────────────────────────────────────────────────
@router.post("/book", response_model=TicketResponse, status_code=201)
async def book_ticket(
    payload: TicketBook,
    current_user: dict = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    user_id = current_user["user_id"]

    # Prevent duplicate bookings
    existing = db.query(Ticket).filter(
        Ticket.event_id == payload.event_id,
        Ticket.user_id == user_id,
        Ticket.status != "cancelled"
    ).first()
    if existing:
        raise HTTPException(status_code=400, detail="You have already booked a ticket for this event")

    ticket_ref = generate_ticket_ref()
    qr_code = build_qr_code(ticket_ref, payload.event_id, user_id)

    ticket = Ticket(
        ticket_ref=ticket_ref,
        event_id=payload.event_id,
        user_id=user_id,
        status="confirmed",
        ticket_type="free",   # Payment service sets 'paid' via Kafka
        payment_status="none",
        qr_code=qr_code,
    )
    db.add(ticket)
    db.commit()
    db.refresh(ticket)

    # Publish ticket.purchased event to Kafka
    await publish_event(TOPICS["TICKET_PURCHASED"], {
        "ticket_id": str(ticket.id),
        "ticket_ref": ticket_ref,
        "event_id": payload.event_id,
        "user_id": user_id,
    })

    return TicketResponse.model_validate(ticket)


# ── GET /api/tickets/my-tickets ─────────────────────────────────────────────────
@router.get("/my-tickets", response_model=List[TicketResponse])
def get_my_tickets(current_user: dict = Depends(get_current_user), db: Session = Depends(get_db)):
    tickets = db.query(Ticket).filter(Ticket.user_id == current_user["user_id"]).all()
    return [TicketResponse.model_validate(t) for t in tickets]


# ── GET /api/tickets/event/{event_id} ───────────────────────────────────────────
# Host only — only event service knows the host; authorization checked by API gateway.
@router.get("/event/{event_id}", response_model=List[TicketResponse])
def get_event_tickets(
    event_id: str,
    _: dict = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    tickets = db.query(Ticket).filter(Ticket.event_id == event_id).all()
    return [TicketResponse.model_validate(t) for t in tickets]


# ── PUT /api/tickets/manage/{ticket_id} ─────────────────────────────────────────
@router.put("/manage/{ticket_id}", response_model=TicketResponse)
def manage_ticket(
    ticket_id: str,
    payload: TicketManage,
    _: dict = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    ticket = db.query(Ticket).filter(Ticket.id == ticket_id).first()
    if not ticket:
        raise HTTPException(status_code=404, detail="Ticket not found")
    ticket.status = payload.status
    db.commit()
    db.refresh(ticket)
    return TicketResponse.model_validate(ticket)


# ── Internal: called by Kafka consumer to confirm ticket after payment ──────────
@router.put("/confirm-by-ref/{ticket_ref}", response_model=TicketResponse)
def confirm_ticket_by_ref(ticket_ref: str, db: Session = Depends(get_db)):
    ticket = db.query(Ticket).filter(Ticket.ticket_ref == ticket_ref).first()
    if not ticket:
        raise HTTPException(status_code=404, detail="Ticket not found")
    ticket.status = "confirmed"
    ticket.payment_status = "completed"
    ticket.ticket_type = "paid"
    db.commit()
    db.refresh(ticket)
    return TicketResponse.model_validate(ticket)


@router.get("/health")
def health():
    return {"status": "ok", "service": "ticket-service"}
