import { useState } from "react";
import type { User } from "../../../types/user";
import UserActionModal from "./UserActionModal";

interface Props {
  user: User;
  isOpen: boolean;
  onClose: () => void;
}

const UserDetailsModal = ({ user, onClose }: Props) => {
  const [tab, setTab] = useState<"personal" | "loan" | "admin">("personal");

  return (
    <div className="fixed inset-0 bg-black/30 flex justify-end z-50">
      <div className="w-[600px] bg-white p-6 relative overflow-y-auto max-h-screen">
        <button onClick={onClose} className="absolute top-4 right-4">✕</button>

        <h2 className="text-lg font-bold">{user.name}</h2>
        <p className="text-sm text-gray-500">{user.userId}</p>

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
    className={`pb-2 ${active ? "border-b-2 border-green-600 text-green-600" : ""}`}
    onClick={onClick}
  >
    {label}
  </button>
);

const PersonalTab = ({ user }: { user: User }) => (
  <div className="mt-6 space-y-4 rounded">
    <p><strong>Phone:</strong> {user.phone}</p>
    <p><strong>Aadhaar:</strong> {user.aadhaar}</p>
    <p><strong>PAN:</strong> {user.pan}</p>
    <p><strong>DOB:</strong> {user.dob}</p>
    <p><strong>Gender:</strong> {user.gender}</p>
    <p><strong>Occupation:</strong> {user.occupation}</p>
    <p><strong>Address:</strong> {user.address}</p>
    <p><strong>Nominee:</strong> {user.nomineeName} ({user.nomineeRelation})</p>
  </div>
);

const LoanTab = ({ user }: { user: User }) => {
  // ✅ FRONTEND-DERIVED TRANSACTIONS

  return (
    <div className="mt-4 space-y-4">
      <div className="p-4 border rounded bg-blue-100">
        <p className="text-sm">Loan Amount</p>
        <p className="text-xl font-bold">
          ₹{user.loanAmount.toLocaleString()}
        </p>
      </div>

      <div className="p-4 border rounded bg-purple-100">
        <p className="text-sm">CIBIL Score</p>
        <p className="text-xl font-bold">{user.cibilScore}</p>
      </div>

      <div className="p-4 border rounded bg-red-100">
        <strong>
          EMI Status: {user.emiPaid}/{user.emiTotal} paid
        </strong>
      </div>

      <div className="mt-4 border rounded p-4 bg-gray-50">
      <h4 className="font-semibold mb-3">User Activity Overview</h4>

      <ul className="space-y-2 text-sm">
        <li>• Loan Amount: ₹{user.loanAmount.toLocaleString()}</li>
        <li>• CIBIL Score: {user.cibilScore}</li>
        <li>• EMI Progress: {user.emiPaid}/{user.emiTotal} paid</li>
        <li>• Loan Status: {user.loanStatus ?? "Not available"}</li>
      </ul>

      <p className="mt-3 text-xs text-gray-500">
        Transaction history is not available because the system
        does not yet record financial transactions.
      </p>
    </div>

    </div>
  );
};

export default UserDetailsModal;
