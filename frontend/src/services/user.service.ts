// ============================================
// USER SERVICE
// ============================================
import apiClient from './api.client';
import type { User } from '../types/user';
 
// ============================================
// Types
// ============================================
export interface KYCSubmission {
  dob: string;
  gender: 'MALE' | 'FEMALE' | 'OTHER';
  occupation: string;
  aadhaar: string;
  pan: string;
  address: {
    line1: string;
    city: string;
    state: string;
    pincode: string;
  };
}
 
export interface LoanApplication {
  loan_type: 'PERSONAL' | 'HOME' | 'AUTO' | 'EDUCATION';
  loan_amount: number;
  tenure_months: number;
  reason: string;
  income_slip_url: string;
  monthly_income: number;
}

const mapUser = (data: any): User => ({
    userId: data.user_id,
    name: data.name,
    phone: data.phone,

    accountStatus: data.approval_status,
    kycStatus: data.kyc_status,
    createdAt: data.created_at,
    deletionRequested: data.deletion_requested,
    cibilScore: data.cibil_score,

    aadhaar: data.kyc?.aadhaar,
    pan: data.kyc?.pan,
    dob: data.kyc?.dob,
    gender: data.kyc?.gender,
    occupation: data.kyc?.occupation,
    address: data.kyc?.address,
  });
 
// ============================================
// User Service
// ============================================
export const UserService = {
  // ====================================
  // USER PROFILE
  // ====================================
  async getProfile(): Promise<User> {
    const response = await apiClient.get('/users/me');
    return {
      ...response.data,
      userId: response.data.user_id || response.data._id,
    };
  },

  // ====================================
  // KYC
  // ====================================
  async submitKYC(data: KYCSubmission) {
    const response = await apiClient.post('/users/me/kyc', data);
    return response.data;
  },

  // ====================================
  // DIGI PIN
  // ====================================
  async setDigiPin(digi_pin: string) {
    return (
      await apiClient.post("/users/me/digi-pin", { digi_pin })
    ).data;
  },

  // ====================================
  // FULL DETAILS
  // ====================================
  async getMyFullDetails(): Promise<User> {
    const res = await apiClient.get("/users/me/details");
    return mapUser(res.data);
  },
 
  // ====================================
  // LOAN APPLICATION
  // ====================================
  async applyForLoan(data: LoanApplication) {
    const idempotencyKey =
      (crypto as any).randomUUID?.() || `${Date.now()}-${Math.random().toString(36).slice(2)}`;

    const response = await apiClient.post('/loans/loans', data, {
      headers: { 'Idempotency-Key': idempotencyKey }
    });
    return response.data;
  },
 
  async getLoan() {
    try {
      const res = await apiClient.get("/loans/loans");
      return res.data; // loan object or null
    } catch {
      return null;
    }
  }


};