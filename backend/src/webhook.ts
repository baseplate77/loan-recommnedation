import crypto from "crypto";
import { Request, Response } from "express";
import { DataStore, dataStore } from "./store";

interface WebhookUpdate {
  id: string;
  bankId: string;
  interestAPR: number;
  maxTenorMonths: number;
}

interface IdempotencyRecord {
  key: string;
  timestamp: number;
  processed: boolean;
}

class WebhookService {
  private dataStore: DataStore;
  private idempotencyCache: Map<string, IdempotencyRecord> = new Map();
  private readonly IDEMPOTENCY_WINDOW_MS = 60 * 1000; // 1 minute
  private readonly SHARED_SECRET = process.env.SHARED_SECRET!;
  private readonly API_KEY = process.env.API_KEY;

  constructor(dataStore: DataStore) {
    this.dataStore = dataStore;

    // Clean up expired idempotency keys every minute
    setInterval(() => this.cleanupIdempotencyCache(), 60000);
  }

  private cleanupIdempotencyCache(): void {
    const now = Date.now();
    for (const [key, record] of this.idempotencyCache.entries()) {
      if (now - record.timestamp > this.IDEMPOTENCY_WINDOW_MS) {
        this.idempotencyCache.delete(key);
      }
    }
  }

  private verifySignature(body: string, signature: string): boolean {
    try {
      const expectedSignature = crypto
        .createHmac("sha256", this.SHARED_SECRET)
        .update(body)
        .digest("base64");

      return crypto.timingSafeEqual(
        Buffer.from(signature),
        Buffer.from(expectedSignature)
      );
    } catch (error) {
      console.error("Signature verification error:", error);
      return false;
    }
  }

  private validateTimestamp(timestamp: string): boolean {
    try {
      const requestTime = new Date(timestamp).getTime();
      const now = Date.now();
      const timeDiff = Math.abs(now - requestTime);

      // Allow requests within 5 minutes
      return timeDiff <= 5 * 60 * 1000;
    } catch (error) {
      console.error("Timestamp validation error:", error);
      return false;
    }
  }

  private checkIdempotency(key: string): boolean {
    const now = Date.now();
    const existing = this.idempotencyCache.get(key);

    if (existing) {
      // Check if within the idempotency window
      if (now - existing.timestamp <= this.IDEMPOTENCY_WINDOW_MS) {
        return existing.processed; // Return true if already processed (duplicate)
      }
    }

    // Record this request
    this.idempotencyCache.set(key, {
      key,
      timestamp: now,
      processed: true,
    });

    return false; // Not a duplicate
  }

  async handleWebhook(req: Request, res: Response): Promise<void> {
    try {
      console.log("🔥 Webhook received");
      console.log("Headers:", req.headers);
      console.log("Body:", req.body);
      console.log("Body type:", typeof req.body);

      // Validate required headers
      const apiKey = req.headers["x-api-key"] as string;
      const idempotencyKey = req.headers["x-idempotency-key"] as string;
      const timestamp = req.headers["x-timestamp"] as string;
      const signature = req.headers["x-signature"] as string;

      console.log("apiKey :", apiKey);
      console.log("idempotencyKey :", idempotencyKey);
      console.log("timestamp :", timestamp);
      console.log("signature :", signature);

      if (!apiKey || !idempotencyKey || !timestamp || !signature) {
        res.status(400).json({
          error: "Missing required headers",
          required: [
            "X-API-Key",
            "X-Idempotency-Key",
            "X-Timestamp",
            "X-Signature",
          ],
        });
        return;
      }

      // Validate API key
      if (apiKey !== this.API_KEY) {
        res.status(401).json({ error: "Invalid API key" });
        return;
      }

      // Validate timestamp
      if (!this.validateTimestamp(timestamp)) {
        res.status(400).json({ error: "Invalid or expired timestamp" });
        return;
      }

      // Check idempotency
      if (this.checkIdempotency(idempotencyKey)) {
        res.status(200).json({
          message: "Request already processed",
          idempotencyKey,
        });
        return;
      }

      // Verify signature
      const body = JSON.stringify(req.body);
      if (!this.verifySignature(body, signature)) {
        res.status(401).json({ error: "Invalid signature" });
        return;
      }

      // Process updates
      const updates: WebhookUpdate[] = req.body;

      if (!Array.isArray(updates)) {
        res.status(400).json({ error: "Body must be an array of updates" });
        return;
      }

      const processedUpdates = [];
      const errors = [];

      for (const update of updates) {
        try {
          await this.processUpdate(update);
          processedUpdates.push(update.id);
        } catch (error) {
          console.error(`Error processing update for ${update.id}:`, error);
          errors.push({
            id: update.id,
            error: error instanceof Error ? error.message : "Unknown error",
          });
        }
      }

      // Notify SSE clients about the updates
      this.dataStore.notifyOffersUpdated();

      res.status(200).json({
        message: "Webhook processed successfully",
        processedUpdates,
        errors: errors.length > 0 ? errors : undefined,
        timestamp: new Date().toISOString(),
      });
    } catch (error) {
      console.error("Webhook processing error:", error);
      res.status(500).json({
        error: "Internal server error",
        message: error instanceof Error ? error.message : "Unknown error",
      });
    }
  }

  private async processUpdate(update: WebhookUpdate): Promise<void> {
    // Validate update structure
    if (
      !update.id ||
      !update.bankId ||
      typeof update.interestAPR !== "number" ||
      typeof update.maxTenorMonths !== "number"
    ) {
      throw new Error("Invalid update structure");
    }

    // Validate ranges
    if (update.interestAPR < 0 || update.interestAPR > 1) {
      throw new Error("Interest APR must be between 0 and 1");
    }

    if (update.maxTenorMonths < 1 || update.maxTenorMonths > 360) {
      throw new Error("Max tenor months must be between 1 and 360");
    }

    // Get existing offer
    const existingOffer = this.dataStore.getOffer(update.id);
    if (!existingOffer) {
      throw new Error(`Offer with id ${update.id} not found`);
    }

    // Update the offer
    const updateData = {
      interestAPR: update.interestAPR,
      maxTenorMonths: update.maxTenorMonths,
      lastUpdated: new Date().toISOString(),
    };

    const success = this.dataStore.updateOffer(update.id, updateData);
    if (!success) {
      throw new Error(`Failed to update offer ${update.id}`);
    }

    console.log(
      `Updated offer ${update.id}: APR=${update.interestAPR}, Tenor=${update.maxTenorMonths}months`
    );
  }

  // Get webhook statistics
  getStats() {
    return {
      idempotencyCacheSize: this.idempotencyCache.size,
      idempotencyRecords: Array.from(this.idempotencyCache.entries()).map(
        ([key, record]) => ({
          key,
          timestamp: new Date(record.timestamp).toISOString(),
          processed: record.processed,
        })
      ),
    };
  }
}

export default WebhookService;
