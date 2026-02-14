import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import ApplyLoanForm from "../../components/user/loan/ApplyLoanForm";
import type { User } from "../../types/user";
import type { Transaction } from "../../types/transaction";
import { UserService } from "../../services/user.service";
import { AccountService } from "../../services/account.service";
import { RepaymentService } from "../../services/repayment.service";
import type { RepaymentSummary } from "../../services/repayment.service";
import { useToast } from "../../context/ToastContext";
import PinPromptModal from "../../components/user/PinPromptModal";
import ContactBankManager from "../../components/user/ContactBankManager";

type LoanRow = {
  loan_id: string;
  loan_type?: string;
  loan_amount?: number;
  tenure_months?: number;
  status?: string;
  system_decision?: string;
  interest_rate?: number | null;
  emi_preview?: number | null;
  active_loan_id?: string | null;
  disbursed?: boolean;
  disbursed_at?: string | null;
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
  const [moneyAction, setMoneyAction] = useState<"DEPOSIT" | "WITHDRAW">("DEPOSIT");
  const [amount, setAmount] = useState("");
  const [digiPin, setDigiPin] = useState("");
  const [processing, setProcessing] = useState(false);
  const [showApplyLoan, setShowApplyLoan] = useState(false);
  const [showLoanStatus, setShowLoanStatus] = useState(false);
  const [showTransactions, setShowTransactions] = useState(false);
  const [loans, setLoans] = useState<LoanRow[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [showRepayments, setShowRepayments] = useState(false);
  const [repaymentLoading, setRepaymentLoading] = useState(false);
  const [pinModalOpen, setPinModalOpen] = useState(false);
  const [pinModalTitle, setPinModalTitle] = useState("Verify DigiPIN");
  const [pinModalLabel, setPinModalLabel] = useState("Confirm");
  const [pendingRepaymentAction, setPendingRepaymentAction] = useState<null | "EMI" | "INTEREST" | "FULL">(null);
  const [repayment, setRepayment] = useState<null | {
    loanApplicationId: string;
    activeLoanId: string;
    totalEmis: number;
    paidEmis: number;
    pendingEmis: number;
    outstandingAmount: number;
    interestDueNow: number;
    emis: Array<{
      id: string;
      emiNumber: number;
      dueDate: string;
      amount: number;
      status: "PAID" | "PENDING";
      paidAt?: string;
    }>;
  }>(null);

  const navigate = useNavigate();
  const toast = useToast();

  const refreshLoans = async () => {
    const data = await UserService.getLoan();
    setLoans(Array.isArray(data) ? data : []);
  };

  const refreshTransactions = async () => {
    const tx = await AccountService.getTransactions(100);
    setTransactions(Array.isArray(tx) ? tx : []);
  };

  const refreshRepayments = async (loanApplicationId: string) => {
    setRepaymentLoading(true);
    try {
      const res: RepaymentSummary = await RepaymentService.getSummary(loanApplicationId);
      setRepayment({
        loanApplicationId: res.loan_application_id,
        activeLoanId: res.active_loan_id,
        totalEmis: res.total_emis,
        paidEmis: res.paid_emis,
        pendingEmis: res.pending_emis,
        outstandingAmount: res.outstanding_amount,
        interestDueNow: res.interest_due_now,
        emis: (res.emis || []).map((e) => ({
          id: e._id,
          emiNumber: Number(e.emi_number),
          dueDate: e.due_date,
          amount: Number(e.emi_amount),
          status: e.status,
          paidAt: e.paid_at
        }))
      });
    } catch (e: unknown) {
      setRepayment(null);
      toast.push({ type: "error", message: getErrorMessage(e, "Failed to load repayment details") });
    } finally {
      setRepaymentLoading(false);
    }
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

        if (profile.kycStatus !== "COMPLETED") {
          toast.push({
            type: "info",
            message: "Please complete KYC to continue.",
          });
          navigate("/user/profile", { replace: true });
          return;
        }

        if (profile.accountStatus !== "APPROVED") {
          toast.push({
            type: "info",
            message:
              profile.accountStatus === "PENDING"
                ? "KYC submitted. Waiting for Bank Manager approval."
                : profile.accountStatus === "REJECTED"
                ? "Your profile was rejected. Please update and submit again."
                : "Account not approved yet.",
          });
          navigate("/user/profile", { replace: true });
          return;
        }

        setBalance(0);
        setBalanceVisible(false);

        // After approval, DigiPIN setup is mandatory for transactions.
        // Don't auto-redirect; dashboard will show a welcome prompt.
        if (profile.has_digi_pin === false) {
          setLoans([]);
          setTransactions([]);
          setShowRepayments(false);
          setRepayment(null);
          return;
        }

        try {
          await refreshLoans();
        } catch {
          setLoans([]);
        }

        try {
          await refreshTransactions();
        } catch {
          setTransactions([]);
        }

        setShowRepayments(false);
        setRepayment(null);
      } catch {
        setUser(null);
      } finally {
        setLoading(false);
      }
    };

    loadDashboard();
  }, [navigate, toast]);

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
      const res =
        moneyAction === "DEPOSIT"
          ? await AccountService.credit(parsedAmount, digiPin)
          : await AccountService.debit(parsedAmount, digiPin);

      setBalance(Number(res?.balance ?? balance));
      setBalanceVisible(true);
      setAmount("");
      setDigiPin("");
      await refreshTransactions();
      toast.push({
        type: "success",
        message:
          moneyAction === "DEPOSIT"
            ? "Amount deposited successfully"
            : "Amount withdrawn successfully",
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

  const canApplyLoan = user.kycStatus === "COMPLETED" && user.accountStatus === "APPROVED";
  const isMinorUser = Boolean(user.isMinor);
  const canApplyLoanFinal = canApplyLoan && !isMinorUser;

  const needsDigiPinSetup =
    user.kycStatus === "COMPLETED" &&
    user.accountStatus === "APPROVED" &&
    user.has_digi_pin === false;

  if (needsDigiPinSetup) {
    return (
      <div className="p-6">
        <div className="max-w-2xl mx-auto bg-white rounded-xl shadow p-6 space-y-3">
          <h1 className="text-2xl font-semibold text-gray-900">Welcome to MONIFY</h1>
          <p className="text-sm text-gray-700">
            Your account is approved. To start using banking transactions (deposit, withdraw, balance check, loan repayments),
            please set your DigiPIN now.
          </p>
          <button
            type="button"
            onClick={() => navigate("/user/digi-pin-setup")}
            className="px-4 py-2 bg-green-600 text-white rounded"
          >
            Set DigiPIN
          </button>
        </div>
      </div>
    );
  }

  const activeLoanApp = loans.find((l) =>
    ["APPROVED", "FINALIZED", "CLOSED", "PENDING", "MANUAL_REVIEW", "ESCALATED"].includes(
      String(l.status || "").toUpperCase()
    )
  );
  const hasRepayableLoan =
    Boolean(activeLoanApp?.loan_id) &&
    Boolean(activeLoanApp?.active_loan_id) &&
    Boolean(activeLoanApp?.disbursed) &&
    ["APPROVED", "FINALIZED", "CLOSED"].includes(String(activeLoanApp?.status || "").toUpperCase());

  return (
    <div className="p-6 space-y-6">
      {user.accountStatus === "PENDING" && (
        <div className="rounded border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">
          KYC submitted. Waiting for Bank Manager approval.
        </div>
      )}
      {user.accountStatus === "REJECTED" && (
        <div className="rounded border border-red-200 bg-red-50 p-3 text-sm text-red-800">
          Your profile/KYC was rejected by Bank Manager. Please edit details and resubmit KYC.
        </div>
      )}
      {user.accountStatus === "APPROVED" && (
        <div className="rounded border border-green-200 bg-green-50 p-3 text-sm text-green-800">
          Account approved. You can now use all user features.
        </div>
      )}
      {isMinorUser && (
        <div className="rounded border border-red-200 bg-red-50 p-3 text-sm text-red-800">
          You are marked as minor. Loan application is not allowed for users under 18.
        </div>
      )}

      <div className="bg-white rounded shadow p-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-sm text-gray-500">Available Balance</p>
            <p className="text-3xl font-bold text-gray-900">
              {balanceVisible ? `Rs. ${balance.toLocaleString("en-IN")}` : "XXXXXX.XXX"}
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
        <h2 className="text-lg font-semibold">Account Transactions</h2>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setMoneyAction("DEPOSIT")}
            className={`px-4 py-2 rounded ${
              moneyAction === "DEPOSIT"
                ? "bg-green-600 text-white"
                : "border border-gray-300 text-gray-700"
            }`}
          >
            Deposit Amount
          </button>
          <button
            type="button"
            onClick={() => setMoneyAction("WITHDRAW")}
            className={`px-4 py-2 rounded ${
              moneyAction === "WITHDRAW"
                ? "bg-green-600 text-white"
                : "border border-gray-300 text-gray-700"
            }`}
          >
            Withdraw Amount
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <input
            type="text"
            value={amount}
            onChange={(e) => {
              const value = e.target.value;
              // allow decimals up to 2 places
              if (/^\d*\.?\d{0,2}$/.test(value)) {
                setAmount(value);
              }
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
          {processing
            ? "Processing..."
            : moneyAction === "DEPOSIT"
            ? "Submit Deposit"
            : "Submit Withdraw"}
        </button>
      </div>

      <div className="bg-white rounded shadow p-6 space-y-4">
        <h2 className="text-lg font-semibold">Transaction History</h2>
        <button
          type="button"
          onClick={async () => {
            await refreshTransactions();
            setShowTransactions((v) => !v);
          }}
          className="px-4 py-2 border rounded"
        >
          {showTransactions ? "Hide Transactions" : "View Transactions"}
        </button>

        {showTransactions && (
          <div className="overflow-x-auto border rounded">
            {transactions.length === 0 ? (
              <div className="p-4 text-sm text-gray-500">No transactions found.</div>
            ) : (
              <table className="w-full text-sm">
                <thead className="bg-gray-100">
                  <tr>
                    <th className="px-3 py-2 text-left">Date & Time</th>
                    <th className="px-3 py-2 text-left">Type</th>
                    <th className="px-3 py-2 text-left">Reference</th>
                    <th className="px-3 py-2 text-left">Amount</th>
                    <th className="px-3 py-2 text-left">Balance After</th>
                    <th className="px-3 py-2 text-left">Loan ID</th>
                    <th className="px-3 py-2 text-left">Loan Manager ID</th>
                  </tr>
                </thead>
                <tbody>
                  {transactions.map((tx) => (
                    <tr key={tx.id} className="border-t">
                      <td className="px-3 py-2">
                        {tx.date ? new Date(tx.date).toLocaleString("en-IN") : "-"}
                      </td>
                      <td className="px-3 py-2">{tx.type || "-"}</td>
                      <td className="px-3 py-2">{tx.reference || "-"}</td>
                      <td className="px-3 py-2">
                        {typeof tx.amount === "number"
                          ? `Rs. ${Number(tx.amount).toLocaleString("en-IN")}`
                          : "-"}
                      </td>
                      <td className="px-3 py-2">
                        {typeof tx.balanceAfter === "number"
                          ? `Rs. ${Number(tx.balanceAfter).toLocaleString("en-IN")}`
                          : "-"}
                      </td>
                      <td className="px-3 py-2">{tx.loanId || "-"}</td>
                      <td className="px-3 py-2">{tx.managerId || "-"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        )}
      </div>

      <div className="bg-white rounded shadow p-6 space-y-4">
        <h2 className="text-lg font-semibold">Loans</h2>
        <div className="flex flex-wrap gap-3">
          <button
            onClick={() => {
              if (!canApplyLoanFinal) {
                toast.push({
                  type: "error",
                  message: isMinorUser
                    ? "Loan application is not allowed for users under 18."
                    : "Loan application is available only after bank approval.",
                });
                return;
              }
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
            disabled={hasOpenLoan || !canApplyLoanFinal}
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
          <button
            onClick={async () => {
              if (!activeLoanApp?.loan_id) {
                toast.push({ type: "error", message: "No loan found for repayment" });
                return;
              }
              if (!hasRepayableLoan) {
                toast.push({
                  type: "info",
                  message: "Repayment options are available after loan is approved and disbursed.",
                });
                setShowRepayments(true);
                setRepayment(null);
                return;
              }

              const next = !showRepayments;
              setShowRepayments(next);
              if (next) {
                await refreshRepayments(activeLoanApp.loan_id);
              }
            }}
            className="px-4 py-2 border rounded"
            disabled={!loans.length}
          >
            {showRepayments ? "Hide Repayments" : "Repayment Options"}
          </button>
        </div>

        {hasOpenLoan && (
          <div className="text-sm text-amber-700 bg-amber-50 border border-amber-200 rounded p-3">
            Existing loan found with non-closed status. You can apply for a new loan only after loan closure.
          </div>
        )}
        {!canApplyLoanFinal && (
          <div className="text-sm text-blue-700 bg-blue-50 border border-blue-200 rounded p-3">
            {isMinorUser
              ? "Loan application is blocked because user is under 18."
              : "Complete KYC and wait for Bank Manager approval before applying for a loan."}
          </div>
        )}

        {showApplyLoan && (
          <ApplyLoanForm
            user={user}
            disabled={hasOpenLoan || !canApplyLoanFinal}
            onApplied={async () => {
              await refreshLoans();
              setShowLoanStatus(true);
            }}
          />
        )}

        {showRepayments && (
          <div className="border rounded p-4 bg-gray-50 space-y-3">
            {!hasRepayableLoan ? (
              <div className="text-sm text-gray-700">
                Repayment panel will appear here after the loan is approved and disbursed to your bank account.
              </div>
            ) : repaymentLoading ? (
              <div className="text-sm text-gray-500">Loading repayment summary...</div>
            ) : repayment ? (
              <div className="space-y-3">
                <div className="grid grid-cols-1 md:grid-cols-5 gap-3">
                  <div className="bg-white border rounded p-3">
                    <div className="text-xs text-gray-500">Total EMIs</div>
                    <div className="text-lg font-semibold">{repayment.totalEmis}</div>
                  </div>
                  <div className="bg-white border rounded p-3">
                    <div className="text-xs text-gray-500">Paid EMIs</div>
                    <div className="text-lg font-semibold">{repayment.paidEmis}</div>
                  </div>
                  <div className="bg-white border rounded p-3">
                    <div className="text-xs text-gray-500">Pending EMIs</div>
                    <div className="text-lg font-semibold">{repayment.pendingEmis}</div>
                  </div>
                  <div className="bg-white border rounded p-3">
                    <div className="text-xs text-gray-500">Outstanding Amount</div>
                    <div className="text-lg font-semibold">
                      Rs. {Number(repayment.outstandingAmount).toLocaleString("en-IN")}
                    </div>
                  </div>
                  <div className="bg-white border rounded p-3">
                    <div className="text-xs text-gray-500">Interest Due Now</div>
                    <div className="text-lg font-semibold">
                      Rs. {Number(repayment.interestDueNow).toLocaleString("en-IN")}
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2">
                  <button
                    onClick={async () => {
                      if (!repayment.loanApplicationId) return;
                      setPendingRepaymentAction("EMI");
                      setPinModalTitle("Pay EMI");
                      setPinModalLabel("Pay EMI");
                      setPinModalOpen(true);
                    }}
                    className="px-4 py-2 bg-green-600 text-white rounded disabled:opacity-50"
                    disabled={processing || repayment.pendingEmis <= 0}
                  >
                    Pay EMI
                  </button>

                  <button
                    onClick={async () => {
                      if (!repayment.loanApplicationId) return;
                      setPendingRepaymentAction("INTEREST");
                      setPinModalTitle("Pay Interest Only");
                      setPinModalLabel("Pay Interest");
                      setPinModalOpen(true);
                    }}
                    className="px-4 py-2 border rounded disabled:opacity-50"
                    disabled={processing || repayment.pendingEmis <= 0}
                  >
                    Pay Interest Only
                  </button>

                  <button
                    onClick={async () => {
                      if (!repayment.loanApplicationId) return;
                      setPendingRepaymentAction("FULL");
                      setPinModalTitle("Pay Full Amount");
                      setPinModalLabel("Pay Full");
                      setPinModalOpen(true);
                    }}
                    className="px-4 py-2 border border-red-300 text-red-700 rounded disabled:opacity-50"
                    disabled={processing || repayment.pendingEmis <= 0}
                  >
                    Pay Full Amount
                  </button>
                </div>

                <div className="overflow-x-auto border rounded bg-white">
                  {repayment.emis.length === 0 ? (
                    <div className="p-3 text-sm text-gray-500">No EMI schedule found.</div>
                  ) : (
                    <table className="w-full text-sm">
                      <thead className="bg-gray-100">
                        <tr>
                          <th className="px-3 py-2 text-left">EMI No</th>
                          <th className="px-3 py-2 text-left">Due Date</th>
                          <th className="px-3 py-2 text-left">Amount</th>
                          <th className="px-3 py-2 text-left">Status</th>
                        </tr>
                      </thead>
                      <tbody>
                        {repayment.emis.map((e) => (
                          <tr key={e.id} className="border-t">
                            <td className="px-3 py-2">{e.emiNumber}</td>
                            <td className="px-3 py-2">
                              {e.dueDate ? new Date(e.dueDate).toLocaleDateString("en-IN") : "-"}
                            </td>
                            <td className="px-3 py-2">Rs. {Number(e.amount).toLocaleString("en-IN")}</td>
                            <td className="px-3 py-2">{e.status}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                </div>
              </div>
            ) : (
              <div className="text-sm text-gray-500">Select a loan to load repayment details.</div>
            )}
          </div>
        )}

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

      <PinPromptModal
        isOpen={pinModalOpen}
        title={pinModalTitle}
        confirmLabel={pinModalLabel}
        loading={processing}
        onClose={() => {
          setPinModalOpen(false);
          setPendingRepaymentAction(null);
        }}
        onConfirm={async (pin) => {
          if (!repayment?.loanApplicationId || !pendingRepaymentAction) return;
          try {
            setProcessing(true);
            if (pendingRepaymentAction === "EMI") {
              await RepaymentService.payEmi(repayment.loanApplicationId, pin);
              toast.push({ type: "success", message: "EMI payment successful" });
            } else if (pendingRepaymentAction === "INTEREST") {
              await RepaymentService.payInterestOnly(repayment.loanApplicationId, pin);
              toast.push({ type: "success", message: "Interest payment successful" });
            } else {
              await RepaymentService.payFull(repayment.loanApplicationId, pin);
              toast.push({ type: "success", message: "Full repayment successful. Loan closed." });
            }

            await refreshTransactions();
            await refreshLoans();
            await refreshRepayments(repayment.loanApplicationId);
            const b = await AccountService.getBalance();
            setBalance(Number(b?.balance ?? balance));
            setBalanceVisible(true);
            setPinModalOpen(false);
            setPendingRepaymentAction(null);
          } catch (e: unknown) {
            toast.push({ type: "error", message: getErrorMessage(e, "Repayment failed") });
          } finally {
            setProcessing(false);
          }
        }}
      />

      <ContactBankManager enabled={Boolean(user.approvedByManagerId)} />
    </div>
  );
};

export default UserDashboard;
