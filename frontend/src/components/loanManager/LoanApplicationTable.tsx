import React from "react";
import type { LoanApplicationDTO } from "../../types/loan";

interface Props {
  loans: LoanApplicationDTO[];
  onView?: (loan: LoanApplicationDTO) => void;
  onApprove?: (loan: LoanApplicationDTO) => void;
  onReject?: (loan: LoanApplicationDTO) => void;
  onEscalate?: (loan: LoanApplicationDTO) => void;
  onFinalize?: (loan: LoanApplicationDTO) => void;
}

const LoanApplicationTable: React.FC<Props> = ({ loans, onView }) => {
  return (
    <div className="overflow-x-auto bg-white rounded shadow">
      <table className="min-w-full divide-y divide-gray-200">
        <thead className="bg-green-100">
          <tr>
            <th className="px-4 py-2 text-left">Loan ID</th>
            <th className="px-4 py-2 text-left">User Name</th>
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
                <td className="px-4 py-2 text-sm text-center">
                  <button
                    className="bg-blue-600 text-white px-3 py-1 rounded text-xs"
                    onClick={() => onView ? onView(l) : undefined}
                  >
                    View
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