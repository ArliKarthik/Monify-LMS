import { useState } from "react";
import type { User } from "../../../types/user";
import UserActionModal from "./UserActionModal";

interface Props {
  user: User;
  isOpen: boolean;
  onClose: () => void;
}

// helper to shorten long IDs
const shortId = (id?: string) =>
  id ? `${id.slice(0, 6)}...${id.slice(-4)}` : "—";

const UserDetailsModal = ({ user, onClose }: Props) => {
  const [tab, setTab] = useState<"personal" | "loan" | "admin">("personal");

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
          <Tab label="Admin Actions" active={tab === "admin"} onClick={() => setTab("admin")} />
        </div>

        {tab === "personal" && <PersonalTab user={user} />}
        {tab === "loan" && <LoanTab user={user} />}
        {tab === "admin" && <UserActionModal user={user} />}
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
      {user.deletionRequested ? "Yes" : "No"}
    </p>
    <p>
      <strong>Created At:</strong>{" "}
      {user.createdAt
        ? new Date(user.createdAt).toLocaleString()
        : "—"}
    </p>
  </div>
);

const LoanTab = ({ user }: { user: User }) => {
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

      <p className="text-xs text-gray-500">
        Detailed loan & transaction data is not available yet.
      </p>
    </div>
  );
};

export default UserDetailsModal;
