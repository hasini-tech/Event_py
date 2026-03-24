"""
Event Service — Routes.
Replaces eventController.js + eventRoutes.js.
Publishes to Kafka when a new event is created.
"""
import random, string
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List
import sys, os
sys.path.append(os.path.join(os.path.dirname(__file__), '..'))

from shared.database import get_db
from shared.auth import get_current_user
from shared.kafka_client import publish_event, TOPICS
from .models import Event
from .schemas import EventCreate, EventUpdate, EventResponse

router = APIRouter()


def generate_slug(title: str) -> str:
    suffix = ''.join(random.choices(string.ascii_lowercase + string.digits, k=5))
    slug = title.lower().replace(" ", "-")
    slug = ''.join(c for c in slug if c.isalnum() or c == '-')
    return f"{slug}-{suffix}"


# ── POST /api/events ────────────────────────────────────────────────────────────
@router.post("/", response_model=EventResponse, status_code=201)
async def create_event(
    payload: EventCreate,
    current_user: dict = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    slug = generate_slug(payload.title)
    event = Event(
        **payload.model_dump(),
        slug=slug,
        host_id=current_user["user_id"],
        host_name=current_user.get("name", ""),
        host_image=current_user.get("profile_image", ""),
        host_bio=current_user.get("bio", ""),
        seats_left=payload.max_seats,
    )
    db.add(event)
    db.commit()
    db.refresh(event)

    # Publish event.created to Kafka
    await publish_event(TOPICS["EVENT_CREATED"], {
        "event_id": str(event.id),
        "title": event.title,
        "host_id": str(event.host_id),
    })

    return EventResponse.model_validate(event)


# ── GET /api/events ─────────────────────────────────────────────────────────────
@router.get("/", response_model=List[EventResponse])
def get_events(db: Session = Depends(get_db)):
    events = db.query(Event).filter(Event.status == "published").order_by(Event.date.asc()).all()
    return [EventResponse.model_validate(e) for e in events]


# ── GET /api/events/my-events ────────────────────────────────────────────────────
@router.get("/my-events", response_model=List[EventResponse])
def get_my_events(current_user: dict = Depends(get_current_user), db: Session = Depends(get_db)):
    events = db.query(Event).filter(Event.host_id == current_user["user_id"]).order_by(Event.created_at.desc()).all()
    return [EventResponse.model_validate(e) for e in events]


# ── GET /api/events/{slug} ───────────────────────────────────────────────────────
@router.get("/{slug}", response_model=EventResponse)
def get_event_by_slug(slug: str, db: Session = Depends(get_db)):
    event = db.query(Event).filter(Event.slug == slug).first()
    if not event:
        raise HTTPException(status_code=404, detail="Event not found")
    return EventResponse.model_validate(event)


# ── GET /api/events/id/{event_id} ───────────────────────────────────────────────
@router.get("/id/{event_id}", response_model=EventResponse)
def get_event_by_id(event_id: str, db: Session = Depends(get_db)):
    event = db.query(Event).filter(Event.id == event_id).first()
    if not event:
        raise HTTPException(status_code=404, detail="Event not found")
    return EventResponse.model_validate(event)


# ── PUT /api/events/{event_id} ───────────────────────────────────────────────────
@router.put("/{event_id}", response_model=EventResponse)
def update_event(
    event_id: str,
    payload: EventUpdate,
    current_user: dict = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    event = db.query(Event).filter(Event.id == event_id).first()
    if not event:
        raise HTTPException(status_code=404, detail="Event not found")
    if str(event.host_id) != current_user["user_id"]:
        raise HTTPException(status_code=403, detail="Not authorized to edit this event")

    for field, value in payload.model_dump(exclude_unset=True).items():
        setattr(event, field, value)

    db.commit()
    db.refresh(event)
    return EventResponse.model_validate(event)


# ── DELETE /api/events/{event_id} ────────────────────────────────────────────────
@router.delete("/{event_id}")
def delete_event(
    event_id: str,
    current_user: dict = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    event = db.query(Event).filter(Event.id == event_id).first()
    if not event:
        raise HTTPException(status_code=404, detail="Event not found")
    if str(event.host_id) != current_user["user_id"]:
        raise HTTPException(status_code=403, detail="Not authorized to delete this event")

    db.delete(event)
    db.commit()
    return {"success": True, "message": "Event deleted"}


@router.get("/health")
def health():
    return {"status": "ok", "service": "event-service"}
