// ============================================

// LOAN MANAGER SERVICE

// ============================================

import apiClient from './api.client';
import type { LoanApplicationDTO } from "../types/loan";
 
// ============================================

// Types

// ============================================

export interface ManualLoanDecision {
  decision: 'APPROVE' | 'REJECT';
  reason?: string;
}

 
export interface AutoDecisionConfirmation {
  system_decision: 'AUTO_APPROVED' | 'AUTO_REJECTED';
}

 
export interface EscalationRequest {

  reason: string;

}
 
export interface LoanFinalization {
  interest_rate: number;
  tenure_months: number;
}

 
// ============================================

// Loan Manager Service

// ============================================

export const LoanManagerService = {

  // ====================================

  // LOAN APPLICATIONS

  // ====================================

  async listApplications(
    filters?: {
      status?: string;
      system_decision?: string;
    }
  ): Promise<LoanApplicationDTO[]> {
    const response = await apiClient.get<LoanApplicationDTO[]>(
      "/manager/loan/applications",
      {
        params: filters,
      }
    );

    return response.data;
  },
  async listEscalated(): Promise<LoanApplicationDTO[]> {
    const response = await apiClient.get<LoanApplicationDTO[]>(
      "/manager/loan/applications/escalated"
    );

    return response.data;
  },

  async listFinalized(): Promise<LoanApplicationDTO[]> {
    const response = await apiClient.get<LoanApplicationDTO[]>(
      "/manager/loan/applications/finalized"
    );

    return response.data;
  },
 
  // ====================================

  // MANUAL DECISION

  // ====================================

  async makeManualDecision(loanId: string, decision: ManualLoanDecision) {

    const response = await apiClient.post(

      `/manager/loan/applications/${loanId}/decision`,

      decision

    );

    return response.data;

  },
 
  // ====================================

  // AUTO DECISION CONFIRMATION

  // ====================================

  async confirmAutoDecision(loanId: string, confirmation: AutoDecisionConfirmation) {

    const response = await apiClient.post(

      `/manager/loan/applications/${loanId}/auto-decision`,

      confirmation

    );

    return response.data;

  },
 
  // ====================================

  // ESCALATION

  // ====================================

  async escalateLoan(loanId: string, escalation: EscalationRequest) {

    const response = await apiClient.post(

      `/manager/loan/applications/${loanId}/escalate`,

      escalation

    );

    return response.data;

  },
 
  // ====================================

  // LOAN FINALIZATION

  // ====================================

  async finalizeLoan(loanId: string, finalization: LoanFinalization) {

    const response = await apiClient.post(

      `/manager/loan/applications/${loanId}/finalize`,

      finalization

    );

    return response.data;

  },

};
