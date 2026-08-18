import { NavLink, Outlet, useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { useAuth } from "../context/AuthContext";

const navItems = [
  { to: "/dashboard", label: "Overview", icon: "grid", end: true, live: true },
  { to: "/dashboard/leads", label: "Leads", icon: "users", live: true },
  { to: "/dashboard/inbox", label: "Inbox & Auto-Reply", icon: "mail", live: true },
  { to: "/dashboard/assistant", label: "AI Assistant", icon: "bot", live: true },
  { to: "/dashboard/email", label: "Email Campaigns", icon: "send", live: true },
  { to: "/dashboard/properties", label: "Properties", icon: "home", live: true },
  { to: "/dashboard/calendar", label: "Calendar", icon: "calendar", live: true },
  { to: "/dashboard/reports", label: "Reports", icon: "chart", live: true },
  { to: "/dashboard/team", label: "Team", icon: "team", live: true },
  { to: "/dashboard/settings", label: "Settings", icon: "settings", live: true },
];

const Icon = ({ name, className }) => {
  const paths = {
    grid: "M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z",
    users: "M9 12a3 3 0 100-6 3 3 0 000 6zM3 20c0-3.3 2.7-6 6-6s6 2.7 6 6M16 8a3 3 0 110 6M17 14c2.2.4 4 2 4 4",
    mail: "M4 6h16v12H4zM4 6l8 7 8-7",
    home: "M4 11l8-7 8 7M6 10v10h12V10",
    chart: "M4 20V10M12 20V4M20 20v-7",
    team: "M9 12a3 3 0 100-6 3 3 0 000 6zM3 20c0-3.3 2.7-6 6-6s6 2.7 6 6M16 8a3 3 0 110 6M17 14c2.2.4 4 2 4 4",
    settings: "M12 15a3 3 0 100-6 3 3 0 000 6zM19 12a7 7 0 00-.1-1.2l2-1.6-2-3.4-2.4 1a7 7 0 00-2-1.2L14 2h-4l-.5 2.6a7 7 0 00-2 1.2l-2.4-1-2 3.4 2 1.6A7 7 0 005 12a7 7 0 00.1 1.2l-2 1.6 2 3.4 2.4-1a7 7 0 002 1.2L10 22h4l.5-2.6a7 7 0 002-1.2l2.4 1 2-3.4-2-1.6c.07-.4.1-.8.1-1.2z",
    bot: "M12 8V4H8M4 8h16v10H4zM9 13h.01M15 13h.01M9 17h6",
    send: "M22 2L11 13M22 2l-7 20-4-9-9-4z",
    calendar: "M8 2v4M16 2v4M3 10h18M5 4h14a2 2 0 012 2v14a2 2 0 01-2 2H5a2 2 0 01-2-2V6a2 2 0 012-2z",
  };
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d={paths[name]} />
    </svg>
  );
};

const Sidebar = () => {
  const { user, agency, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    toast.success("Logged out.");
    navigate("/login");
  };

  return (
    <aside className="w-64 shrink-0 bg-ink text-sand h-screen sticky top-0 flex flex-col">
      <div className="px-6 py-6 border-b border-white/10">
        <span className="font-display text-xl font-semibold">LeadNest</span>
        <p className="text-xs text-sand/50 mt-0.5 truncate">{agency?.name || "Your agency"}</p>
      </div>

      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
        {navItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            className={({ isActive }) =>
              `flex items-center justify-between gap-2 px-3 py-2.5 rounded-lg text-sm transition-colors ${
                isActive ? "bg-white/10 text-white" : "text-sand/70 hover:bg-white/5 hover:text-white"
              }`
            }
          >
            <span className="flex items-center gap-3">
              <Icon name={item.icon} className="w-4 h-4" />
              {item.label}
            </span>
            {!item.live && (
              <span className="text-[10px] uppercase tracking-wide bg-gold/20 text-gold px-1.5 py-0.5 rounded">
                {item.phase}
              </span>
            )}
          </NavLink>
        ))}
      </nav>

      <div className="px-3 py-4 border-t border-white/10">
        <div className="flex items-center gap-3 px-3 py-2 mb-2">
          <div className="w-8 h-8 rounded-full bg-clay flex items-center justify-center text-sm font-semibold shrink-0">
            {user?.name?.[0]?.toUpperCase() || "?"}
          </div>
          <div className="min-w-0">
            <p className="text-sm truncate">{user?.name}</p>
            <p className="text-xs text-sand/50 capitalize">{user?.role}</p>
          </div>
        </div>
        <button
          onClick={handleLogout}
          className="w-full text-left px-3 py-2 rounded-lg text-sm text-sand/70 hover:bg-white/5 hover:text-white transition-colors"
        >
          Log out
        </button>
      </div>
    </aside>
  );
};

const DashboardLayout = () => (
  <div className="flex min-h-screen bg-sand">
    <Sidebar />
    <main className="flex-1 min-w-0">
      <Outlet />
    </main>
  </div>
);

export default DashboardLayout;
