import React from "react";
import type { LoanApplicationDTO } from "../../types/loan";

interface Props {
  loans: LoanApplicationDTO[];
  onApprove: (loan: LoanApplicationDTO) => void;
  onReject: (loan: LoanApplicationDTO) => void;
  onEscalate: (loan: LoanApplicationDTO) => void;
  onFinalize: (loan: LoanApplicationDTO) => void;
}

const LoanApplicationTable: React.FC<Props> = ({
  loans,
  onApprove,
  onReject,
  onEscalate,
  onFinalize,
}) => {
  return (
    <div className="overflow-x-auto bg-white rounded shadow">
      <table className="min-w-full divide-y divide-gray-200">
        <thead className="bg-green-100">
          <tr>
            <th className="px-4 py-2 text-left">Loan ID</th>
            <th className="px-4 py-2 text-left">User ID</th>
            <th className="px-4 py-2 text-right">Amount</th>
            <th className="px-4 py-2 text-left">Status</th>
            <th className="px-4 py-2 text-left">System Decision</th>
            <th className="px-4 py-2 text-left">Created</th>
            <th className="px-4 py-2 text-center">Actions</th>
          </tr>
        </thead>
        <tbody>
          {loans.length === 0 ? (
            <tr>
              <td colSpan={7} className="px-4 py-6 text-center text-gray-500">
                No loan applications found.
              </td>
            </tr>
          ) : (
            loans.map((l) => (
              <tr key={l.loan_id} className="hover:bg-gray-50">
                <td className="px-4 py-2 text-sm">{l.loan_id}</td>
                <td className="px-4 py-2 text-sm">{l.user_name ?? l.user_id}</td>
                <td className="px-4 py-2 text-sm text-right">
                  {l.loan_amount}
                </td>
                <td className="px-4 py-2 text-sm">{l.loan_status}</td>
                <td className="px-4 py-2 text-sm">{l.system_decision ?? "-"}</td>
                <td className="px-4 py-2 text-sm">{(l.applied_at ?? l.created_at) ?? "-"}</td>
                <td className="px-4 py-2 text-sm text-center space-x-2">
                  <button
                    className="bg-green-500 text-white px-2 py-1 rounded text-xs"
                    onClick={() => onApprove(l)}
                  >
                    Approve
                  </button>
                  <button
                    className="bg-red-500 text-white px-2 py-1 rounded text-xs"
                    onClick={() => onReject(l)}
                  >
                    Reject
                  </button>
                  <button
                    className="bg-yellow-500 text-white px-2 py-1 rounded text-xs"
                    onClick={() => onEscalate(l)}
                  >
                    Escalate
                  </button>
                  <button
                    className="bg-white border border-green-600 text-green-700 px-2 py-1 rounded text-xs"
                    onClick={() => onFinalize(l)}
                  >
                    Finalize
                  </button>
                </td>
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
};

export default LoanApplicationTable;