from pydantic import BaseModel
from typing import Optional
from datetime import datetime
import uuid


class TicketBook(BaseModel):
    event_id: str


class TicketManage(BaseModel):
    status: str  # 'confirmed' | 'cancelled' | 'waitlisted'


class TicketResponse(BaseModel):
    id: uuid.UUID
    ticket_ref: str
    event_id: uuid.UUID
    user_id: uuid.UUID
    status: str
    ticket_type: str
    payment_status: str
    stripe_session_id: Optional[str]
    qr_code: Optional[str]
    checked_in: bool
    checked_in_at: Optional[datetime]
    created_at: Optional[datetime]

    model_config = {"from_attributes": True}
