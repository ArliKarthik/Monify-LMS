# Finance Logic Reference (Project)

This document captures the finance-related formulas, scoring rules, and decision logic implemented in this project.

## 1. EMI Calculation Logic

Source: `backend/app/services/loan_application_service.py`

Formula used:

- Monthly rate: `r = annual_rate / (12 * 100)`
- EMI:
  `EMI = (P * r * (1 + r)^n) / ((1 + r)^n - 1)`

Where:
- `P` = loan amount (principal)
- `annual_rate` = annual interest rate in percent
- `n` = tenure in months

Implementation detail:
- Final EMI is rounded to 2 decimals.

## 2. Loan-Flow CIBIL Score Logic (Application/Preview/Public cibil-check)

Source: `backend/app/services/loan_application_service.py`

Initial score:
- `score = 300`

Additions:
- Income-vs-loan capacity:
  - If `monthly_income * 12 >= loan_amount`: `+180`
  - Else: `+90`
- Occupation:
  - If occupation in `employee`, `government`, `it`: `+120`
  - Else: `+60`

Final clamp:
- `score = min(score, 900)`

## 3. System Decision Logic (Rule-Driven)

Primary decision path in use:
- Source: `backend/app/services/credit_rule_service.py`
- Decision is fetched from DB rule configurations (`rule_type = CIBIL_SCORE`, active rules), not hardcoded in runtime path.

Rule evaluation:
- Valid score range: `300..900` else error.
- First matching rule by score band returns:
  - `AUTO_APPROVED`
  - `MANUAL_REVIEW`
  - `AUTO_REJECTED`

Current seeded defaults (if no rules exist / seed scripts):
- Source: `backend/scripts/seed_rule_configurations.py`, `backend/app/main.py`
- `750-900 => AUTO_APPROVED`
- `550-749 => MANUAL_REVIEW`
- `300-549 => AUTO_REJECTED`

Note:
- Repository sorts active rules by `version DESC`, then `min_score DESC`, so latest version wins.

## 4. Interest Rate Logic (Rule-Driven)

Source: `backend/app/services/credit_rule_service.py`

Rule evaluation:
- Valid score range: `300..900` else error.
- Match against active `INTEREST_RATE` rules and return `interest_rate`.

Current seeded defaults:
- `750-900 => 8.5%`
- `650-749 => 11.5%`
- `300-649 => 14.0%`

## 5. Homepage CIBIL Estimator Logic (`/public/cibil/estimate`)

Source: `backend/app/services/homepage_cibil_service.py`

Final score model:
- `score = baseScore + paymentPoints + utilPoints + incomePoints + dtiPoints + resPoints`
- `baseScore = 300`
- Then clamp to `300..900` and round to nearest int.

### 5.1 Payment Behaviour Points
- `missedEmiLast12Months`:
  - `0 => +120`
  - `1 => +60`
  - `>1 => +0`
- `hasDefaulted`:
  - `False => +60`
  - `True => -40`
- `hasSettledAccount`:
  - `False => +30`
  - `True => -30`

### 5.2 Credit Utilization Points
- `<= 30 => 150`
- `<= 50 => 100`
- `<= 75 => 50`
- `> 75 => 10`

### 5.3 Income & Stability Points
Income slab (`netIncome`):
- `> 75000 => +60`
- `> 40000 => +40`
- `> 20000 => +20`
- Else `+5`

Experience (`experienceYears`):
- `> 3 => +40`
- `>= 1 => +25`
- Else `+10`

Employment (`employmentType`):
- `government => +20`
- `private => +15`
- `startup => +10`
- `freelancer/selfEmployed => +5`

### 5.4 DTI Points
- `DTI = (totalEmi / netIncome) * 100` (if netIncome <= 0, treated as 100)
- Points:
  - `DTI < 30 => 60`
  - `DTI <= 50 => 40`
  - `DTI <= 70 => 20`
  - `DTI > 70 => 5`

### 5.5 Residence Stability Points
Residence type (`residenceType`):
- `owned => +30`
- `rented => +20`
- `parents => +25`

Address tenure (`addressYears`):
- `> 3 => +30`
- `>= 1 => +20`
- Else `+10`

### 5.6 Band Mapping
- `>= 750 => Excellent`
- `>= 700 => Good`
- `>= 650 => Fair`
- `>= 600 => Weak`
- `< 600 => High Risk`

## 6. Repayment Finance Logic

Source: `backend/app/services/repayment_service.py`

### 6.1 Outstanding Amount
- `outstanding_amount = sum(emi_amount of all pending EMIs)`

### 6.2 Outstanding Principal (Approximation)
- `outstanding_principal = principal * (pending_emis_count / tenure_months)`

### 6.3 Interest Due Now
- `interest_due_now = (outstanding_principal * annual_rate) / (12 * 100)`
- Rounded to 2 decimals.
- Used in repayment summary and interest-only payment path.

### 6.4 Interest-Only Payment
- Uses same monthly interest formula above on approximate outstanding principal.
- Debits only that computed interest amount (does not mark EMI paid).

### 6.5 Full Repayment
- `total_due = sum(all pending emi_amount)`
- Marks all pending EMIs as paid and then loan is closed if no pending EMIs remain.

## 7. Loan Finalization and Recalculation Logic

Source: `backend/app/services/loan_manager_service.py`

When manager finalizes with new terms (`interest_rate`, `tenure_months`):
- EMI is recalculated using the same EMI formula.
- Active loan terms are updated.
- Unpaid EMI schedule is deleted and recreated for new tenure.

EMI schedule generation behavior:
- For each installment `i = 1..tenure_months`:
  - `due_date = previous_due_date + 30 days`
  - `emi_amount` is fixed (same value each installment in schedule).

## 8. Validation Constraints Used in Finance Inputs

### 8.1 Loan Application / Preview / Public cibil-check
Source: `backend/app/schemas/loan_application.py`

- `loan_amount: 1 .. 5,000,000`
- `tenure_months: 1 .. 360`
- `monthly_income: 1 .. 1,000,000`
- `occupation`: non-empty (trimmed), max length 25

### 8.2 Homepage CIBIL Estimator Input Constraints
Source: `backend/app/schemas/homepage_cibil.py`

- `fullName` min length 3
- `phone` regex: `^[6-9]\d{9}$`
- `email` regex: standard email pattern
- `dob`: must be 18+ years (service check)
- `netIncome > 0`
- `experienceYears >= 0`
- `totalEmi >= 0`
- `missedEmiLast12Months >= 0`
- `creditUtilization: 0 .. 100`
- `addressYears >= 0`
- Enumerated employment and residence types

## 9. Frontend CIBIL Meter Mapping Logic (Display)

Source: `frontend/src/components/Homepage/CibilMeterSection.tsx`, `frontend/src/components/Homepage/CibilEstimatorModal.tsx`

These are visual mappings (not lending decision logic):

- Clamp score for gauge: `score in [300, 900]`
- Needle angle mapping:
  - `((score - 300) / 600) * 180 - 90`
- Arc angle mapping:
  - `-180 + ((score - 300) / 600) * 180`
- Modal gauge mapping also uses equivalent linear mapping `300..900 -> -90..90`.

## 10. Additional/Legacy CIBIL Utility

Source: `backend/app/services/cibil_service.py`

A separate utility exists:
- Starts at `700`
- `missed_emis == 0 => +50`, else `-30 * missed_emis`
- `late_payments > 2 => -40`
- `loan_closed_clean => +30`
- Clamp to `300..900`

This appears separate from the active loan decision flow, which currently uses rule-based `CreditRuleService` + `calculate_cibil` in `loan_application_service.py`.
