import { api, Notification, Event } from "@/lib/api";
import { Bell, CheckCircle, XCircle, Radio, Ticket } from "lucide-react";

interface NotificationPanelProps {
  notifications: Notification[];
  events: Event[];
  onRefresh: () => void;
  onSelectEvent: (id: string) => void;
}

const ICON_MAP: Record<string, React.ReactNode> = {
  ticket_available: <Radio size={16} className="text-green-400" />,
  reservation_success: <CheckCircle size={16} className="text-green-400" />,
  reservation_failed: <XCircle size={16} className="text-red-400" />,
  countdown: <Ticket size={16} className="text-purple-400" />,
};

const BG_MAP: Record<string, string> = {
  ticket_available: "bg-green-500/10 border-green-500/20",
  reservation_success: "bg-green-500/10 border-green-500/20",
  reservation_failed: "bg-red-500/10 border-red-500/20",
  countdown: "bg-purple-500/10 border-purple-500/20",
};

export function NotificationPanel({ notifications, events, onRefresh, onSelectEvent }: NotificationPanelProps) {
  const handleMarkAllRead = async () => {
    try {
      await api.markAllRead();
      onRefresh();
    } catch (err) {
      console.error("Failed to mark read:", err);
    }
  };

  const unreadCount = notifications.filter((n) => !n.read).length;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground mb-1">Notifications</h1>
          <p className="text-muted-foreground">
            {unreadCount > 0
              ? `${unreadCount} unread notification${unreadCount > 1 ? "s" : ""}`
              : "All caught up!"}
          </p>
        </div>
        {unreadCount > 0 && (
          <button
            onClick={handleMarkAllRead}
            className="px-4 py-2 rounded-lg border border-border text-sm text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
          >
            Mark all read
          </button>
        )}
      </div>

      {notifications.length === 0 ? (
        <div className="rounded-xl bg-card border border-border p-12 text-center">
          <Bell size={40} className="mx-auto text-muted-foreground mb-3" />
          <p className="text-muted-foreground mb-2">No notifications yet</p>
          <p className="text-xs text-muted-foreground">
            Start monitoring events to receive alerts when tickets become available.
          </p>
        </div>
      ) : (
        <div className="space-y-2">
          {notifications.map((notif) => {
            const event = events.find((e) => e.id === notif.event_id);
            return (
              <div
                key={notif.id}
                onClick={() => onSelectEvent(notif.event_id)}
                className={`rounded-lg border p-4 cursor-pointer transition-colors hover:bg-muted/30 ${
                  notif.read
                    ? "bg-card border-border opacity-60"
                    : BG_MAP[notif.notification_type] || "bg-card border-border"
                }`}
              >
                <div className="flex items-start gap-3">
                  <div className="shrink-0 mt-0.5">
                    {ICON_MAP[notif.notification_type] || <Bell size={16} className="text-muted-foreground" />}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm text-foreground">{notif.message}</p>
                    <div className="flex items-center gap-2 mt-1">
                      {event && (
                        <span className="text-xs text-primary">{event.artist}</span>
                      )}
                      <span className="text-xs text-muted-foreground">
                        {formatTimeAgo(notif.created_at)}
                      </span>
                    </div>
                  </div>
                  {!notif.read && (
                    <div className="shrink-0 w-2 h-2 rounded-full bg-primary mt-2" />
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

function formatTimeAgo(dateStr: string): string {
  const date = new Date(dateStr);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffSec = Math.floor(diffMs / 1000);
  const diffMin = Math.floor(diffSec / 60);
  const diffHr = Math.floor(diffMin / 60);
  const diffDay = Math.floor(diffHr / 24);

  if (diffSec < 60) return "Just now";
  if (diffMin < 60) return `${diffMin}m ago`;
  if (diffHr < 24) return `${diffHr}h ago`;
  return `${diffDay}d ago`;
}
