// Core data types
export interface LoanOffer {
  id: string;
  bankId: string;
  bank: string;
  productType: string;
  minSalary: number;
  maxTenorMonths: number;
  interestAPR: number;
  maxLoanAmount: number;
  processingFee: string | number;
  features: string[];
  lastUpdated?: string;
}

export interface EligibleOffer extends LoanOffer {
  estimatedEMI: number;
  suitabilityScore: number;
  whyRecommended: string;
}

// API Request/Response types
export interface AffordabilityRequest {
  monthlySalaryAED: number;
  existingLoanPaymentsAED: number;
  desiredLoanAmtAED: number;
  tenorMonths: number;
}

export interface AffordabilityResponse {
  affordabilityScore: number;
  dbr: number;
  emiAED: number;
  eligibleOffers: EligibleOffer[];
}

// Webhook types
export interface WebhookUpdate {
  id: string;
  bankId: string;
  interestAPR?: number;
  maxTenorMonths?: number;
}

export interface WebhookRequest {
  updates: WebhookUpdate[];
}

export interface WebhookHeaders {
  "x-api-key": string;
  "x-idempotency-key": string;
  "x-timestamp": string;
  "x-signature": string;
}

// Partner configuration
export interface PartnerConfig {
  apiKey: string;
  allowedBankIds: string[];
  secret: string;
  rateLimit: number;
}

// Error response type
export interface ErrorResponse {
  error: string;
  message: string;
  details?: any;
}

// Rate limiting types
export interface RateLimitEntry {
  count: number;
  resetTime: number;
}

export interface IdempotencyEntry {
  timestamp: number;
  response: any;
}

// SSE Update types
export interface SSEUpdate {
  type: "OFFERS_UPDATED";
  timestamp: string;
  updatedOffers: string[];
}

// Affordability calculation enums
export enum AffordabilityLevel {
  EXCELLENT = "Excellent",
  GOOD = "Good",
  NEEDS_ATTENTION = "Needs Attention",
}
