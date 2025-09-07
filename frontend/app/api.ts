import {
  AffordabilityRequest,
  AffordabilityResponse,
  LoanOffer,
  SSEUpdate,
} from "./types";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001";

// Generic API error class
export class APIError extends Error {
  constructor(
    message: string,
    public status: number,
    public code?: string,
    public details?: unknown
  ) {
    super(message);
    this.name = "APIError";
  }
}

// Generic fetch wrapper with error handling
async function apiFetch<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> {
  const url = `${API_BASE_URL}${endpoint}`;

  const config: RequestInit = {
    headers: {
      "Content-Type": "application/json",
      ...options.headers,
    },
    ...options,
  };

  try {
    const response = await fetch(url, config);

    if (!response.ok) {
      let errorData;
      try {
        errorData = await response.json();
      } catch {
        errorData = { message: "An unexpected error occurred" };
      }

      throw new APIError(
        errorData.message || `HTTP ${response.status}`,
        response.status,
        errorData.error,
        errorData.details
      );
    }

    // Handle empty responses
    const contentType = response.headers.get("content-type");
    if (contentType && contentType.includes("application/json")) {
      return await response.json();
    }

    return {} as T;
  } catch (error) {
    if (error instanceof APIError) {
      throw error;
    }

    // Network or other errors
    throw new APIError(
      error instanceof Error ? error.message : "Network error occurred",
      0
    );
  }
}

// API service class
export class LoanRecommendationAPI {
  // Get all loan offers
  static async getOffers(): Promise<LoanOffer[]> {
    return apiFetch<LoanOffer[]>("/api/offers");
  }

  // Calculate affordability and get recommendations
  static async calculateAffordability(
    request: AffordabilityRequest
  ): Promise<AffordabilityResponse> {
    return apiFetch<AffordabilityResponse>("/api/affordability", {
      method: "POST",
      body: JSON.stringify(request),
    });
  }

  // Create SSE connection for real-time updates
  static createSSEConnection(
    onUpdate: (update: SSEUpdate) => void,
    onError?: (error: Event) => void,
    onOpen?: () => void
  ): EventSource {
    const eventSource = new EventSource(`${API_BASE_URL}/api/updates/stream`);

    eventSource.onopen = () => {
      console.log("SSE connection established");
      onOpen?.();
    };

    eventSource.onmessage = (event) => {
      try {
        const update: SSEUpdate = JSON.parse(event.data);
        onUpdate(update);
      } catch (error) {
        console.error("Failed to parse SSE message:", error);
      }
    };

    eventSource.onerror = (error) => {
      console.error("SSE connection error:", error);
      onError?.(error);
    };

    return eventSource;
  }

  // Health check
  static async healthCheck(): Promise<{
    status: string;
    message: string;
    timestamp: string;
  }> {
    return apiFetch<{ status: string; message: string; timestamp: string }>(
      "/"
    );
  }
}

// Hook for handling API errors in React components
export function getErrorMessage(error: unknown): string {
  if (error instanceof APIError) {
    if (error.details && Array.isArray(error.details)) {
      return error.details.join(", ");
    }
    return error.message;
  }

  if (error instanceof Error) {
    return error.message;
  }

  return "An unexpected error occurred";
}

// Retry wrapper for API calls
export async function withRetry<T>(
  apiCall: () => Promise<T>,
  maxRetries: number = 3,
  delay: number = 1000
): Promise<T> {
  let lastError: unknown;

  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      return await apiCall();
    } catch (error) {
      lastError = error;

      // Don't retry on client errors (4xx)
      if (
        error instanceof APIError &&
        error.status >= 400 &&
        error.status < 500
      ) {
        throw error;
      }

      if (attempt === maxRetries) {
        break;
      }

      // Exponential backoff
      await new Promise((resolve) =>
        setTimeout(resolve, delay * Math.pow(2, attempt - 1))
      );
    }
  }

  throw lastError;
}
