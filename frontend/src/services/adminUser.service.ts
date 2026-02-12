import apiClient from "./api.client";

export interface Transaction {
  _id: string;
  type: string;         // CREDIT / DEBIT
  amount: number;
  description?: string;
  created_at: string;
  balance_after?: number;
}

export interface TransactionResponse {
  transactions: Transaction[];
  total: number;
  skip: number;
  limit: number;
}

export const AdminUserService = {
  async getUserTransactions(
    userId: string,
    skip: number,
    limit: number
  ): Promise<TransactionResponse> {
    const response = await apiClient.get(
      `/admin/users/${userId}/transactions`,
      {
        params: { skip, limit },
      }
    );

    return response.data;
  },
};
