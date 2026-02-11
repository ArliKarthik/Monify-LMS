
// ============================================
// BANK MANAGER SERVICE
// ============================================
import apiClient from './api.client';
 
// ============================================
// Types
// ============================================
export interface KYCDecision {
  approved: boolean;
  remarks?: string;
}
 
export interface UserDecision {
  approved: boolean;
  remarks?: string;
}

export interface DeleteEscalationDecision {
  approved: boolean;
  reason?: string;
}
 
// ============================================
// Bank Manager Service
// ============================================
export const BankManagerService = {
  // ====================================
  // USER MANAGEMENT
  // ====================================
  async listUsers(filters?: {
    approval_status?: string;
    kyc_status?: string;
    deletion_requested?: boolean;
  }) {
    const response = await apiClient.get('/manager/bank/users', {
      params: filters,
    });
    return response.data;
  },
 
  async getUserDetails(userId: string) {
    const response = await apiClient.get(`/manager/bank/users/${userId}`);
    return response.data;
  },
 
  // ====================================
  // KYC REVIEW
  // ====================================
  async reviewKYC(userId: string) {
    const response = await apiClient.get(
        `/manager/bank/users/${userId}/kyc`
    );
    return response.data;
    },

 
  // ====================================
  // USER APPROVAL
  // ====================================
  async approveOrRejectUser(userId: string, decision: UserDecision) {
  const payload = {
    decision: decision.approved ? "APPROVE" : "REJECT",
    reason: decision.remarks,
  };

  const response = await apiClient.post(
    `/manager/bank/users/${userId}/decision`,
    payload
  );
  return response.data;
},

 
  // ====================================
  // USER DELETION
  // ====================================
  async deleteUser(userId: string, reason: string) {
    const response = await apiClient.post(
        `/manager/bank/users/${userId}/delete`,
        { reason }
    );
    return response.data;
    },

  async handleDeleteEscalation(userId: string, payload: DeleteEscalationDecision) {
    const response = await apiClient.post(
      `/manager/bank/users/${userId}/delete/decision`,
      {
        decision: payload.approved ? "APPROVE" : "REJECT",
        reason: payload.reason,
      }
    );
    return response.data;
  },
 
}
