"use client";

import { useState, useEffect, useCallback } from "react";
import {
  Calculator,
  TrendingUp,
  AlertCircle,
  CheckCircle,
  Loader2,
  RefreshCw,
  GitCompareArrows,
  X,
  Wifi,
  WifiOff,
} from "lucide-react";
import {
  FormData,
  FormErrors,
  AffordabilityResponse,
  EligibleOffer,
  LoadingState,
  SSEUpdate,
  SortOption,
  SortConfig,
} from "./types";
import {
  validateForm,
  hasFormErrors,
  formatCurrency,
  formatPercentage,
  getAffordabilityLevel,
  getAffordabilityColor,
  getAffordabilityTip,
  saveToLocalStorage,
  loadFromLocalStorage,
  parseNumber,
} from "./utils";
import { LoanRecommendationAPI, getErrorMessage } from "./api";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import ComparisonTray from "@/components/comparison-tray";
import { OfferCardSkeletonGrid } from "@/components/offer-card-skeleton";
import { Skeleton } from "@/components/ui/skeleton";

export default function Home() {
  // Form state
  const [formData, setFormData] = useState<FormData>({
    monthlySalary: "",
    existingLoans: "",
    desiredAmount: "",
    tenor: "24",
  });

  const [formErrors, setFormErrors] = useState<FormErrors>({});
  const [loadingState, setLoadingState] = useState<LoadingState>("idle");
  const [error, setError] = useState<string | null>(null);

  // Results state
  const [affordabilityResult, setAffordabilityResult] =
    useState<AffordabilityResponse | null>(null);

  // Comparison state
  const [selectedOffers, setSelectedOffers] = useState<Set<string>>(new Set());
  const [showComparison, setShowComparison] = useState(false);

  // Sorting state
  const [sortBy, setSortBy] = useState<SortOption>("lowest-interest");

  // SSE state
  const [isConnected, setIsConnected] = useState(false);
  const [lastUpdate, setLastUpdate] = useState<string | null>(null);

  // Load saved form data on mount
  useEffect(() => {
    const savedData = loadFromLocalStorage("loanFormData", {});
    if (savedData && Object.keys(savedData).length > 0) {
      setFormData((prev) => ({ ...prev, ...savedData }));
    }
  }, []);

  // Setup SSE connection
  useEffect(() => {
    const eventSource = LoanRecommendationAPI.createSSEConnection(
      (update: SSEUpdate) => {
        if (update.type === "CONNECTED") {
          setIsConnected(true);
        } else if (update.type === "OFFERS_UPDATED") {
          console.log("update :", update);
          setLastUpdate(update.timestamp);
          // Refresh recommendations if we have current results
          if (affordabilityResult) {
            handleCalculateAffordability();
          }
        }
      },
      (error) => {
        setIsConnected(false);
        console.error("SSE connection error:", error);
      },
      () => setIsConnected(true)
    );

    return () => {
      eventSource.close();
      setIsConnected(false);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [affordabilityResult]);

  // Handle form input changes
  const handleInputChange = useCallback(
    (field: keyof FormData, value: string) => {
      setFormData((prev) => {
        const newData = { ...prev, [field]: value };
        saveToLocalStorage("loanFormData", newData);
        return newData;
      });

      // Clear field error when user starts typing
      if (formErrors[field]) {
        setFormErrors((prev) => {
          const newErrors = { ...prev };
          delete newErrors[field];
          return newErrors;
        });
      }
    },
    [formErrors]
  );

  // Calculate affordability
  const handleCalculateAffordability = useCallback(async () => {
    setError(null);

    // Validate form
    const errors = validateForm(formData);
    setFormErrors(errors);

    if (hasFormErrors(errors)) {
      return;
    }

    setLoadingState("loading");

    try {
      const request = {
        monthlySalaryAED: parseNumber(formData.monthlySalary),
        existingLoanPaymentsAED: parseNumber(formData.existingLoans),
        desiredLoanAmtAED: parseNumber(formData.desiredAmount),
        tenorMonths: parseInt(formData.tenor),
      };

      const result = await LoanRecommendationAPI.calculateAffordability(
        request
      );
      setAffordabilityResult(result);
      setLoadingState("success");
    } catch (err) {
      setError(getErrorMessage(err));
      setLoadingState("error");
    }
  }, [formData]);

  // Handle offer selection for comparison
  const handleOfferSelection = useCallback(
    (offerId: string, selected: boolean) => {
      setSelectedOffers((prev) => {
        const newSet = new Set(prev);
        if (selected && newSet.size < 3) {
          newSet.add(offerId);
        } else {
          newSet.delete(offerId);
        }
        return newSet;
      });
    },
    []
  );

  // Get selected offers for comparison
  const getSelectedOffersData = useCallback(() => {
    if (!affordabilityResult) return [];
    return affordabilityResult.eligibleOffers.filter((offer) =>
      selectedOffers.has(offer.id)
    );
  }, [affordabilityResult, selectedOffers]);

  // Reset form
  const handleReset = useCallback(() => {
    setFormData({
      monthlySalary: "",
      existingLoans: "",
      desiredAmount: "",
      tenor: "24",
    });
    setFormErrors({});
    setAffordabilityResult(null);
    setSelectedOffers(new Set());
    setShowComparison(false);
    setError(null);
    setLoadingState("idle");
    saveToLocalStorage("loanFormData", {});
  }, []);

  const affordabilityLevel = affordabilityResult
    ? getAffordabilityLevel(affordabilityResult.affordabilityScore)
    : null;
  const selectedOffersData = getSelectedOffersData();

  // Sort options configuration
  const sortOptions: SortConfig[] = [
    { option: "lowest-interest", label: "Lowest Interest Rate" },
    { option: "max-loan-amount", label: "Max Loan Amount" },
    { option: "min-loan-amount", label: "Min Loan Amount" },
  ];

  // Sort offers based on selected option
  const getSortedOffers = (offers: EligibleOffer[]) => {
    const sorted = [...offers];
    switch (sortBy) {
      case "lowest-interest":
        return sorted.sort((a, b) => a.interestAPR - b.interestAPR);
      case "max-loan-amount":
        return sorted.sort((a, b) => b.maxLoanAmount - a.maxLoanAmount);
      case "min-loan-amount":
        return sorted.sort((a, b) => a.maxLoanAmount - b.maxLoanAmount);
      default:
        return sorted;
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow-sm border-b sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <Calculator className="w-8 h-8 text-blue-600" />
              <h1 className="text-2xl font-bold text-gray-900">
                Loan Recommendations
              </h1>
            </div>

            {/* Connection Status */}
            <div className="flex items-center space-x-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  window.open("/partner", "_blank");
                }}
              >
                Partner
              </Button>
              {isConnected ? (
                <div className="flex items-center space-x-1 text-green-600">
                  <Wifi className="w-4 h-4" />
                  <span className="text-sm">Live Updates</span>
                </div>
              ) : (
                <div className="flex items-center space-x-1 text-gray-400">
                  <WifiOff className="w-4 h-4" />
                  <span className="text-sm">Offline</span>
                </div>
              )}

              {lastUpdate && (
                <div className="text-xs text-gray-500">
                  Updated: {new Date(lastUpdate).toLocaleTimeString()}
                </div>
              )}
            </div>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Input Form */}
          <div className="lg:col-span-1 ">
            <div className="bg-white lg:sticky top-24 rounded-lg shadow-sm border p-6">
              <h2 className="text-lg font-semibold text-gray-900 mb-6">
                Loan Requirements
              </h2>

              <div className="space-y-4">
                {/* Monthly Salary */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Monthly Salary (AED)
                  </label>
                  <Input
                    type="number"
                    value={formData.monthlySalary}
                    onChange={(e) =>
                      handleInputChange("monthlySalary", e.target.value)
                    }
                    placeholder="e.g., 15000"
                    className={`w-full px-3 py-2 border text-black rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                      formErrors.monthlySalary
                        ? "border-red-300"
                        : "border-gray-300"
                    }`}
                  />
                  {formErrors.monthlySalary && (
                    <p className="mt-1 text-sm text-red-600">
                      {formErrors.monthlySalary}
                    </p>
                  )}
                </div>

                {/* Existing Loans */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Existing Monthly Loans (AED)
                  </label>
                  <Input
                    type="number"
                    value={formData.existingLoans}
                    onChange={(e) =>
                      handleInputChange("existingLoans", e.target.value)
                    }
                    placeholder="e.g., 2000 (optional)"
                    className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                      formErrors.existingLoans
                        ? "border-red-300"
                        : "border-gray-300"
                    }`}
                  />
                  {formErrors.existingLoans && (
                    <p className="mt-1 text-sm text-red-600">
                      {formErrors.existingLoans}
                    </p>
                  )}
                </div>

                {/* Desired Amount */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Desired Loan Amount (AED)
                  </label>
                  <Input
                    type="number"
                    value={formData.desiredAmount}
                    onChange={(e) =>
                      handleInputChange("desiredAmount", e.target.value)
                    }
                    placeholder="e.g., 100000"
                    className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                      formErrors.desiredAmount
                        ? "border-red-300"
                        : "border-gray-300"
                    }`}
                  />
                  {formErrors.desiredAmount && (
                    <p className="mt-1 text-sm text-red-600">
                      {formErrors.desiredAmount}
                    </p>
                  )}
                </div>

                {/* Tenor */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Tenor (Months)
                  </label>

                  <Select
                    value={formData.tenor}
                    onValueChange={(value) => handleInputChange("tenor", value)}
                  >
                    <SelectTrigger
                      className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                        formErrors.tenor ? "border-red-300" : "border-gray-300"
                      }`}
                    >
                      <SelectValue placeholder="Select a fruit" />
                    </SelectTrigger>
                    <SelectContent>
                      {[
                        6, 12, 18, 24, 30, 36, 42, 48, 54, 60, 66, 72, 78, 84,
                      ].map((months) => (
                        <SelectItem key={months} value={months.toString()}>
                          {months} months
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {/* <Select
                    value={formData.tenor}
                    onChange={(e) => handleInputChange("tenor", e.target.value)}
                    className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                      formErrors.tenor ? "border-red-300" : "border-gray-300"
                    }`}
                  >
                    {[
                      6, 12, 18, 24, 30, 36, 42, 48, 54, 60, 66, 72, 78, 84,
                    ].map((months) => (
                      <option key={months} value={months}>
                        {months} months
                      </option>
                    ))}
                  </Select> */}
                  {formErrors.tenor && (
                    <p className="mt-1 text-sm text-red-600">
                      {formErrors.tenor}
                    </p>
                  )}
                </div>

                {/* Action Buttons */}
                <div className="flex space-x-3 pt-4">
                  <Button
                    onClick={handleCalculateAffordability}
                    disabled={loadingState === "loading"}
                    className="flex-1 bg-blue-600 text-white py-2 px-4 rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center space-x-2 cursor-pointer"
                  >
                    {loadingState === "loading" ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <TrendingUp className="w-4 h-4" />
                    )}
                    <span>Get Recommendations</span>
                  </Button>

                  <AlertDialog>
                    <AlertDialogTrigger asChild>
                      <Button variant="outline" className="cursor-pointer">
                        <RefreshCw className="w-4 h-4" />
                      </Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                      <AlertDialogHeader>
                        <AlertDialogTitle>Reset Form</AlertDialogTitle>
                        <AlertDialogDescription>
                          Are you sure you want to reset the form? This will
                          clear all your entered data and loan recommendations.
                        </AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter>
                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                        <AlertDialogAction onClick={handleReset}>
                          Reset Form
                        </AlertDialogAction>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>
                </div>
              </div>
            </div>
          </div>

          {/* Results Section */}
          <div className="lg:col-span-2">
            {/* Error State */}
            {error && (
              <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-6">
                <div className="flex items-center space-x-2">
                  <AlertCircle className="w-5 h-5 text-red-600" />
                  <p className="text-red-800 font-medium">Error</p>
                </div>
                <p className="text-red-700 mt-1">{error}</p>
              </div>
            )}

            {/* Loading State */}
            {loadingState === "loading" && (
              <div className="bg-white rounded-lg shadow-sm border p-8 text-center">
                <Loader2 className="w-8 h-8 animate-spin mx-auto mb-4 text-blue-600" />
                <p className="text-gray-600">
                  Calculating your loan recommendations...
                </p>
              </div>
            )}

            {/* Empty State */}
            {loadingState === "idle" && !affordabilityResult && (
              <div className="bg-white rounded-lg shadow-sm border p-8 text-center">
                <Calculator className="w-12 h-12 mx-auto mb-4 text-gray-400" />
                <h3 className="text-lg font-medium text-gray-900 mb-2">
                  Ready to find your perfect loan?
                </h3>
                <p className="text-gray-600">
                  Fill in your details and click &quot;Get Recommendations&quot;
                  to see personalized loan offers.
                </p>
              </div>
            )}

            {/* Results */}
            {(loadingState === "loading" || affordabilityResult) && (
              <div className="space-y-6">
                {/* Affordability Summary */}
                <div className="bg-white rounded-lg shadow-sm border p-6">
                  <h3 className="text-lg font-semibold text-gray-900 mb-4">
                    Affordability Summary
                  </h3>

                  {loadingState === "loading" ? (
                    <div className="space-y-4">
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <div className="text-center space-y-2">
                          <Skeleton className="h-8 w-16 mx-auto" />
                          <Skeleton className="h-4 w-32 mx-auto" />
                        </div>
                        <div className="text-center space-y-2">
                          <Skeleton className="h-8 w-16 mx-auto" />
                          <Skeleton className="h-4 w-36 mx-auto" />
                        </div>
                        <div className="text-center space-y-2">
                          <Skeleton className="h-8 w-20 mx-auto" />
                          <Skeleton className="h-4 w-40 mx-auto" />
                        </div>
                      </div>
                      <Skeleton className="h-20 w-full rounded-lg" />
                    </div>
                  ) : affordabilityResult ? (
                    <>
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
                        <div className="text-center">
                          <div className="text-2xl font-bold text-gray-900">
                            {Math.round(affordabilityResult.affordabilityScore)}
                          </div>
                          <div className="text-sm text-gray-600">
                            Affordability Score
                          </div>
                        </div>

                        <div className="text-center">
                          <div className="text-2xl font-bold text-gray-900">
                            {formatPercentage(affordabilityResult.dbr)}
                          </div>
                          <div className="text-sm text-gray-600">
                            Debt-to-Income Ratio
                          </div>
                        </div>

                        <div className="text-center">
                          <div className="text-2xl font-bold text-gray-900">
                            {formatCurrency(affordabilityResult.emiAED)}
                          </div>
                          <div className="text-sm text-gray-600">
                            Estimated Monthly EMI
                          </div>
                        </div>
                      </div>

                      {affordabilityLevel && (
                        <div
                          className={`rounded-lg p-3 border ${getAffordabilityColor(
                            affordabilityLevel
                          )}`}
                        >
                          <div className="flex items-center space-x-2 mb-2">
                            <CheckCircle className="w-5 h-5" />
                            <span className="font-medium">
                              {affordabilityLevel}
                            </span>
                          </div>
                          <p className="text-sm">
                            {getAffordabilityTip(
                              affordabilityResult.affordabilityScore
                            )}
                          </p>
                        </div>
                      )}
                    </>
                  ) : null}
                </div>

                {/* Loan Offers */}
                <div className="bg-white rounded-lg shadow-sm border">
                  <div className="p-6 border-b">
                    {loadingState === "loading" ? (
                      <div className="space-y-4">
                        <div className="flex items-center justify-between">
                          <Skeleton className="h-6 w-48" />
                          <Skeleton className="h-10 w-32 rounded-md" />
                        </div>
                        <div className="flex items-center space-x-2">
                          <Skeleton className="h-4 w-16" />
                          <Skeleton className="h-8 w-32 rounded-md" />
                          <Skeleton className="h-8 w-28 rounded-md" />
                          <Skeleton className="h-8 w-30 rounded-md" />
                        </div>
                      </div>
                    ) : affordabilityResult ? (
                      <>
                        <div className="flex items-center justify-between mb-4">
                          <h3 className="text-lg font-semibold text-gray-900">
                            Recommended Offers (
                            {affordabilityResult.eligibleOffers.length})
                          </h3>

                          {selectedOffers.size > 0 && (
                            <button
                              onClick={() => setShowComparison(!showComparison)}
                              className="flex items-center space-x-2 px-4 py-2 bg-blue-50 text-blue-700 rounded-md hover:bg-blue-100"
                            >
                              <GitCompareArrows className="w-4 h-4" />
                              <span>Compare ({selectedOffers.size})</span>
                            </button>
                          )}
                        </div>

                        {/* Sort Filters */}
                        <div className="flex items-center space-x-2">
                          <span className="text-sm font-medium text-gray-700 flex items-center">
                            <svg
                              className="w-4 h-4 mr-2"
                              fill="none"
                              stroke="currentColor"
                              viewBox="0 0 24 24"
                            >
                              <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth={2}
                                d="M7 16V4m0 0L3 8m4-4l4 4m6 0v12m0 0l4-4m-4 4l-4-4"
                              />
                            </svg>
                            sort by:
                          </span>
                          {sortOptions.map((option) => (
                            <button
                              key={option.option}
                              onClick={() => setSortBy(option.option)}
                              className={`px-3 py-1.5 text-sm rounded-md border transition-colors ${
                                sortBy === option.option
                                  ? "bg-gray-900 text-white border-gray-900"
                                  : "bg-white text-gray-700 border-gray-300 hover:bg-gray-50"
                              }`}
                            >
                              {option.label}
                            </button>
                          ))}
                        </div>
                      </>
                    ) : null}
                  </div>

                  <div className="p-6">
                    {loadingState === "loading" ? (
                      <OfferCardSkeletonGrid count={6} />
                    ) : affordabilityResult &&
                      affordabilityResult.eligibleOffers.length === 0 ? (
                      <div className="text-center py-8">
                        <AlertCircle className="w-12 h-12 mx-auto mb-4 text-gray-400" />
                        <h4 className="text-lg font-medium text-gray-900 mb-2">
                          No Eligible Offers
                        </h4>
                        <p className="text-gray-600">
                          Unfortunately, no loan offers match your current
                          profile. Consider adjusting your loan amount or
                          improving your debt-to-income ratio.
                        </p>
                      </div>
                    ) : (
                      <div className="grid gap-6">
                        {affordabilityResult &&
                          getSortedOffers(
                            affordabilityResult.eligibleOffers
                          ).map((offer) => (
                            <OfferCard
                              key={offer.id}
                              offer={offer}
                              selected={selectedOffers.has(offer.id)}
                              onSelect={(selected) =>
                                handleOfferSelection(offer.id, selected)
                              }
                              canSelect={
                                selectedOffers.size < 3 ||
                                selectedOffers.has(offer.id)
                              }
                            />
                          ))}
                      </div>
                    )}
                  </div>
                </div>

                {/* Comparison Tray */}
                {showComparison && selectedOffersData.length > 0 && (
                  <ComparisonTray
                    show={showComparison}
                    offers={selectedOffersData}
                    onClose={() => setShowComparison(false)}
                    onRemove={(offerId) => handleOfferSelection(offerId, false)}
                  />
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

// Offer Card Component
interface OfferCardProps {
  offer: EligibleOffer;
  selected: boolean;
  onSelect: (selected: boolean) => void;
  canSelect: boolean;
}

function OfferCard({ offer, selected, onSelect, canSelect }: OfferCardProps) {
  // Get bank logo/icon based on bank name
  const getBankIcon = (bank: string) => {
    const bankId = bank.toLowerCase().replace(/\s+/g, "");

    // Bank color schemes
    const bankColors: Record<string, string> = {
      hdfcbank: "bg-blue-600",
      icicibank: "bg-orange-600",
      axisbank: "bg-purple-600",
      kotakmahindrabank: "bg-red-600",
      statebankofindia: "bg-blue-800",
      bajajfinserv: "bg-green-600",
    };

    const color = bankColors[bankId] || "bg-gray-600";
    const initials = bank
      .split(" ")
      .map((word) => word[0])
      .join("")
      .substring(0, 2);

    return (
      <div
        className={`w-12 h-12 rounded-lg ${color} flex items-center justify-center text-white font-bold text-sm`}
      >
        {initials}
      </div>
    );
  };

  const formatLoanAmount = (amount: number) => {
    if (amount >= 1000000000) {
      return `AED ${(amount / 1000000000).toFixed(1)}B`;
    } else if (amount >= 1000000) {
      return `AED ${(amount / 1000000).toFixed(1)}M`;
    } else if (amount >= 1000) {
      return `AED ${(amount / 1000).toFixed(0)}K`;
    }
    return `AED ${amount.toLocaleString()}`;
  };

  const formatProcessingFee = (fee: string | number) => {
    if (typeof fee === "number") {
      return `AED ${fee.toLocaleString()}`;
    }
    return fee;
  };

  return (
    <div
      className={`border rounded-lg transition-all relative ${
        selected
          ? "border-blue-500 bg-blue-50"
          : "border-gray-200 hover:border-gray-300 hover:shadow-md"
      }`}
    >
      {/* Selection checkbox - positioned absolutely */}
      <input
        type="checkbox"
        checked={selected}
        onChange={(e) => onSelect(e.target.checked)}
        disabled={!canSelect && !selected}
        className="absolute top-4 right-4 w-4 h-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded disabled:opacity-50 z-10"
      />

      {/* Header */}
      <div className="p-6 pb-4">
        <div className="flex items-start justify-between mb-4 pr-8">
          <div className="flex items-center space-x-4">
            {getBankIcon(offer.bank)}
            <div>
              <h4 className="text-xl font-semibold text-gray-900">
                {offer.bank}
              </h4>
            </div>
          </div>

          {/* Feature badges */}
          <div className="flex flex-wrap gap-2">
            {offer.features.map((feature, index) => (
              <span
                key={index}
                className={`px-3 py-1 text-xs font-medium rounded-full ${
                  feature === "10 Second Disbursal"
                    ? "bg-green-100 text-green-800"
                    : feature === "100% Digital Process"
                    ? "bg-blue-100 text-blue-800"
                    : feature === "Quick Disbursal"
                    ? "bg-orange-100 text-orange-800"
                    : feature === "Low Processing fee"
                    ? "bg-purple-100 text-purple-800"
                    : "bg-gray-100 text-gray-800"
                }`}
              >
                {feature}
              </span>
            ))}
          </div>
        </div>

        {/* Loan details grid */}
        <div className="grid grid-cols-4 gap-6 mb-6">
          <div>
            <div className="text-sm text-gray-600 mb-1">Max. Loan Amt.</div>
            <div className="text-lg font-bold text-gray-900">
              {formatLoanAmount(offer.maxLoanAmount)}
            </div>
          </div>

          <div>
            <div className="text-sm text-gray-600 mb-1">Rate of Interest</div>
            <div className="text-lg font-bold text-gray-900">
              {(offer.interestAPR * 100).toFixed(2)}% -{" "}
              {(offer.interestAPR * 100 + 2.5).toFixed(1)}%
            </div>
          </div>

          <div>
            <div className="text-sm text-gray-600 mb-1">Tenure upto</div>
            <div className="text-lg font-bold text-gray-900">
              {Math.floor(offer.maxTenorMonths / 12)}-
              {Math.ceil(offer.maxTenorMonths / 12)} Years
            </div>
          </div>

          <div>
            <div className="text-sm text-gray-600 mb-1">Processing Fee</div>
            <div className="text-lg font-bold text-gray-900">
              {formatProcessingFee(offer.processingFee)}
            </div>
          </div>
        </div>

        {/* Apply button */}
        <div className="flex justify-end">
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <button className="bg-blue-600 hover:bg-blue-700 text-white px-8 py-3 rounded-lg font-semibold text-sm transition-colors">
                Apply Now
              </button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Apply for Loan</AlertDialogTitle>
                <AlertDialogDescription>
                  You are about to apply for a loan with {offer.bank}. This will
                  redirect you to the bank's application portal. Make sure you
                  have all required documents ready.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Cancel</AlertDialogCancel>
                <AlertDialogAction
                  onClick={() => {
                    // Here you would typically redirect to the bank's application portal
                    // For demo purposes, we'll just show an alert
                    alert(`Redirecting to ${offer.bank} application portal...`);
                  }}
                >
                  Continue to Application
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>
      </div>
    </div>
  );
}
