import type { Manager } from "../../../types/manager";
import { useState, useEffect, useMemo } from "react";
import { LoanManagerService } from "../../../services/loanManager.service";
import { BankManagerService } from "../../../services/bankManager.service";

interface Props {
  manager: Manager;
  onClose: () => void;
}

interface FrontendAuditLog {
  timestamp: string;
  action: string;
  target: string;
  reason?: string;
}


const ManagerDetailsModal = ({ manager, onClose }: Props) => {
    const [users, setUsers] = useState<any[]>([]);
    const [applications, setApplications] = useState<any[]>([]);

    useEffect(() => {
        if (manager.role === "LOAN_MANAGER") {
            LoanManagerService.listApplications()
            .then(setApplications)
            .catch(console.error);
        }
        }, [manager.role]);


    useEffect(() => {
    if (manager.role !== "BANK_MANAGER") return;

    BankManagerService.listUsers()
        .then(setUsers)
        .catch(console.error);
    }, [manager.role]);


    const loanManagerStats = useMemo(() => ({
        pending: applications.filter(a => a.status === "PENDING").length,
        approved: applications.filter(a => a.status === "APPROVED").length,
        rejected: applications.filter(a => a.status === "REJECTED").length,
        closed: applications.filter(a => a.status === "FINALIZED").length,
        }), [applications]);

    const bankManagerStats = {
        pending: users.filter(u => u.approval_status === "PENDING").length,
        approved: users.filter(u => u.approval_status === "APPROVED").length,
        rejected: users.filter(u => u.approval_status === "REJECTED").length,
        deleted: users.filter(u => u.approval_status === "DELETED").length,
        };

    const loanAuditLogs: FrontendAuditLog[] = applications.map(app => ({
        timestamp: app.created_at,
        action: `Loan ${app.status}`,
        target: `Loan ID: ${app.loan_id}`,
        reason: app.system_decision,
        }));

    const userAuditLogs: FrontendAuditLog[] = users.map(user => ({
        timestamp: user.created_at,
        action: `User ${user.approval_status}`,
        target: `User: ${user.name}`,
        reason: user.deletion_requested ? "Deletion requested" : undefined,
    }));

    const frontendAuditLogs = useMemo(() => {
        return [...loanAuditLogs, ...userAuditLogs].sort(
            (a, b) =>
            new Date(b.timestamp).getTime() -
            new Date(a.timestamp).getTime()
        );
    }, [applications, users]);


  const isLoanManager = manager.role === "LOAN_MANAGER";
  const [activeTab, setActiveTab] = useState<"PERSONAL" | "ACTIVITY" | "AUDIT">("PERSONAL");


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

            <button
                onClick={() => setActiveTab("AUDIT")}
                className={`pb-2 font-semibold ${
                activeTab === "AUDIT"
                    ? "border-b-2 border-green-600 text-green-600"
                    : "text-gray-500"
                }`}
            >
                Audit Logs
            </button>
            </div>

        {/* BASIC INFO */}
        {activeTab === "PERSONAL" && (
        <div className="grid grid-cols gap-4">
            <p><strong>Name:</strong> {manager.name}</p>
            <p><strong>Manager ID:</strong> {manager.id}</p>
            <p><strong>Role:</strong> {manager.role}</p>
            <p><strong>Status:</strong> {manager.status}</p>
            <p><strong>Phone:</strong> {manager.phone}</p>
        </div>
        )}

        {activeTab === "ACTIVITY" && (
            <>
           
            {/* ROLE BASED CONTENT */}
            {isLoanManager ? (
            <>
                {/* LOAN MANAGER STATS */}
                <div className="grid grid-cols-4 gap-4 mb-6">
                <StatCard title="Pending" value={loanManagerStats.pending} />
                <StatCard title="Approved" value={loanManagerStats.approved} />
                <StatCard title="Rejected" value={loanManagerStats.rejected} />
                <StatCard title="Closed" value={loanManagerStats.closed} />
                </div>

                {/* LOAN MANAGER ACTIONS */}
                <h3 className="text-lg font-semibold mb-2">Loan Decisions</h3>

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
            </>
            ) : (
            <>
                {/* BANK MANAGER STATS */}
                <div className="grid grid-cols-4 gap-4 mb-6">
                <StatCard title="Pending" value={bankManagerStats.pending} />
                <StatCard title="Approved" value={bankManagerStats.approved} />
                <StatCard title="Rejected" value={bankManagerStats.rejected} />
                <StatCard title="Deleted" value={bankManagerStats.deleted} />
                </div>

                {/* BANK MANAGER ACTIONS */}
                <h3 className="text-lg font-semibold mb-2">Account Decisions</h3>

                <table className="w-full border">
                <thead className="bg-gray-100">
                    <tr>
                    <th className="p-2 border">User</th>
                    <th className="p-2 border">Decision</th>
                    <th className="p-2 border">Reason</th>
                    </tr>
                </thead>
                <tbody>
                    {applications.map((a, index) => (
                    <tr key={index}>
                        <td className="p-2 border">{a.userName}</td>
                        <td className="p-2 border">{a.decision}</td>
                        <td className="p-2 border">{a.reason}</td>
                    </tr>
                    ))}
                </tbody>
                </table>
            </>
            )}
         </>
        )}
        {activeTab === "AUDIT" && (
            <div>
                <h3 className="text-lg font-semibold mb-4">
                    Activity Timeline
                </h3>

                {frontendAuditLogs.length === 0 ? (
                <p className="text-sm text-gray-500">
                        No activity recorded yet.
                </p>
                ) : (
                    <table className="w-full border">
                        <thead className="bg-green-100">
                        <tr>
                            <th className="p-2 border">Time</th>
                            <th className="p-2 border">Action</th>
                            <th className="p-2 border">Target</th>
                            <th className="p-2 border">Reason</th>
                        </tr>
                        </thead>
                        <tbody>
                        {frontendAuditLogs.map((log, index) => (
                            <tr key={index}>
                            <td className="p-2 border">
                                {new Date(log.timestamp).toLocaleString()}
                            </td>
                            <td className="p-2 border">{log.action}</td>
                            <td className="p-2 border">{log.target}</td>
                            <td className="p-2 border">
                                {log.reason ?? "—"}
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

export default ManagerDetailsModal;

/*  Reusable stat card */
const StatCard = ({ title, value }: { title: string; value: number }) => (
  <div className="bg-green-100 p-3 rounded text-center">
    <p className="text-sm">{title}</p>
    <p className="font-bold text-lg">{value}</p>
  </div>
);
