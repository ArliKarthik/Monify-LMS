import { useEffect, useState } from "react";

import ApplyLoanForm from "../../components/user/loan/ApplyLoanForm";
import EmiSchedule from "../../components/user/emi/EmiSchedule";
import LoanOverview from "../../components/user/LoanOverview";

import type { User } from "../../types/user";
import { UserService } from "../../services/user.service";

/* ===================== TYPES ===================== */

type SidebarType = "apply" | "emi" | null;

type LoanSnapshot = {
  loanAmount: number;
  emiTotal: number;
  emiPaid: number;
  loanStatus: "APPROVED" | "REJECTED" | "PENDING" | "NO_LOAN";
};

/* ===================== COMPONENT ===================== */

const UserDashboard = () => {
  const [user, setUser] = useState<User | null>(null);
  const [loan, setLoan] = useState<LoanSnapshot>({
    loanAmount: 0,
    emiTotal: 0,
    emiPaid: 0,
    loanStatus: "NO_LOAN",
  });
  const [sidebar, setSidebar] = useState<SidebarType>(null);
  const [loading, setLoading] = useState(true);

  /* ===================== FETCH USER ===================== */

  useEffect(() => {
    setLoading(true);

    UserService.getProfile()
      .then((res) => {
        setUser(res);
         setLoan({
          loanStatus: "APPROVED",
          loanAmount: 300000,
          emiTotal: 24,
          emiPaid: 5,
        });
      })

      .catch((err) => {
        console.error("Dashboard load failed:", err);
        setUser(null);
      })
      .finally(() => setLoading(false));
  }, []);

  /* ===================== LOADING / ERROR ===================== */

  if (loading) {
    return (
      <div className="p-6 text-center text-gray-500">
        Loading dashboard…
      </div>
    );
  }

  if (!user) {
    return (
      <div className="p-6 text-center text-red-500">
        Unable to load user details
      </div>
    );
  }

  /* ===================== DERIVED STATE ===================== */

  const { loanAmount, emiTotal, emiPaid, loanStatus } = loan;

  const interestRate = 12;

  const calculateEmi = (principal: number, months: number) => {
    if (!principal || !months) return 0;
    const r = interestRate / 12 / 100;
    return Math.round(
      (principal * r * Math.pow(1 + r, months)) /
        (Math.pow(1 + r, months) - 1)
    );
  };

  const monthlyEmi = calculateEmi(loanAmount, emiTotal);

  const outstandingAmount =
    monthlyEmi * Math.max(0, emiTotal - emiPaid);

  const accountBalance = Math.max(
    0,
    loanAmount - outstandingAmount
  );

  const hasLoan =
    loanStatus === "APPROVED" &&
    loanAmount > 0 &&
    emiTotal > 0;

  const canApplyLoan =
    user.kycStatus === "COMPLETED" &&
    user.accountStatus === "APPROVED";

  /* ===================== UI ===================== */

  return (
    <div className="p-6 space-y-6">
      {/* Loan Overview */}
      <LoanOverview
        user={user}
        loan={loan}
        accountBalance={accountBalance}
        tenure={emiTotal}
        outstandingAmount={outstandingAmount}
        monthlyEmi={monthlyEmi}
      />

      {/* Action Tabs */}
      <div className="flex gap-6 border-b">
        <button
          disabled={!canApplyLoan}
          onClick={() => setSidebar("apply")}
          className={`pb-2 ${
            canApplyLoan
              ? "border-b-2 border-green-600 text-green-600"
              : "text-gray-400 cursor-not-allowed"
          }`}
        >
          Apply Loan
        </button>

        <button
          disabled={!hasLoan}
          onClick={() => setSidebar("emi")}
          className={`pb-2 ${
            hasLoan
              ? "text-gray-700"
              : "text-gray-400 cursor-not-allowed"
          }`}
        >
          View EMI Schedule
        </button>
      </div>

      {/* Info Notice */}
      <div className="p-4 bg-yellow-50 border rounded text-sm text-gray-700">
        Transaction history and EMI payments will be available once
        backend support is implemented.
      </div>

      {/* Sidebar */}
      {sidebar && (
        <div className="fixed inset-0 z-40">
          {/* Overlay */}
          <div
            className="absolute inset-0 bg-black/40"
            onClick={() => setSidebar(null)}
          />

          {/* Panel */}
          <div className="fixed right-0 top-0 h-screen w-[600px] bg-white shadow-xl p-6 overflow-y-auto z-50">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-lg font-semibold">
                {sidebar === "apply" ? "Apply for Loan" : "EMI Schedule"}
              </h2>

              <button
                onClick={() => setSidebar(null)}
                className="text-gray-500 hover:text-black text-xl"
              >
                ✕
              </button>
            </div>

            {sidebar === "apply" && (
              <ApplyLoanForm user={user} />
            )}

            {sidebar === "emi" && hasLoan && (
              <EmiSchedule
                user={user}
                transactions={[]}
                onPayEmi={() => {}}
                onPayFine={() => {}}
              />
            )}

            {sidebar === "emi" && !hasLoan && (
              <div className="text-center text-gray-500 py-12">
                No active loan found
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default UserDashboard;
