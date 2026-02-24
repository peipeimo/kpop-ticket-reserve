import { View } from "@/App";
import { Music, Calendar, Ticket, Bell, LayoutDashboard } from "lucide-react";

interface HeaderProps {
  view: View;
  setView: (view: View) => void;
  unreadCount: number;
}

export function Header({ view, setView, unreadCount }: HeaderProps) {
  const navItems: { id: View; label: string; icon: React.ReactNode }[] = [
    { id: "dashboard", label: "Dashboard", icon: <LayoutDashboard size={18} /> },
    { id: "events", label: "Events", icon: <Calendar size={18} /> },
    { id: "reservations", label: "Reservations", icon: <Ticket size={18} /> },
    { id: "notifications", label: "Alerts", icon: <Bell size={18} /> },
  ];

  return (
    <header className="sticky top-0 z-50 border-b border-border bg-background/80 backdrop-blur-xl">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          <button
            onClick={() => setView("dashboard")}
            className="flex items-center gap-2 group"
          >
            <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center">
              <Music size={20} className="text-white" />
            </div>
            <span className="text-xl font-bold gradient-text hidden sm:inline">
              KPop Tickets
            </span>
          </button>

          <nav className="flex items-center gap-1">
            {navItems.map((item) => (
              <button
                key={item.id}
                onClick={() => setView(item.id)}
                className={`relative flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium transition-all ${
                  view === item.id || (item.id === "events" && view === "event-detail")
                    ? "bg-accent text-primary"
                    : "text-muted-foreground hover:text-foreground hover:bg-muted"
                }`}
              >
                {item.icon}
                <span className="hidden sm:inline">{item.label}</span>
                {item.id === "notifications" && unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-pink-500 text-white text-xs flex items-center justify-center font-bold">
                    {unreadCount > 9 ? "9+" : unreadCount}
                  </span>
                )}
              </button>
            ))}
          </nav>
        </div>
      </div>
    </header>
  );
}
