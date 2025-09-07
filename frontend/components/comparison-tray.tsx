import { EligibleOffer } from "@/app/types";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "./ui/dialog";
import { X } from "lucide-react";
import { formatCurrency } from "@/app/utils";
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
} from "./ui/alert-dialog";

// Comparison Tray Component
interface ComparisonTrayProps {
  offers: EligibleOffer[];
  show: boolean;
  onClose: () => void;
  onRemove: (offerId: string) => void;
}

function ComparisonTray({
  offers,
  show,
  onClose,
  onRemove,
}: ComparisonTrayProps) {
  // Get bank logo/icon based on bank name (same function as in OfferCard)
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
        className={`w-10 h-10 rounded-lg ${color} flex items-center justify-center text-white font-bold text-xs`}
      >
        {initials}
      </div>
    );
  };

  return (
    <Dialog open={show} onOpenChange={onClose}>
      <DialogContent
        className="max-w-[80vw] w-full max-h-[95vh] p-0"
        showCloseButton={false}
      >
        <DialogHeader className="p-6 pb-4">
          <div className="flex items-center justify-between">
            <div>
              <DialogTitle className="text-xl font-semibold">
                Compare Loan Offers
              </DialogTitle>
              <DialogDescription>
                Compare the offers side by side and select the best one for you.
              </DialogDescription>
            </div>
            <DialogClose asChild>
              <button className="p-2 hover:bg-gray-100 rounded-lg">
                <X className="w-5 h-5" />
              </button>
            </DialogClose>
          </div>
        </DialogHeader>

        <div className="flex-1 overflow-hidden px-6">
          <div className="overflow-x-auto overflow-y-auto max-h-[70vh]">
            <table className="w-full min-w-max">
              {/* Header with Bank Names */}
              <thead className="sticky top-0 bg-white z-10">
                <tr className="border-b-2 border-gray-200">
                  <th className="text-left py-4 pr-6 font-medium text-gray-700 min-w-[180px] sticky left-0 bg-white">
                    Features
                  </th>
                  {offers.map((offer) => (
                    <th
                      key={offer.id}
                      className="text-center py-4 px-4 min-w-[200px]"
                    >
                      <div className="flex flex-col items-center space-y-2">
                        <div className="flex relative items-center space-x-2 group">
                          {getBankIcon(offer.bank)}
                          <button
                            onClick={() => onRemove(offer.id)}
                            className="p-[2px] absolute  -top-1 right-0 group-hover:block hidden border border-gray-300  bg-white/60 hover:bg-gray-100 rounded cursor-pointer"
                            title="Remove from comparison"
                          >
                            <X className="w-3 h-3 text-black" />
                          </button>
                        </div>
                        <h4 className="font-semibold text-gray-900 text-sm text-center">
                          {offer.bank}
                        </h4>
                      </div>
                    </th>
                  ))}
                </tr>
              </thead>

              {/* Comparison Rows */}
              <tbody className="divide-y divide-gray-100">
                {/* Interest Rate Row */}
                <tr className="hover:bg-gray-50">
                  <td className="py-4 pr-6 font-medium text-gray-700 sticky left-0 bg-white hover:bg-gray-50">
                    Interest Rate (APR)
                  </td>
                  {offers.map((offer) => (
                    <td
                      key={`${offer.id}-apr`}
                      className="text-center py-4 px-4 min-w-[200px]"
                    >
                      <div className="font-semibold text-gray-900">
                        {(offer.interestAPR * 100).toFixed(2)}% -{" "}
                        {(offer.interestAPR * 100 + 2.5).toFixed(1)}%
                      </div>
                    </td>
                  ))}
                </tr>

                {/* Estimated EMI Row */}
                <tr className="hover:bg-gray-50">
                  <td className="py-4 pr-6 font-medium text-gray-700 sticky left-0 bg-white hover:bg-gray-50">
                    Estimated EMI
                  </td>
                  {offers.map((offer) => (
                    <td
                      key={`${offer.id}-emi`}
                      className="text-center py-4 px-4 min-w-[200px]"
                    >
                      <div className="font-semibold text-gray-900">
                        {formatCurrency(offer.estimatedEMI)}
                      </div>
                    </td>
                  ))}
                </tr>

                {/* Max Loan Amount Row */}
                <tr className="hover:bg-gray-50">
                  <td className="py-4 pr-6 font-medium text-gray-700 sticky left-0 bg-white hover:bg-gray-50">
                    Max Loan Amount
                  </td>
                  {offers.map((offer) => (
                    <td
                      key={`${offer.id}-amount`}
                      className="text-center py-4 px-4 min-w-[200px]"
                    >
                      <div className="font-semibold text-gray-900">
                        {formatCurrency(offer.maxLoanAmount)}
                      </div>
                    </td>
                  ))}
                </tr>

                {/* Max Tenure Row */}
                <tr className="hover:bg-gray-50">
                  <td className="py-4 pr-6 font-medium text-gray-700 sticky left-0 bg-white hover:bg-gray-50">
                    Max Tenure
                  </td>
                  {offers.map((offer) => (
                    <td
                      key={`${offer.id}-tenure`}
                      className="text-center py-4 px-4 min-w-[200px]"
                    >
                      <div className="font-semibold text-gray-900">
                        {Math.floor(offer.maxTenorMonths / 12)}-
                        {Math.ceil(offer.maxTenorMonths / 12)} Years
                      </div>
                    </td>
                  ))}
                </tr>

                {/* Min Salary Row */}
                <tr className="hover:bg-gray-50">
                  <td className="py-4 pr-6 font-medium text-gray-700 sticky left-0 bg-white hover:bg-gray-50">
                    Min Salary Required
                  </td>
                  {offers.map((offer) => (
                    <td
                      key={`${offer.id}-salary`}
                      className="text-center py-4 px-4 min-w-[200px]"
                    >
                      <div className="font-semibold text-gray-900">
                        {formatCurrency(offer.minSalary)}
                      </div>
                    </td>
                  ))}
                </tr>

                {/* Processing Fee Row */}
                <tr className="hover:bg-gray-50">
                  <td className="py-4 pr-6 font-medium text-gray-700 sticky left-0 bg-white hover:bg-gray-50">
                    Processing Fee
                  </td>
                  {offers.map((offer) => (
                    <td
                      key={`${offer.id}-fee`}
                      className="text-center py-4 px-4 min-w-[200px]"
                    >
                      <div className="font-semibold text-gray-900">
                        {typeof offer.processingFee === "number"
                          ? formatCurrency(offer.processingFee)
                          : offer.processingFee}
                      </div>
                    </td>
                  ))}
                </tr>

                {/* Features Row */}
                <tr className="hover:bg-gray-50">
                  <td className="py-4 pr-6 font-medium text-gray-700 sticky left-0 bg-white hover:bg-gray-50">
                    Key Features
                  </td>
                  {offers.map((offer) => (
                    <td
                      key={`${offer.id}-features`}
                      className="text-center py-4 px-4 min-w-[200px]"
                    >
                      <div className="space-y-1">
                        {offer.features.slice(0, 2).map((feature, index) => (
                          <div
                            key={index}
                            className="text-xs bg-blue-100 text-blue-800 px-2 py-1 rounded-full"
                          >
                            {feature}
                          </div>
                        ))}
                        {offer.features.length > 2 && (
                          <div className="text-xs text-gray-500">
                            +{offer.features.length - 2} more
                          </div>
                        )}
                      </div>
                    </td>
                  ))}
                </tr>

                {/* Action Row */}
                <tr className="bg-gray-50">
                  <td className="py-4 pr-6 font-medium text-gray-700 sticky left-0 bg-gray-50">
                    Action
                  </td>
                  {offers.map((offer) => (
                    <td
                      key={`${offer.id}-action`}
                      className="text-center py-4 px-4 min-w-[200px]"
                    >
                      <AlertDialog>
                        <AlertDialogTrigger asChild>
                          <button className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg font-medium text-sm transition-colors w-full">
                            Apply Now
                          </button>
                        </AlertDialogTrigger>
                        <AlertDialogContent>
                          <AlertDialogHeader>
                            <AlertDialogTitle>Apply for Loan</AlertDialogTitle>
                            <AlertDialogDescription>
                              You are about to apply for a loan with{" "}
                              {offer.bank}. This will redirect you to the bank's
                              application portal.
                            </AlertDialogDescription>
                          </AlertDialogHeader>
                          <AlertDialogFooter>
                            <AlertDialogCancel>Cancel</AlertDialogCancel>
                            <AlertDialogAction
                              onClick={() => {
                                alert(
                                  `Redirecting to ${offer.bank} application portal...`
                                );
                              }}
                            >
                              Continue to Application
                            </AlertDialogAction>
                          </AlertDialogFooter>
                        </AlertDialogContent>
                      </AlertDialog>
                    </td>
                  ))}
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

export default ComparisonTray;
