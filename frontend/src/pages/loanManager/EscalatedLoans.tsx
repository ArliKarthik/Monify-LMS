import { useEffect, useState } from "react";
import { LoanManagerService } from "../../services/loanManager.service";
import type { LoanApplicationDTO } from "../../types/loan";
import LoanApplicationTable from "../../components/loanManager/LoanApplicationTable";

const EscalatedLoans = () => {
  const [loans, setLoans] = useState<LoanApplicationDTO[]>([]);

  useEffect(() => {
    fetchLoans();
  }, []);

  const fetchLoans = async () => {
    try {
      const data = await LoanManagerService.listEscalated();
      setLoans(data);
    } catch (err) {
      console.error("Failed to fetch escalated loans", err);
    }
  };

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold">Escalated Loans</h2>

      <LoanApplicationTable
        loans={loans}
        onApprove={() => {}}
        onReject={() => {}}
        onEscalate={() => {}}
        onFinalize={() => {}}
      />
    </div>
  );
};

export default EscalatedLoans;
