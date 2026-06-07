import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { Icon } from "@iconify/react";
import { fadeUp, staggerContainer } from "../lib/motion-presets";
import AppShell from "../components/AppShell";
import { getProducts, createProduct, deleteProduct, classifyProduct } from "../services/api";

const COMMODITY_TYPES = ["GENERAL", "SUPPLEMENTS", "CBD", "ALCOHOL", "HAZMAT"];

const COMMODITY_COLORS = {
  GENERAL: { bg: "#e5e7eb", text: "#374151" },
  SUPPLEMENTS: { bg: "#d1fae5", text: "#065f46" },
  CBD: { bg: "#e0e7ff", text: "#3730a3" },
  ALCOHOL: { bg: "#fce7f3", text: "#9d174d" },
  HAZMAT: { bg: "#fee2e2", text: "#991b1b" },
};

export default function ProductsPage() {
  const [products, setProducts] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(true);
  const [classifying, setClassifying] = useState(false);

  const [form, setForm] = useState({
    name: "",
    sku: "",
    commodityType: "GENERAL",
    weight: "",
    description: "",
  });

  useEffect(() => {
    loadProducts();
  }, []);

  async function loadProducts() {
    try {
      const data = await getProducts();
      setProducts(data);
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    try {
      await createProduct({
        ...form,
        weight: parseFloat(form.weight),
      });
      setForm({ name: "", sku: "", commodityType: "GENERAL", weight: "", description: "" });
      setShowForm(false);
      await loadProducts();
    } catch {
      // ignore
    }
  }

  async function handleDelete(id) {
    try {
      await deleteProduct(id);
      setProducts((prev) => prev.filter((p) => p.id !== id));
    } catch {
      // ignore
    }
  }

  async function handleClassify() {
    if (!form.name) return;
    setClassifying(true);
    try {
      const result = await classifyProduct(form.name, form.description);
      setForm((prev) => ({ ...prev, commodityType: result.commodityType }));
    } catch {
      // ignore
    } finally {
      setClassifying(false);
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
            <h1 className="text-2xl font-bold tracking-tight" style={{ color: "var(--text-1)" }}>Products</h1>
            <p className="text-sm mt-1" style={{ color: "var(--text-2)" }}>Manage your product catalog and commodity types.</p>
          </div>
          <button
            onClick={() => setShowForm(!showForm)}
            className="btn-primary text-sm cursor-pointer flex items-center gap-2"
          >
            <Icon icon={showForm ? "lucide:x" : "lucide:plus"} className="w-4 h-4" />
            {showForm ? "Cancel" : "Add product"}
          </button>
        </motion.div>

        {showForm && (
          <motion.form
            variants={fadeUp}
            onSubmit={handleSubmit}
            className="card rounded-2xl p-6 space-y-4"
          >
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium mb-1.5" style={{ color: "var(--text-1)" }}>Product name</label>
                <input
                  type="text"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="input w-full"
                  placeholder="Vitamin D3 5000 IU"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1.5" style={{ color: "var(--text-1)" }}>SKU</label>
                <input
                  type="text"
                  value={form.sku}
                  onChange={(e) => setForm({ ...form, sku: e.target.value })}
                  className="input w-full"
                  placeholder="VIT-D3-5000"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1.5" style={{ color: "var(--text-1)" }}>Weight (lbs)</label>
                <input
                  type="number"
                  step="0.01"
                  value={form.weight}
                  onChange={(e) => setForm({ ...form, weight: e.target.value })}
                  className="input w-full"
                  placeholder="0.5"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1.5" style={{ color: "var(--text-1)" }}>Commodity type</label>
                <div className="flex items-center gap-2">
                  <select
                    value={form.commodityType}
                    onChange={(e) => setForm({ ...form, commodityType: e.target.value })}
                    className="input flex-1"
                  >
                    {COMMODITY_TYPES.map((ct) => (
                      <option key={ct} value={ct}>{ct}</option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={handleClassify}
                    disabled={classifying || !form.name}
                    className="btn-secondary text-xs cursor-pointer flex items-center gap-1 whitespace-nowrap"
                  >
                    <Icon icon="lucide:sparkles" className="w-3.5 h-3.5" />
                    {classifying ? "..." : "AI classify"}
                  </button>
                </div>
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium mb-1.5" style={{ color: "var(--text-1)" }}>Description</label>
              <textarea
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                className="input w-full"
                rows={2}
                placeholder="Optional product description for AI classification"
              />
            </div>
            <button type="submit" className="btn-primary text-sm cursor-pointer">
              Save product
            </button>
          </motion.form>
        )}

        <motion.div variants={fadeUp}>
          {products.length === 0 ? (
            <div className="card rounded-2xl p-12 text-center">
              <Icon icon="lucide:package" className="w-12 h-12 mx-auto mb-4" style={{ color: "var(--text-2)" }} />
              <p className="text-sm" style={{ color: "var(--text-2)" }}>No products yet. Add your first one.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {products.map((product) => {
                const colors = COMMODITY_COLORS[product.commodityType] || COMMODITY_COLORS.GENERAL;
                return (
                  <div key={product.id} className="card rounded-2xl p-5">
                    <div className="flex items-start justify-between mb-3">
                      <span
                        className="pill text-xs font-semibold"
                        style={{ background: colors.bg, color: colors.text }}
                      >
                        {product.commodityType}
                      </span>
                      <button
                        onClick={() => handleDelete(product.id)}
                        className="cursor-pointer p-1 rounded-lg"
                        style={{ color: "var(--text-2)" }}
                      >
                        <Icon icon="lucide:trash-2" className="w-4 h-4" />
                      </button>
                    </div>
                    <h3 className="text-base font-semibold mb-1" style={{ color: "var(--text-1)" }}>
                      {product.name}
                    </h3>
                    <p className="text-xs mb-2" style={{ color: "var(--text-2)" }}>
                      SKU: {product.sku} · {product.weight} lbs
                    </p>
                    {product.description && (
                      <p className="text-xs line-clamp-2" style={{ color: "var(--text-2)" }}>
                        {product.description}
                      </p>
                    )}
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