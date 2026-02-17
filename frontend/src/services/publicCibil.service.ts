import apiClient from "./api.client";

export type PublicCibilCheckRequest = {
  loan_amount: number;
  monthly_income: number;
  occupation: string;
  pending_emis?: number;
  previous_loans?: number;
};

export type PublicCibilCheckResponse = {
  cibil_score: number;
  system_decision: "AUTO_APPROVED" | "MANUAL_REVIEW" | "AUTO_REJECTED";
  eligibility_level: "HIGH" | "MEDIUM" | "LOW";
  interest_rate: number;
  eligible_min_amount: number;
  eligible_max_amount: number;
};

export const PublicCibilService = {
  async check(data: PublicCibilCheckRequest): Promise<PublicCibilCheckResponse> {
    const res = await apiClient.post("/public/cibil-check", data);
    return res.data;
  },
};
