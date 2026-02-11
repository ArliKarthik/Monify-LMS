import { useEffect, useState } from "react";
import { LoanManagerService } from "../../services/loanManager.service";
import type { LoanApplicationDTO } from "../../types/loan";

import LoanApplicationTable from "../../components/loanManager/LoanApplicationTable";
import LoanDecisionModal from "../../components/loanManager/LoanDecisionModal";
import { EscalationModal } from "../../components/loanManager/EscalationModal";
import LoanFinalizationForm from "../../components/loanManager/LoanFinalizationForm";

const LoanManagerDashboard = () => {
  const [loans, setLoans] = useState<LoanApplicationDTO[]>([]);
  const [selectedLoan, setSelectedLoan] = useState<LoanApplicationDTO | null>(null);

  const [showDecisionModal, setShowDecisionModal] = useState(false);
  const [showEscalationModal, setShowEscalationModal] = useState(false);
  const [showFinalizationForm, setShowFinalizationForm] = useState(false);

  // ===============================
  // Fetch loan applications
  // ===============================
  useEffect(() => {
    fetchLoans();
  }, []);

  const fetchLoans = async () => {
    try {
      const data = await LoanManagerService.listApplications();
      setLoans(data);
    } catch (err) {
      console.error("Failed to fetch loans", err);
    }
  };

  // ===============================
  // Actions
  // ===============================
  const handleDecision = async (
    decision: "APPROVE" | "REJECT",
    reason?: string
  ) => {
    if (!selectedLoan) return;

    await LoanManagerService.makeManualDecision(selectedLoan.loan_id, {
      decision,
      reason,
    });

    closeAll();
    fetchLoans();
  };

  const handleEscalation = async (reason: string) => {
    if (!selectedLoan) return;

    await LoanManagerService.escalateLoan(selectedLoan.loan_id, { reason });

    closeAll();
    fetchLoans();
  };

  const handleFinalize = async (interest_rate: number, tenure_months: number) => {
    if (!selectedLoan) return;

    await LoanManagerService.finalizeLoan(selectedLoan.loan_id, {
      interest_rate,
      tenure_months,
    });

    closeAll();
    fetchLoans();
  };

  const closeAll = () => {
    setSelectedLoan(null);
    setShowDecisionModal(false);
    setShowEscalationModal(false);
    setShowFinalizationForm(false);
  };

  // ===============================
  // UI
  // ===============================
  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold">Loan Applications</h2>

      <LoanApplicationTable
        loans={loans}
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
      />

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
    </div>
  );
};

export default LoanManagerDashboard;
