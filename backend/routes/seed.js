import { Router } from "express";
import prisma from "../config/db.js";

const router = Router();

router.post("/", async (req, res) => {
  try {
    const existingCarriers = await prisma.carrier.count();
    if (existingCarriers > 0) {
      return res.json({ message: "Database already seeded" });
    }

    const carriers = [
      { name: "FedEx Ground", code: "FEDEX_GROUND", type: "NATIONAL", baseRate: 2.5 },
      { name: "FedEx Express", code: "FEDEX_EXPRESS", type: "NATIONAL", baseRate: 4.2 },
      { name: "UPS Ground", code: "UPS_GROUND", type: "NATIONAL", baseRate: 2.4 },
      { name: "UPS 2-Day Air", code: "UPS_2DAY", type: "NATIONAL", baseRate: 5.1 },
      { name: "USPS Priority", code: "USPS_PRIORITY", type: "NATIONAL", baseRate: 1.8 },
      { name: "USPS First Class", code: "USPS_FIRST", type: "NATIONAL", baseRate: 1.2 },
      { name: "DHL Express", code: "DHL_EXPRESS", type: "NATIONAL", baseRate: 4.8 },
      { name: "OnTrac", code: "ONTRAC", type: "REGIONAL", baseRate: 1.9 },
      { name: "LSO (Lone Star)", code: "LSO", type: "REGIONAL", baseRate: 2.0 },
      { name: "Spee-Dee Delivery", code: "SPEEDEE", type: "REGIONAL", baseRate: 1.7 },
      { name: "GLS US", code: "GLS_US", type: "REGIONAL", baseRate: 2.1 },
      { name: "Veho", code: "VEHO", type: "REGIONAL", baseRate: 2.3 },
    ];

    for (const c of carriers) {
      const carrier = await prisma.carrier.create({ data: c });

      const commodityTypes = ["GENERAL", "SUPPLEMENTS", "CBD", "ALCOHOL", "HAZMAT"];
      for (const ct of commodityTypes) {
        let eligible = true;
        let endorsements = [];
        let restrictions = null;

        if (ct === "HAZMAT") {
          eligible = ["FEDEX_GROUND", "UPS_GROUND", "DHL_EXPRESS"].includes(c.code);
          if (eligible) endorsements = ["HAZMAT-CERTIFIED", "DOT-COMPLIANT"];
          else restrictions = "Carrier does not accept hazardous materials";
        }
        if (ct === "ALCOHOL") {
          eligible = ["FEDEX_GROUND", "FEDEX_EXPRESS", "UPS_GROUND", "UPS_2DAY", "GLS_US"].includes(c.code);
          if (eligible) endorsements = ["ADULT-SIG-REQUIRED", "STATE-LICENSE-CHECK"];
          else restrictions = "Carrier does not ship alcohol";
        }
        if (ct === "CBD") {
          eligible = !["USPS_PRIORITY", "USPS_FIRST"].includes(c.code);
          if (eligible) endorsements = ["HEMP-COMPLIANT"];
          else restrictions = "USPS restricts CBD shipments";
        }
        if (ct === "SUPPLEMENTS") {
          eligible = true;
          endorsements = ["DSHEA-NOTICE"];
        }
        if (ct === "GENERAL") {
          eligible = true;
        }

        await prisma.carrierEligibility.create({
          data: {
            carrierId: carrier.id,
            commodityType: ct,
            eligible,
            endorsements,
            restrictions,
          },
        });
      }
    }

    return res.status(201).json({ message: "Seeded 12 carriers with eligibility rules" });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

export default router;