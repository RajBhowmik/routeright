import { Router } from "express";
import prisma from "../config/db.js";
import { authenticateToken } from "../middleware/auth.js";

const router = Router();

router.use(authenticateToken);

router.get("/", async (req, res) => {
  try {
    const alerts = await prisma.alert.findMany({
      where: { userId: req.user.id },
      include: { carrier: { select: { name: true, code: true } } },
      orderBy: { createdAt: "desc" },
      take: 50,
    });
    return res.json(alerts);
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

router.put("/:id/read", async (req, res) => {
  try {
    const existing = await prisma.alert.findFirst({
      where: { id: req.params.id, userId: req.user.id },
    });
    if (!existing) {
      return res.status(404).json({ error: "Alert not found" });
    }

    const alert = await prisma.alert.update({
      where: { id: req.params.id, userId: req.user.id },
      data: { read: true },
    });
    return res.json(alert);
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

export default router;