"""In-memory data store for events, reservations, and notifications."""

from datetime import datetime, timedelta
import random
import string
from app.models import (
    Event, Reservation, Notification, TicketTierInfo, TicketTier,
    ReservationStatus, MonitorStatus, MonitorConfig
)

# In-memory stores
events: dict[str, Event] = {}
reservations: dict[str, Reservation] = {}
notifications: list[Notification] = []
monitor_configs: dict[str, MonitorConfig] = {}  # event_id -> config


def generate_confirmation_code() -> str:
    return "KPT-" + "".join(random.choices(string.ascii_uppercase + string.digits, k=8))


def seed_sample_events() -> None:
    """Seed some sample K-pop events for demo purposes."""
    now = datetime.utcnow()

    sample_events = [
        Event(
            name="BTS 'Forever Young' World Tour - Seoul",
            artist="BTS",
            venue="Seoul Olympic Stadium",
            city="Seoul",
            country="South Korea",
            event_date=now + timedelta(days=60),
            ticket_release_date=now + timedelta(seconds=120),
            image_url="https://images.unsplash.com/photo-1540039155733-5bb30b53aa14?w=800",
            ticket_url="https://ticket.interpark.com",
            description="BTS returns with their highly anticipated world tour. Don't miss this once-in-a-lifetime experience!",
            tiers=[
                TicketTierInfo(tier=TicketTier.VIP, price=330000, currency="KRW", total_quantity=500, available_quantity=500),
                TicketTierInfo(tier=TicketTier.PREMIUM, price=220000, currency="KRW", total_quantity=2000, available_quantity=2000),
                TicketTierInfo(tier=TicketTier.STANDARD, price=154000, currency="KRW", total_quantity=5000, available_quantity=5000),
                TicketTierInfo(tier=TicketTier.GENERAL, price=99000, currency="KRW", total_quantity=10000, available_quantity=10000),
            ],
        ),
        Event(
            name="BLACKPINK 'Pink Venom' Concert",
            artist="BLACKPINK",
            venue="Gocheok Sky Dome",
            city="Seoul",
            country="South Korea",
            event_date=now + timedelta(days=45),
            ticket_release_date=now + timedelta(seconds=60),
            image_url="https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?w=800",
            ticket_url="https://ticket.yes24.com",
            description="BLACKPINK brings their explosive stage presence to Seoul. Get ready for an unforgettable night!",
            tiers=[
                TicketTierInfo(tier=TicketTier.VIP, price=350000, currency="KRW", total_quantity=300, available_quantity=300),
                TicketTierInfo(tier=TicketTier.PREMIUM, price=250000, currency="KRW", total_quantity=1500, available_quantity=1500),
                TicketTierInfo(tier=TicketTier.STANDARD, price=176000, currency="KRW", total_quantity=4000, available_quantity=4000),
                TicketTierInfo(tier=TicketTier.GENERAL, price=110000, currency="KRW", total_quantity=8000, available_quantity=8000),
            ],
        ),
        Event(
            name="Stray Kids '5-STAR' Dome Tour",
            artist="Stray Kids",
            venue="KSPO Dome",
            city="Seoul",
            country="South Korea",
            event_date=now + timedelta(days=30),
            ticket_release_date=now + timedelta(seconds=45),
            image_url="https://images.unsplash.com/photo-1501386761578-0a55d5645b4f?w=800",
            ticket_url="https://tickets.interpark.com",
            description="Stray Kids takes over KSPO Dome with their 5-STAR tour. High energy guaranteed!",
            tiers=[
                TicketTierInfo(tier=TicketTier.VIP, price=280000, currency="KRW", total_quantity=400, available_quantity=400),
                TicketTierInfo(tier=TicketTier.PREMIUM, price=198000, currency="KRW", total_quantity=1800, available_quantity=1800),
                TicketTierInfo(tier=TicketTier.STANDARD, price=143000, currency="KRW", total_quantity=3500, available_quantity=3500),
                TicketTierInfo(tier=TicketTier.GENERAL, price=88000, currency="KRW", total_quantity=7000, available_quantity=7000),
            ],
        ),
        Event(
            name="aespa 'Supernova' Arena Tour",
            artist="aespa",
            venue="Olympic Gymnastics Arena",
            city="Seoul",
            country="South Korea",
            event_date=now + timedelta(days=75),
            ticket_release_date=now + timedelta(days=5),
            image_url="https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=800",
            ticket_url="https://ticket.melon.com",
            description="aespa's virtual and real worlds collide in their spectacular arena tour.",
            tiers=[
                TicketTierInfo(tier=TicketTier.VIP, price=264000, currency="KRW", total_quantity=350, available_quantity=350),
                TicketTierInfo(tier=TicketTier.PREMIUM, price=187000, currency="KRW", total_quantity=1200, available_quantity=1200),
                TicketTierInfo(tier=TicketTier.STANDARD, price=132000, currency="KRW", total_quantity=3000, available_quantity=3000),
                TicketTierInfo(tier=TicketTier.GENERAL, price=77000, currency="KRW", total_quantity=6000, available_quantity=6000),
            ],
        ),
        Event(
            name="SEVENTEEN 'FOLLOW' World Tour",
            artist="SEVENTEEN",
            venue="Jamsil Arena",
            city="Seoul",
            country="South Korea",
            event_date=now + timedelta(days=90),
            ticket_release_date=now + timedelta(days=10),
            image_url="https://images.unsplash.com/photo-1429962714451-bb934ecdc4ec?w=800",
            ticket_url="https://tickets.interpark.com",
            description="SEVENTEEN's FOLLOW tour promises an immersive concert experience with 13 talented performers.",
            tiers=[
                TicketTierInfo(tier=TicketTier.VIP, price=308000, currency="KRW", total_quantity=450, available_quantity=450),
                TicketTierInfo(tier=TicketTier.PREMIUM, price=220000, currency="KRW", total_quantity=2000, available_quantity=2000),
                TicketTierInfo(tier=TicketTier.STANDARD, price=154000, currency="KRW", total_quantity=4500, available_quantity=4500),
                TicketTierInfo(tier=TicketTier.GENERAL, price=99000, currency="KRW", total_quantity=9000, available_quantity=9000),
            ],
        ),
        Event(
            name="NewJeans 'Get Up' Fan Meeting",
            artist="NewJeans",
            venue="Olympic Hall",
            city="Seoul",
            country="South Korea",
            event_date=now + timedelta(days=20),
            ticket_release_date=now + timedelta(seconds=30),
            image_url="https://images.unsplash.com/photo-1516450360452-9312f5e86fc7?w=800",
            ticket_url="https://ticket.yes24.com",
            description="An intimate fan meeting with NewJeans. Limited seats available!",
            tiers=[
                TicketTierInfo(tier=TicketTier.VIP, price=198000, currency="KRW", total_quantity=200, available_quantity=200),
                TicketTierInfo(tier=TicketTier.PREMIUM, price=143000, currency="KRW", total_quantity=800, available_quantity=800),
                TicketTierInfo(tier=TicketTier.STANDARD, price=99000, currency="KRW", total_quantity=1500, available_quantity=1500),
            ],
        ),
    ]

    for event in sample_events:
        events[event.id] = event


