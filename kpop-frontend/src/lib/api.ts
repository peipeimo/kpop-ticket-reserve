const API_URL = import.meta.env.VITE_API_URL || "http://localhost:8000";

export interface TicketTierInfo {
  tier: "VIP" | "Premium" | "Standard" | "General";
  price: number;
  currency: string;
  total_quantity: number;
  available_quantity: number;
}

export interface Event {
  id: string;
  name: string;
  artist: string;
  venue: string;
  city: string;
  country: string;
  event_date: string;
  ticket_release_date: string;
  image_url: string;
  ticket_url: string;
  description: string;
  tiers: TicketTierInfo[];
  monitor_status: "idle" | "monitoring" | "tickets_available" | "sold_out";
  created_at: string;
}

export interface Reservation {
  id: string;
  event_id: string;
  preferred_tiers: string[];
  assigned_tier: string | null;
  quantity: number;
  buyer_name: string;
  buyer_email: string;
  auto_reserve: boolean;
  status: "pending" | "queued" | "attempting" | "reserved" | "failed" | "expired";
  queue_position: number | null;
  created_at: string;
  reserved_at: string | null;
  confirmation_code: string | null;
}

export interface Notification {
  id: string;
  event_id: string;
  message: string;
  notification_type: string;
  created_at: string;
  read: boolean;
}

export interface Stats {
  total_events: number;
  upcoming_releases: number;
  active_monitors: number;
  total_reservations: number;
  successful_reservations: number;
  pending_reservations: number;
  unread_notifications: number;
}

export interface MonitorStatus {
  event_id: string;
  monitor_status: string;
  config: { event_id: string; check_interval_seconds: number; auto_reserve_on_available: boolean } | null;
  time_until_release_seconds: number;
  tickets_released: boolean;
}

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${API_URL}${path}`, {
    headers: { "Content-Type": "application/json" },
    ...options,
  });
  if (!res.ok) {
    const error = await res.json().catch(() => ({ detail: res.statusText }));
    throw new Error(error.detail || "Request failed");
  }
  return res.json();
}

export const api = {
  getEvents: () => request<Event[]>("/api/events"),
  getEvent: (id: string) => request<Event>(`/api/events/${id}`),
  getStats: () => request<Stats>("/api/stats"),

  startMonitor: (eventId: string) =>
    request("/api/monitor/start", {
      method: "POST",
      body: JSON.stringify({ event_id: eventId, check_interval_seconds: 5, auto_reserve_on_available: true }),
    }),
  stopMonitor: (eventId: string) =>
    request(`/api/monitor/stop/${eventId}`, { method: "POST" }),
  getMonitorStatus: (eventId: string) =>
    request<MonitorStatus>(`/api/monitor/status/${eventId}`),
  forceCheck: (eventId: string) =>
    request(`/api/monitor/check/${eventId}`, { method: "POST" }),

  createReservation: (data: {
    event_id: string;
    preferred_tiers: string[];
    quantity: number;
    buyer_name: string;
    buyer_email: string;
    auto_reserve: boolean;
  }) =>
    request<Reservation>("/api/reservations", {
      method: "POST",
      body: JSON.stringify(data),
    }),
  getReservations: (eventId?: string) =>
    request<Reservation[]>(`/api/reservations${eventId ? `?event_id=${eventId}` : ""}`),
  cancelReservation: (id: string) =>
    request(`/api/reservations/${id}`, { method: "DELETE" }),

  getNotifications: (unreadOnly?: boolean) =>
    request<Notification[]>(`/api/notifications${unreadOnly ? "?unread_only=true" : ""}`),
  markAllRead: () => request("/api/notifications/read", { method: "POST" }),
};
