import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { Icon } from "@iconify/react";
import { fadeUp, staggerContainer } from "../lib/motion-presets";
import AppShell from "../components/AppShell";
import {
  getShipments,
  getOrders,
  shopRates,
  createShipment,
  generateLabel,
} from "../services/api";

const STATUS_STYLES = {
  PENDING: { bg: "#fef3c7", text: "#92400e" },
  LABEL_GENERATED: { bg: "#dbeafe", text: "#1e40af" },
  IN_TRANSIT: { bg: "#d1fae5", text: "#065f46" },
  DELIVERED: { bg: "#e5e7eb", text: "#374151" },
  EXCEPTION: { bg: "#fee2e2", text: "#991b1b" },
};

export default function ShipmentsPage() {
  const [shipments, setShipments] = useState([]);
  const [pendingOrders, setPendingOrders] = useState([]);
  const [rateResults, setRateResults] = useState(null);
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [shopping, setShopping] = useState(false);

  useEffect(() => {
    loadData();
  }, []);

  async function loadData() {
    try {
      const [s, o] = await Promise.all([getShipments(), getOrders()]);
      setShipments(s);
      setPendingOrders(o.filter((order) => order.status === "PENDING"));
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }

  async function handleRateShop(orderId) {
    setShopping(true);
    setSelectedOrder(orderId);
    try {
      const result = await shopRates(orderId);
      setRateResults(result);
    } catch {
      // ignore
    } finally {
      setShopping(false);
    }
  }

  async function handleSelectCarrier(carrierId) {
    try {
      await createShipment({ orderId: selectedOrder, carrierId });
      setRateResults(null);
      setSelectedOrder(null);
      await loadData();
    } catch {
      // ignore
    }
  }

  async function handleGenerateLabel(shipmentId) {
    try {
      await generateLabel(shipmentId);
      await loadData();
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
        <motion.div variants={fadeUp}>
          <h1 className="text-2xl font-bold tracking-tight" style={{ color: "var(--text-1)" }}>Shipments</h1>
          <p className="text-sm mt-1" style={{ color: "var(--text-2)" }}>Rate shop, create shipments, generate compliant labels.</p>
        </motion.div>

        {/* Pending orders to ship */}
        {pendingOrders.length > 0 && (
          <motion.div variants={fadeUp} className="card rounded-2xl p-6">
            <h2 className="text-lg font-semibold mb-4" style={{ color: "var(--text-1)" }}>
              Ready to ship ({pendingOrders.length})
            </h2>
            <div className="space-y-3">
              {pendingOrders.map((order) => (
                <div key={order.id} className="flex items-center justify-between py-3 border-b" style={{ borderColor: "var(--hairline)" }}>
                  <div className="min-w-0">
                    <p className="text-sm font-medium" style={{ color: "var(--text-1)" }}>
                      {order.product?.name} × {order.quantity}
                    </p>
                    <p className="text-xs" style={{ color: "var(--text-2)" }}>
                      → {order.recipientCity}, {order.recipientState} · {order.product?.commodityType}
                    </p>
                  </div>
                  <button
                    onClick={() => handleRateShop(order.id)}
                    disabled={shopping && selectedOrder === order.id}
                    className="btn-primary text-xs cursor-pointer flex items-center gap-1.5"
                  >
                    <Icon icon="lucide:search" className="w-3.5 h-3.5" />
                    {shopping && selectedOrder === order.id ? "Shopping..." : "Rate shop"}
                  </button>
                </div>
              ))}
            </div>
          </motion.div>
        )}

        {/* Rate results modal */}
        {rateResults && (
          <motion.div variants={fadeUp} className="card rounded-2xl p-6">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-lg font-semibold" style={{ color: "var(--text-1)" }}>
                  Eligible carriers
                </h2>
                <p className="text-xs mt-0.5" style={{ color: "var(--text-2)" }}>
                  {rateResults.totalEligibleCarriers} carriers for {rateResults.commodityType} · sorted by price
                </p>
              </div>
              <button
                onClick={() => { setRateResults(null); setSelectedOrder(null); }}
                className="cursor-pointer p-1.5 rounded-lg"
                style={{ color: "var(--text-2)" }}
              >
                <Icon icon="lucide:x" className="w-5 h-5" />
              </button>
            </div>
            {rateResults.rates.length === 0 ? (
              <p className="text-sm py-4 text-center" style={{ color: "var(--text-2)" }}>
                No eligible carriers for this commodity type.
              </p>
            ) : (
              <div className="space-y-2">
                {rateResults.rates.map((rate, i) => (
                  <div
                    key={rate.carrierId}
                    className="flex items-center justify-between p-4 rounded-xl border cursor-pointer"
                    style={{
                      borderColor: i === 0 ? "var(--brand)" : "var(--hairline)",
                      background: i === 0 ? "var(--brand-soft)" : "transparent",
                    }}
                    onClick={() => handleSelectCarrier(rate.carrierId)}
                  >
                    <div className="flex items-center gap-4">
                      <div>
                        <p className="text-sm font-semibold" style={{ color: "var(--text-1)" }}>
                          {rate.carrierName}
                        </p>
                        <p className="text-xs" style={{ color: "var(--text-2)" }}>
                          {rate.carrierType} · {rate.estimatedDays} days
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-lg font-bold tabular-nums" style={{ color: "var(--text-1)" }}>
                        ${rate.rate.toFixed(2)}
                      </p>
                      {rate.endorsements.length > 0 && (
                        <div className="flex gap-1 mt-1 justify-end flex-wrap">
                          {rate.endorsements.map((e) => (
                            <span key={e} className="pill text-[10px]">{e}</span>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </motion.div>
        )}

        {/* Existing shipments */}
        <motion.div variants={fadeUp}>
          <h2 className="text-lg font-semibold mb-4" style={{ color: "var(--text-1)" }}>
            All shipments
          </h2>
          {shipments.length === 0 ? (
            <div className="card rounded-2xl p-12 text-center">
              <Icon icon="lucide:truck" className="w-12 h-12 mx-auto mb-4" style={{ color: "var(--text-2)" }} />
              <p className="text-sm" style={{ color: "var(--text-2)" }}>No shipments yet. Rate shop a pending order to begin.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {shipments.map((shipment) => {
                const statusStyle = STATUS_STYLES[shipment.status] || STATUS_STYLES.PENDING;
                return (
                  <div key={shipment.id} className="card rounded-2xl p-5">
                    <div className="flex items-center justify-between flex-wrap gap-4">
                      <div className="flex items-center gap-4 min-w-0">
                        <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ background: "var(--accent-soft)" }}>
                          <Icon icon="lucide:truck" className="w-5 h-5" style={{ color: "var(--accent)" }} />
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-semibold" style={{ color: "var(--text-1)" }}>
                            {shipment.carrier?.name} · ${shipment.rate.toFixed(2)}
                          </p>
                          <p className="text-xs" style={{ color: "var(--text-2)" }}>
                            {shipment.order?.product?.name} → {shipment.order?.recipientCity}, {shipment.order?.recipientState}
                          </p>
                          {shipment.trackingNumber && (
                            <p className="text-xs font-mono mt-0.5" style={{ color: "var(--text-2)" }}>
                              {shipment.trackingNumber}
                            </p>
                          )}
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        <span
                          className="pill text-xs font-semibold"
                          style={{ background: statusStyle.bg, color: statusStyle.text }}
                        >
                          {shipment.status.replace(/_/g, " ")}
                        </span>
                        {shipment.status === "PENDING" && (
                          <button
                            onClick={() => handleGenerateLabel(shipment.id)}
                            className="btn-secondary text-xs cursor-pointer flex items-center gap-1.5"
                          >
                            <Icon icon="lucide:file-check" className="w-3.5 h-3.5" />
                            Generate label
                          </button>
                        )}
                        {shipment.label && (
                          <div className="flex gap-1 flex-wrap">
                            {shipment.label.regulatoryMarks?.map((mark) => (
                              <span key={mark} className="pill text-[10px]" style={{ background: "#d1fae5", color: "#065f46" }}>
                                {mark}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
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