export type LoanStatus =
  | "NONE"
  | "PENDING"
  | "ACTIVE"
  | "REJECTED"
  | "COMPLETED"
  | "OVERDUE";

export interface Loan {
  id: string;
  userId: string;
  amount: number;
  tenure: number;
  interestRate: number;
  status: LoanStatus;
  outstandingAmount: number;
  rejectedCount: number;
}

export interface LoanApplicationDTO {
  loan_id: string;
  user_id: string;
  loan_amount: number;

  // ✅ FIX HERE
  loan_status: "PENDING" | "APPROVED" | "REJECTED";

  system_decision?: string;
  created_at?: string;
}


// ============================================
// Status Mapper
// ============================================

export const mapLoanStatus = (status: string): LoanStatus => {
  switch (status) {
    case "PENDING":
      return "PENDING";
    case "APPROVED":
      return "ACTIVE";
    case "REJECTED":
      return "REJECTED";
    case "FINALIZED":
      return "COMPLETED";
    default:
      return "NONE";
  }
};

// ============================================
// DTO → Domain Mapper
// ============================================

export const mapLoanApplicationToLoan = (
  dto: LoanApplicationDTO
): Loan => ({
  id: dto.loan_id,
  userId: dto.user_id,
  amount: dto.loan_amount,

  // backend doesn't provide these yet
  tenure: 0,
  interestRate: 0,
  outstandingAmount: dto.loan_amount,
  rejectedCount: 0,

  status: mapLoanStatus(dto.loan_status),
});


