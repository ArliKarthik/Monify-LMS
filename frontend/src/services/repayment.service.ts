import apiClient from "./api.client";

export type RepaymentRow = {
  _id: string;
  emi_number: number;
  emi_amount: number;
  due_date: string;
  status: "PAID" | "PENDING";
  paid_at?: string;
};

export type RepaymentSummary = {
  loan_application_id: string;
  active_loan_id: string;
  loan_status: string;
  disbursed: boolean;
  total_emis: number;
  paid_emis: number;
  pending_emis: number;
  outstanding_amount: number;
  interest_due_now: number;
  emis: RepaymentRow[];
};

export const RepaymentService = {
  async getSummary(loanApplicationId: string): Promise<RepaymentSummary> {
    const res = await apiClient.get(`/repayments/summary/${loanApplicationId}`);
    return res.data;
  },

  async payEmi(loanApplicationId: string) {
    const res = await apiClient.post(`/repayments/loan/${loanApplicationId}/pay-emi`);
    return res.data;
  },

  async payFull(loanApplicationId: string) {
    const res = await apiClient.post(`/repayments/loan/${loanApplicationId}/pay-full`);
    return res.data;
  },

  async payInterestOnly(loanApplicationId: string) {
    const res = await apiClient.post(`/repayments/loan/${loanApplicationId}/pay-interest`);
    return res.data;
  }
};
