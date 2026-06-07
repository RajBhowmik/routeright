import { Router } from "express";
import Anthropic from "@anthropic-ai/sdk";
import { authenticateToken } from "../middleware/auth.js";

const router = Router();

router.use(authenticateToken);

const anthropic = process.env.ANTHROPIC_API_KEY
  ? new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY })
  : null;

router.post("/classify", async (req, res) => {
  try {
    const { productName, description } = req.body;

    if (!productName) {
      return res.status(400).json({ error: "productName is required" });
    }

    if (!anthropic) {
      const name = productName.toLowerCase();
      let commodityType = "GENERAL";
      if (name.includes("cbd") || name.includes("hemp") || name.includes("cannabidiol")) commodityType = "CBD";
      else if (name.includes("alcohol") || name.includes("wine") || name.includes("beer") || name.includes("spirits") || name.includes("whiskey") || name.includes("vodka")) commodityType = "ALCOHOL";
      else if (name.includes("supplement") || name.includes("vitamin") || name.includes("protein") || name.includes("probiotic")) commodityType = "SUPPLEMENTS";
      else if (name.includes("hazmat") || name.includes("flammable") || name.includes("chemical") || name.includes("lithium") || name.includes("aerosol")) commodityType = "HAZMAT";

      return res.json({
        commodityType,
        confidence: 0.7,
        reasoning: "Classified by keyword matching (API key not configured)",
      });
    }

    const message = await anthropic.messages.create({
      model: "claude-sonnet-4-6",
      max_tokens: 256,
      messages: [
        {
          role: "user",
          content: `Classify this product into exactly one commodity type for US shipping compliance.

Product name: ${productName}
${description ? `Description: ${description}` : ""}

Commodity types:
- GENERAL: Standard goods, no special handling
- SUPPLEMENTS: Dietary supplements, vitamins, protein powders
- CBD: CBD/hemp-derived products
- ALCOHOL: Alcoholic beverages
- HAZMAT: Hazardous materials (flammable, corrosive, lithium batteries, aerosols)

Respond in JSON format:
{"commodityType": "TYPE", "confidence": 0.0-1.0, "reasoning": "brief explanation"}`,
        },
      ],
    });

    const text = message.content[0].text;
    const jsonMatch = text.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      const result = JSON.parse(jsonMatch[0]);
      return res.json(result);
    }

    return res.json({ commodityType: "GENERAL", confidence: 0.5, reasoning: "Could not parse AI response" });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

export default router;