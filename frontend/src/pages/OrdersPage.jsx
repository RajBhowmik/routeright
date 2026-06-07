import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { Icon } from "@iconify/react";
import { fadeUp, staggerContainer } from "../lib/motion-presets";
import AppShell from "../components/AppShell";
import { getOrders, getProducts, createOrder, deleteOrder } from "../services/api";

const STATUS_STYLES = {
  PENDING: { bg: "#fef3c7", text: "#92400e" },
  PROCESSING: { bg: "#dbeafe", text: "#1e40af" },
  SHIPPED: { bg: "#d1fae5", text: "#065f46" },
  DELIVERED: { bg: "#e5e7eb", text: "#374151" },
  CANCELLED: { bg: "#fee2e2", text: "#991b1b" },
};

export default function OrdersPage() {
  const [orders, setOrders] = useState([]);
  const [products, setProducts] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(true);

  const [form, setForm] = useState({
    productId: "",
    recipientName: "",
    recipientAddress: "",
    recipientCity: "",
    recipientState: "",
    recipientZip: "",
    quantity: 1,
  });

  useEffect(() => {
    loadData();
  }, []);

  async function loadData() {
    try {
      const [o, p] = await Promise.all([getOrders(), getProducts()]);
      setOrders(o);
      setProducts(p);
      if (p.length > 0 && !form.productId) {
        setForm((prev) => ({ ...prev, productId: p[0].id }));
      }
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    try {
      await createOrder(form);
      setForm({
        productId: products[0]?.id || "",
        recipientName: "",
        recipientAddress: "",
        recipientCity: "",
        recipientState: "",
        recipientZip: "",
        quantity: 1,
      });
      setShowForm(false);
      await loadData();
    } catch {
      // ignore
    }
  }

  async function handleDelete(id) {
    try {
      await deleteOrder(id);
      setOrders((prev) => prev.filter((o) => o.id !== id));
    } catch {
      // ignore
    }
  }

  return (
    <AppShell>
      <motion.div
        variants={staggerContainer}
        initial="hidden"
        animate="visible"
        className="space-y-6"
      >
        <motion.div variants={fadeUp} className="flex items-center justify-between flex-wrap gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight" style={{ color: "var(--text-1)" }}>Orders</h1>
            <p className="text-sm mt-1" style={{ color: "var(--text-2)" }}>Track and manage shipping orders.</p>
          </div>
          <button
            onClick={() => setShowForm(!showForm)}
            className="btn-primary text-sm cursor-pointer flex items-center gap-2"
            disabled={products.length === 0}
          >
            <Icon icon={showForm ? "lucide:x" : "lucide:plus"} className="w-4 h-4" />
            {showForm ? "Cancel" : "New order"}
          </button>
        </motion.div>

        {products.length === 0 && (
          <motion.div variants={fadeUp} className="card rounded-2xl p-8 text-center">
            <p className="text-sm" style={{ color: "var(--text-2)" }}>
              Add a product first before creating orders.
            </p>
          </motion.div>
        )}

        {showForm && products.length > 0 && (
          <motion.form
            variants={fadeUp}
            onSubmit={handleSubmit}
            className="card rounded-2xl p-6 space-y-4"
          >
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium mb-1.5" style={{ color: "var(--text-1)" }}>Product</label>
                <select
                  value={form.productId}
                  onChange={(e) => setForm({ ...form, productId: e.target.value })}
                  className="input w-full"
                  required
                >
                  {products.map((p) => (
                    <option key={p.id} value={p.id}>{p.name} ({p.commodityType})</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium mb-1.5" style={{ color: "var(--text-1)" }}>Recipient name</label>
                <input
                  type="text"
                  value={form.recipientName}
                  onChange={(e) => setForm({ ...form, recipientName: e.target.value })}
                  className="input w-full"
                  placeholder="Jane Doe"
                  required
                />
              </div>
              <div className="md:col-span-2">
                <label className="block text-sm font-medium mb-1.5" style={{ color: "var(--text-1)" }}>Address</label>
                <input
                  type="text"
                  value={form.recipientAddress}
                  onChange={(e) => setForm({ ...form, recipientAddress: e.target.value })}
                  className="input w-full"
                  placeholder="123 Main St"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1.5" style={{ color: "var(--text-1)" }}>City</label>
                <input
                  type="text"
                  value={form.recipientCity}
                  onChange={(e) => setForm({ ...form, recipientCity: e.target.value })}
                  className="input w-full"
                  placeholder="Austin"
                  required
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-1.5" style={{ color: "var(--text-1)" }}>State</label>
                  <input
                    type="text"
                    value={form.recipientState}
                    onChange={(e) => setForm({ ...form, recipientState: e.target.value })}
                    className="input w-full"
                    placeholder="TX"
                    maxLength={2}
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1.5" style={{ color: "var(--text-1)" }}>ZIP</label>
                  <input
                    type="text"
                    value={form.recipientZip}
                    onChange={(e) => setForm({ ...form, recipientZip: e.target.value })}
                    className="input w-full"
                    placeholder="78701"
                    required
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium mb-1.5" style={{ color: "var(--text-1)" }}>Quantity</label>
                <input
                  type="number"
                  min="1"
                  value={form.quantity}
                  onChange={(e) => setForm({ ...form, quantity: parseInt(e.target.value) || 1 })}
                  className="input w-full"
                />
              </div>
            </div>
            <button type="submit" className="btn-primary text-sm cursor-pointer">
              Create order
            </button>
          </motion.form>
        )}

        <motion.div variants={fadeUp}>
          {orders.length === 0 ? (
            <div className="card rounded-2xl p-12 text-center">
              <Icon icon="lucide:shopping-cart" className="w-12 h-12 mx-auto mb-4" style={{ color: "var(--text-2)" }} />
              <p className="text-sm" style={{ color: "var(--text-2)" }}>No orders yet.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {orders.map((order) => {
                const statusStyle = STATUS_STYLES[order.status] || STATUS_STYLES.PENDING;
                return (
                  <div key={order.id} className="card rounded-2xl p-5 flex items-center justify-between flex-wrap gap-4">
                    <div className="flex items-center gap-4 min-w-0">
                      <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ background: "var(--brand-soft)" }}>
                        <Icon icon="lucide:package" className="w-5 h-5" style={{ color: "var(--brand)" }} />
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold truncate" style={{ color: "var(--text-1)" }}>
                          {order.product?.name || "Product"} × {order.quantity}
                        </p>
                        <p className="text-xs" style={{ color: "var(--text-2)" }}>
                          {order.recipientName} · {order.recipientCity}, {order.recipientState} {order.recipientZip}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <span
                        className="pill text-xs font-semibold"
                        style={{ background: statusStyle.bg, color: statusStyle.text }}
                      >
                        {order.status}
                      </span>
                      <span className="pill text-xs">{order.source}</span>
                      {order.status === "PENDING" && (
                        <button
                          onClick={() => handleDelete(order.id)}
                          className="cursor-pointer p-1.5 rounded-lg"
                          style={{ color: "var(--text-2)" }}
                        >
                          <Icon icon="lucide:trash-2" className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </motion.div>
      </motion.div>
    </AppShell>
  );
}