import { useEffect, useState } from "react";
import { LoanManagerService } from "../../services/loanManager.service";
import type { LoanApplicationDTO } from "../../types/loan";
import LoanApplicationTable from "../../components/loanManager/LoanApplicationTable";
import LoanDecisionModal from "../../components/loanManager/LoanDecisionModal";
import { EscalationModal } from "../../components/loanManager/EscalationModal";
import LoanFinalizationForm from "../../components/loanManager/LoanFinalizationForm";
import LoanViewModal from "../../components/loanManager/LoanViewModal";
const LoanManagerDashboard = () => {
  const [loans, setLoans] = useState<LoanApplicationDTO[]>([]);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [systemDecisionFilter, setSystemDecisionFilter] = useState<string | undefined>(undefined);
  const [statusFilter, setStatusFilter] = useState<string | undefined>(undefined);
  const [selectedLoan, setSelectedLoan] = useState<LoanApplicationDTO | null>(null);

  const [showDecisionModal, setShowDecisionModal] = useState(false);
  const [showEscalationModal, setShowEscalationModal] = useState(false);
  const [showFinalizationForm, setShowFinalizationForm] = useState(false);
  const [showViewModal, setShowViewModal] = useState(false);

  // ===============================
  // Fetch loan applications
  // ===============================
  useEffect(() => {
    fetchLoans();
  }, []);

  useEffect(() => {
    // when systemDecisionFilter changes, refetch from server (server supports system_decision)
    fetchLoans();
  }, [systemDecisionFilter]);

  const fetchLoans = async () => {
    try {
      const params = systemDecisionFilter ? { system_decision: systemDecisionFilter } : undefined;
      const data = await LoanManagerService.listApplications(params);
      setLoans(data);
    } catch (err) {
      console.error("Failed to fetch loans", err);
    }
  };

  const applyFilters = (items: LoanApplicationDTO[]) => {
    return items.filter((it) => {
      if (systemDecisionFilter && it.system_decision !== systemDecisionFilter) return false;
      if (statusFilter && it.loan_status !== statusFilter) return false;
      return true;
    });
  };

  const filtered = applyFilters(loans);
  const total = filtered.length;
  const start = (page - 1) * pageSize;
  const displayed = filtered.slice(start, start + pageSize);

  // ===============================
  // Actions
  // ===============================
  const handleDecision = async (
    decision: "APPROVE" | "REJECT",
    reason?: string
  ) => {
    if (!selectedLoan) return;

    try {
      await LoanManagerService.makeManualDecision(selectedLoan.loan_id, {
        decision,
        reason,
      });
      alert(`Decision ${decision} submitted successfully`);
    } catch (err) {
      console.error(err);
      alert("Failed to submit decision");
    }

    closeAll();
    fetchLoans();
  };

  const handleEscalation = async (reason: string) => {
    if (!selectedLoan) return;

    try {
      await LoanManagerService.escalateLoan(selectedLoan.loan_id, { reason });
      alert("Escalation submitted successfully");
    } catch (err) {
      console.error(err);
      alert("Failed to escalate loan");
    }

    closeAll();
    fetchLoans();
  };

  const handleFinalize = async (interest_rate: number, tenure_months: number) => {
    if (!selectedLoan) return;

    try {
      await LoanManagerService.finalizeLoan(selectedLoan.loan_id, {
        interest_rate,
        tenure_months,
      });
      alert("Finalization completed successfully");
    } catch (err) {
      console.error(err);
      alert("Failed to finalize loan");
    }

    closeAll();
    fetchLoans();
  };

  const closeAll = () => {
    setSelectedLoan(null);
    setShowDecisionModal(false);
    setShowEscalationModal(false);
    setShowFinalizationForm(false);
    setShowViewModal(false);
  };

  // ===============================
  // UI
  // ===============================
  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold">Loan Applications</h2>

      {/* Filters */}
      <div className="flex items-center gap-6">
        <div className="flex items-center gap-4">
          <label className="text-sm">System Decision:</label>
          <select
            value={systemDecisionFilter ?? ""}
            onChange={(e) => { setSystemDecisionFilter(e.target.value || undefined); setPage(1); }}
            className="border rounded px-2 py-1 text-sm"
          >
            <option value="">All</option>
            <option value="MANUAL_REVIEW">MANUAL_REVIEW</option>
            <option value="AUTO_APPROVED">AUTO_APPROVED</option>
            <option value="AUTO_REJECTED">AUTO_REJECTED</option>
          </select>
        </div>

        <div className="flex items-center gap-4">
          <label className="text-sm">Status:</label>
          <select
            value={statusFilter ?? ""}
            onChange={(e) => { setStatusFilter(e.target.value || undefined); setPage(1); }}
            className="border rounded px-2 py-1 text-sm"
          >
            <option value="">All</option>
            <option value="PENDING">PENDING</option>
            <option value="APPROVED">APPROVED</option>
            <option value="REJECTED">REJECTED</option>
            <option value="FINALIZED">FINALIZED</option>
          </select>
        </div>
      </div>

      <LoanApplicationTable
        loans={displayed}
        onApprove={(loan) => {
          setSelectedLoan(loan);
          setShowDecisionModal(true);
        }}
        onReject={(loan) => {
          setSelectedLoan(loan);
          setShowDecisionModal(true);
        }}
        onEscalate={(loan) => {
          setSelectedLoan(loan);
          setShowEscalationModal(true);
        }}
        onFinalize={(loan) => {
          setSelectedLoan(loan);
          setShowFinalizationForm(true);
        }}
        onView={(loan) => {
          setSelectedLoan(loan);
          setShowViewModal(true);
        }}
      />

      {/* Filters & Pagination */}
      <div className="flex items-center justify-between mt-4">
        <div className="flex items-center gap-4">
          <label className="text-sm">System Decision:</label>
          <select
            value={systemDecisionFilter ?? ""}
            onChange={(e) => { setSystemDecisionFilter(e.target.value || undefined); setPage(1); }}
            className="border rounded px-2 py-1 text-sm"
          >
            <option value="">All</option>
            <option value="MANUAL_REVIEW">MANUAL_REVIEW</option>
            <option value="AUTO_APPROVED">AUTO_APPROVED</option>
            <option value="AUTO_REJECTED">AUTO_REJECTED</option>
          </select>

          <label className="text-sm">Status:</label>
          <select
            value={statusFilter ?? ""}
            onChange={(e) => { setStatusFilter(e.target.value || undefined); setPage(1); }}
            className="border rounded px-2 py-1 text-sm"
          >
            <option value="">All</option>
            <option value="PENDING">PENDING</option>
            <option value="APPROVED">APPROVED</option>
            <option value="REJECTED">REJECTED</option>
            <option value="FINALIZED">FINALIZED</option>
          </select>
        </div>

        <div className="flex items-center gap-2">
          <label className="text-sm">Page size:</label>
          <select
            value={pageSize}
            onChange={(e) => { setPageSize(Number(e.target.value)); setPage(1); }}
            className="border rounded px-2 py-1 text-sm"
          >
            <option value={5}>5</option>
            <option value={10}>10</option>
            <option value={20}>20</option>
          </select>

          <div className="text-sm">
            {start + 1} - {Math.min(start + pageSize, total)} of {total}
          </div>

          <button
            disabled={page === 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            className="px-2 py-1 border rounded text-sm"
          >
            Prev
          </button>
          <button
            disabled={start + pageSize >= total}
            onClick={() => setPage((p) => p + 1)}
            className="px-2 py-1 border rounded text-sm"
          >
            Next
          </button>
        </div>
      </div>

      {/* Decision */}
      {showDecisionModal && selectedLoan && (
        <LoanDecisionModal
          loan={selectedLoan}
          onClose={closeAll}
          onSubmit={handleDecision}
        />
      )}

      {/* Escalation */}
      {showEscalationModal && selectedLoan && (
        <EscalationModal
          loan={selectedLoan}
          onClose={closeAll}
          onSubmit={handleEscalation}
        />
      )}

      {/* Finalization */}
      {showFinalizationForm && selectedLoan && (
        <LoanFinalizationForm
          loan={selectedLoan}
          onClose={closeAll}
          onSubmit={handleFinalize}
        />
      )}

      {showViewModal && selectedLoan && (
        <LoanViewModal
          loan={selectedLoan}
          onClose={closeAll}
          onSaved={() => fetchLoans()}
          context="dashboard"
        />
      )}
    </div>
  );
};

export default LoanManagerDashboard;
