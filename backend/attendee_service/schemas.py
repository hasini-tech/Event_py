from pydantic import BaseModel
from typing import Optional
from datetime import datetime
import uuid


class CheckInRequest(BaseModel):
    ticket_ref: str
    event_id: str


class AttendeeResponse(BaseModel):
    id: uuid.UUID
    event_id: uuid.UUID
    user_id: uuid.UUID
    ticket_id: uuid.UUID
    checked_in: bool
    checked_in_at: Optional[datetime]
    created_at: Optional[datetime]

    model_config = {"from_attributes": True}


class HostStatsResponse(BaseModel):
    total_events: int
    total_attendees: int
    confirmed_attendees: int
    checked_in_count: int
    total_revenue: float
