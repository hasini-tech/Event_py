from pydantic import BaseModel
from typing import Optional
from datetime import datetime
import uuid


class EventCreate(BaseModel):
    title: str
    description: str
    date: datetime
    time: str
    location: str
    is_online: bool = False
    cover_image: Optional[str] = ""
    is_paid: bool = False
    ticket_price: Optional[float] = 0.0
    max_seats: Optional[int] = 0


class EventUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    date: Optional[datetime] = None
    time: Optional[str] = None
    location: Optional[str] = None
    is_online: Optional[bool] = None
    cover_image: Optional[str] = None
    is_paid: Optional[bool] = None
    ticket_price: Optional[float] = None
    max_seats: Optional[int] = None
    status: Optional[str] = None


class EventResponse(BaseModel):
    id: uuid.UUID
    title: str
    description: str
    date: datetime
    time: str
    location: str
    is_online: bool
    cover_image: Optional[str]
    slug: str
    host_id: uuid.UUID
    host_name: str
    host_image: Optional[str]
    host_bio: Optional[str]
    is_paid: bool
    ticket_price: Optional[float]
    max_seats: int
    seats_left: int
    attendee_count: int
    status: str
    created_at: Optional[datetime]

    model_config = {"from_attributes": True}
