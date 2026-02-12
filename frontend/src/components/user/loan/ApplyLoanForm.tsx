import { useState } from "react";
import type { User } from "../../../types/user";
import { UserService } from "../../../services/user.service";

interface Props {
  user: User;
}

type LoanPreviewResponse = {
  interest_rate: number;
  emi_preview: number;
};

const getErrorMessage = (error: unknown, fallback: string) => {
  const maybe = error as { response?: { data?: { detail?: string } } };
  return maybe?.response?.data?.detail || fallback;
};

const ApplyLoanForm = ({ user }: Props) => {
  const [loanAmount, setLoanAmount] = useState("");
  const [tenure, setTenure] = useState<number>(12);
  const [reason, setReason] = useState("");
  const [monthlyIncome, setMonthlyIncome] = useState("");
  const [occupation, setOccupation] = useState("");
  const [incomeSlipUrl, setIncomeSlipUrl] = useState("");
  const [showEmiPreview, setShowEmiPreview] = useState(false);

  const hasActiveLoan = user.loanStatus === "APPROVED";

  const [serverPreview, setServerPreview] = useState<LoanPreviewResponse | null>(null);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [applyLoading, setApplyLoading] = useState(false);
  const [previewError, setPreviewError] = useState<string | null>(null);
  const [applyError, setApplyError] = useState<string | null>(null);
  const [applySuccess, setApplySuccess] = useState<string | null>(null);


  // remove commas → pure number string
    const unformatNumber = (value: string) =>
    value.replace(/,/g, "");

    // add commas → formatted string
    const formatNumber = (value: string) => {
    if (!value) return "";
    return Number(value).toLocaleString("en-IN");
    };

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
          Monthly Income
        </label>
        <input
          type="number"
          min={1}
          value={monthlyIncome}
          onChange={(e) => setMonthlyIncome(e.target.value)}
          className="w-full border rounded px-3 py-2"
          placeholder="Enter monthly income"
          disabled={hasActiveLoan}
        />
      </div>

      <div>
        <label className="block text-sm font-medium mb-1">
          Occupation
        </label>
        <input
          type="text"
          value={occupation}
          onChange={(e) => setOccupation(e.target.value)}
          className="w-full border rounded px-3 py-2"
          placeholder="Enter occupation (example: EMPLOYEE)"
          disabled={hasActiveLoan}
        />
      </div>

      <div>
        <label className="block text-sm font-medium mb-1">
          Income Slip URL
        </label>
        <input
          type="url"
          value={incomeSlipUrl}
          onChange={(e) => setIncomeSlipUrl(e.target.value)}
          className="w-full border rounded px-3 py-2"
          placeholder="https://example.com/payslip.pdf"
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
        onClick={async () => {
          setServerPreview(null);
          setPreviewError(null);

          if (!loanAmount || !reason.trim()) {
            setPreviewError("Loan amount and reason are required");
            return;
          }
          if (!monthlyIncome || Number(monthlyIncome) <= 0) {
            setPreviewError("Monthly income must be greater than 0");
            return;
          }
          if (!occupation.trim()) {
            setPreviewError("Occupation is required");
            return;
          }
          if (!incomeSlipUrl.trim()) {
            setPreviewError("Income slip URL is required");
            return;
          }

          setPreviewLoading(true);
          try {
            const payload = {
              loan_type: 'PERSONAL',
              loan_amount: Number(unformatNumber(loanAmount)),
              tenure_months: tenure,
              reason,
              income_slip_url: incomeSlipUrl,
              monthly_income: Number(monthlyIncome),
              occupation,
              pending_emis: 0,
              previous_loans: 0
            };

            const res = await UserService.previewLoan(payload);
            setServerPreview(res);
            setShowEmiPreview(true);
          } catch (e: unknown) {
            setPreviewError(getErrorMessage(e, "Preview failed"));
          } finally {
            setPreviewLoading(false);
          }
        }}
        disabled={hasActiveLoan || !loanAmount || previewLoading}
        className="px-4 py-2 bg-blue-600 text-white rounded disabled:opacity-50"
      >
        {previewLoading ? 'Previewing…' : 'Preview EMI'}
      </button>

          {showEmiPreview && serverPreview && (
        <div className="p-4 border rounded bg-blue-50 space-y-2">
          <p><strong>Loan Amount:</strong> ₹{loanAmount.toLocaleString()}</p>
          <p><strong>Tenure:</strong> {tenure} months</p>
          <p><strong>Interest Rate:</strong> {serverPreview.interest_rate}%</p>
          <p className="text-lg font-bold">
            Monthly EMI: ₹{Number(serverPreview.emi_preview).toLocaleString()}
          </p>
          <p>
            <strong>Total Payable:</strong> ₹{(Number(serverPreview.emi_preview) * tenure).toLocaleString()}
          </p>

          <div>
            {applyError && <div className="text-sm text-red-600">{applyError}</div>}
            {applySuccess && <div className="text-sm text-green-700">{applySuccess}</div>}

            <button
              onClick={async () => {
                setApplyError(null);
                setApplySuccess(null);
                setApplyLoading(true);
                try {
                  const payload = {
                    loan_type: 'PERSONAL',
                    loan_amount: Number(unformatNumber(loanAmount)),
                    tenure_months: tenure,
                    reason,
                    income_slip_url: incomeSlipUrl,
                    monthly_income: Number(monthlyIncome),
                    occupation,
                    pending_emis: 0,
                    previous_loans: 0
                  };

                  const idempotency = String(Date.now()) + Math.random().toString(36).slice(2,8);
                  await UserService.applyForLoan(payload, idempotency);
                  setApplySuccess('Loan application submitted');
                } catch (e: unknown) {
                  setApplyError(getErrorMessage(e, "Apply failed"));
                } finally {
                  setApplyLoading(false);
                }
              }}
              className="mt-3 px-4 py-2 bg-green-600 text-white rounded disabled:opacity-50"
              disabled={hasActiveLoan || applyLoading}
            >
              {applyLoading ? 'Applying…' : 'Confirm Apply'}
            </button>
          </div>
        </div>
      )}
      {previewError && <div className="text-sm text-red-600 mt-2">{previewError}</div>}
    </div>
  );
};

export default ApplyLoanForm;
