import { api, Reservation, Event } from "@/lib/api";
import { Ticket, X, Calendar, MapPin } from "lucide-react";

interface ReservationListProps {
  reservations: Reservation[];
  events: Event[];
  onRefresh: () => void;
  onSelectEvent: (id: string) => void;
}

export function ReservationList({ reservations, events, onRefresh, onSelectEvent }: ReservationListProps) {
  const handleCancel = async (id: string) => {
    try {
      await api.cancelReservation(id);
      onRefresh();
    } catch (err) {
      console.error("Failed to cancel:", err);
    }
  };

  const statusStyles: Record<string, string> = {
    reserved: "bg-green-500/20 text-green-400 border-green-500/30",
    queued: "bg-blue-500/20 text-blue-400 border-blue-500/30",
    pending: "bg-yellow-500/20 text-yellow-400 border-yellow-500/30",
    attempting: "bg-purple-500/20 text-purple-400 border-purple-500/30",
    failed: "bg-red-500/20 text-red-400 border-red-500/30",
    expired: "bg-gray-500/20 text-gray-400 border-gray-500/30",
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground mb-1">My Reservations</h1>
        <p className="text-muted-foreground">Track all your ticket reservation requests</p>
      </div>

      {reservations.length === 0 ? (
        <div className="rounded-xl bg-card border border-border p-12 text-center">
          <Ticket size={40} className="mx-auto text-muted-foreground mb-3" />
          <p className="text-muted-foreground mb-2">No reservations yet</p>
          <p className="text-xs text-muted-foreground">
            Go to an event and click "Reserve Tickets" to get started.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {reservations.map((res) => {
            const event = events.find((e) => e.id === res.event_id);
            return (
              <div
                key={res.id}
                className="rounded-xl bg-card border border-border p-5 hover:border-purple-500/30 transition-colors"
              >
                <div className="flex items-start justify-between gap-4">
                  <div
                    className="flex-1 min-w-0 cursor-pointer"
                    onClick={() => onSelectEvent(res.event_id)}
                  >
                    <div className="flex items-center gap-2 mb-2">
                      <span
                        className={`px-2.5 py-1 rounded-full text-xs font-medium border ${
                          statusStyles[res.status] || statusStyles.pending
                        }`}
                      >
                        {res.status.charAt(0).toUpperCase() + res.status.slice(1)}
                      </span>
                      {res.confirmation_code && (
                        <span className="text-xs font-mono text-green-400 bg-green-500/10 px-2 py-1 rounded">
                          {res.confirmation_code}
                        </span>
                      )}
                    </div>

                    <h3 className="font-semibold text-foreground mb-1">
                      {event?.name || "Unknown Event"}
                    </h3>

                    {event && (
                      <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground mb-2">
                        <span className="flex items-center gap-1">
                          <MapPin size={10} /> {event.venue}, {event.city}
                        </span>
                        <span className="flex items-center gap-1">
                          <Calendar size={10} />
                          {new Date(event.event_date).toLocaleDateString("en-US", {
                            month: "short",
                            day: "numeric",
                          })}
                        </span>
                      </div>
                    )}

                    <div className="flex flex-wrap items-center gap-4 text-sm">
                      <span className="text-muted-foreground">
                        <span className="text-foreground font-medium">{res.quantity}</span> ticket{res.quantity > 1 ? "s" : ""}
                      </span>
                      <span className="text-muted-foreground">
                        Tier: <span className="text-foreground font-medium">
                          {res.assigned_tier || res.preferred_tiers.join(" > ")}
                        </span>
                      </span>
                      <span className="text-muted-foreground">
                        Buyer: <span className="text-foreground font-medium">{res.buyer_name}</span>
                      </span>
                      {res.queue_position && res.status === "queued" && (
                        <span className="text-blue-400 text-xs">
                          Queue position: #{res.queue_position}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Cancel button */}
                  {(res.status === "queued" || res.status === "pending") && (
                    <button
                      onClick={() => handleCancel(res.id)}
                      className="shrink-0 p-2 rounded-lg text-muted-foreground hover:text-red-400 hover:bg-red-500/10 transition-colors"
                      title="Cancel reservation"
                    >
                      <X size={16} />
                    </button>
                  )}
                </div>

                <div className="mt-3 pt-3 border-t border-border flex items-center justify-between text-xs text-muted-foreground">
                  <span>
                    Created: {new Date(res.created_at).toLocaleString()}
                  </span>
                  {res.reserved_at && (
                    <span className="text-green-400">
                      Reserved: {new Date(res.reserved_at).toLocaleString()}
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
