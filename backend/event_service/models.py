"""
Event Service — SQLAlchemy models.
Replaces the Mongoose Event schema.
"""
import uuid
from sqlalchemy import Column, String, Boolean, DateTime, Numeric, Integer, Text
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.sql import func
import sys, os
sys.path.append(os.path.join(os.path.dirname(__file__), '..'))
from shared.database import Base


class Event(Base):
    __tablename__ = "events"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4, index=True)
    title = Column(String(255), nullable=False)
    description = Column(Text, nullable=False)
    date = Column(DateTime(timezone=True), nullable=False)
    time = Column(String(50), nullable=False)        # e.g. "6:00 PM"
    location = Column(Text, nullable=False)          # URL or address
    is_online = Column(Boolean, default=False)
    cover_image = Column(Text, default="")
    slug = Column(String(300), unique=True, nullable=False, index=True)

    # Host info (denormalized for read-perf; host_id is the cross-service ref)
    host_id = Column(UUID(as_uuid=True), nullable=False, index=True)
    host_name = Column(String(255), nullable=False)
    host_image = Column(Text, default="")
    host_bio = Column(Text, default="")

    # Ticketing
    is_paid = Column(Boolean, default=False)
    ticket_price = Column(Numeric(10, 2), default=0)
    max_seats = Column(Integer, default=0)           # 0 = unlimited
    seats_left = Column(Integer, default=0)
    attendee_count = Column(Integer, default=0)

    status = Column(String(50), default="published") # 'draft'|'published'|'cancelled'
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())
