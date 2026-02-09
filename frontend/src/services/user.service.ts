// ============================================
// USER SERVICE
// ============================================
import apiClient from './api.client';
 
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
  nominee?: {
    name: string;
    relation: string;
  };
}
 
export interface LoanApplication {
  loan_type: 'PERSONAL' | 'HOME' | 'AUTO' | 'EDUCATION';
  loan_amount: number;
  tenure_months: number;
  reason: string;
  income_slip_url: string;
  declared_monthly_income: number;
}
 
// ============================================
// User Service
// ============================================
export const UserService = {
  // ====================================
  // USER PROFILE
  // ====================================
  async getProfile() {
    const response = await apiClient.get('/users/me');
    return response.data;
  },
 
  // ====================================
  // KYC
  // ====================================
  async submitKYC(data: KYCSubmission) {
    const response = await apiClient.post('/users/me/kyc', data);
    return response.data;
  },
 
  // ====================================
  // LOAN APPLICATION
  // ====================================
  async applyForLoan(data: LoanApplication) {
    const response = await apiClient.post('/loans', data);
    return response.data;
  },
 
  async getLoan(loanId: string) {
    const response = await apiClient.get(`/loans/${loanId}`);
    return response.data;
  },
 
  async getMyLoans() {
    const response = await apiClient.get('/loans/me');
    return response.data;
  }
};