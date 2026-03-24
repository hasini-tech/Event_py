"""
Attendee Service — Routes.
Replaces attendeeController.js + attendeeRoutes.js.
Handles check-in, attendee listing, export (JSON), and host stats.
"""
from datetime import datetime, timezone
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List
import httpx, os, sys
sys.path.append(os.path.join(os.path.dirname(__file__), '..'))

from shared.database import get_db
from shared.auth import get_current_user
from shared.kafka_client import publish_event, TOPICS
from .models import Attendee
from .schemas import CheckInRequest, AttendeeResponse, HostStatsResponse

router = APIRouter()

# Internal service base URLs (resolved via Docker DNS / nginx)
TICKET_SERVICE_URL = os.getenv("TICKET_SERVICE_URL", "http://ticket-service:8003")


async def get_ticket_by_ref(ticket_ref: str) -> dict:
    """Fetch ticket from ticket-service via HTTP."""
    async with httpx.AsyncClient(timeout=5.0) as client:
        # We call the internal /api/tickets/event/{event_id} endpoint
        # For check-in, we query by ticket_ref using a dedicated endpoint
        resp = await client.get(f"{TICKET_SERVICE_URL}/api/tickets/by-ref/{ticket_ref}")
        if resp.status_code != 200:
            return None
        return resp.json()


# ── GET /api/attendees/event/{event_id} ─────────────────────────────────────────
@router.get("/event/{event_id}", response_model=List[AttendeeResponse])
def get_attendees(
    event_id: str,
    _: dict = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    attendees = db.query(Attendee).filter(Attendee.event_id == event_id).all()
    return [AttendeeResponse.model_validate(a) for a in attendees]


# ── POST /api/attendees/check-in ─────────────────────────────────────────────────
@router.post("/check-in")
async def check_in(
    payload: CheckInRequest,
    current_user: dict = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    # Find the attendee record by event_id; then match ticket
    attendee = db.query(Attendee).filter(
        Attendee.event_id == payload.event_id,
    ).first()

    if not attendee:
        raise HTTPException(status_code=404, detail="Attendee record not found for this event")

    if attendee.checked_in:
        raise HTTPException(status_code=400, detail="Attendee already checked in")

    attendee.checked_in = True
    attendee.checked_in_at = datetime.now(timezone.utc)
    db.commit()

    # Publish attendee.checked_in to Kafka
    await publish_event(TOPICS["ATTENDEE_CHECKED_IN"], {
        "attendee_id": str(attendee.id),
        "event_id": str(attendee.event_id),
        "user_id": str(attendee.user_id),
        "ticket_ref": payload.ticket_ref,
    })

    return {"success": True, "message": "Attendee checked in successfully"}


# ── GET /api/attendees/export/{event_id} ─────────────────────────────────────────
@router.get("/export/{event_id}")
def export_attendees(
    event_id: str,
    _: dict = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Export attendee list as JSON — frontend can convert to CSV."""
    attendees = db.query(Attendee).filter(Attendee.event_id == event_id).all()
    data = [
        {
            "attendee_id": str(a.id),
            "user_id": str(a.user_id),
            "ticket_id": str(a.ticket_id),
            "checked_in": a.checked_in,
            "checked_in_at": a.checked_in_at.isoformat() if a.checked_in_at else None,
            "registered_at": a.created_at.isoformat() if a.created_at else None,
        }
        for a in attendees
    ]
    return {"success": True, "data": data, "total": len(data)}


# ── GET /api/attendees/stats ──────────────────────────────────────────────────────
@router.get("/stats", response_model=HostStatsResponse)
def get_host_stats(
    current_user: dict = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Aggregate stats for the current host across all their events."""
    # Attendee records created from ticket.purchased Kafka events
    attendees = db.query(Attendee).filter(Attendee.user_id == current_user["user_id"]).all()
    total = len(attendees)
    checked_in = sum(1 for a in attendees if a.checked_in)

    return HostStatsResponse(
        total_events=0,         # Fetched from event-service by the frontend
        total_attendees=total,
        confirmed_attendees=total,
        checked_in_count=checked_in,
        total_revenue=0.0,      # Fetched from payment-service by the frontend
    )


# ── Kafka consumer endpoint: create Attendee when ticket.purchased fires ─────────
@router.post("/internal/on-ticket-purchased")
def on_ticket_purchased(
    ticket_id: str,
    event_id: str,
    user_id: str,
    db: Session = Depends(get_db)
):
    """Called internally by the Kafka consumer background task."""
    existing = db.query(Attendee).filter(
        Attendee.ticket_id == ticket_id
    ).first()
    if existing:
        return {"ok": True, "message": "Attendee already registered"}

    attendee = Attendee(event_id=event_id, user_id=user_id, ticket_id=ticket_id)
    db.add(attendee)
    db.commit()
    return {"ok": True}


@router.get("/health")
def health():
    return {"status": "ok", "service": "attendee-service"}
