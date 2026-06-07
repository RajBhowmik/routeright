import { useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { Icon } from "@iconify/react";
import { fadeUp, staggerContainer, cardHover, buttonHover } from "../lib/motion-presets";

import MoodBackground from "../components/MoodBackground";
import Hero3D from "../components/Hero3D";
import ShimmerButton from "../components/effects/ShimmerButton";
import BorderBeam from "../components/effects/BorderBeam";
import Marquee from "../components/effects/Marquee";
import NumberTicker from "../components/effects/NumberTicker";
import Reveal from "../components/Reveal";
import StatCounter from "../components/StatCounter";
import MagneticCard from "../components/MagneticCard";
import SpotlightCard from "../components/SpotlightCard";
import Eyebrow from "../components/Eyebrow";
import DisplayHeading from "../components/DisplayHeading";
import PullQuote from "../components/PullQuote";
import PricingTier from "../components/PricingTier";
import TestimonialCard from "../components/TestimonialCard";
import FAQRow from "../components/FAQRow";
import EligibilityFlow from "../components/EligibilityFlow";

const NAV_LINKS = [
  { label: "Features", href: "#features" },
  { label: "Pricing", href: "#pricing" },
  { label: "FAQ", href: "#faq" },
];

const TRUSTED_LOGOS = [
  { name: "Shopify", icon: "logos:shopify" },
  { name: "Amazon", icon: "logos:aws" },
  { name: "Stripe", icon: "logos:stripe" },
  { name: "FedEx", icon: "simple-icons:fedex" },
  { name: "UPS", icon: "simple-icons:ups" },
  { name: "DHL", icon: "simple-icons:dhl" },
];

const FEATURES = [
  {
    title: "Eligibility filter",
    desc: "Know which carriers accept your product class before you generate a single label.",
    icon: "lucide:shield-check",
    span: "col-span-6 md:col-span-3 row-span-2",
    variant: "tile-brand",
  },
  {
    title: "Compliant labels",
    desc: "Regulatory endorsements pre-populated. Every label ships correct.",
    icon: "lucide:file-check",
    span: "col-span-6 md:col-span-3 row-span-1",
    variant: "tile-feature",
  },
  {
    title: "40+ carriers",
    desc: "National and regional. Rate shop only the ones that can carry your goods.",
    icon: "lucide:truck",
    span: "col-span-6 md:col-span-3 row-span-1",
    variant: "tile-pattern",
  },
  {
    title: "Order ingest",
    desc: "Shopify and Amazon orders flow in. Commodity type tagged automatically.",
    icon: "lucide:download",
    span: "col-span-6 md:col-span-2 row-span-1",
    variant: "tile-dark",
  },
  {
    title: "Change alerts",
    desc: "Carrier drops CBD eligibility at 2 AM. You know at 2:01.",
    icon: "lucide:bell-ring",
    span: "col-span-6 md:col-span-2 row-span-1",
    variant: "tile-accent",
  },
  {
    title: "AI classification",
    desc: "Describe a product. Get its commodity type in seconds.",
    icon: "lucide:sparkles",
    span: "col-span-6 md:col-span-2 row-span-1",
    variant: "tile-feature",
  },
  {
    title: "Rate shopping",
    desc: "Compare rates across every eligible carrier. Pick the best price or fastest transit.",
    icon: "lucide:bar-chart-3",
    span: "col-span-6 md:col-span-3 row-span-2",
    variant: "tile-feature",
  },
  {
    title: "Hazmat handling",
    desc: "DOT-compliant labels with UN numbers. No guesswork.",
    icon: "lucide:flame",
    span: "col-span-6 md:col-span-3 row-span-1",
    variant: "tile-dark",
  },
];

const STATS = [
  { value: 40, suffix: "+", label: "Carriers connected" },
  { value: 99.7, suffix: "%", label: "Label compliance rate", decimals: 1 },
  { value: 12847, suffix: "", label: "Labels generated this month" },
  { value: 2.3, suffix: "s", label: "Average rate-shop time", decimals: 1 },
];

const TESTIMONIALS = [
  {
    quote: "We stopped getting rejected labels the week we switched. That was three months ago.",
    name: "Sarah Chen",
    role: "Ops Lead, VitaFlow Supplements",
    avatar: "https://api.dicebear.com/7.x/thumbs/svg?seed=Sarah Chen",
  },
  {
    quote: "Our CBD line ships through four carriers now. Before RouteRight, we had one. Maybe.",
    name: "Marcus Rivera",
    role: "Founder, GreenLeaf Direct",
    avatar: "https://api.dicebear.com/7.x/thumbs/svg?seed=Marcus Rivera",
  },
  {
    quote: "The eligibility alert saved us from a 400-package recall. Not exaggerating.",
    name: "Priya Patel",
    role: "Supply Chain, BrewHaus Co",
    avatar: "https://api.dicebear.com/7.x/thumbs/svg?seed=Priya Patel",
  },
];

const FAQS = [
  {
    q: "Which commodity types does RouteRight support?",
    a: "General goods, dietary supplements, CBD and hemp-derived products, alcohol, and hazardous materials. Each type has its own eligibility rules and regulatory endorsements.",
  },
  {
    q: "How does the eligibility filter work?",
    a: "When you create a shipment, RouteRight checks the product commodity type against each carrier's current eligibility rules. Ineligible carriers are removed before you see rates. No rejected labels.",
  },
  {
    q: "Can I connect my Shopify or Amazon store?",
    a: "Orders from Shopify and Amazon are ingested via webhook or API. Each order's products are automatically tagged with the correct commodity type for compliance filtering.",
  },
  {
    q: "What happens when a carrier changes its eligibility rules?",
    a: "RouteRight monitors carrier eligibility continuously. When a change is detected, you receive an alert within minutes. Active shipments with affected carriers are flagged for review.",
  },
  {
    q: "How are regulatory endorsements added to labels?",
    a: "Based on the commodity type, RouteRight pre-populates the required endorsements — HAZMAT placards, adult signature requirements, DSHEA notices, hemp compliance marks. You review and print.",
  },
];

export default function LandingPage() {
  return (
    <div className="min-h-screen" style={{ background: "var(--surface)" }}>
      {/* Navigation */}
      <nav className="glass-nav fixed top-0 inset-x-0 z-50 flex items-center justify-between px-6 md:px-12 py-4">
        <Link to="/" className="text-xl font-bold tracking-tight type-shift" style={{ color: "var(--text-1)" }}>
          RouteRight
        </Link>
        <div className="hidden md:flex items-center gap-8">
          {NAV_LINKS.map((link) => (
            <a
              key={link.label}
              href={link.href}
              className="text-sm font-medium cursor-pointer"
              style={{ color: "var(--text-2)", transitionDuration: "var(--dur-fast)" }}
            >
              {link.label}
            </a>
          ))}
          <Link to="/login">
            <button className="btn-secondary text-sm cursor-pointer">Sign in</button>
          </Link>
        </div>
      </nav>

      {/* Hero */}
      <section className="aurora-bg noise relative overflow-hidden min-h-[88vh] flex items-center">
        <MoodBackground />
        <div className="absolute inset-0 -z-10 pointer-events-none opacity-90">
          <Hero3D />
        </div>
        <div className="relative z-10 w-full max-w-6xl mx-auto px-6 md:px-12 pt-32 pb-20">
          <motion.div
            variants={staggerContainer}
            initial="hidden"
            animate="visible"
            className="max-w-3xl"
          >
            <motion.div variants={fadeUp}>
              <Eyebrow icon={<Icon icon="lucide:shield-check" className="w-3.5 h-3.5" />}>
                Compliance-aware shipping
              </Eyebrow>
            </motion.div>

            <motion.div variants={fadeUp}>
              <DisplayHeading level={1} size="display-xl">
                Ship regulated goods. <span className="text-gradient">Correctly.</span>
              </DisplayHeading>
            </motion.div>

            <motion.p
              variants={fadeUp}
              className="text-xl mt-6 max-w-2xl leading-relaxed"
              style={{ color: "var(--text-2)" }}
            >
              Supplements. CBD. Alcohol. Hazmat. RouteRight filters ineligible carriers before label generation — so every label ships compliant, every time.
            </motion.p>

            <motion.div variants={fadeUp} className="flex flex-wrap gap-4 mt-10">
              <Link to="/register">
                <ShimmerButton
                  background="var(--brand)"
                  shimmerColor="#ffffff"
                  className="btn-primary text-base px-8 py-3"
                >
                  Start shipping
                </ShimmerButton>
              </Link>
              <a href="#features" className="btn-secondary text-base px-6 py-3 cursor-pointer inline-flex items-center gap-2">
                See how it works
                <Icon icon="lucide:arrow-down" className="w-4 h-4" />
              </a>
            </motion.div>
          </motion.div>
        </div>
      </section>

      {/* Trusted by */}
      <Reveal className="py-16 border-b" style={{ borderColor: "var(--hairline)" }}>
        <div className="max-w-6xl mx-auto px-6 md:px-12">
          <p className="text-xs uppercase tracking-widest text-center mb-8" style={{ color: "var(--text-2)" }}>
            Integrates with the platforms you use
          </p>
          <Marquee pauseOnHover>
            {TRUSTED_LOGOS.map((logo) => (
              <span
                key={logo.name}
                className="inline-flex items-center gap-3 mx-8"
                style={{ color: "var(--text-2)" }}
              >
                <Icon icon={logo.icon} className="w-6 h-6" />
                <span className="text-sm font-semibold tracking-wide">{logo.name}</span>
              </span>
            ))}
          </Marquee>
        </div>
      </Reveal>

      {/* Manifesto */}
      <Reveal className="py-32">
        <div className="max-w-3xl mx-auto px-6 md:px-12 text-center">
          <PullQuote attribution="The problem with regulated shipping">
            One rejected label costs you a day. One compliance miss costs you a carrier relationship. RouteRight makes both impossible.
          </PullQuote>
        </div>
      </Reveal>

      {/* Bento features */}
      <Reveal id="features" className="py-24">
        <div className="max-w-6xl mx-auto px-6 md:px-12">
          <div className="text-center mb-16">
            <Eyebrow accent>Features</Eyebrow>
            <DisplayHeading level={2}>Every tile. A product.</DisplayHeading>
          </div>

          <div className="grid grid-cols-6 gap-4 md:gap-6 auto-rows-[minmax(160px,auto)]">
            {FEATURES.map((feature, i) => (
              <MagneticCard
                key={feature.title}
                intensity={4}
                className={`${feature.span} ${feature.variant} card rounded-3xl p-8 group scroll-fade-in relative overflow-hidden`}
                style={{ animationDelay: `${i * 0.08}s` }}
              >
                <div className="relative z-10 h-full flex flex-col">
                  <div
                    className="w-12 h-12 rounded-2xl flex items-center justify-center mb-4"
                    style={{
                      background: feature.variant === "tile-dark" || feature.variant === "tile-brand" || feature.variant === "tile-accent"
                        ? "rgba(255,255,255,0.15)"
                        : "var(--brand-soft)",
                    }}
                  >
                    <Icon
                      icon={feature.icon}
                      className="w-6 h-6"
                      style={{
                        color: feature.variant === "tile-dark" || feature.variant === "tile-brand" || feature.variant === "tile-accent"
                          ? "#fff"
                          : "var(--brand)",
                      }}
                    />
                  </div>
                  <h3
                    className="text-2xl md:text-3xl font-bold tracking-tight mb-2"
                    style={{
                      color: feature.variant === "tile-dark" || feature.variant === "tile-brand" || feature.variant === "tile-accent"
                        ? "#fff"
                        : "var(--text-1)",
                    }}
                  >
                    {feature.title}
                  </h3>
                  <p
                    className="text-sm leading-relaxed mt-auto"
                    style={{
                      color: feature.variant === "tile-dark" || feature.variant === "tile-brand" || feature.variant === "tile-accent"
                        ? "rgba(255,255,255,0.7)"
                        : "var(--text-2)",
                    }}
                  >
                    {feature.desc}
                  </p>
                </div>
                {i === 0 && <BorderBeam colorFrom="var(--brand)" colorTo="var(--accent)" duration={14} />}
              </MagneticCard>
            ))}
          </div>
        </div>
      </Reveal>

      {/* Wildcard — Eligibility Flow */}
      <Reveal className="py-24" style={{ background: "var(--surface-2)" }}>
        <div className="max-w-6xl mx-auto px-6 md:px-12">
          <div className="text-center mb-16">
            <Eyebrow icon={<Icon icon="lucide:filter" className="w-3.5 h-3.5" />}>
              How it works
            </Eyebrow>
            <DisplayHeading level={2}>Select a product class. See who ships it.</DisplayHeading>
            <p className="text-lg mt-4 max-w-xl mx-auto" style={{ color: "var(--text-2)" }}>
              Tap a commodity type. Watch ineligible carriers disappear in real time.
            </p>
          </div>
          <EligibilityFlow />
        </div>
      </Reveal>

      {/* Stats */}
      <Reveal className="py-24">
        <div className="max-w-6xl mx-auto px-6 md:px-12">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
            {STATS.map((stat, i) => (
              <div
                key={stat.label}
                className="card tile-feature rounded-3xl p-8 text-center scroll-fade-in"
                style={{ animationDelay: `${i * 0.08}s` }}
              >
                <div className="text-5xl md:text-7xl font-bold tabular-nums">
                  <StatCounter
                    value={stat.value}
                    suffix={stat.suffix}
                    decimalPlaces={stat.decimals || 0}
                    className="text-gradient"
                  />
                </div>
                <p className="text-sm mt-3 font-medium" style={{ color: "var(--text-2)" }}>
                  {stat.label}
                </p>
              </div>
            ))}
          </div>
        </div>
      </Reveal>

      {/* Pricing */}
      <Reveal id="pricing" className="py-24" style={{ background: "var(--surface-2)" }}>
        <div className="max-w-6xl mx-auto px-6 md:px-12">
          <div className="text-center mb-16">
            <Eyebrow accent>Pricing</Eyebrow>
            <DisplayHeading level={2}>Simple. Transparent.</DisplayHeading>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <PricingTier
              name="Starter"
              price="$49"
              period="/mo"
              description="For brands shipping under 500 packages monthly."
              features={[
                "Up to 500 labels/mo",
                "5 carrier connections",
                "Eligibility filtering",
                "Email alerts",
                "Shopify integration",
              ]}
              cta={
                <Link to="/register">
                  <button className="btn-secondary w-full cursor-pointer">Get started</button>
                </Link>
              }
            />
            <div className="relative">
              <PricingTier
                name="Growth"
                price="$149"
                period="/mo"
                description="For scaling brands with regulated product lines."
                featured
                badge="Most popular"
                features={[
                  "Up to 5,000 labels/mo",
                  "20 carrier connections",
                  "AI commodity classification",
                  "Real-time change alerts",
                  "Shopify + Amazon ingest",
                  "Priority support",
                ]}
                cta={
                  <Link to="/register">
                    <ShimmerButton
                      background="var(--brand)"
                      shimmerColor="#ffffff"
                      className="btn-primary w-full"
                    >
                      Start free trial
                    </ShimmerButton>
                  </Link>
                }
                className="relative overflow-hidden"
              />
              <BorderBeam colorFrom="var(--brand)" colorTo="var(--accent)" duration={14} />
            </div>
            <PricingTier
              name="Enterprise"
              price="$499"
              period="/mo"
              description="For high-volume shippers with complex compliance needs."
              features={[
                "Unlimited labels",
                "40+ carrier connections",
                "Custom eligibility rules",
                "Dedicated compliance team",
                "API access",
                "SLA guarantee",
              ]}
              cta={
                <Link to="/register">
                  <button className="btn-secondary w-full cursor-pointer">Contact sales</button>
                </Link>
              }
            />
          </div>
        </div>
      </Reveal>

      {/* Testimonials */}
      <Reveal className="py-24">
        <div className="max-w-6xl mx-auto px-6 md:px-12">
          <div className="text-center mb-16">
            <Eyebrow>From the field</Eyebrow>
            <DisplayHeading level={2}>Brands that ship with confidence.</DisplayHeading>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {TESTIMONIALS.map((t, i) => (
              <MagneticCard key={t.name} intensity={3} className="scroll-fade-in" style={{ animationDelay: `${i * 0.08}s` }}>
                <TestimonialCard
                  quote={t.quote}
                  name={t.name}
                  role={t.role}
                  avatar={t.avatar}
                />
              </MagneticCard>
            ))}
          </div>
        </div>
      </Reveal>

      {/* FAQ */}
      <Reveal id="faq" className="py-24" style={{ background: "var(--surface-2)" }}>
        <div className="max-w-3xl mx-auto px-6 md:px-12">
          <div className="text-center mb-16">
            <Eyebrow>FAQ</Eyebrow>
            <DisplayHeading level={2}>Questions. Answered.</DisplayHeading>
          </div>
          <div className="divide-y" style={{ borderColor: "var(--hairline)" }}>
            {FAQS.map((faq, i) => (
              <FAQRow key={i} question={faq.q} answer={faq.a} />
            ))}
          </div>
        </div>
      </Reveal>

      {/* Final CTA */}
      <Reveal className="py-32">
        <div className="max-w-6xl mx-auto px-6 md:px-12">
          <div className="tile-dark card rounded-3xl p-12 md:p-20 text-center relative overflow-hidden">
            <h2 className="text-3xl md:text-5xl font-bold tracking-tight text-white mb-4">
              Start shipping compliant. <span className="text-gradient">Today.</span>
            </h2>
            <p className="text-lg mb-10" style={{ color: "rgba(255,255,255,0.6)" }}>
              Set up in under two minutes. No credit card required.
            </p>
            <Link to="/register">
              <ShimmerButton
                background="var(--brand)"
                shimmerColor="#ffffff"
                className="btn-primary text-lg px-10 py-4"
              >
                Create free account
              </ShimmerButton>
            </Link>
          </div>
        </div>
      </Reveal>

      {/* Footer */}
      <footer className="py-16 border-t" style={{ borderColor: "var(--hairline)" }}>
        <div className="max-w-6xl mx-auto px-6 md:px-12">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
            <div>
              <p className="text-lg font-bold tracking-tight mb-4" style={{ color: "var(--text-1)" }}>RouteRight</p>
              <p className="text-sm" style={{ color: "var(--text-2)" }}>
                Compliance-aware shipping for regulated goods.
              </p>
            </div>
            <div>
              <p className="text-xs uppercase tracking-widest font-semibold mb-4" style={{ color: "var(--text-2)" }}>Product</p>
              <ul className="space-y-2 text-sm" style={{ color: "var(--text-2)" }}>
                <li><a href="#features" className="cursor-pointer hover:opacity-80">Features</a></li>
                <li><a href="#pricing" className="cursor-pointer hover:opacity-80">Pricing</a></li>
                <li><a href="#faq" className="cursor-pointer hover:opacity-80">FAQ</a></li>
              </ul>
            </div>
            <div>
              <p className="text-xs uppercase tracking-widest font-semibold mb-4" style={{ color: "var(--text-2)" }}>Legal</p>
              <ul className="space-y-2 text-sm" style={{ color: "var(--text-2)" }}>
                <li><span className="cursor-pointer hover:opacity-80">Privacy</span></li>
                <li><span className="cursor-pointer hover:opacity-80">Terms</span></li>
                <li><span className="cursor-pointer hover:opacity-80">Compliance</span></li>
              </ul>
            </div>
            <div>
              <p className="text-xs uppercase tracking-widest font-semibold mb-4" style={{ color: "var(--text-2)" }}>Connect</p>
              <div className="flex gap-4">
                <Icon icon="lucide:twitter" className="w-5 h-5 cursor-pointer" style={{ color: "var(--text-2)" }} />
                <Icon icon="lucide:linkedin" className="w-5 h-5 cursor-pointer" style={{ color: "var(--text-2)" }} />
                <Icon icon="lucide:github" className="w-5 h-5 cursor-pointer" style={{ color: "var(--text-2)" }} />
              </div>
            </div>
          </div>
          <div className="mt-12 pt-8 border-t text-center" style={{ borderColor: "var(--hairline)" }}>
            <p className="text-xs" style={{ color: "var(--text-2)" }}>
              © 2024 RouteRight. All rights reserved.
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}