def process_reservations_for_event(event_id: str) -> list[Notification]:
    """Process pending reservations when tickets become available."""
    new_notifications: list[Notification] = []

    if event_id not in events:
        return new_notifications

    event = events[event_id]

    # Get all pending/queued reservations for this event sorted by creation time
    event_reservations = sorted(
        [r for r in reservations.values()
         if r.event_id == event_id and r.status in (ReservationStatus.PENDING, ReservationStatus.QUEUED)],
        key=lambda r: r.created_at
    )

    for reservation in event_reservations:
        reservation.status = ReservationStatus.ATTEMPTING

        # Try each preferred tier in order
        reserved = False
        for tier_pref in reservation.preferred_tiers:
            for tier_info in event.tiers:
                if tier_info.tier == tier_pref and tier_info.available_quantity >= reservation.quantity:
                    # Reserve the tickets
                    tier_info.available_quantity -= reservation.quantity
                    reservation.status = ReservationStatus.RESERVED
                    reservation.assigned_tier = tier_pref
                    reservation.reserved_at = datetime.utcnow()
                    reservation.confirmation_code = generate_confirmation_code()
                    reserved = True

                    notif = Notification(
                        event_id=event_id,
                        message=f"Tickets reserved! {reservation.quantity}x {tier_pref.value} for {event.name}. Confirmation: {reservation.confirmation_code}",
                        notification_type="reservation_success",
                    )
                    notifications.append(notif)
                    new_notifications.append(notif)
                    break
            if reserved:
                break

        if not reserved:
            reservation.status = ReservationStatus.FAILED
            notif = Notification(
                event_id=event_id,
                message=f"Failed to reserve tickets for {event.name}. All preferred tiers sold out.",
                notification_type="reservation_failed",
            )
            notifications.append(notif)
            new_notifications.append(notif)

    return new_notifications


def check_ticket_availability(event_id: str) -> list[Notification]:
    """Check if tickets are now available for an event and trigger reservations."""
    new_notifications: list[Notification] = []

    if event_id not in events:
        return new_notifications

    event = events[event_id]
    now = datetime.utcnow()

    # Check if ticket release time has passed
    if now >= event.ticket_release_date.replace(tzinfo=None):
        if event.monitor_status != MonitorStatus.TICKETS_AVAILABLE:
            event.monitor_status = MonitorStatus.TICKETS_AVAILABLE
            notif = Notification(
                event_id=event_id,
                message=f"Tickets are now available for {event.name}!",
                notification_type="ticket_available",
            )
            notifications.append(notif)
            new_notifications.append(notif)

            # Process auto-reserve reservations
            config = monitor_configs.get(event_id)
            if config and config.auto_reserve_on_available:
                reservation_notifs = process_reservations_for_event(event_id)
                new_notifications.extend(reservation_notifs)

    return new_notifications
