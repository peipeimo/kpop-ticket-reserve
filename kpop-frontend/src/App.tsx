import { useState, useEffect, useCallback } from "react";
import { api, Event, Reservation, Notification, Stats } from "@/lib/api";
import { Dashboard } from "@/components/Dashboard";
import { EventList } from "@/components/EventList";
import { EventDetail } from "@/components/EventDetail";
import { ReservationList } from "@/components/ReservationList";
import { NotificationPanel } from "@/components/NotificationPanel";
import { Header } from "@/components/Header";

export type View = "dashboard" | "events" | "event-detail" | "reservations" | "notifications";

function App() {
  const [view, setView] = useState<View>("dashboard");
  const [events, setEvents] = useState<Event[]>([]);
  const [reservations, setReservations] = useState<Reservation[]>([]);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [stats, setStats] = useState<Stats | null>(null);
  const [selectedEventId, setSelectedEventId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchData = useCallback(async () => {
    try {
      const [eventsData, reservationsData, notificationsData, statsData] = await Promise.all([
        api.getEvents(),
        api.getReservations(),
        api.getNotifications(),
        api.getStats(),
      ]);
      setEvents(eventsData);
      setReservations(reservationsData);
      setNotifications(notificationsData);
      setStats(statsData);
    } catch (err) {
      console.error("Failed to fetch data:", err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, 3000);
    return () => clearInterval(interval);
  }, [fetchData]);

  const handleSelectEvent = (eventId: string) => {
    setSelectedEventId(eventId);
    setView("event-detail");
  };

  const selectedEvent = events.find((e) => e.id === selectedEventId) || null;

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-muted-foreground text-lg">Loading K-Pop Ticket Reserve...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <Header
        view={view}
        setView={setView}
        unreadCount={stats?.unread_notifications || 0}
      />
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {view === "dashboard" && stats && (
          <Dashboard
            stats={stats}
            events={events}
            reservations={reservations}
            onSelectEvent={handleSelectEvent}
            setView={setView}
          />
        )}
        {view === "events" && (
          <EventList events={events} onSelectEvent={handleSelectEvent} />
        )}
        {view === "event-detail" && selectedEvent && (
          <EventDetail
            event={selectedEvent}
            reservations={reservations.filter((r) => r.event_id === selectedEventId)}
            onBack={() => setView("events")}
            onRefresh={fetchData}
          />
        )}
        {view === "reservations" && (
          <ReservationList
            reservations={reservations}
            events={events}
            onRefresh={fetchData}
            onSelectEvent={handleSelectEvent}
          />
        )}
        {view === "notifications" && (
          <NotificationPanel
            notifications={notifications}
            events={events}
            onRefresh={fetchData}
            onSelectEvent={handleSelectEvent}
          />
        )}
      </main>
    </div>
  );
}

export default App;
