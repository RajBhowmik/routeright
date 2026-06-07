import { useRef, useState } from "react";
import { motion } from "framer-motion";
import { Icon } from "@iconify/react";
import { fadeUp, staggerContainer } from "../lib/motion-presets";
import AnimatedBeam from "./effects/AnimatedBeam";

const COMMODITY_TYPES = [
  { id: "GENERAL", label: "General goods", icon: "lucide:package" },
  { id: "SUPPLEMENTS", label: "Supplements", icon: "lucide:pill" },
  { id: "CBD", label: "CBD / Hemp", icon: "lucide:leaf" },
  { id: "ALCOHOL", label: "Alcohol", icon: "lucide:wine" },
  { id: "HAZMAT", label: "Hazmat", icon: "lucide:flame" },
];

const CARRIERS = [
  { name: "FedEx Ground", eligible: ["GENERAL", "SUPPLEMENTS", "CBD", "ALCOHOL", "HAZMAT"] },
  { name: "UPS Ground", eligible: ["GENERAL", "SUPPLEMENTS", "CBD", "ALCOHOL", "HAZMAT"] },
  { name: "USPS Priority", eligible: ["GENERAL", "SUPPLEMENTS"] },
  { name: "DHL Express", eligible: ["GENERAL", "SUPPLEMENTS", "CBD", "HAZMAT"] },
  { name: "OnTrac", eligible: ["GENERAL", "SUPPLEMENTS", "CBD"] },
  { name: "LSO", eligible: ["GENERAL", "SUPPLEMENTS", "CBD"] },
];

export default function EligibilityFlow() {
  const [selected, setSelected] = useState("GENERAL");
  const containerRef = useRef(null);
  const productRef = useRef(null);
  const filterRef = useRef(null);
  const carrierRefs = useRef({});

  const eligible = CARRIERS.filter((c) => c.eligible.includes(selected));
  const blocked = CARRIERS.filter((c) => !c.eligible.includes(selected));

  return (
    <motion.div
      ref={containerRef}
      variants={staggerContainer}
      initial="hidden"
      whileInView="visible"
      viewport={{ once: true, margin: "-15%" }}
      className="relative"
    >
      <div className="flex flex-col lg:flex-row items-start gap-8 lg:gap-16">
        {/* Product column */}
        <motion.div variants={fadeUp} className="flex-shrink-0 w-full lg:w-56">
          <p className="text-xs uppercase tracking-widest mb-4" style={{ color: "var(--text-2)" }}>
            Product class
          </p>
          <div className="flex flex-col gap-2">
            {COMMODITY_TYPES.map((ct) => (
              <button
                key={ct.id}
                onClick={() => setSelected(ct.id)}
                className="flex items-center gap-3 px-4 py-3 rounded-2xl text-left cursor-pointer transition-all"
                style={{
                  background: selected === ct.id ? "var(--brand)" : "var(--surface-2)",
                  color: selected === ct.id ? "#fff" : "var(--text-1)",
                  transitionDuration: "var(--dur-base)",
                  transitionTimingFunction: "var(--ease-hover)",
                }}
              >
                <Icon icon={ct.icon} className="w-5 h-5" />
                <span className="text-sm font-semibold">{ct.label}</span>
              </button>
            ))}
          </div>
        </motion.div>

        {/* Filter node */}
        <motion.div variants={fadeUp} className="flex-shrink-0 flex flex-col items-center gap-2">
          <p className="text-xs uppercase tracking-widest mb-2" style={{ color: "var(--text-2)" }}>
            Eligibility filter
          </p>
          <div
            ref={filterRef}
            className="w-20 h-20 rounded-2xl flex items-center justify-center"
            style={{ background: "var(--brand)", boxShadow: "0 0 40px var(--brand-glow)" }}
          >
            <Icon icon="lucide:shield-check" className="w-8 h-8 text-white" />
          </div>
          <p className="text-xs font-medium mt-1" style={{ color: "var(--text-2)" }}>
            RouteRight
          </p>
        </motion.div>

        {/* Carrier results */}
        <motion.div variants={fadeUp} className="flex-1 w-full">
          <p className="text-xs uppercase tracking-widest mb-4" style={{ color: "var(--text-2)" }}>
            Eligible carriers ({eligible.length} of {CARRIERS.length})
          </p>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {CARRIERS.map((c) => {
              const isEligible = c.eligible.includes(selected);
              return (
                <motion.div
                  key={c.name}
                  layout
                  className="px-4 py-3 rounded-2xl flex items-center gap-2 border"
                  style={{
                    background: isEligible ? "var(--surface)" : "var(--surface-2)",
                    borderColor: isEligible ? "var(--brand)" : "var(--hairline)",
                    opacity: isEligible ? 1 : 0.4,
                    transitionDuration: "var(--dur-base)",
                    transitionTimingFunction: "var(--ease-hover)",
                  }}
                >
                  <Icon
                    icon={isEligible ? "lucide:check-circle" : "lucide:x-circle"}
                    className="w-4 h-4 flex-shrink-0"
                    style={{ color: isEligible ? "var(--brand)" : "var(--text-2)" }}
                  />
                  <span className="text-sm font-medium truncate">{c.name}</span>
                </motion.div>
              );
            })}
          </div>
          {blocked.length > 0 && (
            <p className="text-xs mt-4" style={{ color: "var(--text-2)" }}>
              {blocked.length} carrier{blocked.length > 1 ? "s" : ""} blocked for {COMMODITY_TYPES.find((c) => c.id === selected)?.label}
            </p>
          )}
        </motion.div>
      </div>
    </motion.div>
  );
}