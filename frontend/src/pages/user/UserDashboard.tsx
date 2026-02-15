import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import type { User } from "../../types/user";
import type { Transaction } from "../../types/transaction";
import { UserService } from "../../services/user.service";
import { AccountService } from "../../services/account.service";
import { useToast } from "../../context/ToastContext";
import ContactBankManager from "../../components/user/ContactBankManager";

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
  const [showTransactions, setShowTransactions] = useState(false);
  const [transactions, setTransactions] = useState<Transaction[]>([]);

  const navigate = useNavigate();
  const toast = useToast();

  const refreshTransactions = async () => {
    const tx = await AccountService.getTransactions(100);
    setTransactions(Array.isArray(tx) ? tx : []);
  };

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
          setTransactions([]);
          return;
        }

        try {
          await refreshTransactions();
        } catch {
          setTransactions([]);
        }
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

      <div className="bg-white rounded shadow p-6">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-semibold">Loans & Repayments</h2>
            <p className="text-sm text-gray-600 mt-1">Manage your loan applications and repayments</p>
          </div>
          <a
            href="/user/loans"
            className="px-4 py-2 bg-green-600 text-white rounded hover:bg-green-700 transition"
          >
            Go to Loans →
          </a>
        </div>
      </div>

      <ContactBankManager enabled={Boolean(user.approvedByManagerId)} />
    </div>
  );
};

export default UserDashboard;
