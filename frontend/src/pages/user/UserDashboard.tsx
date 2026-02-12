import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import ApplyLoanForm from "../../components/user/loan/ApplyLoanForm";
import type { User } from "../../types/user";
import { UserService } from "../../services/user.service";
import { AccountService } from "../../services/account.service";
import { useToast } from "../../context/ToastContext";

type LoanRow = {
  loan_id: string;
  loan_type?: string;
  loan_amount?: number;
  tenure_months?: number;
  status?: string;
  system_decision?: string;
  applied_at?: string;
};

const getErrorMessage = (error: unknown, fallback: string) => {
  const maybe = error as { response?: { data?: { detail?: string } } };
  return maybe?.response?.data?.detail || fallback;
};

const UserDashboard = () => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [balance, setBalance] = useState<number>(0);
  const [balanceVisible, setBalanceVisible] = useState(false);
  const [showBalancePrompt, setShowBalancePrompt] = useState(false);
  const [balancePin, setBalancePin] = useState("");
  const [checkingBalance, setCheckingBalance] = useState(false);
  const [amount, setAmount] = useState("");
  const [digiPin, setDigiPin] = useState("");
  const [processing, setProcessing] = useState(false);
  const [showApplyLoan, setShowApplyLoan] = useState(false);
  const [showLoanStatus, setShowLoanStatus] = useState(false);
  const [loans, setLoans] = useState<LoanRow[]>([]);

  const navigate = useNavigate();
  const toast = useToast();

  const refreshLoans = async () => {
    const data = await UserService.getLoan();
    setLoans(Array.isArray(data) ? data : []);
  };

  const hasOpenLoan = loans.some((loan) =>
    ["PENDING", "MANUAL_REVIEW", "ESCALATED", "APPROVED", "FINALIZED"].includes(
      String(loan.status || "").toUpperCase()
    )
  );

  useEffect(() => {
    const loadDashboard = async () => {
      try {
        setLoading(true);
        const profile = await UserService.getProfile();
        setUser(profile);

        const hasDigiPin = (profile as User & { has_digi_pin?: boolean }).has_digi_pin;
        if (hasDigiPin === false) {
          navigate("/user/digi-pin-setup", { replace: true });
          return;
        }

        setBalance(0);
        setBalanceVisible(false);

        try {
          await refreshLoans();
        } catch {
          setLoans([]);
        }
      } catch {
        setUser(null);
      } finally {
        setLoading(false);
      }
    };

    loadDashboard();
  }, [navigate]);

  const handleAmountAction = async () => {
    const parsedAmount = Number(amount);
    if (!parsedAmount || parsedAmount <= 0) {
      toast.push({ type: "error", message: "Enter a valid amount" });
      return;
    }

    if (!/^\d{4,6}$/.test(digiPin)) {
      toast.push({ type: "error", message: "Enter a valid 4-6 digit DigiPIN" });
      return;
    }

    try {
      setProcessing(true);
      const res = await AccountService.credit(parsedAmount, digiPin);

      setBalance(Number(res?.balance ?? balance));
      setBalanceVisible(true);
      setAmount("");
      setDigiPin("");
      toast.push({
        type: "success",
        message: "Amount deposited successfully",
      });
    } catch (e: unknown) {
      toast.push({
        type: "error",
        message: getErrorMessage(e, "Transaction failed"),
      });
    } finally {
      setProcessing(false);
    }
  };

  const handleSecureBalanceCheck = async () => {
    if (!/^\d{4,6}$/.test(balancePin)) {
      toast.push({ type: "error", message: "Enter a valid 4-6 digit DigiPIN" });
      return;
    }

    try {
      setCheckingBalance(true);
      const res = await AccountService.getSecureBalance(balancePin);
      setBalance(Number(res?.balance ?? 0));
      setBalanceVisible(true);
      setShowBalancePrompt(false);
      setBalancePin("");
      toast.push({ type: "success", message: "Balance fetched successfully" });
    } catch (e: unknown) {
      toast.push({ type: "error", message: getErrorMessage(e, "Failed to fetch balance") });
    } finally {
      setCheckingBalance(false);
    }
  };

  if (loading) {
    return <div className="p-6 text-center text-gray-500">Loading dashboard...</div>;
  }

  if (!user) {
    return <div className="p-6 text-center text-red-500">Unable to load user details</div>;
  }

  return (
    <div className="p-6 space-y-6">
      <div className="bg-white rounded shadow p-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-sm text-gray-500">Available Balance</p>
            <p className="text-3xl font-bold text-gray-900">
              {balanceVisible ? `Rs. ${balance.toLocaleString("en-IN")}` : "XXX"}
            </p>
            <p className="text-sm text-gray-500 mt-1">
              KYC: {user.kycStatus ?? "-"} | Account: {user.accountStatus ?? "-"}
            </p>
          </div>
          <button
            onClick={() => setShowBalancePrompt(true)}
            className="px-3 py-2 bg-green-600 text-white rounded text-sm disabled:opacity-50"
            disabled={processing}
          >
            Check Balance
          </button>
        </div>

        {showBalancePrompt && (
          <div className="mt-4 flex flex-col md:flex-row gap-2">
            <input
              type="password"
              value={balancePin}
              onChange={(e) => setBalancePin(e.target.value)}
              className="border rounded px-3 py-2 md:w-80"
              placeholder="Enter DigiPIN to view balance"
              maxLength={6}
            />
            <div className="flex gap-2">
              <button
                onClick={handleSecureBalanceCheck}
                disabled={checkingBalance}
                className="px-3 py-2 bg-green-600 text-white rounded disabled:opacity-50"
              >
                {checkingBalance ? "Checking..." : "Verify"}
              </button>
              <button
                onClick={() => {
                  setShowBalancePrompt(false);
                  setBalancePin("");
                }}
                className="px-3 py-2 border rounded"
              >
                Cancel
              </button>
            </div>
          </div>
        )}
      </div>

      <div className="bg-white rounded shadow p-6 space-y-4">
        <h2 className="text-lg font-semibold">Deposit with DigiPIN</h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <input
            type="text"
            value={amount}
            onChange={(e) => {
              const value = e.target.value.replace(/[^\d]/g, "");
              setAmount(value);
            }}
            autoComplete="off"
            name="deposit_amount"
            className="border rounded px-3 py-2 bg-white text-gray-900 [&:-webkit-autofill]:shadow-[inset_0_0_0px_1000px_white] [&:-webkit-autofill]:[-webkit-text-fill-color:#111827]"
            placeholder="Enter amount"
          />
          <input
            type="password"
            value={digiPin}
            onChange={(e) => setDigiPin(e.target.value)}
            autoComplete="new-password"
            name="deposit_digipin"
            className="border rounded px-3 py-2 bg-white text-gray-900 [&:-webkit-autofill]:shadow-[inset_0_0_0px_1000px_white] [&:-webkit-autofill]:[-webkit-text-fill-color:#111827]"
            placeholder="Enter DigiPIN (4-6 digits)"
            maxLength={6}
          />
        </div>

        <button
          onClick={handleAmountAction}
          disabled={processing}
          className="px-4 py-2 bg-green-600 text-white rounded disabled:opacity-50"
        >
          {processing ? "Processing..." : "Deposit Amount"}
        </button>
      </div>

      <div className="bg-white rounded shadow p-6 space-y-4">
        <h2 className="text-lg font-semibold">Loans</h2>
        <div className="flex flex-wrap gap-3">
          <button
            onClick={() => {
              if (hasOpenLoan) {
                toast.push({
                  type: "error",
                  message: "You already have a pending/active loan. Close it before applying again.",
                });
                return;
              }
              setShowApplyLoan((v) => !v);
            }}
            className="px-4 py-2 bg-green-600 text-white rounded disabled:opacity-50"
            disabled={hasOpenLoan}
          >
            {showApplyLoan ? "Close Apply Loan" : "Apply for Loan"}
          </button>
          <button
            onClick={async () => {
              await refreshLoans();
              setShowLoanStatus((v) => !v);
            }}
            className="px-4 py-2 border rounded"
          >
            {showLoanStatus ? "Hide Loan Status" : "View Loan Applications"}
          </button>
        </div>

        {hasOpenLoan && (
          <div className="text-sm text-amber-700 bg-amber-50 border border-amber-200 rounded p-3">
            Existing loan found with non-closed status. You can apply for a new loan only after loan closure.
          </div>
        )}

        {showApplyLoan && <ApplyLoanForm user={user} />}

        {showLoanStatus && (
          <div className="overflow-x-auto border rounded">
            {loans.length === 0 ? (
              <div className="p-4 text-sm text-gray-500">No loan applications found.</div>
            ) : (
              <table className="w-full text-sm">
                <thead className="bg-gray-100">
                  <tr>
                    <th className="px-3 py-2 text-left">Loan ID</th>
                    <th className="px-3 py-2 text-left">Type</th>
                    <th className="px-3 py-2 text-left">Amount</th>
                    <th className="px-3 py-2 text-left">Status</th>
                    <th className="px-3 py-2 text-left">System Decision</th>
                    <th className="px-3 py-2 text-left">Applied At</th>
                  </tr>
                </thead>
                <tbody>
                  {loans.map((loan) => (
                    <tr key={loan.loan_id} className="border-t">
                      <td className="px-3 py-2">{loan.loan_id}</td>
                      <td className="px-3 py-2">{loan.loan_type ?? "-"}</td>
                      <td className="px-3 py-2">
                        {loan.loan_amount ? `Rs. ${Number(loan.loan_amount).toLocaleString("en-IN")}` : "-"}
                      </td>
                      <td className="px-3 py-2">{loan.status ?? "-"}</td>
                      <td className="px-3 py-2">{loan.system_decision ?? "-"}</td>
                      <td className="px-3 py-2">
                        {loan.applied_at ? new Date(loan.applied_at).toLocaleString() : "-"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default UserDashboard;
