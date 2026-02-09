export type ManagerStatus = "ACTIVE" | "DISABLED" | "PENDING";
export type ManagerRole = "BANK_MANAGER" | "LOAN_MANAGER";

export interface Manager {
  id: string;
  name: string;
  role: ManagerRole;
  status: ManagerStatus;

  // ✅ ADD THIS
  phone: string;
}
