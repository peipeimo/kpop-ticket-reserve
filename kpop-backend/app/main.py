import os
from pathlib import Path

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse
from contextlib import asynccontextmanager
from datetime import datetime
from apscheduler.schedulers.background import BackgroundScheduler

from app.models import (
    EventCreate, Event, Reservation, ReservationRequest,
    ReservationStatus, MonitorStatus, MonitorConfig, Notification,
    TicketTierInfo, TicketTier
)
from app.store import (
    events, reservations, notifications, monitor_configs,
    seed_sample_events, check_ticket_availability, process_reservations_for_event,
)

scheduler = BackgroundScheduler()


def monitor_tick() -> None:
    """Background job that checks all monitored events for ticket availability."""
    for event_id, config in list(monitor_configs.items()):
        if event_id in events:
            check_ticket_availability(event_id)


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup
    seed_sample_events()
    scheduler.add_job(monitor_tick, "interval", seconds=5, id="monitor_tick")
    scheduler.start()
    yield
    # Shutdown
    scheduler.shutdown()


app = FastAPI(title="K-Pop Ticket Reserve", lifespan=lifespan)

# Disable CORS. Do not remove this for full-stack development.
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Allows all origins
    allow_credentials=True,
    allow_methods=["*"],  # Allows all methods
    allow_headers=["*"],  # Allows all headers
)


@app.get("/healthz")
async def healthz():
    return {"status": "ok"}


# ─── Events ────────────────────────────────────────────────────────

@app.get("/api/events", response_model=list[Event])
async def list_events():
    """List all events sorted by ticket release date."""
    return sorted(events.values(), key=lambda e: e.ticket_release_date)


@app.get("/api/events/{event_id}", response_model=Event)
async def get_event(event_id: str):
    if event_id not in events:
        raise HTTPException(status_code=404, detail="Event not found")
    return events[event_id]


@app.post("/api/events", response_model=Event)
async def create_event(data: EventCreate):
    event = Event(**data.model_dump())
    events[event.id] = event
    return event


@app.put("/api/events/{event_id}", response_model=Event)
async def update_event(event_id: str, data: EventCreate):
    if event_id not in events:
        raise HTTPException(status_code=404, detail="Event not found")
    existing = events[event_id]
    updated = existing.model_copy(update=data.model_dump())
    events[event_id] = updated
    return updated


@app.delete("/api/events/{event_id}")
async def delete_event(event_id: str):
    if event_id not in events:
        raise HTTPException(status_code=404, detail="Event not found")
    del events[event_id]
    # Clean up related data
    monitor_configs.pop(event_id, None)
    to_remove = [r_id for r_id, r in reservations.items() if r.event_id == event_id]
    for r_id in to_remove:
        del reservations[r_id]
    return {"status": "deleted"}


@app.post("/api/events/{event_id}/tiers", response_model=Event)
async def add_ticket_tier(event_id: str, tier_info: TicketTierInfo):
    if event_id not in events:
        raise HTTPException(status_code=404, detail="Event not found")
    event = events[event_id]
    # Replace existing tier of same type or add new
    event.tiers = [t for t in event.tiers if t.tier != tier_info.tier]
    event.tiers.append(tier_info)
    return event


# ─── Monitoring ────────────────────────────────────────────────────

@app.post("/api/monitor/start", response_model=MonitorConfig)
async def start_monitoring(config: MonitorConfig):
    """Start monitoring an event for ticket availability."""
    if config.event_id not in events:
        raise HTTPException(status_code=404, detail="Event not found")
    event = events[config.event_id]
    event.monitor_status = MonitorStatus.MONITORING
    monitor_configs[config.event_id] = config
    return config


@app.post("/api/monitor/stop/{event_id}")
async def stop_monitoring(event_id: str):
    """Stop monitoring an event."""
    if event_id not in events:
        raise HTTPException(status_code=404, detail="Event not found")
    events[event_id].monitor_status = MonitorStatus.IDLE
    monitor_configs.pop(event_id, None)
    return {"status": "stopped"}


@app.get("/api/monitor/status/{event_id}")
async def monitor_status(event_id: str):
    """Get monitoring status for an event."""
    if event_id not in events:
        raise HTTPException(status_code=404, detail="Event not found")
    event = events[event_id]
    config = monitor_configs.get(event_id)
    now = datetime.utcnow()
    time_until_release = (event.ticket_release_date.replace(tzinfo=None) - now).total_seconds()
    return {
        "event_id": event_id,
        "monitor_status": event.monitor_status,
        "config": config,
        "time_until_release_seconds": max(0, time_until_release),
        "tickets_released": time_until_release <= 0,
    }


@app.post("/api/monitor/check/{event_id}")
async def force_check(event_id: str):
    """Force an immediate ticket availability check."""
    if event_id not in events:
        raise HTTPException(status_code=404, detail="Event not found")
    new_notifications = check_ticket_availability(event_id)
    return {
        "checked": True,
        "notifications": new_notifications,
        "monitor_status": events[event_id].monitor_status,
    }


# ─── Reservations ─────────────────────────────────────────────────

