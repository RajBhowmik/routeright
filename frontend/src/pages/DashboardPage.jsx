import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { Icon } from "@iconify/react";
import { fadeUp, staggerContainer } from "../lib/motion-presets";
import AppShell from "../components/AppShell";
import StatCounter from "../components/StatCounter";
import { getOrders, getShipments, getAlerts, getProducts, seedDatabase, markAlertRead } from "../services/api";

export default function DashboardPage() {
  const [orders, setOrders] = useState([]);
  const [shipments, setShipments] = useState([]);
  const [alerts, setAlerts] = useState([]);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, []);

  async function loadData() {
    try {
      const [o, s, a, p] = await Promise.all([
        getOrders(),
        getShipments(),
        getAlerts(),
        getProducts(),
      ]);
      setOrders(o);
      setShipments(s);
      setAlerts(a);
      setProducts(p);
    } catch {
      // Data may not exist yet
    } finally {
      setLoading(false);
    }
  }

  async function handleSeed() {
    try {
      await seedDatabase();
      await loadData();
    } catch {
      // Already seeded
    }
  }

  async function handleReadAlert(id) {
    try {
      await markAlertRead(id);
      setAlerts((prev) => prev.map((a) => (a.id === id ? { ...a, read: true } : a)));
    } catch {
      // ignore
    }
  }

  const unreadAlerts = alerts.filter((a) => !a.read);
  const pendingOrders = orders.filter((o) => o.status === "PENDING");

  const stats = [
    { label: "Products", value: products.length, icon: "lucide:package", color: "var(--brand)" },
    { label: "Orders", value: orders.length, icon: "lucide:shopping-cart", color: "var(--accent)" },
    { label: "Shipments", value: shipments.length, icon: "lucide:truck", color: "var(--brand)" },
    { label: "Alerts", value: unreadAlerts.length, icon: "lucide:bell", color: "var(--accent)" },
  ];

  return (
    <AppShell>
      <motion.div
        variants={staggerContainer}
        initial="hidden"
        animate="visible"
        className="space-y-8"
      >
        <motion.div variants={fadeUp} className="flex items-center justify-between flex-wrap gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight" style={{ color: "var(--text-1)" }}>Dashboard</h1>
            <p className="text-sm mt-1" style={{ color: "var(--text-2)" }}>Your shipping compliance overview.</p>
          </div>
          <button onClick={handleSeed} className="btn-secondary text-sm cursor-pointer flex items-center gap-2">
            <Icon icon="lucide:database" className="w-4 h-4" />
            Seed carriers
          </button>
        </motion.div>

        {/* Stats grid */}
        <motion.div variants={fadeUp} className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {stats.map((stat) => (
            <div key={stat.label} className="card rounded-2xl p-6">
              <div className="flex items-center gap-3 mb-3">
                <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ background: `${stat.color}15` }}>
                  <Icon icon={stat.icon} className="w-5 h-5" style={{ color: stat.color }} />
                </div>
              </div>
              <p className="text-3xl font-bold tabular-nums" style={{ color: "var(--text-1)" }}>
                <StatCounter value={stat.value} />
              </p>
              <p className="text-sm mt-1" style={{ color: "var(--text-2)" }}>{stat.label}</p>
            </div>
          ))}
        </motion.div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Recent orders */}
          <motion.div variants={fadeUp} className="card rounded-2xl p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold" style={{ color: "var(--text-1)" }}>Recent orders</h2>
              <Link to="/orders" className="text-sm font-medium cursor-pointer" style={{ color: "var(--brand)" }}>
                View all
              </Link>
            </div>
            {orders.length === 0 ? (
              <p className="text-sm py-8 text-center" style={{ color: "var(--text-2)" }}>
                No orders yet. Create one from the Orders page.
              </p>
            ) : (
              <div className="space-y-3">
                {orders.slice(0, 5).map((order) => (
                  <div key={order.id} className="flex items-center justify-between py-2 border-b" style={{ borderColor: "var(--hairline)" }}>
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ background: "var(--brand-soft)" }}>
                        <Icon icon="lucide:package" className="w-4 h-4" style={{ color: "var(--brand)" }} />
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-medium truncate" style={{ color: "var(--text-1)" }}>
                          {order.product?.name || "Product"}
                        </p>
                        <p className="text-xs" style={{ color: "var(--text-2)" }}>
                          {order.recipientCity}, {order.recipientState}
                        </p>
                      </div>
                    </div>
                    <span className="pill text-xs">{order.status}</span>
                  </div>
                ))}
              </div>
            )}
          </motion.div>

          {/* Alerts */}
          <motion.div variants={fadeUp} className="card rounded-2xl p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold" style={{ color: "var(--text-1)" }}>
                Alerts
                {unreadAlerts.length > 0 && (
                  <span className="ml-2 inline-flex items-center justify-center w-5 h-5 text-xs font-bold rounded-full text-white" style={{ background: "var(--brand)" }}>
                    {unreadAlerts.length}
                  </span>
                )}
              </h2>
            </div>
            {alerts.length === 0 ? (
              <p className="text-sm py-8 text-center" style={{ color: "var(--text-2)" }}>
                No alerts. All clear.
              </p>
            ) : (
              <div className="space-y-3">
                {alerts.slice(0, 5).map((alert) => (
                  <div
                    key={alert.id}
                    className="flex items-start gap-3 py-2 border-b cursor-pointer"
                    style={{
                      borderColor: "var(--hairline)",
                      opacity: alert.read ? 0.6 : 1,
                    }}
                    onClick={() => !alert.read && handleReadAlert(alert.id)}
                  >
                    <Icon
                      icon={alert.type === "ELIGIBILITY_CHANGE" ? "lucide:shield-alert" : "lucide:bell"}
                      className="w-4 h-4 mt-0.5 flex-shrink-0"
                      style={{ color: alert.read ? "var(--text-2)" : "var(--brand)" }}
                    />
                    <div className="min-w-0">
                      <p className="text-sm" style={{ color: "var(--text-1)" }}>{alert.message}</p>
                      <p className="text-xs mt-0.5" style={{ color: "var(--text-2)" }}>
                        {alert.carrier?.name} · {new Date(alert.createdAt).toLocaleDateString()}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </motion.div>
        </div>
      </motion.div>
    </AppShell>
  );
}