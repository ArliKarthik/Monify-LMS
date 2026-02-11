import { useEffect, useState } from "react";
import { LoanManagerService } from "../../services/loanManager.service";
import type { LoanApplicationDTO } from "../../types/loan";
import LoanApplicationTable from "../../components/loanManager/LoanApplicationTable";

const LoanHistory = () => {
  const [loans, setLoans] = useState<LoanApplicationDTO[]>([]);

  useEffect(() => {
    fetchLoans();
  }, []);

  const fetchLoans = async () => {
    try {
      const data = await LoanManagerService.listFinalized();
      setLoans(data);
    } catch (err) {
      console.error("Failed to fetch loan history", err);
    }
  };

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold">Loan History</h2>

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

export default LoanHistory;
