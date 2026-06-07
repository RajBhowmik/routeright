import { useState, useEffect } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { Icon } from "@iconify/react";
import { getMe } from "../services/api";

const NAV_ITEMS = [
  { label: "Dashboard", path: "/dashboard", icon: "lucide:layout-dashboard" },
  { label: "Products", path: "/products", icon: "lucide:package" },
  { label: "Orders", path: "/orders", icon: "lucide:shopping-cart" },
  { label: "Shipments", path: "/shipments", icon: "lucide:truck" },
];

export default function AppShell({ children }) {
  const navigate = useNavigate();
  const location = useLocation();
  const [user, setUser] = useState(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  useEffect(() => {
    const token = localStorage.getItem("routeright_token");
    if (!token) {
      navigate("/login");
      return;
    }
    getMe()
      .then(setUser)
      .catch(() => {
        localStorage.removeItem("routeright_token");
        navigate("/login");
      });
  }, [navigate]);

  function handleLogout() {
    localStorage.removeItem("routeright_token");
    navigate("/login");
  }

  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ background: "var(--surface)" }}>
        <div className="text-sm" style={{ color: "var(--text-2)" }}>Loading...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex" style={{ background: "var(--surface)" }}>
      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 w-64 transform transition-transform md:relative md:translate-x-0 ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        }`}
        style={{
          background: "var(--surface-2)",
          borderRight: "1px solid var(--hairline)",
          transitionDuration: "var(--dur-base)",
        }}
      >
        <div className="p-6">
          <Link to="/" className="text-xl font-bold tracking-tight type-shift" style={{ color: "var(--text-1)" }}>
            RouteRight
          </Link>
        </div>
        <nav className="px-3 space-y-1">
          {NAV_ITEMS.map((item) => {
            const active = location.pathname === item.path;
            return (
              <Link
                key={item.path}
                to={item.path}
                onClick={() => setSidebarOpen(false)}
                className="flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm font-medium cursor-pointer"
                style={{
                  background: active ? "var(--brand-soft)" : "transparent",
                  color: active ? "var(--brand)" : "var(--text-2)",
                  transitionDuration: "var(--dur-fast)",
                }}
              >
                <Icon icon={item.icon} className="w-5 h-5" />
                {item.label}
              </Link>
            );
          })}
        </nav>
        <div className="absolute bottom-0 left-0 right-0 p-4 border-t" style={{ borderColor: "var(--hairline)" }}>
          <div className="flex items-center gap-3 mb-3">
            <div className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold text-white" style={{ background: "var(--brand)" }}>
              {user.companyName.charAt(0)}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium truncate" style={{ color: "var(--text-1)" }}>{user.companyName}</p>
              <p className="text-xs truncate" style={{ color: "var(--text-2)" }}>{user.email}</p>
            </div>
          </div>
          <button
            onClick={handleLogout}
            className="flex items-center gap-2 text-sm cursor-pointer w-full px-2 py-1.5 rounded-lg"
            style={{ color: "var(--text-2)", transitionDuration: "var(--dur-fast)" }}
          >
            <Icon icon="lucide:log-out" className="w-4 h-4" />
            Sign out
          </button>
        </div>
      </aside>

      {/* Mobile overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-30 bg-black/30 md:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Main content */}
      <div className="flex-1 flex flex-col min-h-screen">
        <header
          className="flex items-center gap-4 px-6 py-4 border-b md:hidden"
          style={{ borderColor: "var(--hairline)", background: "var(--surface)" }}
        >
          <button onClick={() => setSidebarOpen(true)} className="cursor-pointer">
            <Icon icon="lucide:menu" className="w-6 h-6" style={{ color: "var(--text-1)" }} />
          </button>
          <span className="text-lg font-bold tracking-tight" style={{ color: "var(--text-1)" }}>RouteRight</span>
        </header>
        <main className="flex-1 p-6 md:p-8 overflow-auto">
          {children}
        </main>
      </div>
    </div>
  );
}