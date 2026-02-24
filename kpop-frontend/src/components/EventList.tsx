import { Event } from "@/lib/api";
import { Countdown } from "@/components/Countdown";
import { MapPin, Calendar, Radio, Search } from "lucide-react";
import { useState } from "react";

interface EventListProps {
  events: Event[];
  onSelectEvent: (id: string) => void;
}

export function EventList({ events, onSelectEvent }: EventListProps) {
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<"all" | "upcoming" | "live" | "past">("all");

  const now = new Date();
  const filtered = events
    .filter((e) => {
      const matchSearch =
        e.name.toLowerCase().includes(search.toLowerCase()) ||
        e.artist.toLowerCase().includes(search.toLowerCase()) ||
        e.venue.toLowerCase().includes(search.toLowerCase());
      if (!matchSearch) return false;

      const releaseDate = new Date(e.ticket_release_date);
      if (filter === "upcoming") return releaseDate > now;
      if (filter === "live") return e.monitor_status === "tickets_available";
      if (filter === "past") return new Date(e.event_date) < now;
      return true;
    });

  const filterBtns: { id: typeof filter; label: string }[] = [
    { id: "all", label: "All" },
    { id: "upcoming", label: "Upcoming" },
    { id: "live", label: "Live Now" },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground mb-1">K-Pop Events</h1>
        <p className="text-muted-foreground">Browse upcoming concerts and fan meetings</p>
      </div>

      {/* Search & Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <input
            type="text"
            placeholder="Search events, artists, venues..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-4 py-2.5 rounded-lg bg-card border border-border text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/50 text-sm"
          />
        </div>
        <div className="flex gap-1 bg-card border border-border rounded-lg p-1">
          {filterBtns.map((btn) => (
            <button
              key={btn.id}
              onClick={() => setFilter(btn.id)}
              className={`px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${
                filter === btn.id
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {btn.label}
            </button>
          ))}
        </div>
      </div>

      {/* Event Grid */}
      {filtered.length === 0 ? (
        <div className="rounded-xl bg-card border border-border p-12 text-center">
          <Calendar size={40} className="mx-auto text-muted-foreground mb-3" />
          <p className="text-muted-foreground">No events found</p>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((event) => {
            const isLive = event.monitor_status === "tickets_available";
            const isUpcoming = new Date(event.ticket_release_date) > now;
            const cheapestTier = event.tiers.length > 0
              ? event.tiers.reduce((min, t) => (t.price < min.price ? t : min))
              : null;

            return (
              <button
                key={event.id}
                onClick={() => onSelectEvent(event.id)}
                className="event-card rounded-xl bg-card border border-border overflow-hidden text-left group"
              >
                {/* Image */}
                <div className="h-40 bg-gradient-to-br from-purple-800/30 to-pink-800/30 relative overflow-hidden">
                  {event.image_url && (
                    <img
                      src={event.image_url}
                      alt={event.name}
                      className="w-full h-full object-cover opacity-70 group-hover:opacity-90 transition-opacity"
                      onError={(e) => { (e.target as HTMLImageElement).style.display = "none"; }}
                    />
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/30 to-transparent" />

                  {/* Status Badge */}
                  <div className="absolute top-3 right-3">
                    {isLive && (
                      <span className="flex items-center gap-1 px-2 py-1 rounded-full bg-green-500/20 border border-green-500/40 text-green-400 text-xs font-medium">
                        <Radio size={12} className="animate-pulse" /> Live
                      </span>
                    )}
                    {isUpcoming && !isLive && (
                      <span className="px-2 py-1 rounded-full bg-purple-500/20 border border-purple-500/40 text-purple-300 text-xs font-medium">
                        Upcoming
                      </span>
                    )}
                    {event.monitor_status === "monitoring" && (
                      <span className="flex items-center gap-1 px-2 py-1 rounded-full bg-blue-500/20 border border-blue-500/40 text-blue-400 text-xs font-medium monitoring-pulse">
                        <Radio size={12} /> Monitoring
                      </span>
                    )}
                  </div>

                  {/* Artist & Price */}
                  <div className="absolute bottom-3 left-3 right-3 flex items-end justify-between">
                    <div>
                      <p className="text-white font-bold">{event.artist}</p>
                      <p className="text-gray-300 text-xs flex items-center gap-1">
                        <MapPin size={10} /> {event.venue}
                      </p>
                    </div>
                    {cheapestTier && (
                      <span className="text-sm text-purple-300 font-medium">
                        from {cheapestTier.currency === "KRW" ? "₩" : "$"}
                        {cheapestTier.price.toLocaleString()}
                      </span>
                    )}
                  </div>
                </div>

                {/* Info */}
                <div className="p-4">
                  <h3 className="font-semibold text-foreground text-sm mb-2 line-clamp-2">
                    {event.name}
                  </h3>
                  <p className="text-xs text-muted-foreground mb-3 flex items-center gap-1">
                    <Calendar size={12} />
                    {new Date(event.event_date).toLocaleDateString("en-US", {
                      weekday: "short",
                      month: "short",
                      day: "numeric",
                      year: "numeric",
                    })}
                  </p>

                  {isUpcoming ? (
                    <div>
                      <p className="text-xs text-muted-foreground mb-1.5">Tickets drop in:</p>
                      <Countdown targetDate={event.ticket_release_date} size="sm" />
                    </div>
                  ) : (
                    <div className="flex items-center gap-2">
                      {event.tiers.map((tier) => (
                        <span
                          key={tier.tier}
                          className={`text-xs px-2 py-0.5 rounded-full ${
                            tier.available_quantity > 0
                              ? "bg-green-500/20 text-green-400"
                              : "bg-red-500/20 text-red-400"
                          }`}
                        >
                          {tier.tier}: {tier.available_quantity > 0 ? tier.available_quantity : "Sold Out"}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