@app.post("/api/reservations", response_model=Reservation)
async def create_reservation(request: ReservationRequest):
    """Create a ticket reservation request."""
    if request.event_id not in events:
        raise HTTPException(status_code=404, detail="Event not found")

    event = events[request.event_id]

    # Calculate queue position
    existing_count = sum(
        1 for r in reservations.values()
        if r.event_id == request.event_id and r.status in (
            ReservationStatus.PENDING, ReservationStatus.QUEUED
        )
    )

    reservation = Reservation(
        event_id=request.event_id,
        preferred_tiers=request.preferred_tiers,
        quantity=request.quantity,
        buyer_name=request.buyer_name,
        buyer_email=request.buyer_email,
        auto_reserve=request.auto_reserve,
        status=ReservationStatus.QUEUED,
        queue_position=existing_count + 1,
    )
    reservations[reservation.id] = reservation

    # If tickets are already available, try to reserve immediately
    if event.monitor_status == MonitorStatus.TICKETS_AVAILABLE:
        process_reservations_for_event(request.event_id)

    # Auto-start monitoring if not already monitoring
    if event.monitor_status == MonitorStatus.IDLE and request.auto_reserve:
        config = MonitorConfig(event_id=request.event_id, auto_reserve_on_available=True)
        monitor_configs[request.event_id] = config
        event.monitor_status = MonitorStatus.MONITORING

    # Return updated reservation (may have been processed already)
    return reservations[reservation.id]


@app.get("/api/reservations", response_model=list[Reservation])
async def list_reservations(event_id: str | None = None):
    """List all reservations, optionally filtered by event."""
    result = list(reservations.values())
    if event_id:
        result = [r for r in result if r.event_id == event_id]
    return sorted(result, key=lambda r: r.created_at)


@app.get("/api/reservations/{reservation_id}", response_model=Reservation)
async def get_reservation(reservation_id: str):
    if reservation_id not in reservations:
        raise HTTPException(status_code=404, detail="Reservation not found")
    return reservations[reservation_id]


@app.delete("/api/reservations/{reservation_id}")
async def cancel_reservation(reservation_id: str):
    if reservation_id not in reservations:
        raise HTTPException(status_code=404, detail="Reservation not found")
    reservation = reservations[reservation_id]
    if reservation.status == ReservationStatus.RESERVED:
        # Restore ticket availability
        event = events.get(reservation.event_id)
        if event and reservation.assigned_tier:
            for tier_info in event.tiers:
                if tier_info.tier == reservation.assigned_tier:
                    tier_info.available_quantity += reservation.quantity
                    break
    del reservations[reservation_id]
    return {"status": "cancelled"}


# ─── Notifications ─────────────────────────────────────────────────

@app.get("/api/notifications", response_model=list[Notification])
async def list_notifications(unread_only: bool = False, limit: int = 50):
    """Get recent notifications."""
    result = notifications
    if unread_only:
        result = [n for n in result if not n.read]
    return sorted(result, key=lambda n: n.created_at, reverse=True)[:limit]


@app.post("/api/notifications/read")
async def mark_all_read():
    """Mark all notifications as read."""
    for n in notifications:
        n.read = True
    return {"status": "ok"}


@app.post("/api/notifications/{notification_id}/read")
async def mark_read(notification_id: str):
    """Mark a specific notification as read."""
    for n in notifications:
        if n.id == notification_id:
            n.read = True
            return {"status": "ok"}
    raise HTTPException(status_code=404, detail="Notification not found")


# ─── Dashboard Stats ──────────────────────────────────────────────

@app.get("/api/stats")
async def get_stats():
    """Get dashboard statistics."""
    now = datetime.utcnow()
    total_events = len(events)
    upcoming_releases = sum(
        1 for e in events.values()
        if e.ticket_release_date.replace(tzinfo=None) > now
    )
    active_monitors = sum(
        1 for e in events.values()
        if e.monitor_status == MonitorStatus.MONITORING
    )
    total_reservations = len(reservations)
    successful_reservations = sum(
        1 for r in reservations.values()
        if r.status == ReservationStatus.RESERVED
    )
    pending_reservations = sum(
        1 for r in reservations.values()
        if r.status in (ReservationStatus.PENDING, ReservationStatus.QUEUED)
    )
    unread_notifications = sum(1 for n in notifications if not n.read)

    return {
        "total_events": total_events,
        "upcoming_releases": upcoming_releases,
        "active_monitors": active_monitors,
        "total_reservations": total_reservations,
        "successful_reservations": successful_reservations,
        "pending_reservations": pending_reservations,
        "unread_notifications": unread_notifications,
    }


# ─── Static File Serving (Production) ─────────────────────────────
# In production (Docker/Cloud Run), the built frontend is placed in ./static
# Mount it so a single container serves both API and frontend.

STATIC_DIR = Path(__file__).resolve().parent.parent / "static"
if STATIC_DIR.is_dir():
    app.mount("/assets", StaticFiles(directory=str(STATIC_DIR / "assets")), name="static-assets")

    @app.get("/{full_path:path}")
    async def serve_spa(full_path: str):
        """Serve the React SPA for any non-API route."""
        file_path = STATIC_DIR / full_path
        if file_path.is_file():
            return FileResponse(str(file_path))
        return FileResponse(str(STATIC_DIR / "index.html"))
