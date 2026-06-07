import { Router } from "express";
import prisma from "../config/db.js";
import { authenticateToken } from "../middleware/auth.js";

const router = Router();

router.use(authenticateToken);

router.get("/", async (req, res) => {
  try {
    const orders = await prisma.order.findMany({
      where: { userId: req.user.id },
      include: { product: true, shipment: true },
      orderBy: { createdAt: "desc" },
    });
    return res.json(orders);
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

router.post("/", async (req, res) => {
  try {
    const {
      productId,
      source,
      externalOrderId,
      recipientName,
      recipientAddress,
      recipientCity,
      recipientState,
      recipientZip,
      quantity,
    } = req.body;

    if (!productId || !recipientName || !recipientAddress || !recipientCity || !recipientState || !recipientZip) {
      return res.status(400).json({ error: "Product and full recipient address are required" });
    }

    const product = await prisma.product.findFirst({
      where: { id: productId, userId: req.user.id },
    });
    if (!product) {
      return res.status(404).json({ error: "Product not found" });
    }

    const order = await prisma.order.create({
      data: {
        userId: req.user.id,
        productId,
        source: source || "MANUAL",
        externalOrderId: externalOrderId || null,
        recipientName,
        recipientAddress,
        recipientCity,
        recipientState,
        recipientZip,
        quantity: quantity || 1,
      },
      include: { product: true },
    });
    return res.status(201).json(order);
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

router.get("/:id", async (req, res) => {
  try {
    const order = await prisma.order.findFirst({
      where: { id: req.params.id, userId: req.user.id },
      include: { product: true, shipment: { include: { carrier: true, label: true } } },
    });
    if (!order) {
      return res.status(404).json({ error: "Order not found" });
    }
    return res.json(order);
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

router.put("/:id", async (req, res) => {
  try {
    const { recipientName, recipientAddress, recipientCity, recipientState, recipientZip, quantity, status } = req.body;

    const existing = await prisma.order.findFirst({
      where: { id: req.params.id, userId: req.user.id },
    });
    if (!existing) {
      return res.status(404).json({ error: "Order not found" });
    }

    const order = await prisma.order.update({
      where: { id: req.params.id, userId: req.user.id },
      data: {
        ...(recipientName && { recipientName }),
        ...(recipientAddress && { recipientAddress }),
        ...(recipientCity && { recipientCity }),
        ...(recipientState && { recipientState }),
        ...(recipientZip && { recipientZip }),
        ...(quantity && { quantity }),
        ...(status && { status }),
      },
      include: { product: true },
    });
    return res.json(order);
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

router.delete("/:id", async (req, res) => {
  try {
    const existing = await prisma.order.findFirst({
      where: { id: req.params.id, userId: req.user.id },
    });
    if (!existing) {
      return res.status(404).json({ error: "Order not found" });
    }

    await prisma.order.delete({ where: { id: req.params.id, userId: req.user.id } });
    return res.json({ message: "Order deleted" });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

router.post("/ingest/shopify", async (req, res) => {
  try {
    const { orders: shopifyOrders } = req.body;

    if (!shopifyOrders || !Array.isArray(shopifyOrders)) {
      return res.status(400).json({ error: "orders array is required" });
    }

    const created = [];
    for (const so of shopifyOrders) {
      const { productId, externalOrderId, recipientName, recipientAddress, recipientCity, recipientState, recipientZip, quantity } = so;

      const product = await prisma.product.findFirst({
        where: { id: productId, userId: req.user.id },
      });
      if (!product) continue;

      const order = await prisma.order.create({
        data: {
          userId: req.user.id,
          productId,
          source: "SHOPIFY",
          externalOrderId: externalOrderId || null,
          recipientName,
          recipientAddress,
          recipientCity,
          recipientState,
          recipientZip,
          quantity: quantity || 1,
        },
      });
      created.push(order);
    }

    return res.status(201).json({ imported: created.length, orders: created });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

router.post("/ingest/amazon", async (req, res) => {
  try {
    const { orders: amazonOrders } = req.body;

    if (!amazonOrders || !Array.isArray(amazonOrders)) {
      return res.status(400).json({ error: "orders array is required" });
    }

    const created = [];
    for (const ao of amazonOrders) {
      const { productId, externalOrderId, recipientName, recipientAddress, recipientCity, recipientState, recipientZip, quantity } = ao;

      const product = await prisma.product.findFirst({
        where: { id: productId, userId: req.user.id },
      });
      if (!product) continue;

      const order = await prisma.order.create({
        data: {
          userId: req.user.id,
          productId,
          source: "AMAZON",
          externalOrderId: externalOrderId || null,
          recipientName,
          recipientAddress,
          recipientCity,
          recipientState,
          recipientZip,
          quantity: quantity || 1,
        },
      });
      created.push(order);
    }

    return res.status(201).json({ imported: created.length, orders: created });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

export default router;