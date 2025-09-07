import {
  LoanOffer,
  PartnerConfig,
  RateLimitEntry,
  IdempotencyEntry,
  SSEUpdate,
} from "./types";

// In-memory data store
export class DataStore {
  private offers: Map<string, LoanOffer> = new Map();
  private partners: Map<string, PartnerConfig> = new Map();
  private rateLimits: Map<string, RateLimitEntry> = new Map();
  private idempotencyCache: Map<string, IdempotencyEntry> = new Map();
  private sseClients: Set<(data: SSEUpdate) => void> = new Set();

  constructor() {
    this.initializeData();
  }

  private initializeData() {
    // Seed loan offers - realistic Indian bank data
    const seedOffers: LoanOffer[] = [
      {
        id: "hdfc-personal-loan",
        bankId: "hdfc",
        bank: "HDFC Bank",
        productType: "Personal Loan",
        minSalary: 5000,
        maxTenorMonths: 60,
        interestAPR: 0.0999,
        maxLoanAmount: 2500000,
        processingFee: 6500,
        features: [
          "10 Second Disbursal",
          "100% Digital Process",
          "Quick Disbursal",
        ],
      },
      {
        id: "icici-personal-loan",
        bankId: "icici",
        bank: "ICICI Bank",
        productType: "Personal Loan",
        minSalary: 4000,
        maxTenorMonths: 60,
        interestAPR: 0.11,
        maxLoanAmount: 2500000,
        processingFee: "Upto 2%",
        features: ["100% Digital Process", "Quick Disbursal"],
      },
      {
        id: "axis-personal-loan",
        bankId: "axis",
        bank: "Axis Bank",
        productType: "Personal Loan",
        minSalary: 3500,
        maxTenorMonths: 60,
        interestAPR: 0.0999,
        maxLoanAmount: 4000000,
        processingFee: "1% - 1.5%",
        features: ["Low Processing fee"],
      },
      {
        id: "kotak-personal-loan",
        bankId: "kotak",
        bank: "Kotak Mahindra Bank",
        productType: "Personal Loan",
        minSalary: 3000,
        maxTenorMonths: 72,
        interestAPR: 0.105,
        maxLoanAmount: 2000000,
        processingFee: "2% - 3%",
        features: ["Flexible Tenure", "Quick Approval"],
      },
      {
        id: "sbi-personal-loan",
        bankId: "sbi",
        bank: "State Bank of India",
        productType: "Personal Loan",
        minSalary: 3500,
        maxTenorMonths: 84,
        interestAPR: 0.115,
        maxLoanAmount: 2000000,
        processingFee: "1% - 2%",
        features: ["Government Bank", "Long Tenure"],
      },
      {
        id: "bajaj-personal-loan",
        bankId: "bajaj",
        bank: "Bajaj Finserv",
        productType: "Personal Loan",
        minSalary: 4500,
        maxTenorMonths: 60,
        interestAPR: 0.125,
        maxLoanAmount: 3500000,
        processingFee: "1.5% - 3%",
        features: ["High Loan Amount", "Quick Process"],
      },
    ];

    seedOffers.forEach((offer) => this.offers.set(offer.id, offer));

    // Initialize partner configurations
    const partners: PartnerConfig[] = [
      {
        apiKey: process.env.API_KEY!,
        allowedBankIds: ["hdfc", "icici", "axis", "kotak", "sbi", "bajaj"],
        secret: process.env.SHARED_SECRET!,
        rateLimit: 10,
      },
    ];

    partners.forEach((partner) => this.partners.set(partner.apiKey, partner));
  }

  // Offers management
  getAllOffers(): LoanOffer[] {
    return Array.from(this.offers.values());
  }

  // Get single offer by ID
  getOffer(id: string): LoanOffer | undefined {
    return this.offers.get(id);
  }

  // Notify SSE clients about offers update
  notifyOffersUpdated(): void {
    const update: any = {
      type: "OFFERS_UPDATED",
      timestamp: new Date().toISOString(),
      data: {
        message: "Loan offers have been updated via webhook",
      },
    };

    this.sseClients.forEach((client) => {
      try {
        client(update);
      } catch (error) {
        console.error("Error notifying SSE client:", error);
      }
    });
  }

  updateOffer(id: string, updates: Partial<LoanOffer>): boolean {
    const existing = this.offers.get(id);
    if (!existing) return false;

    const updated = { ...existing, ...updates };
    this.offers.set(id, updated);
    return true;
  }

  // Partner management
  getPartner(apiKey: string): PartnerConfig | undefined {
    return this.partners.get(apiKey);
  }

  // Rate limiting
  checkRateLimit(
    key: string,
    limit: number,
    windowMs: number = 60000
  ): boolean {
    const now = Date.now();
    const entry = this.rateLimits.get(key);

    if (!entry || now > entry.resetTime) {
      this.rateLimits.set(key, { count: 1, resetTime: now + windowMs });
      return true;
    }

    if (entry.count >= limit) {
      return false;
    }

    entry.count++;
    return true;
  }

  // Idempotency
  checkIdempotency(
    key: string,
    windowMs: number = 60000
  ): { exists: boolean; response?: any } {
    const now = Date.now();
    const entry = this.idempotencyCache.get(key);

    if (!entry || now > entry.timestamp + windowMs) {
      return { exists: false };
    }

    return { exists: true, response: entry.response };
  }

  setIdempotencyResponse(key: string, response: any): void {
    this.idempotencyCache.set(key, {
      timestamp: Date.now(),
      response,
    });
  }

  // SSE clients management
  addSSEClient(callback: (data: SSEUpdate) => void): void {
    this.sseClients.add(callback);
  }

  removeSSEClient(callback: (data: SSEUpdate) => void): void {
    this.sseClients.delete(callback);
  }

  notifySSEClients(update: SSEUpdate): void {
    this.sseClients.forEach((callback) => {
      try {
        callback(update);
      } catch (error) {
        console.error("Error notifying SSE client:", error);
        this.sseClients.delete(callback);
      }
    });
  }

  // Cleanup expired entries (should be called periodically)
  cleanup(): void {
    const now = Date.now();

    // Clean rate limits
    for (const [key, entry] of this.rateLimits.entries()) {
      if (now > entry.resetTime) {
        this.rateLimits.delete(key);
      }
    }

    // Clean idempotency cache
    const oneMinute = 60000;
    for (const [key, entry] of this.idempotencyCache.entries()) {
      if (now > entry.timestamp + oneMinute) {
        this.idempotencyCache.delete(key);
      }
    }
  }
}

export const dataStore = new DataStore();

// Cleanup every minute
setInterval(() => {
  dataStore.cleanup();
}, 60000);
