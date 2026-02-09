export type LoanStatus = "APPROVED" | "REJECTED" | "PENDING";
export type AccountStatus = "ACTIVE" | "DELETED";

export interface User {
  id: string;
  userId: string;
  name: string;
  loanAmount: number;
  loanStatus: LoanStatus;
  accountbalance: number;
  accountStatus: AccountStatus;
  cibilScore: number;
  emiPaid: number;
  emiTotal: number;
  phone: string;
  aadhaar: string;
  pan: string;
  dob: string;
  gender: string;
  occupation: string;
  address: string;
  nomineeName: string;
  nomineeRelation: string;
}
