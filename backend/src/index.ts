import express, { Application, Request, Response } from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import dotenv from "dotenv";

// Extend Request interface to include rawBody
declare global {
  namespace Express {
    interface Request {
      rawBody?: Buffer;
    }
  }
}
import {
  AffordabilityRequest,
  AffordabilityResponse,
  WebhookUpdate,
  ErrorResponse,
  EligibleOffer,
  SSEUpdate,
} from "./types";
import {
  calculateEMI,
  calculateDBR,
  calculateAffordabilityScore,
  getAffordabilityLevel,
  getAffordabilityTip,
  isOfferEligible,
  calculateSuitabilityScore,
  generateRecommendationReason,
  verifySignature,
  isTimestampValid,
  validateAffordabilityRequest,
  validateWebhookUpdate,
  delay,
} from "./utils";
import { dataStore } from "./store";
import WebhookService from "./webhook";

// Load environment variables
dotenv.config();

const app: Application = express();
const PORT = 3001;

// Initialize webhook service
const webhookService = new WebhookService(dataStore);

// Middleware
app.use(helmet()); // Security headers
app.use(cors()); // Enable CORS
app.use(morgan("combined")); // Logging

// Parse JSON for most routes
app.use(express.json({ limit: "10mb" }));

// Rate limiting middleware
const rateLimitMiddleware = (limitPerMinute: number) => {
  return (req: Request, res: Response, next: Function): void => {
    const clientIP = req.ip || req.connection.remoteAddress || "unknown";
    const key = `rate_limit_${req.path}_${clientIP}`;

    if (!dataStore.checkRateLimit(key, limitPerMinute)) {
      res.status(429).json({
        error: "RATE_LIMIT_EXCEEDED",
        message: `Rate limit exceeded. Maximum ${limitPerMinute} requests per minute.`,
      });
      return;
    }

    next();
  };
};

// Health check
app.get("/", (req: Request, res: Response) => {
  res.json({
    status: "OK",
    message: "Loan Recommendation API",
    timestamp: new Date().toISOString(),
  });
});

// GET /api/offers - Get all loan offers
app.get("/api/offers", async (req: Request, res: Response) => {
  try {
    await delay(1000);
    ``;
    const offers = dataStore.getAllOffers();
    res.json(offers);
  } catch (error) {
    console.error("Error fetching offers:", error);
    res.status(500).json({
      error: "INTERNAL_ERROR",
      message: "Failed to fetch offers",
    });
  }
});

// POST /api/affordability - Calculate affordability and get recommendations
app.post(
  "/api/affordability",
  rateLimitMiddleware(30),
  async (req: Request, res: Response): Promise<any> => {
    try {
      const requestData: AffordabilityRequest = req.body;
      await delay(1000);
      // Validate input
      const validationErrors = validateAffordabilityRequest(requestData);
      if (validationErrors.length > 0) {
        return res.status(400).json({
          error: "VALIDATION_ERROR",
          message: "Invalid input data",
          details: validationErrors,
        });
      }

      const {
        monthlySalaryAED,
        existingLoanPaymentsAED,
        desiredLoanAmtAED,
        tenorMonths,
      } = requestData;

      // Get all offers
      const allOffers = dataStore.getAllOffers();

      // Calculate EMI for the desired loan
      const avgAPR =
        allOffers.reduce((sum, offer) => sum + offer.interestAPR, 0) /
        allOffers.length;
      const estimatedEMI = calculateEMI(desiredLoanAmtAED, avgAPR, tenorMonths);

      // Calculate DBR and affordability score
      const dbr = calculateDBR(
        existingLoanPaymentsAED,
        estimatedEMI,
        monthlySalaryAED
      );
      const affordabilityScore = calculateAffordabilityScore(dbr);

      // Filter eligible offers and calculate their EMIs
      const eligibleOffers: EligibleOffer[] = allOffers
        .filter(
          (offer) =>
            isOfferEligible(offer, monthlySalaryAED) &&
            tenorMonths <= offer.maxTenorMonths
        )
        .map((offer) => {
          const offerEMI = calculateEMI(
            desiredLoanAmtAED,
            offer.interestAPR,
            tenorMonths
          );
          const suitabilityScore = calculateSuitabilityScore(
            offer,
            offerEMI,
            monthlySalaryAED,
            desiredLoanAmtAED
          );

          return {
            ...offer,
            estimatedEMI: Math.round(offerEMI * 100) / 100,
            suitabilityScore,
            whyRecommended: generateRecommendationReason(
              offer,
              suitabilityScore,
              monthlySalaryAED
            ),
          };
        })
        .sort((a, b) => b.suitabilityScore - a.suitabilityScore); // Sort by suitability score

      const response: AffordabilityResponse = {
        affordabilityScore: Math.round(affordabilityScore * 100) / 100,
        dbr: Math.round(dbr * 10000) / 100, // Convert to percentage with 2 decimal places
        emiAED: Math.round(estimatedEMI * 100) / 100,
        eligibleOffers,
      };

      res.json(response);
    } catch (error) {
      console.error("Error calculating affordability:", error);
      res.status(500).json({
        error: "INTERNAL_ERROR",
        message: "Failed to calculate affordability",
      });
    }
  }
);

// POST /api/partner/webhook - Partner webhook for offer updates
app.post("/api/partner/webhook", (req: Request, res: Response): any => {
  console.log("random logsdfadf");
  return webhookService.handleWebhook(req, res);
});

// GET /api/updates/stream - SSE endpoint for real-time updates
app.get("/api/updates/stream", (req: Request, res: Response) => {
  // Set SSE headers
  res.writeHead(200, {
    "Content-Type": "text/event-stream",
    "Cache-Control": "no-cache",
    Connection: "keep-alive",
    "Access-Control-Allow-Origin": req.headers.origin || "*",
    "Access-Control-Allow-Credentials": "true",
  });

  // Send initial connection message
  res.write(
    `data: ${JSON.stringify({
      type: "CONNECTED",
      timestamp: new Date().toISOString(),
      message: "Connected to loan offers update stream",
    })}\n\n`
  );

  // Add client to SSE subscribers
  const clientId = Math.random().toString(36).substring(7);
  const sendUpdate = (update: SSEUpdate) => {
    try {
      res.write(`data: ${JSON.stringify(update)}\n\n`);
    } catch (error) {
      console.error(`Error sending SSE update to client ${clientId}:`, error);
    }
  };

  dataStore.addSSEClient(sendUpdate);

  // Handle client disconnect
  req.on("close", () => {
    dataStore.removeSSEClient(sendUpdate);
    console.log(`SSE client ${clientId} disconnected`);
  });

  req.on("error", (error) => {
    console.error(`SSE client ${clientId} error:`, error);
    dataStore.removeSSEClient(sendUpdate);
  });
});

// Start server
app.listen(PORT, () => {
  console.log(`🚀 Loan Recommendation API Server running on port ${PORT}`);
  console.log(`📊 Available endpoints:`);
  console.log(`   GET  /api/offers - Get all loan offers`);
  console.log(`   POST /api/affordability - Calculate loan affordability`);
  console.log(`   POST /api/partner/webhook - Partner webhook for updates`);
  console.log(`   GET  /api/updates/stream - Real-time updates via SSE`);
});
