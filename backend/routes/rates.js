import { Router } from "express";
import prisma from "../config/db.js";
import { authenticateToken } from "../middleware/auth.js";

const router = Router();

router.use(authenticateToken);

router.post("/shop", async (req, res) => {
  try {
    const { orderId } = req.body;

    if (!orderId) {
      return res.status(400).json({ error: "orderId is required" });
    }

    const order = await prisma.order.findFirst({
      where: { id: orderId, userId: req.user.id },
      include: { product: true },
    });
    if (!order) {
      return res.status(404).json({ error: "Order not found" });
    }

    const eligibilities = await prisma.carrierEligibility.findMany({
      where: {
        commodityType: order.product.commodityType,
        eligible: true,
      },
      include: { carrier: true },
    });

    const rates = eligibilities
      .filter((e) => e.carrier.active)
      .map((e) => {
        const baseRate = e.carrier.baseRate * order.product.weight * order.quantity;
        const zoneMultiplier = 1 + Math.random() * 0.3;
        const rate = Math.round(baseRate * zoneMultiplier * 100) / 100;

        return {
          carrierId: e.carrier.id,
          carrierName: e.carrier.name,
          carrierCode: e.carrier.code,
          carrierType: e.carrier.type,
          rate,
          endorsements: e.endorsements,
          restrictions: e.restrictions,
          estimatedDays: e.carrier.type === "NATIONAL" ? Math.floor(Math.random() * 3) + 2 : Math.floor(Math.random() * 4) + 3,
        };
      })
      .sort((a, b) => a.rate - b.rate);

    return res.json({
      orderId: order.id,
      commodityType: order.product.commodityType,
      totalEligibleCarriers: rates.length,
      rates,
    });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

export default router;