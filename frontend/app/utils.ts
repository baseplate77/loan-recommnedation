import { AffordabilityLevel, FormData, FormErrors } from "./types";

// Format currency for display
export function formatCurrency(amount: number): string {
  if (amount >= 1000000000) {
    return `AED ${(amount / 1000000000).toFixed(1)}B`;
  } else if (amount >= 1000000) {
    return `AED ${(amount / 1000000).toFixed(1)}M`;
  } else if (amount >= 1000) {
    return `AED ${(amount / 1000).toFixed(0)}K`;
  }
  return `AED ${amount.toLocaleString("en-US", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  })}`;
}

// Format percentage for display
export function formatPercentage(value: number, decimals: number = 1): string {
  return `${value.toFixed(decimals)}%`;
}

// Get affordability level from score
export function getAffordabilityLevel(score: number): AffordabilityLevel {
  if (score >= 80) return AffordabilityLevel.EXCELLENT;
  if (score >= 60) return AffordabilityLevel.GOOD;
  return AffordabilityLevel.NEEDS_ATTENTION;
}

// Get affordability level color
export function getAffordabilityColor(level: AffordabilityLevel): string {
  switch (level) {
    case AffordabilityLevel.EXCELLENT:
      return "text-green-600 bg-green-50 border-green-200";
    case AffordabilityLevel.GOOD:
      return "text-yellow-600 bg-yellow-50 border-yellow-200";
    case AffordabilityLevel.NEEDS_ATTENTION:
      return "text-red-600 bg-red-50 border-red-200";
    default:
      return "text-gray-600 bg-gray-50 border-gray-200";
  }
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

// Validate form input
export function validateForm(data: FormData): FormErrors {
  const errors: FormErrors = {};

  // Monthly Salary validation
  const salary = parseFloat(data.monthlySalary);
  if (!data.monthlySalary || isNaN(salary) || salary <= 0) {
    errors.monthlySalary = "Please enter a valid monthly salary";
  } else if (salary < 3000) {
    errors.monthlySalary = "Minimum salary should be AED 3,000";
  } else if (salary > 1000000) {
    errors.monthlySalary = "Please enter a realistic salary amount";
  }

  // Existing Loans validation
  const existingLoans = parseFloat(data.existingLoans || "0");
  if (data.existingLoans && (isNaN(existingLoans) || existingLoans < 0)) {
    errors.existingLoans = "Please enter a valid amount";
  } else if (existingLoans > salary * 0.8) {
    errors.existingLoans = "Existing loans seem too high compared to salary";
  }

  // Desired Amount validation
  const desiredAmount = parseFloat(data.desiredAmount);
  if (!data.desiredAmount || isNaN(desiredAmount) || desiredAmount <= 0) {
    errors.desiredAmount = "Please enter a valid loan amount";
  } else if (desiredAmount < 5000) {
    errors.desiredAmount = "Minimum loan amount is AED 5,000";
  } else if (desiredAmount > 2000000) {
    errors.desiredAmount = "Maximum loan amount is AED 2,000,000";
  } else if (desiredAmount > salary * 50) {
    errors.desiredAmount = "Loan amount seems too high compared to salary";
  }

  // Tenor validation
  const tenor = parseInt(data.tenor);
  if (!data.tenor || isNaN(tenor) || tenor <= 0) {
    errors.tenor = "Please select a valid tenor";
  } else if (tenor < 6) {
    errors.tenor = "Minimum tenor is 6 months";
  } else if (tenor > 84) {
    errors.tenor = "Maximum tenor is 84 months";
  }

  return errors;
}

// Check if form has errors
export function hasFormErrors(errors: FormErrors): boolean {
  return Object.keys(errors).length > 0;
}

// Parse number safely
export function parseNumber(value: string): number {
  const parsed = parseFloat(value);
  return isNaN(parsed) ? 0 : parsed;
}

// Local storage helpers
export function saveToLocalStorage(key: string, data: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(data));
  } catch (error) {
    console.error("Failed to save to localStorage:", error);
  }
}

export function loadFromLocalStorage<T>(key: string, defaultValue: T): T {
  try {
    const stored = localStorage.getItem(key);
    return stored ? JSON.parse(stored) : defaultValue;
  } catch (error) {
    console.error("Failed to load from localStorage:", error);
    return defaultValue;
  }
}

// Debounce function for API calls
export function debounce<T extends (...args: never[]) => unknown>(
  func: T,
  wait: number
): (...args: Parameters<T>) => void {
  let timeout: NodeJS.Timeout;
  return (...args: Parameters<T>) => {
    clearTimeout(timeout);
    timeout = setTimeout(() => func(...args), wait);
  };
}

// Generate unique IDs for React keys
export function generateId(): string {
  return Math.random().toString(36).substr(2, 9);
}

// Clamp value between min and max
export function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}
