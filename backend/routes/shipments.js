import { Router } from "express";
import prisma from "../config/db.js";
import { authenticateToken } from "../middleware/auth.js";

const router = Router();

router.use(authenticateToken);

router.get("/", async (req, res) => {
  try {
    const shipments = await prisma.shipment.findMany({
      where: { userId: req.user.id },
      include: {
        order: { include: { product: true } },
        carrier: true,
        label: true,
      },
      orderBy: { createdAt: "desc" },
    });
    return res.json(shipments);
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

router.post("/", async (req, res) => {
  try {
    const { orderId, carrierId } = req.body;

    if (!orderId || !carrierId) {
      return res.status(400).json({ error: "orderId and carrierId are required" });
    }

    const order = await prisma.order.findFirst({
      where: { id: orderId, userId: req.user.id },
      include: { product: true },
    });
    if (!order) {
      return res.status(404).json({ error: "Order not found" });
    }

    const eligibility = await prisma.carrierEligibility.findFirst({
      where: {
        carrierId,
        commodityType: order.product.commodityType,
        eligible: true,
      },
    });
    if (!eligibility) {
      return res.status(400).json({ error: "Carrier is not eligible for this commodity type" });
    }

    const carrier = await prisma.carrier.findFirst({ where: { id: carrierId, userId: req.user.id } });
    const rate = carrier.baseRate * order.product.weight * order.quantity;

    const shipment = await prisma.shipment.create({
      data: {
        userId: req.user.id,
        orderId,
        carrierId,
        rate: Math.round(rate * 100) / 100,
        trackingNumber: `RR${Date.now()}${Math.random().toString(36).slice(2, 6).toUpperCase()}`,
      },
      include: { carrier: true, order: { include: { product: true } } },
    });

    await prisma.order.update({
      where: { id: orderId, userId: req.user.id },
      data: { status: "PROCESSING" },
    });

    return res.status(201).json(shipment);
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

router.get("/:id", async (req, res) => {
  try {
    const shipment = await prisma.shipment.findFirst({
      where: { id: req.params.id, userId: req.user.id },
      include: {
        order: { include: { product: true } },
        carrier: { include: { eligibilities: true } },
        label: true,
      },
    });
    if (!shipment) {
      return res.status(404).json({ error: "Shipment not found" });
    }
    return res.json(shipment);
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

router.post("/:id/label", async (req, res) => {
  try {
    const shipment = await prisma.shipment.findFirst({
      where: { id: req.params.id, userId: req.user.id },
      include: {
        order: { include: { product: true } },
        carrier: { include: { eligibilities: true } },
      },
    });
    if (!shipment) {
      return res.status(404).json({ error: "Shipment not found" });
    }

    const eligibility = shipment.carrier.eligibilities.find(
      (e) => e.commodityType === shipment.order.product.commodityType
    );

    const endorsements = eligibility ? eligibility.endorsements : [];
    const regulatoryMarks = [];

    const ct = shipment.order.product.commodityType;
    if (ct === "HAZMAT") regulatoryMarks.push("DOT-HAZMAT", "UN-NUMBER-REQUIRED");
    if (ct === "ALCOHOL") regulatoryMarks.push("ADULT-SIGNATURE-REQUIRED", "STATE-LICENSE-VERIFIED");
    if (ct === "CBD") regulatoryMarks.push("HEMP-DERIVED-COMPLIANT", "THC-BELOW-0.3PCT");
    if (ct === "SUPPLEMENTS") regulatoryMarks.push("DSHEA-COMPLIANT", "NOT-FDA-EVALUATED");

    const label = await prisma.label.create({
      data: {
        shipmentId: shipment.id,
        labelUrl: `/labels/${shipment.id}.pdf`,
        endorsements,
        regulatoryMarks,
      },
    });

    await prisma.shipment.update({
      where: { id: shipment.id, userId: req.user.id },
      data: { status: "LABEL_GENERATED" },
    });

    return res.status(201).json(label);
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

export default router;