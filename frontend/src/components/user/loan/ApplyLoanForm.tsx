import { useState } from "react";
import type { User } from "../../../types/user";

interface Props {
  user: User;
}

const ApplyLoanForm = ({ user }: Props) => {
  const [loanAmount, setLoanAmount] = useState("");
  const [tenure, setTenure] = useState<number>(12);
  const [reason, setReason] = useState("");
  const [showEmiPreview, setShowEmiPreview] = useState(false);

  const interestRate = 12; // mock interest rate

  const hasActiveLoan = user.loanStatus === "APPROVED";

  const calculateEmi = (
    principal: number,
    months: number,
    annualRate: number
  ) => {
    if (!principal || !months) return 0;

    const monthlyRate = annualRate / 12 / 100;
    return Math.round(
      (principal * monthlyRate * Math.pow(1 + monthlyRate, months)) /
        (Math.pow(1 + monthlyRate, months) - 1)
    );
  };


  // remove commas → pure number string
    const unformatNumber = (value: string) =>
    value.replace(/,/g, "");

    // add commas → formatted string
    const formatNumber = (value: string) => {
    if (!value) return "";
    return Number(value).toLocaleString("en-IN");
    };

    const principal = Number(unformatNumber(loanAmount));
    const monthlyEmi = calculateEmi(principal, tenure, interestRate);
    const totalPayable = monthlyEmi * tenure;


  return (
    <div className="max-w-xl space-y-4">
      {hasActiveLoan && (
        <div className="p-4 bg-red-100 text-red-700 rounded">
          You already have an active loan. You can apply again after
          completing the current loan.
        </div>
      )}

      <div>
        <label className="block text-sm font-medium mb-1">
          Loan Amount
        </label>
        <input
            type="text"
            inputMode="numeric"
            value={loanAmount}
            onChange={(e) => {
                const rawValue = unformatNumber(e.target.value);

                // allow only digits
                if (/^\d*$/.test(rawValue)) {
                const noLeadingZero = rawValue.replace(/^0+(?!$)/, "");
                setLoanAmount(formatNumber(noLeadingZero));
                }
            }}
            placeholder="Enter loan amount"
            className="w-full border rounded px-3 py-2"
            />

      </div>

      <div>
        <label className="block text-sm font-medium mb-1">
          Reason for Loan
        </label>
        <textarea
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          className="w-full border rounded px-3 py-2"
          rows={3}
          disabled={hasActiveLoan}
        />
      </div>

      <div>
        <label className="block text-sm font-medium mb-1">
          Monthly Income Payslip
        </label>
        <input
          type="file"
          className="w-full border rounded px-3 py-2"
          disabled={hasActiveLoan}
        />
      </div>

      <div>
        <label className="block text-sm font-medium mb-1">
          Tenure (Months)
        </label>
        <select
          value={tenure}
          onChange={(e) => setTenure(Number(e.target.value))}
          className="w-full border rounded px-3 py-2"
          disabled={hasActiveLoan}
        >
          {[6, 12, 18, 24, 36].map((m) => (
            <option key={m} value={m}>
              {m} Months
            </option>
          ))}
        </select>
      </div>

      <button
        onClick={() => setShowEmiPreview(true)}
        disabled={hasActiveLoan || !loanAmount}
        className="px-4 py-2 bg-blue-600 text-white rounded disabled:opacity-50"
      >
        Preview EMI
      </button>

      {showEmiPreview && (
        <div className="p-4 border rounded bg-blue-50 space-y-2">
          <p><strong>Loan Amount:</strong> ₹{loanAmount.toLocaleString()}</p>
          <p><strong>Tenure:</strong> {tenure} months</p>
          <p><strong>Interest Rate:</strong> {interestRate}%</p>
          <p className="text-lg font-bold">
            Monthly EMI: ₹{monthlyEmi.toLocaleString()}
          </p>
          <p>
            <strong>Total Payable:</strong> ₹{totalPayable.toLocaleString()}
          </p>

          <button
            className="mt-3 px-4 py-2 bg-green-600 text-white rounded"
            disabled={hasActiveLoan}
          >
            Submit Loan Application
          </button>
        </div>
      )}
    </div>
  );
};

export default ApplyLoanForm;
