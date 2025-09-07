import crypto from "crypto";
import { LoanOffer, EligibleOffer, AffordabilityLevel } from "./types";

// EMI Calculation: EMI = P * r * (1+r)^n / ((1+r)^n - 1)
export function calculateEMI(
  principal: number,
  annualRate: number,
  tenorMonths: number
): number {
  const monthlyRate = annualRate / 12;
  const numerator =
    principal * monthlyRate * Math.pow(1 + monthlyRate, tenorMonths);
  const denominator = Math.pow(1 + monthlyRate, tenorMonths) - 1;
  return numerator / denominator;
}

// DBR Calculation: (existing + EMI) / salary
export function calculateDBR(
  existingPayments: number,
  emi: number,
  salary: number
): number {
  return (existingPayments + emi) / salary;
}

// Affordability Score: clamp(100 - DBR*100*1.2, 0, 100)
export function calculateAffordabilityScore(dbr: number): number {
  return Math.max(0, Math.min(100, 100 - dbr * 100 * 1.2));
}

// Get affordability level based on score
export function getAffordabilityLevel(score: number): AffordabilityLevel {
  if (score >= 80) return AffordabilityLevel.EXCELLENT;
  if (score >= 60) return AffordabilityLevel.GOOD;
  return AffordabilityLevel.NEEDS_ATTENTION;
}

// Get tip based on affordability score
export function getAffordabilityTip(score: number): string {
  if (score >= 80) {
    return "Great financial health! You qualify for the best loan terms.";
  } else if (score >= 60) {
    return "Good affordability. Consider reducing existing debt for better terms.";
  } else {
    return "High debt-to-income ratio. Consider increasing income or reducing existing loans.";
  }
}

// Check offer eligibility
export function isOfferEligible(offer: LoanOffer, salary: number): boolean {
  return offer.minSalary <= salary;
}

// Calculate suitability score for ranking offers
export function calculateSuitabilityScore(
  offer: LoanOffer,
  emi: number,
  salary: number,
  desiredAmount: number
): number {
  let score = 0;

  // Lower APR is better (0-30 points)
  const aprScore = Math.max(0, 30 - (offer.interestAPR * 100 - 5) * 3);
  score += aprScore;

  // Salary buffer (0-25 points)
  const salaryBuffer = (salary - offer.minSalary) / offer.minSalary;
  const salaryScore = Math.min(25, salaryBuffer * 25);
  score += salaryScore;

  // EMI affordability (0-25 points)
  const emiRatio = emi / salary;
  const emiScore = Math.max(0, 25 - emiRatio * 100);
  score += emiScore;

  // Tenor flexibility (0-20 points)
  const tenorScore = Math.min(20, (offer.maxTenorMonths - 12) / 3);
  score += tenorScore;

  return Math.round(score);
}

// Generate recommendation reason
export function generateRecommendationReason(
  offer: LoanOffer,
  suitabilityScore: number,
  salary: number
): string {
  const reasons = [];

  if (offer.interestAPR < 0.12) {
    reasons.push("competitive interest rate");
  }

  if (salary > offer.minSalary * 1.5) {
    reasons.push("well above minimum salary requirement");
  }

  if (offer.maxTenorMonths >= 48) {
    reasons.push("flexible repayment terms");
  }

  if (suitabilityScore > 70) {
    reasons.push("excellent match for your profile");
  } else if (suitabilityScore > 50) {
    reasons.push("good fit for your requirements");
  }

  if (reasons.length === 0) {
    reasons.push("meets your basic eligibility criteria");
  }

  return `Recommended due to ${reasons.join(", ")}.`;
}

// HMAC signature verification
export function verifySignature(
  body: string,
  signature: string,
  secret: string
): boolean {
  const expectedSignature = crypto
    .createHmac("sha256", secret)
    .update(body)
    .digest("base64");

  return crypto.timingSafeEqual(
    Buffer.from(signature),
    Buffer.from(expectedSignature)
  );
}

// Timestamp validation (within 5 minutes)
export function isTimestampValid(timestamp: string): boolean {
  const now = new Date().getTime();
  const requestTime = new Date(timestamp).getTime();
  const fiveMinutes = 5 * 60 * 1000;

  return Math.abs(now - requestTime) <= fiveMinutes;
}

// Input validation helpers
export function validateAffordabilityRequest(data: any): string[] {
  const errors: string[] = [];

  if (!data.monthlySalaryAED || data.monthlySalaryAED <= 0) {
    errors.push("Monthly salary must be a positive number");
  }

  if (data.existingLoanPaymentsAED < 0) {
    errors.push("Existing loan payments cannot be negative");
  }

  if (!data.desiredLoanAmtAED || data.desiredLoanAmtAED <= 0) {
    errors.push("Desired loan amount must be a positive number");
  }

  if (!data.tenorMonths || data.tenorMonths < 1 || data.tenorMonths > 84) {
    errors.push("Tenor must be between 1 and 84 months");
  }

  return errors;
}

export function validateWebhookUpdate(update: any): string[] {
  const errors: string[] = [];

  if (!update.id || typeof update.id !== "string") {
    errors.push("Update ID is required and must be a string");
  }

  if (!update.bankId || typeof update.bankId !== "string") {
    errors.push("Bank ID is required and must be a string");
  }

  if (update.interestAPR !== undefined) {
    if (
      typeof update.interestAPR !== "number" ||
      update.interestAPR <= 0 ||
      update.interestAPR > 1
    ) {
      errors.push("Interest APR must be a number between 0 and 1");
    }
  }

  if (update.maxTenorMonths !== undefined) {
    if (
      typeof update.maxTenorMonths !== "number" ||
      update.maxTenorMonths < 1 ||
      update.maxTenorMonths > 84
    ) {
      errors.push("Max tenor months must be a number between 1 and 84");
    }
  }

  return errors;
}

export function delay(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
