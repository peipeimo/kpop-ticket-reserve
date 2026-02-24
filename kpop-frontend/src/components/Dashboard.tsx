import { Stats, Event, Reservation } from "@/lib/api";
import { View } from "@/App";
import { Countdown } from "@/components/Countdown";
import {
  Calendar,
  Ticket,
  Radio,
  CheckCircle,
  Clock,
  ArrowRight,
  Zap,
} from "lucide-react";

interface DashboardProps {
  stats: Stats;
  events: Event[];
  reservations: Reservation[];
  onSelectEvent: (id: string) => void;
  setView: (view: View) => void;
}

export function Dashboard({ stats, events, reservations, onSelectEvent, setView }: DashboardProps) {
  const upcomingEvents = events
    .filter((e) => new Date(e.ticket_release_date) > new Date())
    .sort((a, b) => new Date(a.ticket_release_date).getTime() - new Date(b.ticket_release_date).getTime())
    .slice(0, 3);

  const recentReservations = reservations
    .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
    .slice(0, 5);

  const statCards = [
    { label: "Total Events", value: stats.total_events, icon: <Calendar size={20} />, color: "from-purple-500 to-purple-700" },
    { label: "Upcoming Releases", value: stats.upcoming_releases, icon: <Clock size={20} />, color: "from-blue-500 to-blue-700" },
    { label: "Active Monitors", value: stats.active_monitors, icon: <Radio size={20} />, color: "from-green-500 to-green-700" },
    { label: "Reserved", value: stats.successful_reservations, icon: <CheckCircle size={20} />, color: "from-pink-500 to-pink-700" },
  ];

  return (
    <div className="space-y-8">
      {/* Hero Section */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-purple-900/40 via-black to-pink-900/40 border border-purple-500/20 p-8">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_50%,rgba(168,85,247,0.1),transparent_70%)]" />
        <div className="relative">
          <div className="flex items-center gap-2 mb-2">
            <Zap size={20} className="text-yellow-400" />
            <span className="text-yellow-400 text-sm font-semibold uppercase tracking-wider">
              Lightning-Fast Reservations
            </span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-bold text-white mb-3">
            Never Miss a <span className="gradient-text">K-Pop Concert</span>
          </h1>
          <p className="text-muted-foreground max-w-2xl">
            Monitor ticket releases, get instant alerts, and auto-reserve your seats the moment tickets go live. Set it and forget it.
          </p>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {statCards.map((card) => (
          <div
            key={card.label}
            className="rounded-xl bg-card border border-border p-4 hover:border-purple-500/30 transition-colors"
          >
            <div className={`w-10 h-10 rounded-lg bg-gradient-to-br ${card.color} flex items-center justify-center text-white mb-3`}>
              {card.icon}
            </div>
            <p className="text-2xl font-bold text-foreground">{card.value}</p>
            <p className="text-sm text-muted-foreground">{card.label}</p>
          </div>
        ))}
      </div>

      {/* Upcoming Releases */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-bold text-foreground">Next Ticket Drops</h2>
          <button
            onClick={() => setView("events")}
            className="text-sm text-primary hover:text-primary/80 flex items-center gap-1"
          >
            View all <ArrowRight size={14} />
          </button>
        </div>
        {upcomingEvents.length === 0 ? (
          <div className="rounded-xl bg-card border border-border p-8 text-center">
            <p className="text-muted-foreground">No upcoming ticket releases</p>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {upcomingEvents.map((event) => (
              <button
                key={event.id}
                onClick={() => onSelectEvent(event.id)}
                className="event-card rounded-xl bg-card border border-border overflow-hidden text-left"
              >
                <div className="h-32 bg-gradient-to-br from-purple-800/30 to-pink-800/30 relative overflow-hidden">
                  {event.image_url && (
                    <img
                      src={event.image_url}
                      alt={event.name}
                      className="w-full h-full object-cover opacity-60"
                      onError={(e) => { (e.target as HTMLImageElement).style.display = "none"; }}
                    />
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 to-transparent" />
                  <div className="absolute bottom-3 left-3">
                    <p className="text-white font-bold text-sm">{event.artist}</p>
                  </div>
                </div>
                <div className="p-4">
                  <h3 className="font-semibold text-foreground text-sm mb-2 line-clamp-1">
                    {event.name}
                  </h3>
                  <p className="text-xs text-muted-foreground mb-3">
                    {event.venue}, {event.city}
                  </p>
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-muted-foreground">Tickets drop in:</span>
                  </div>
                  <div className="mt-2">
                    <Countdown targetDate={event.ticket_release_date} size="sm" />
                  </div>
                </div>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Recent Reservations */}
      {recentReservations.length > 0 && (
        <div>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-bold text-foreground">Recent Reservations</h2>
            <button
              onClick={() => setView("reservations")}
              className="text-sm text-primary hover:text-primary/80 flex items-center gap-1"
            >
              View all <ArrowRight size={14} />
            </button>
          </div>
          <div className="rounded-xl bg-card border border-border overflow-hidden">
            <div className="divide-y divide-border">
              {recentReservations.map((res) => {
                const event = events.find((e) => e.id === res.event_id);
                return (
                  <div
                    key={res.id}
                    className="flex items-center justify-between p-4 hover:bg-muted/30 transition-colors cursor-pointer"
                    onClick={() => onSelectEvent(res.event_id)}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <Ticket size={16} className="text-primary shrink-0" />
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-foreground truncate">
                          {event?.name || "Unknown Event"}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {res.quantity}x {res.assigned_tier || res.preferred_tiers[0]} &middot; {res.buyer_name}
                        </p>
                      </div>
                    </div>
                    <StatusBadge status={res.status} />
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  const styles: Record<string, string> = {
    reserved: "bg-green-500/20 text-green-400 border-green-500/30",
    queued: "bg-blue-500/20 text-blue-400 border-blue-500/30",
    pending: "bg-yellow-500/20 text-yellow-400 border-yellow-500/30",
    attempting: "bg-purple-500/20 text-purple-400 border-purple-500/30",
    failed: "bg-red-500/20 text-red-400 border-red-500/30",
    expired: "bg-gray-500/20 text-gray-400 border-gray-500/30",
  };

  return (
    <span
      className={`shrink-0 px-2.5 py-1 rounded-full text-xs font-medium border ${
        styles[status] || styles.pending
      }`}
    >
      {status.charAt(0).toUpperCase() + status.slice(1)}
    </span>
  );
}
