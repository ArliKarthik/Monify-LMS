import type { Manager } from "../../../types/manager";
import { useState, useEffect, useMemo } from "react";
import { LoanManagerService } from "../../../services/loanManager.service";
import { BankManagerService } from "../../../services/bankManager.service";

interface Props {
  manager: Manager;
  onClose: () => void;
}

const ManagerDetailsModal = ({ manager, onClose }: Props) => {
  const [users, setUsers] = useState<any[]>([]);
  const [applications, setApplications] = useState<any[]>([]);
  const [activeTab, setActiveTab] = useState<"PERSONAL" | "ACTIVITY">("PERSONAL");

  const isLoanManager = manager.role === "LOAN_MANAGER";

  // ====================================
  // Fetch data based on role
  // ====================================
  useEffect(() => {
    if (manager.role === "LOAN_MANAGER") {
      LoanManagerService.listApplications()
        .then(setApplications)
        .catch(console.error);
    }
  }, [manager.role]);

  useEffect(() => {
    if (manager.role === "BANK_MANAGER") {
      BankManagerService.listUsers()
        .then(setUsers)
        .catch(console.error);
    }
  }, [manager.role]);

  // ====================================
  // Stats
  // ====================================
  const loanManagerStats = useMemo(
    () => ({
      pending: applications.filter(a => a.status === "PENDING").length,
      approved: applications.filter(a => a.status === "APPROVED").length,
      rejected: applications.filter(a => a.status === "REJECTED").length,
      closed: applications.filter(a => a.status === "FINALIZED").length,
    }),
    [applications]
  );

  const bankManagerStats = useMemo(
    () => ({
      pending: users.filter(u => u.approval_status === "PENDING").length,
      approved: users.filter(u => u.approval_status === "APPROVED").length,
      rejected: users.filter(u => u.approval_status === "REJECTED").length,
      deleted: users.filter(u => u.approval_status === "DELETED").length,
    }),
    [users]
  );

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/50">
      <div className="bg-white h-full w-[700px] p-6 relative shadow-xl overflow-y-auto">
        <button
          onClick={onClose}
          className="absolute top-3 right-3 hover:bg-green-200 text-red-500 font-bold px-2"
        >
          X
        </button>

        <h2 className="text-2xl font-bold mb-4">Manager Details</h2>

        {/* Tabs */}
        <div className="flex gap-4 border-b mb-6">
          <button
            onClick={() => setActiveTab("PERSONAL")}
            className={`pb-2 font-semibold ${
              activeTab === "PERSONAL"
                ? "border-b-2 border-green-600 text-green-600"
                : "text-gray-500"
            }`}
          >
            Personal Details
          </button>

          <button
            onClick={() => setActiveTab("ACTIVITY")}
            className={`pb-2 font-semibold ${
              activeTab === "ACTIVITY"
                ? "border-b-2 border-green-600 text-green-600"
                : "text-gray-500"
            }`}
          >
            Activity Details
          </button>
        </div>

        {/* PERSONAL DETAILS */}
        {activeTab === "PERSONAL" && (
          <div className="grid gap-4">
            <p><strong>Name:</strong> {manager.name}</p>
            <p><strong>Manager ID:</strong> {manager.manager_id}</p>
            <p><strong>Role:</strong> {manager.role}</p>
            <p><strong>Status:</strong> {manager.status}</p>
            <p><strong>Phone:</strong> {manager.phone}</p>
          </div>
        )}

        {/* ACTIVITY DETAILS */}
        {activeTab === "ACTIVITY" && (
          <>
            {isLoanManager ? (
              <>
                {/* Loan Manager Stats */}
                <div className="grid grid-cols-4 gap-4 mb-6">
                  <StatCard title="Pending" value={loanManagerStats.pending} />
                  <StatCard title="Approved" value={loanManagerStats.approved} />
                  <StatCard title="Rejected" value={loanManagerStats.rejected} />
                  <StatCard title="Closed" value={loanManagerStats.closed} />
                </div>

                <h3 className="text-lg font-semibold mb-2">
                  Loan Decisions
                </h3>

                {applications.length === 0 ? (
                  <p className="text-sm text-gray-500">
                    No loan activity recorded yet.
                  </p>
                ) : (
                  <table className="w-full border">
                    <thead className="bg-green-100">
                      <tr>
                        <th className="p-2 border">User</th>
                        <th className="p-2 border">Loan Amount</th>
                        <th className="p-2 border">Decision</th>
                        <th className="p-2 border">Reason</th>
                        <th className="p-2 border">Process</th>
                      </tr>
                    </thead>
                    <tbody>
                      {applications.map((a, index) => (
                        <tr key={index}>
                          <td className="p-2 border">{a.userName}</td>
                          <td className="p-2 border">₹{a.loanAmount}</td>
                          <td className="p-2 border">{a.decision}</td>
                          <td className="p-2 border">{a.reason}</td>
                          <td className="p-2 border">{a.process}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </>
            ) : (
              <>
                {/* Bank Manager Stats */}
                <div className="grid grid-cols-4 gap-4 mb-6">
                  <StatCard title="Pending" value={bankManagerStats.pending} />
                  <StatCard title="Approved" value={bankManagerStats.approved} />
                  <StatCard title="Rejected" value={bankManagerStats.rejected} />
                  <StatCard title="Deleted" value={bankManagerStats.deleted} />
                </div>

                <h3 className="text-lg font-semibold mb-2">
                  Account Decisions
                </h3>

                {users.length === 0 ? (
                  <p className="text-sm text-gray-500">
                    No account activity recorded yet.
                  </p>
                ) : (
                  <table className="w-full border">
                    <thead className="bg-gray-100">
                      <tr>
                        <th className="p-2 border">User</th>
                        <th className="p-2 border">Decision</th>
                        <th className="p-2 border">Reason</th>
                      </tr>
                    </thead>
                    <tbody>
                      {users.map((u, index) => (
                        <tr key={index}>
                          <td className="p-2 border">{u.name}</td>
                          <td className="p-2 border">{u.approval_status}</td>
                          <td className="p-2 border">
                            {u.deletion_requested ? "Deletion requested" : "—"}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </>
            )}
          </>
        )}
      </div>
    </div>
  );
};

export default ManagerDetailsModal;

/* Reusable stat card */
const StatCard = ({ title, value }: { title: string; value: number }) => (
  <div className="bg-green-100 p-3 rounded text-center">
    <p className="text-sm">{title}</p>
    <p className="font-bold text-lg">{value}</p>
  </div>
);
