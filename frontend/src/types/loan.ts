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
