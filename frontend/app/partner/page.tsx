"use client";

import { useState, useEffect, useCallback } from "react";
import {
  Activity,
  AlertCircle,
  CheckCircle,
  Clock,
  Database,
  RefreshCw,
  Wifi,
  WifiOff,
  TrendingUp,
  TrendingDown,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

interface LoanOffer {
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

interface SSEUpdate {
  type: string;
  timestamp: string;
  data?: any;
  message?: string;
}

interface WebhookUpdate {
  id: string;
  bankId: string;
  interestAPR: number;
  maxTenorMonths: number;
}

export default function PartnerDashboard() {
  const [offers, setOffers] = useState<LoanOffer[]>([]);
  const [selectedOffer, setSelectedOffer] = useState<string>("");
  const [newAPR, setNewAPR] = useState<string>("");
  const [newTenor, setNewTenor] = useState<string>("");
  const [isConnected, setIsConnected] = useState(false);
  const [lastUpdate, setLastUpdate] = useState<string | null>(null);
  const [updateHistory, setUpdateHistory] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Fetch offers on component mount
  useEffect(() => {
    fetchOffers();
  }, []);

  // Setup SSE connection for real-time updates
  useEffect(() => {
    const eventSource = new EventSource(
      `${process.env.NEXT_PUBLIC_API_URL}/api/updates/stream`
    );

    eventSource.onopen = () => {
      setIsConnected(true);
      setError(null);
    };

    eventSource.onmessage = (event) => {
      try {
        const update: SSEUpdate = JSON.parse(event.data);

        if (update.type === "CONNECTED") {
          setIsConnected(true);
        } else if (update.type === "OFFERS_UPDATED") {
          setLastUpdate(update.timestamp);
          // Refresh offers when updated via webhook
          fetchOffers();

          // Add to update history
          setUpdateHistory((prev) => [
            {
              timestamp: update.timestamp,
              type: "webhook",
              message: update.data?.message || "Offers updated via webhook",
              ...update.data,
            },
            ...prev.slice(0, 9),
          ]); // Keep last 10 updates
        }
      } catch (error) {
        console.error("Error parsing SSE message:", error);
      }
    };

    eventSource.onerror = (error) => {
      console.error("SSE connection error:", error);
      setIsConnected(false);
      setError("Connection to real-time updates lost");
    };

    return () => {
      eventSource.close();
      setIsConnected(false);
    };
  }, []);

  const fetchOffers = async () => {
    setRefreshing(true);
    try {
      // Add 2-second delay
      await new Promise((resolve) => setTimeout(resolve, 2000));

      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/api/offers`
      );
      if (!response.ok) throw new Error("Failed to fetch offers");
      const data = await response.json();

      setOffers(data || []);
    } catch (error) {
      console.error("Error fetching offers:", error);
      setError("Failed to fetch loan offers");
    } finally {
      setRefreshing(false);
    }
  };

  const simulateWebhookUpdate = async () => {
    if (!selectedOffer || !newAPR || !newTenor) {
      setError("Please select an offer and enter APR and tenor values");
      return;
    }

    setLoading(true);
    setError(null);

    try {
      // Find the selected offer to get bankId
      const offer = offers.find((o) => o.id === selectedOffer);
      if (!offer) {
        throw new Error("Selected offer not found");
      }

      const webhookPayload: WebhookUpdate[] = [
        {
          id: selectedOffer,
          bankId: offer.bankId,
          interestAPR: parseFloat(newAPR) / 100,
          maxTenorMonths: parseInt(newTenor),
        },
      ];

      // Create signature for webhook
      const body = JSON.stringify(webhookPayload);
      console.log("body :", body);

      const timestamp = new Date().toISOString();
      const idempotencyKey = `partner-dashboard-${Date.now()}`;

      // Generate proper HMAC SHA-256 signature
      const encoder = new TextEncoder();
      const keyData = encoder.encode(process.env.NEXT_PUBLIC_SHARED_SECRET!);
      const bodyData = encoder.encode(body);

      const cryptoKey = await crypto.subtle.importKey(
        "raw",
        keyData,
        { name: "HMAC", hash: "SHA-256" },
        false,
        ["sign"]
      );

      const signatureArrayBuffer = await crypto.subtle.sign(
        "HMAC",
        cryptoKey,
        bodyData
      );
      const signatureArray = new Uint8Array(signatureArrayBuffer);
      const signature = btoa(String.fromCharCode(...signatureArray));

      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/api/partner/webhook`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "X-API-Key": process.env.NEXT_PUBLIC_API_KEY!,
            "X-Idempotency-Key": idempotencyKey,
            "X-Timestamp": timestamp,
            "X-Signature": signature,
          },
          body,
        }
      );

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || "Webhook request failed");
      }

      const result = await response.json();

      console.log("resilt :", result);

      // Add to update history
      setUpdateHistory((prev) => [
        {
          timestamp: new Date().toISOString(),
          type: "manual",
          message: `Updated ${offer.bank}: APR=${newAPR}%, Tenor=${newTenor}m`,
          offerId: selectedOffer,
          result,
        },
        ...prev.slice(0, 9),
      ]);

      // Clear form
      setSelectedOffer("");
      setNewAPR("");
      setNewTenor("");
    } catch (error) {
      console.error("Error sending webhook:", error);
      setError(
        error instanceof Error ? error.message : "Failed to send update"
      );
    } finally {
      setLoading(false);
    }
  };

  const formatCurrency = (amount: number): string => {
    if (amount >= 1000000000) {
      return `AED ${(amount / 1000000000).toFixed(1)}B`;
    } else if (amount >= 1000000) {
      return `AED ${(amount / 1000000).toFixed(1)}M`;
    } else if (amount >= 1000) {
      return `AED ${(amount / 1000).toFixed(0)}K`;
    }
    return `AED ${amount.toLocaleString()}`;
  };

  const formatPercentage = (value: number): string => {
    return `${(value * 100).toFixed(2)}%`;
  };

  console.log("offers :", offers);

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <Database className="w-8 h-8 text-blue-600" />
              <h1 className="text-2xl font-bold text-gray-900">
                Partner Dashboard
              </h1>
            </div>

            {/* Connection Status */}
            <div className="flex items-center space-x-4">
              {isConnected ? (
                <div className="flex items-center space-x-1 text-green-600">
                  <Wifi className="w-4 h-4" />
                  <span className="text-sm">Live Updates</span>
                </div>
              ) : (
                <div className="flex items-center space-x-1 text-red-500">
                  <WifiOff className="w-4 h-4" />
                  <span className="text-sm">Disconnected</span>
                </div>
              )}

              {lastUpdate && (
                <div className="text-xs text-gray-500">
                  Last update: {new Date(lastUpdate).toLocaleTimeString()}
                </div>
              )}

              <Button
                onClick={fetchOffers}
                variant="outline"
                size="sm"
                disabled={refreshing}
              >
                <RefreshCw
                  className={`w-4 h-4 mr-1 ${refreshing ? "animate-spin" : ""}`}
                />
                {refreshing ? "Refreshing..." : "Refresh"}
              </Button>
            </div>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Update Form */}
          <div className="lg:col-span-1">
            <div className="bg-white rounded-lg shadow-sm border p-6">
              <h2 className="text-lg font-semibold text-gray-900 mb-6">
                Send Webhook Update
              </h2>

              {error && (
                <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-md">
                  <div className="flex items-center space-x-2">
                    <AlertCircle className="w-4 h-4 text-red-600" />
                    <p className="text-sm text-red-800">{error}</p>
                  </div>
                </div>
              )}

              <div className="space-y-4">
                {/* Offer Selection */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Select Offer
                  </label>
                  <Select
                    value={selectedOffer}
                    onValueChange={setSelectedOffer}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Choose an offer to update" />
                    </SelectTrigger>
                    <SelectContent>
                      {offers.map((offer) => (
                        <SelectItem key={offer.id} value={offer.id}>
                          {offer.bank} - {offer.productType}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                {/* APR Input */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    New Interest APR (%)
                  </label>
                  <Input
                    type="number"
                    step="0.01"
                    min="0"
                    max="100"
                    value={newAPR}
                    onChange={(e) => setNewAPR(e.target.value)}
                    placeholder="e.g., 12.5"
                  />
                </div>

                {/* Tenor Input */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    New Max Tenor (months)
                  </label>
                  <Input
                    type="number"
                    min="1"
                    max="360"
                    value={newTenor}
                    onChange={(e) => setNewTenor(e.target.value)}
                    placeholder="e.g., 60"
                  />
                </div>

                {/* Submit Button */}
                <Button
                  onClick={simulateWebhookUpdate}
                  disabled={loading || !selectedOffer || !newAPR || !newTenor}
                  className="w-full"
                >
                  {loading ? (
                    <>
                      <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
                      Sending Update...
                    </>
                  ) : (
                    <>
                      <Activity className="w-4 h-4 mr-2" />
                      Send Webhook Update
                    </>
                  )}
                </Button>
              </div>
            </div>
          </div>

          {/* Offers List & Update History */}
          <div className="lg:col-span-2 space-y-6">
            {/* Current Offers */}
            <div className="bg-white rounded-lg shadow-sm border">
              <div className="p-6 border-b">
                <h3 className="text-lg font-semibold text-gray-900">
                  Current Loan Offers ({offers.length})
                </h3>
              </div>
              <div className="p-6">
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b">
                        <th className="text-left py-2 font-medium">Bank</th>
                        <th className="text-left py-2 font-medium">Product</th>
                        <th className="text-right py-2 font-medium">APR</th>
                        <th className="text-right py-2 font-medium">
                          Max Tenor
                        </th>
                        <th className="text-right py-2 font-medium">
                          Min Salary
                        </th>
                        <th className="text-right py-2 font-medium">
                          Max Amount
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {offers.map((offer) => (
                        <tr
                          key={offer.id}
                          className="border-b hover:bg-gray-50"
                        >
                          <td className="py-3 font-medium">{offer.bank}</td>
                          <td className="py-3 text-gray-600">
                            {offer.productType}
                          </td>
                          <td className="py-3 text-right font-mono">
                            {formatPercentage(offer.interestAPR)}
                          </td>
                          <td className="py-3 text-right">
                            {offer.maxTenorMonths}m
                          </td>
                          <td className="py-3 text-right">
                            {formatCurrency(offer.minSalary)}
                          </td>
                          <td className="py-3 text-right">
                            {formatCurrency(offer.maxLoanAmount)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>

            {/* Update History */}
            <div className="bg-white rounded-lg shadow-sm border">
              <div className="p-6 border-b">
                <h3 className="text-lg font-semibold text-gray-900">
                  Update History
                </h3>
              </div>
              <div className="p-6">
                {updateHistory.length === 0 ? (
                  <div className="text-center py-8 text-gray-500">
                    <Clock className="w-8 h-8 mx-auto mb-2 opacity-50" />
                    <p>No updates yet</p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {updateHistory.map((update, index) => (
                      <div
                        key={index}
                        className="flex items-start space-x-3 p-3 bg-gray-50 rounded-lg"
                      >
                        <div className="flex-shrink-0 mt-1">
                          {update.type === "webhook" ? (
                            <TrendingUp className="w-4 h-4 text-green-600" />
                          ) : (
                            <Activity className="w-4 h-4 text-blue-600" />
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-gray-900">
                            {update.message}
                          </p>
                          <p className="text-xs text-gray-500">
                            {new Date(update.timestamp).toLocaleString()}
                          </p>
                        </div>
                        <div className="flex-shrink-0">
                          <span
                            className={`inline-flex px-2 py-1 text-xs font-medium rounded-full ${
                              update.type === "webhook"
                                ? "bg-green-100 text-green-800"
                                : "bg-blue-100 text-blue-800"
                            }`}
                          >
                            {update.type}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
