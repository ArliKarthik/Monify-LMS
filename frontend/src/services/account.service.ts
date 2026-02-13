import apiClient from './api.client';
import type { Transaction } from '../types/transaction';

export const AccountService = {
  async getSecureBalance(digi_pin: string) {
    const res = await apiClient.post('/accounts/me/secure-balance', { digi_pin });
    return res.data; // { balance, updated_at }
  },

  async getBalance() {
    const res = await apiClient.get('/accounts/me');
    return res.data; // { balance, updated_at }
  },

  async getTransactions(limit = 50) {
    const res = await apiClient.get('/accounts/transactions', { params: { limit } });
    const raw = Array.isArray(res.data)
      ? res.data
      : Array.isArray((res.data as any)?.transactions)
      ? (res.data as any).transactions
      : [];
    // map backend tx shape to frontend Transaction[]
    const txs = raw.map((t: any) => ({
      id: t._id || t.id,
      userId: t.user_id || t.userId,
      date: t.created_at,
      amount: t.amount,
      type: t.type,
      status: 'PAID', // backend does not have status; treat as PAID
      reference: t.reference,
      balanceAfter: t.balance_after,
      loanId: t.loan_id,
      managerId: t.manager_id,
    }));

    return txs as Transaction[];
  },

  async credit(amount: number, digi_pin: string) {
    const res = await apiClient.post('/accounts/credit', { amount, digi_pin });
    return res.data;
  },

  async debit(amount: number, digi_pin: string) {
    const res = await apiClient.post('/accounts/debit', { amount, digi_pin });
    return res.data;
  }
};
