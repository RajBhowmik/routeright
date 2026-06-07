import { Router } from "express";
import prisma from "../config/db.js";
import { authenticateToken } from "../middleware/auth.js";

const router = Router();

router.use(authenticateToken);

router.get("/", async (req, res) => {
  try {
    const carriers = await prisma.carrier.findMany({
      where: { active: true },
      include: { eligibilities: true },
      orderBy: { name: "asc" },
    });
    return res.json(carriers);
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

router.get("/eligible", async (req, res) => {
  try {
    const { commodityType } = req.query;

    if (!commodityType) {
      return res.status(400).json({ error: "commodityType query parameter is required" });
    }

    const eligibilities = await prisma.carrierEligibility.findMany({
      where: {
        commodityType,
        eligible: true,
      },
      include: {
        carrier: true,
      },
    });

    const carriers = eligibilities.map((e) => ({
      ...e.carrier,
      endorsements: e.endorsements,
      restrictions: e.restrictions,
    }));

    return res.json(carriers);
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

router.get("/:id", async (req, res) => {
  try {
    const carrier = await prisma.carrier.findFirst({
      where: { id: req.params.id, userId: req.user.id },
      include: { eligibilities: true },
    });
    if (!carrier) {
      return res.status(404).json({ error: "Carrier not found" });
    }
    return res.json(carrier);
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

export default router;