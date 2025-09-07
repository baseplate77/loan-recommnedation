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

// UI State types
export interface FormData {
  monthlySalary: string;
  existingLoans: string;
  desiredAmount: string;
  tenor: string;
}

export interface FormErrors {
  monthlySalary?: string;
  existingLoans?: string;
  desiredAmount?: string;
  tenor?: string;
}

export enum AffordabilityLevel {
  EXCELLENT = "Excellent",
  GOOD = "Good",
  NEEDS_ATTENTION = "Needs Attention",
}

export interface AffordabilityInfo {
  score: number;
  level: AffordabilityLevel;
  tip: string;
  dbr: number;
}

// Component states
export type LoadingState = "idle" | "loading" | "success" | "error";

// Sorting types
export type SortOption =
  | "lowest-interest"
  | "max-loan-amount"
  | "min-loan-amount";

export interface SortConfig {
  option: SortOption;
  label: string;
}

// SSE Update types
export interface SSEUpdate {
  type: "OFFERS_UPDATED" | "CONNECTED";
  timestamp: string;
  updatedOffers?: string[];
}
