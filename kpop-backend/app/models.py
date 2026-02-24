from pydantic import BaseModel, Field
from datetime import datetime
from enum import Enum
from typing import Optional
import uuid


class TicketTier(str, Enum):
    VIP = "VIP"
    PREMIUM = "Premium"
    STANDARD = "Standard"
    GENERAL = "General"


class ReservationStatus(str, Enum):
    PENDING = "pending"
    QUEUED = "queued"
    ATTEMPTING = "attempting"
    RESERVED = "reserved"
    FAILED = "failed"
    EXPIRED = "expired"


class MonitorStatus(str, Enum):
    IDLE = "idle"
    MONITORING = "monitoring"
    TICKETS_AVAILABLE = "tickets_available"
    SOLD_OUT = "sold_out"


class EventCreate(BaseModel):
    name: str
    artist: str
    venue: str
    city: str
    country: str = "South Korea"
    event_date: datetime
    ticket_release_date: datetime
    image_url: str = ""
    ticket_url: str = ""
    description: str = ""


class TicketTierInfo(BaseModel):
    tier: TicketTier
    price: float
    currency: str = "KRW"
    total_quantity: int = 0
    available_quantity: int = 0


class Event(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    artist: str
    venue: str
    city: str
    country: str = "South Korea"
    event_date: datetime
    ticket_release_date: datetime
    image_url: str = ""
    ticket_url: str = ""
    description: str = ""
    tiers: list[TicketTierInfo] = []
    monitor_status: MonitorStatus = MonitorStatus.IDLE
    created_at: datetime = Field(default_factory=datetime.utcnow)


class ReservationRequest(BaseModel):
    event_id: str
    preferred_tiers: list[TicketTier] = [TicketTier.VIP, TicketTier.PREMIUM, TicketTier.STANDARD, TicketTier.GENERAL]
    quantity: int = Field(default=1, ge=1, le=4)
    buyer_name: str
    buyer_email: str
    auto_reserve: bool = True


class Reservation(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    event_id: str
    preferred_tiers: list[TicketTier]
    assigned_tier: Optional[TicketTier] = None
    quantity: int
    buyer_name: str
    buyer_email: str
    auto_reserve: bool = True
    status: ReservationStatus = ReservationStatus.PENDING
    queue_position: Optional[int] = None
    created_at: datetime = Field(default_factory=datetime.utcnow)
    reserved_at: Optional[datetime] = None
    confirmation_code: Optional[str] = None


class MonitorConfig(BaseModel):
    event_id: str
    check_interval_seconds: int = Field(default=5, ge=1, le=60)
    auto_reserve_on_available: bool = True


class Notification(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    event_id: str
    message: str
    notification_type: str  # "ticket_available", "reservation_success", "reservation_failed", "countdown"
    created_at: datetime = Field(default_factory=datetime.utcnow)
    read: bool = False
