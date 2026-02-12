import { useState, useEffect } from "react";
import type { User } from "../../../types/user";
import { AdminUserService } from "../../../services/adminUser.service";
import type { Transaction } from "../../../services/adminUser.service";
import Pagination from "../../common/Pagination";

interface Props {
  user: User;
  isOpen: boolean;
  onClose: () => void;
}

interface LoanTabProps {
  user: User;
  transactions: Transaction[];
  loading: boolean;
  currentPage: number;
  totalPages: number;
  onPageChange: (page: number) => void;
}

// helper to shorten long IDs
const shortId = (id?: string) =>
  id ? `${id.slice(0, 6)}...${id.slice(-4)}` : "—";

const UserDetailsModal = ({ user, onClose }: Props) => {
  const [total, setTotal] = useState(0);
  const [skip, setSkip] = useState(0);
  const limit = 5;

  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(false);

  const [tab, setTab] = useState<"personal" | "loan">("personal");
  useEffect(() => {
    if (tab !== "loan") return;

    const fetchTransactions = async () => {
      try {
        setLoading(true);

        const data = await AdminUserService.getUserTransactions(user.userId, skip, limit);
        setTransactions(data.transactions);
        setTotal(data.total)
      } catch (error) {
        console.error("Transaction fetch error:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchTransactions();
  }, [tab, user, skip]);

  const currentPage = Math.floor(skip / limit) + 1;
  const totalPages = Math.ceil(total / limit);

  const handlePageChange = (page: number) => {
    setSkip((page - 1) * limit);
  };

  useEffect(() => {
    setSkip(0);
  }, [user]);

  return (
    <div className="fixed inset-0 bg-black/30 flex justify-end z-50">
      <div className="w-[600px] bg-white p-6 relative overflow-y-auto max-h-screen">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-lg"
        >
          ✕
        </button>

        <h2 className="text-lg font-bold">{user.name}</h2>

        {/* Shortened ID with hover */}
        <p
          className="text-sm text-gray-500"
          title={user.userId}
        >
          {shortId(user.userId)}
        </p>

        {/* Tabs */}
        <div className="flex gap-4 mt-4 border-b">
          <Tab label="Personal" active={tab === "personal"} onClick={() => setTab("personal")} />
          <Tab label="Loan & Financial" active={tab === "loan"} onClick={() => setTab("loan")} />
        </div>

        {tab === "personal" && <PersonalTab user={user} />}
        {tab === "loan" && (
          <LoanTab
            user={user}
            transactions={transactions}
            loading={loading}
            currentPage={currentPage}
            totalPages={totalPages}
            onPageChange={handlePageChange}
          />
        )}

      </div>
    </div>
  );
};

interface TabProps {
  label: string;
  active: boolean;
  onClick: () => void;
}

const Tab = ({ label, active, onClick }: TabProps) => (
  <button
    className={`pb-2 font-medium ${
      active ? "border-b-2 border-green-600 text-green-600" : "text-gray-500"
    }`}
    onClick={onClick}
  >
    {label}
  </button>
);

const PersonalTab = ({ user }: { user: User }) => (
  <div className="mt-6 space-y-3">
    <p><strong>Phone:</strong> {user.phone ?? "—"}</p>
    <p><strong>KYC Status:</strong> {user.kycStatus ?? "—"}</p>
    <p><strong>Account Status:</strong> {user.accountStatus ?? "—"}</p>
    <p>
      <strong>Deletion Requested:</strong>{" "}
      {user.accountStatus === "PENDING" ? "Yes" : "No"}
    </p>
    <p>
      <strong>Created At:</strong>{" "}
      {user.createdAt
        ? new Date(user.createdAt).toLocaleString()
        : "—"}
    </p>
  </div>
);

const LoanTab = ({
    user,
    transactions,
    loading,
    currentPage,
    totalPages,
    onPageChange
  }: LoanTabProps) => {
  const loanAmount = user.loanAmount ?? 0;
  const loanStatus = user.loanStatus ?? "NO_LOAN";

  return (
    <div className="mt-6 space-y-4">
      <div className="p-4 border rounded bg-blue-100">
        <p className="text-sm">Loan Amount</p>
        <p className="text-xl font-bold">
          ₹{loanAmount.toLocaleString()}
        </p>
      </div>

      <div className="p-4 border rounded bg-gray-100">
        <p className="text-sm">Loan Status</p>
        <p className="font-semibold">{loanStatus}</p>
      </div>

      <h3 className="text-lg font-semibold mb-3">
        Transaction History
      </h3>

      {loading ? (
        <p className="text-sm text-gray-500">Loading transactions...</p>
      ) : transactions.length === 0 ? (
        <p className="text-sm text-gray-500">
          No transactions found.
        </p>
      ) : (
        <table className="w-full border text-sm">
          <thead className="bg-gray-100">
            <tr>
              <th className="p-2 border">Date</th>
              <th className="p-2 border">Type</th>
              <th className="p-2 border">Amount</th>
              <th className="p-2 border">Description</th>
            </tr>
          </thead>
          <tbody>
            {transactions.map((txn) => (
              <tr key={txn._id}>
                <td className="p-2 border">
                  {new Date(txn.created_at).toLocaleString()}
                </td>

                <td
                  className={`p-2 border font-semibold ${
                    txn.type === "CREDIT"
                      ? "text-green-600"
                      : "text-red-600"
                  }`}
                >
                  {txn.type}
                </td>

                <td className="p-2 border">
                  ₹{txn.amount}
                </td>

                <td className="p-2 border">
                  {txn.description || "—"}
                </td>
              </tr>
            ))}
          </tbody>
        </table> 
      )}
      <Pagination
            currentPage={currentPage}
            totalPages={totalPages}
            onPageChange={onPageChange}
          />

    </div>
  );
};

export default UserDetailsModal;
