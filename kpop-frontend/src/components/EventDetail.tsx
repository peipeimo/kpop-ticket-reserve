import { useState } from "react";
import { api, Event, Reservation } from "@/lib/api";
import { Countdown } from "@/components/Countdown";
import {
  ArrowLeft,
  MapPin,
  Calendar,
  ExternalLink,
  Radio,
  Zap,
  Users,
  Ticket,
} from "lucide-react";

interface EventDetailProps {
  event: Event;
  reservations: Reservation[];
  onBack: () => void;
  onRefresh: () => void;
}

const TIER_COLORS: Record<string, string> = {
  VIP: "from-yellow-500 to-amber-600",
  Premium: "from-purple-500 to-violet-600",
  Standard: "from-blue-500 to-cyan-600",
  General: "from-green-500 to-emerald-600",
};

export function EventDetail({ event, reservations, onBack, onRefresh }: EventDetailProps) {
  const [showReserveForm, setShowReserveForm] = useState(false);
  const [monitoring, setMonitoring] = useState(event.monitor_status === "monitoring");
  const [formData, setFormData] = useState({
    buyer_name: "",
    buyer_email: "",
    quantity: 1,
    preferred_tiers: ["VIP", "Premium", "Standard", "General"],
  });
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState<{ text: string; type: "success" | "error" } | null>(null);

  const isUpcoming = new Date(event.ticket_release_date) > new Date();
  const isLive = event.monitor_status === "tickets_available";

  const handleStartMonitor = async () => {
    try {
      await api.startMonitor(event.id);
      setMonitoring(true);
      onRefresh();
    } catch {
      setMessage({ text: "Failed to start monitoring", type: "error" });
    }
  };

  const handleStopMonitor = async () => {
    try {
      await api.stopMonitor(event.id);
      setMonitoring(false);
      onRefresh();
    } catch {
      setMessage({ text: "Failed to stop monitoring", type: "error" });
    }
  };

  const handleReserve = async () => {
    if (!formData.buyer_name || !formData.buyer_email) {
      setMessage({ text: "Please fill in all fields", type: "error" });
      return;
    }
    setSubmitting(true);
    setMessage(null);
    try {
      const res = await api.createReservation({
        event_id: event.id,
        preferred_tiers: formData.preferred_tiers,
        quantity: formData.quantity,
        buyer_name: formData.buyer_name,
        buyer_email: formData.buyer_email,
        auto_reserve: true,
      });
      if (res.status === "reserved") {
        setMessage({ text: `Reserved! Confirmation: ${res.confirmation_code}`, type: "success" });
      } else {
        setMessage({ text: `Queued at position #${res.queue_position}. You'll be notified when tickets drop.`, type: "success" });
      }
      setShowReserveForm(false);
      onRefresh();
    } catch {
      setMessage({ text: "Failed to create reservation", type: "error" });
    } finally {
      setSubmitting(false);
    }
  };

  const toggleTier = (tier: string) => {
    setFormData((prev) => ({
      ...prev,
      preferred_tiers: prev.preferred_tiers.includes(tier)
        ? prev.preferred_tiers.filter((t) => t !== tier)
        : [...prev.preferred_tiers, tier],
    }));
  };

  return (
    <div className="space-y-6">
      {/* Back button */}
      <button
        onClick={onBack}
        className="flex items-center gap-2 text-muted-foreground hover:text-foreground transition-colors text-sm"
      >
        <ArrowLeft size={16} /> Back to Events
      </button>

      {/* Hero */}
      <div className="relative rounded-2xl overflow-hidden">
        <div className="h-64 sm:h-80 bg-gradient-to-br from-purple-800/40 to-pink-800/40 relative">
          {event.image_url && (
            <img
              src={event.image_url}
              alt={event.name}
              className="w-full h-full object-cover opacity-50"
              onError={(e) => { (e.target as HTMLImageElement).style.display = "none"; }}
            />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-background via-background/60 to-transparent" />
          <div className="absolute bottom-6 left-6 right-6">
            <div className="flex items-center gap-2 mb-2">
              {isLive && (
                <span className="flex items-center gap-1 px-2 py-1 rounded-full bg-green-500/20 border border-green-500/40 text-green-400 text-xs font-medium">
                  <Radio size={12} className="animate-pulse" /> Tickets Available
                </span>
              )}
              {monitoring && !isLive && (
                <span className="flex items-center gap-1 px-2 py-1 rounded-full bg-blue-500/20 border border-blue-500/40 text-blue-400 text-xs font-medium monitoring-pulse">
                  <Radio size={12} /> Monitoring
                </span>
              )}
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold text-white mb-2">{event.name}</h1>
            <div className="flex flex-wrap items-center gap-4 text-sm text-gray-300">
              <span className="flex items-center gap-1">
                <MapPin size={14} /> {event.venue}, {event.city}
              </span>
              <span className="flex items-center gap-1">
                <Calendar size={14} />
                {new Date(event.event_date).toLocaleDateString("en-US", {
                  weekday: "long",
                  month: "long",
                  day: "numeric",
                  year: "numeric",
                })}
              </span>
            </div>
          </div>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Left Column - Event Info */}
        <div className="lg:col-span-2 space-y-6">
          {/* Description */}
          {event.description && (
            <div className="rounded-xl bg-card border border-border p-6">
              <h2 className="font-semibold text-foreground mb-2">About</h2>
              <p className="text-muted-foreground text-sm leading-relaxed">{event.description}</p>
            </div>
          )}

          {/* Ticket Tiers */}
          <div className="rounded-xl bg-card border border-border p-6">
            <h2 className="font-semibold text-foreground mb-4">Ticket Tiers</h2>
            <div className="grid gap-3 sm:grid-cols-2">
              {event.tiers.map((tier) => {
                const pct = tier.total_quantity > 0
                  ? (tier.available_quantity / tier.total_quantity) * 100
                  : 0;
                return (
                  <div
                    key={tier.tier}
                    className="rounded-lg border border-border p-4 relative overflow-hidden"
                  >
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-2">
                        <div className={`w-3 h-3 rounded-full bg-gradient-to-r ${TIER_COLORS[tier.tier] || "from-gray-500 to-gray-600"}`} />
                        <span className="font-medium text-foreground text-sm">{tier.tier}</span>
                      </div>
                      <span className="text-sm font-bold text-foreground">
                        {tier.currency === "KRW" ? "₩" : "$"}{tier.price.toLocaleString()}
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-xs text-muted-foreground mb-2">
                      <span className="flex items-center gap-1">
                        <Users size={10} /> {tier.available_quantity.toLocaleString()} / {tier.total_quantity.toLocaleString()}
                      </span>
                      <span>{Math.round(pct)}% available</span>
                    </div>
                    <div className="h-1.5 bg-muted rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full bg-gradient-to-r ${TIER_COLORS[tier.tier] || "from-gray-500 to-gray-600"} transition-all`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Reservations for this event */}
          {reservations.length > 0 && (
            <div className="rounded-xl bg-card border border-border p-6">
              <h2 className="font-semibold text-foreground mb-4">Your Reservations</h2>
              <div className="space-y-3">
                {reservations.map((res) => (
                  <div
                    key={res.id}
                    className="flex items-center justify-between p-3 rounded-lg bg-muted/30 border border-border"
                  >
                    <div className="flex items-center gap-3">
                      <Ticket size={16} className="text-primary" />
                      <div>
                        <p className="text-sm font-medium text-foreground">
                          {res.quantity}x {res.assigned_tier || res.preferred_tiers.join(", ")}
                        </p>
                        <p className="text-xs text-muted-foreground">{res.buyer_name}</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <StatusBadge status={res.status} />
                      {res.confirmation_code && (
                        <p className="text-xs text-green-400 mt-1 font-mono">{res.confirmation_code}</p>
                      )}
                      {res.queue_position && res.status === "queued" && (
                        <p className="text-xs text-muted-foreground mt-1">Queue #{res.queue_position}</p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Right Column - Actions */}
        <div className="space-y-4">
          {/* Countdown */}
          {isUpcoming && (
            <div className="rounded-xl bg-card border border-border p-6 text-center">
              <p className="text-sm text-muted-foreground mb-3">Tickets drop in:</p>
              <Countdown targetDate={event.ticket_release_date} size="md" />
            </div>
          )}

          {/* Monitor Control */}
          <div className="rounded-xl bg-card border border-border p-6">
            <h3 className="font-semibold text-foreground mb-3 flex items-center gap-2">
              <Radio size={16} className="text-primary" /> Auto-Monitor
            </h3>
            <p className="text-xs text-muted-foreground mb-4">
              Automatically watch for ticket availability and reserve as soon as tickets drop.
            </p>
            {monitoring ? (
              <button
                onClick={handleStopMonitor}
                className="w-full py-2.5 rounded-lg bg-red-500/20 border border-red-500/40 text-red-400 text-sm font-medium hover:bg-red-500/30 transition-colors"
              >
                Stop Monitoring
              </button>
            ) : (
              <button
                onClick={handleStartMonitor}
                className="w-full py-2.5 rounded-lg bg-gradient-to-r from-purple-600 to-pink-600 text-white text-sm font-medium hover:from-purple-500 hover:to-pink-500 transition-all"
              >
                Start Monitoring
              </button>
            )}
          </div>

          {/* Reserve Button */}
          <div className="rounded-xl bg-card border border-border p-6">
            <h3 className="font-semibold text-foreground mb-3 flex items-center gap-2">
              <Zap size={16} className="text-yellow-400" /> Quick Reserve
            </h3>
            {!showReserveForm ? (
              <button
                onClick={() => setShowReserveForm(true)}
                className="w-full py-3 rounded-lg bg-gradient-to-r from-purple-600 to-pink-600 text-white font-semibold hover:from-purple-500 hover:to-pink-500 transition-all glow-purple"
              >
                Reserve Tickets
              </button>
            ) : (
              <div className="space-y-3">
                <input
                  type="text"
                  placeholder="Your Name"
                  value={formData.buyer_name}
                  onChange={(e) => setFormData((p) => ({ ...p, buyer_name: e.target.value }))}
                  className="w-full px-3 py-2 rounded-lg bg-muted border border-border text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/50 text-sm"
                />
                <input
                  type="email"
                  placeholder="Email Address"
                  value={formData.buyer_email}
                  onChange={(e) => setFormData((p) => ({ ...p, buyer_email: e.target.value }))}
                  className="w-full px-3 py-2 rounded-lg bg-muted border border-border text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/50 text-sm"
                />
                <div>
                  <label className="text-xs text-muted-foreground mb-1 block">
                    Quantity (max 4)
                  </label>
                  <select
                    value={formData.quantity}
                    onChange={(e) => setFormData((p) => ({ ...p, quantity: Number(e.target.value) }))}
                    className="w-full px-3 py-2 rounded-lg bg-muted border border-border text-foreground focus:outline-none focus:ring-2 focus:ring-primary/50 text-sm"
                  >
                    {[1, 2, 3, 4].map((n) => (
                      <option key={n} value={n}>{n} ticket{n > 1 ? "s" : ""}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-xs text-muted-foreground mb-2 block">
                    Preferred Tiers (in order of priority)
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {["VIP", "Premium", "Standard", "General"].map((tier) => (
                      <button
                        key={tier}
                        onClick={() => toggleTier(tier)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-all ${
                          formData.preferred_tiers.includes(tier)
                            ? "bg-primary/20 border-primary/40 text-primary"
                            : "bg-muted border-border text-muted-foreground"
                        }`}
                      >
                        {tier}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="flex gap-2 pt-2">
                  <button
                    onClick={() => setShowReserveForm(false)}
                    className="flex-1 py-2 rounded-lg border border-border text-muted-foreground text-sm hover:bg-muted transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleReserve}
                    disabled={submitting}
                    className="flex-1 py-2 rounded-lg bg-gradient-to-r from-purple-600 to-pink-600 text-white text-sm font-medium hover:from-purple-500 hover:to-pink-500 transition-all disabled:opacity-50"
                  >
                    {submitting ? "Reserving..." : "Confirm"}
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* External Link */}
          {event.ticket_url && (
            <a
              href={event.ticket_url}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-center gap-2 w-full py-2.5 rounded-lg border border-border text-muted-foreground hover:text-foreground hover:bg-muted transition-colors text-sm"
            >
              <ExternalLink size={14} /> View on Ticket Site
            </a>
          )}

          {/* Message */}
          {message && (
            <div
              className={`p-3 rounded-lg text-sm ${
                message.type === "success"
                  ? "bg-green-500/20 border border-green-500/30 text-green-400"
                  : "bg-red-500/20 border border-red-500/30 text-red-400"
              }`}
            >
              {message.text}
            </div>
          )}
        </div>
      </div>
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
      className={`px-2.5 py-1 rounded-full text-xs font-medium border ${
        styles[status] || styles.pending
      }`}
    >
      {status.charAt(0).toUpperCase() + status.slice(1)}
    </span>
  );
}
