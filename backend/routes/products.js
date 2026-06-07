import { Router } from "express";
import prisma from "../config/db.js";
import { authenticateToken } from "../middleware/auth.js";

const router = Router();

router.use(authenticateToken);

router.get("/", async (req, res) => {
  try {
    const products = await prisma.product.findMany({
      where: { userId: req.user.id },
      orderBy: { createdAt: "desc" },
    });
    return res.json(products);
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

router.post("/", async (req, res) => {
  try {
    const { name, sku, commodityType, weight, description, regulatoryNotes } = req.body;

    if (!name || !sku || !weight) {
      return res.status(400).json({ error: "Name, SKU, and weight are required" });
    }

    const product = await prisma.product.create({
      data: {
        userId: req.user.id,
        name,
        sku,
        commodityType: commodityType || "GENERAL",
        weight: parseFloat(weight),
        description: description || null,
        regulatoryNotes: regulatoryNotes || null,
      },
    });
    return res.status(201).json(product);
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

router.get("/:id", async (req, res) => {
  try {
    const product = await prisma.product.findFirst({
      where: { id: req.params.id, userId: req.user.id },
    });
    if (!product) {
      return res.status(404).json({ error: "Product not found" });
    }
    return res.json(product);
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

router.put("/:id", async (req, res) => {
  try {
    const { name, sku, commodityType, weight, description, regulatoryNotes } = req.body;

    const existing = await prisma.product.findFirst({
      where: { id: req.params.id, userId: req.user.id },
    });
    if (!existing) {
      return res.status(404).json({ error: "Product not found" });
    }

    const product = await prisma.product.update({
      where: { id: req.params.id, userId: req.user.id },
      data: {
        ...(name && { name }),
        ...(sku && { sku }),
        ...(commodityType && { commodityType }),
        ...(weight && { weight: parseFloat(weight) }),
        ...(description !== undefined && { description }),
        ...(regulatoryNotes !== undefined && { regulatoryNotes }),
      },
    });
    return res.json(product);
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

router.delete("/:id", async (req, res) => {
  try {
    const existing = await prisma.product.findFirst({
      where: { id: req.params.id, userId: req.user.id },
    });
    if (!existing) {
      return res.status(404).json({ error: "Product not found" });
    }

    await prisma.product.delete({ where: { id: req.params.id, userId: req.user.id } });
    return res.json({ message: "Product deleted" });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

export default router;