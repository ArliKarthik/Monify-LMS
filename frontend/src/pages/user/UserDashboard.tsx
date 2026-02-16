import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import type { User } from "../../types/user";
import type { Transaction } from "../../types/transaction";
import { UserService } from "../../services/user.service";
import { AccountService } from "../../services/account.service";
import { useToast } from "../../context/ToastContext";
import ContactBankManager from "../../components/user/ContactBankManager";
import ButtonLoader from "../../components/loaders/ButtonLoader";
import CircularLoader from "../../components/loaders/CircularLoader";
import { SkeletonCard, SkeletonTable } from "../../components/loaders";
import Pagination from "../../components/common/Pagination";

const getErrorMessage = (error: unknown, fallback: string) => {
  const maybe = error as { response?: { data?: { detail?: string } } };
  return maybe?.response?.data?.detail || fallback;
};

const UserDashboard = () => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [balance, setBalance] = useState<number>(0);
  const [balanceVisible, setBalanceVisible] = useState(false);
  const [accountNumber, setAccountNumber] = useState<string>("");
  const [ifscCode, setIfscCode] = useState<string>("");
  const [showBalancePrompt, setShowBalancePrompt] = useState(false);
  const [balancePin, setBalancePin] = useState("");
  const [checkingBalance, setCheckingBalance] = useState(false);
  const [moneyAction, setMoneyAction] = useState<"DEPOSIT" | "WITHDRAW">("DEPOSIT");
  const [amount, setAmount] = useState("");
  const [digiPin, setDigiPin] = useState("");
  const [processing, setProcessing] = useState(false);
  const [showTransactions, setShowTransactions] = useState(false);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [txLoading, setTxLoading] = useState(false);
  const [txPage, setTxPage] = useState(1);
  const [txPageSize, setTxPageSize] = useState(10);
  const [txTotal, setTxTotal] = useState(0);
  const [txTypeFilter, setTxTypeFilter] = useState<"ALL" | "CREDIT" | "DEBIT">("ALL");
  const getCurrentMonth = () => {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    return `${y}-${m}`; // YYYY-MM
  };
  const [txMonth, setTxMonth] = useState(() => getCurrentMonth());
  const [txDay, setTxDay] = useState(""); // YYYY-MM-DD

  const navigate = useNavigate();
  const toast = useToast();

  const toLocalYMD = (d: Date) => {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${y}-${m}-${day}`;
  };

  const getMonthRange = (ym: string) => {
    const [yStr, mStr] = String(ym || "").split("-");
    const y = Number(yStr);
    const m = Number(mStr);
    if (!y || !m || m < 1 || m > 12) return { from: undefined as string | undefined, to: undefined as string | undefined };
    const start = new Date(y, m - 1, 1);
    const end = new Date(y, m, 0);
    return { from: toLocalYMD(start), to: toLocalYMD(end) };
  };

  const refreshTransactions = async (opts?: {
    page?: number;
    txType?: "ALL" | "CREDIT" | "DEBIT";
    month?: string;
    day?: string;
    pageSize?: number;
  }) => {
    const page = Math.max(1, opts?.page ?? txPage);
    const nextType = opts?.txType ?? txTypeFilter;
    const nextMonth = opts?.month ?? txMonth;
    const nextDay = ((opts?.day ?? txDay) || "").trim();
    const nextPageSize = opts?.pageSize ?? txPageSize;

    const range = getMonthRange(nextMonth);
    const day = nextDay;
    const dateFrom = day ? day : range.from;
    const dateTo = day ? day : range.to;

    setTxLoading(true);
    try {
      const res = await AccountService.getTransactionsPaged({
        page,
        pageSize: nextPageSize,
        txType: nextType,
        dateFrom,
        dateTo,
      });
      setTransactions(Array.isArray(res.transactions) ? res.transactions : []);
      setTxTotal(Number(res.total || 0));
      setTxPage(page);
    } catch (e: unknown) {
      setTransactions([]);
      setTxTotal(0);
      toast.push({ type: "error", message: getErrorMessage(e, "Failed to load transactions") });
    } finally {
      setTxLoading(false);
    }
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
        setAccountNumber("");
        setIfscCode("");

        // After approval, DigiPIN setup is mandatory for transactions.
        // Don't auto-redirect; dashboard will show a welcome prompt.
        if (profile.has_digi_pin === false) {
          try {
            const bd = await AccountService.getBankDetails();
            setAccountNumber(String(bd?.account_number || ""));
            setIfscCode(String(bd?.ifsc_code || ""));
          } catch {
            // optional
          }
          setTransactions([]);
          return;
        }

        try {
          try {
            const bd = await AccountService.getBankDetails();
            setAccountNumber(String(bd?.account_number || ""));
            setIfscCode(String(bd?.ifsc_code || ""));
          } catch {
            // optional
          }
          await refreshTransactions({ page: 1 });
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
    // refreshTransactions is intentionally excluded: it depends on UI filter state.
    // eslint-disable-next-line react-hooks/exhaustive-deps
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
      if (showTransactions) {
        await refreshTransactions();
      }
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
      setAccountNumber(String(res?.account_number || accountNumber || ""));
      setIfscCode(String(res?.ifsc_code || ifscCode || ""));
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
    return (
      <div className="p-6 space-y-6">
        {/* Status Alert Skeleton */}
        <div className="h-12 bg-gradient-to-r from-gray-200 to-gray-100 rounded animate-pulse" />
        
        {/* Balance Card Skeleton */}
        <SkeletonCard />
        
        {/* Transaction Section Skeleton */}
        <SkeletonCard />
        
        {/* Transaction History Skeleton */}
        <div className="bg-white rounded shadow p-6 space-y-4 animate-pulse">
          <div className="h-6 bg-gray-200 rounded w-1/4" />
          <div className="h-10 bg-gray-200 rounded" />
          <SkeletonTable rows={3} columns={4} />
        </div>
        
        {/* Loans Section Skeleton */}
        <SkeletonCard />
      </div>
    );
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
          <div className="text-sm text-gray-700">
            <div>
              <span className="text-gray-500">Account:</span>{" "}
              <span className="font-medium">{accountNumber || "-"}</span>
            </div>
            <div>
              <span className="text-gray-500">IFSC:</span>{" "}
              <span className="font-medium">{ifscCode || "-"}</span>
            </div>
          </div>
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
      {/* Circular Loader for Transactions */}
      <CircularLoader 
        isLoading={processing}
        text={moneyAction === "DEPOSIT" ? "Processing deposit..." : "Processing withdrawal..."}
      />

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
            <p className="text-3xl font-bold text-gray-900 transition-all duration-500 ease-in-out">
              {balanceVisible ? `Rs. ${balance.toLocaleString("en-IN")}` : "XXXXXX.XXX"}
            </p>
            <div className="mt-2 text-sm text-gray-600 space-y-1">
              <div>
                <span className="text-gray-500">Account:</span>{" "}
                <span className="font-medium text-gray-800">{accountNumber || "-"}</span>
              </div>
              <div>
                <span className="text-gray-500">IFSC:</span>{" "}
                <span className="font-medium text-gray-800">{ifscCode || "-"}</span>
              </div>
            </div>
          </div>
          <ButtonLoader
            type="button"
            onClick={() => setShowBalancePrompt(true)}
            isLoading={checkingBalance}
            disabled={processing || checkingBalance}
            variant="primary"
            className="px-3 py-2 text-sm"
          >
            Check Balance
          </ButtonLoader>
        </div>

        {/* Balance Input with Smooth Transition */}
        <div className={`transition-all duration-300 ease-in-out overflow-hidden ${showBalancePrompt ? 'mt-4 max-h-20 opacity-100' : 'max-h-0 opacity-0'}`}>
          <div className="flex flex-col md:flex-row gap-2">
            <input
              type="password"
              value={balancePin}
              onChange={(e) => setBalancePin(e.target.value)}
              className="border rounded px-3 py-2 md:flex-1 transition-all duration-300"
              placeholder="Enter DigiPIN to view balance"
              maxLength={6}
              disabled={checkingBalance}
            />
            <div className="flex gap-2">
              <ButtonLoader
                type="button"
                onClick={handleSecureBalanceCheck}
                isLoading={checkingBalance}
                disabled={checkingBalance}
                variant="primary"
                className="px-3 py-2 text-sm"
              >
                Verify
              </ButtonLoader>
              <button
                type="button"
                onClick={() => {
                  setShowBalancePrompt(false);
                  setBalancePin("");
                }}
                disabled={checkingBalance}
                className="px-3 py-2 border rounded disabled:opacity-50 transition-all duration-300"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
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

        <ButtonLoader
          type="button"
          onClick={handleAmountAction}
          isLoading={processing}
          disabled={processing}
          variant="primary"
          className="w-full py-2 text-sm"
        >
          {moneyAction === "DEPOSIT" ? "Submit Deposit" : "Submit Withdraw"}
        </ButtonLoader>
      </div>

      <div className="bg-white rounded shadow p-6 space-y-4">
        <h2 className="text-lg font-semibold">Transaction History</h2>
        <button
          type="button"
          onClick={async () => {
            const next = !showTransactions;
            setShowTransactions(next);
            if (next) {
              setTxPage(1);
              await refreshTransactions({ page: 1 });
            }
          }}
          className="px-4 py-2 border rounded"
        >
          {showTransactions ? "Hide Transactions" : "View Transactions"}
        </button>

        {showTransactions && (
          <div className="space-y-3">
            <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
              <div>
                <label className="block text-xs text-gray-500 mb-1">Type</label>
                <select
                  value={txTypeFilter}
                  onChange={async (e) => {
                    const v = e.target.value as "ALL" | "CREDIT" | "DEBIT";
                    setTxTypeFilter(v);
                    setTxPage(1);
                    await refreshTransactions({ page: 1, txType: v });
                  }}
                  className="w-full border rounded px-3 py-2 bg-white"
                >
                  <option value="ALL">All</option>
                  <option value="CREDIT">Credit</option>
                  <option value="DEBIT">Debit</option>
                </select>
              </div>
              <div>
                <label className="block text-xs text-gray-500 mb-1">Month</label>
                <input
                  type="month"
                  value={txMonth}
                  onChange={async (e) => {
                    const v = e.target.value;
                    setTxMonth(v);
                    setTxDay("");
                    setTxPage(1);
                    await refreshTransactions({ page: 1, month: v, day: "" });
                  }}
                  className="w-full border rounded px-3 py-2 bg-white"
                />
              </div>
              <div>
                <label className="block text-xs text-gray-500 mb-1">Day (Optional)</label>
                <input
                  type="date"
                  value={txDay}
                  onChange={async (e) => {
                    const v = e.target.value;
                    setTxDay(v);
                    setTxPage(1);
                    await refreshTransactions({ page: 1, day: v });
                  }}
                  className="w-full border rounded px-3 py-2 bg-white"
                />
              </div>
              <div>
                <label className="block text-xs text-gray-500 mb-1">Rows</label>
                <select
                  value={txPageSize}
                  onChange={async (e) => {
                    const v = Number(e.target.value);
                    setTxPageSize(v);
                    setTxPage(1);
                    await refreshTransactions({ page: 1, pageSize: v });
                  }}
                  className="w-full border rounded px-3 py-2 bg-white"
                >
                  {[10, 25, 50, 100].map((n) => (
                    <option key={n} value={n}>
                      {n} / page
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex items-center justify-between gap-2">
              <div className="text-xs text-gray-500">
                {txTotal ? `Total: ${Number(txTotal).toLocaleString("en-IN")}` : "Total: 0"}
              </div>
              <button
                type="button"
                className="px-3 py-2 border rounded text-sm hover:bg-gray-50"
                onClick={async () => {
                  const month = getCurrentMonth();
                  setTxTypeFilter("ALL");
                  setTxMonth(month);
                  setTxDay("");
                  setTxPageSize(10);
                  setTxPage(1);
                  await refreshTransactions({
                    page: 1,
                    txType: "ALL",
                    month,
                    day: "",
                    pageSize: 10,
                  });
                }}
                disabled={
                  txTypeFilter === "ALL" &&
                  txDay === "" &&
                  txMonth === getCurrentMonth() &&
                  txPageSize === 10
                }
              >
                Clear Filters
              </button>
            </div>

            <div className="overflow-x-auto border rounded">
              {txLoading ? (
                <div className="p-4 text-sm text-gray-500">Loading transactions...</div>
              ) : transactions.length === 0 ? (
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

            <div className="flex justify-center py-2">
              <Pagination
                currentPage={txPage}
                totalPages={Math.max(1, Math.ceil((txTotal || 0) / txPageSize))}
                onPageChange={async (p) => {
                  await refreshTransactions({ page: p });
                }}
              />
            </div>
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
