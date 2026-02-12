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
    nominee: data.kyc?.nominee,
    guarantor: data.kyc?.guarantor,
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
  async setDigiPin(aadhaar: string, digi_pin: string) {
    return (
      await apiClient.post("/users/me/digi-pin", { aadhaar, digi_pin })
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
  // PROFILE UPDATE
  // ====================================
  async updateProfile(data: any) {
    const res = await apiClient.put('/users/me/profile-update', data);
    return res.data;
  },

  // ====================================
  // LOAN PREVIEW
  // ====================================
  async previewLoan(data: any) {
    try {
      const res = await apiClient.post('/loans/preview', data);
      return res.data;
    } catch (e: any) {
      if (e?.response?.status === 404) {
        const fallback = await apiClient.post('/loans/loans/preview', data);
        return fallback.data;
      }
      throw e;
    }
  },
 
  // ====================================
  // LOAN APPLICATION
  // ====================================
  async applyForLoan(data: LoanApplication, idempotencyKey: string) {
    try {
      const response = await apiClient.post('/loans', data, {
        headers: {
          'Idempotency-Key': idempotencyKey
        }
      });
      return response.data;
    } catch (e: any) {
      if (e?.response?.status === 404) {
        const fallback = await apiClient.post('/loans/loans', data, {
          headers: {
            'Idempotency-Key': idempotencyKey
          }
        });
        return fallback.data;
      }
      throw e;
    }
  },

  async getLoan() {
    try {
      const res = await apiClient.get('/loans');
      return res.data; // list of loans
    } catch (e: any) {
      if (e?.response?.status === 404) {
        const fallback = await apiClient.get('/loans/loans');
        return fallback.data;
      }
      return null;
    }
  }


};
