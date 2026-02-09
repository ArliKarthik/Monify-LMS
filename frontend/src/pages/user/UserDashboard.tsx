import { useEffect, useState } from "react";

import ApplyLoanForm from "../../components/user/loan/ApplyLoanForm";
import EmiSchedule from "../../components/user/emi/EmiSchedule";
import LoanOverview from "../../components/user/LoanOverview";

import type { User } from "../../types/user";
import { UserService } from "../../services/user.service";

type SidebarType = "apply" | "emi" | null;

const UserDashboard = () => {
  const [userState, setUserState] = useState<User | null>(null);
  const [sidebarType, setSidebarType] = useState<SidebarType>(null);
  const [loading, setLoading] = useState(true);

  /* ================== FETCH USER ================== */

  useEffect(() => {
    UserService.getProfile()
      .then((data) => {
        setUserState(data);
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="p-6 text-center text-gray-500">
        Loading dashboard…
      </div>
    );
  }

  if (!userState) {
    return (
      <div className="p-6 text-center text-red-500">
        Unable to load user details
      </div>
    );
  }

  /* ================== DERIVED DATA ================== */

  const interestRate = 12;

  const calculateEmi = (principal: number, months: number) => {
    if (!principal || !months) return 0;
    const r = interestRate / 12 / 100;
    return Math.round(
      (principal * r * Math.pow(1 + r, months)) /
        (Math.pow(1 + r, months) - 1)
    );
  };

  const tenure = userState.emiTotal;
  const monthlyEmi = calculateEmi(userState.loanAmount, tenure);

  const outstandingAmount =
    monthlyEmi * (userState.emiTotal - userState.emiPaid);

  const accountBalance = Math.max(
    0,
    userState.loanAmount - outstandingAmount
  );

  /* ================== UI ================== */

  return (
    <div className="p-6 space-y-6">
      {/* Loan Overview */}
      <LoanOverview
        user={userState}
        accountBalance={accountBalance}
        tenure={tenure}
        outstandingAmount={outstandingAmount}
        monthlyEmi={monthlyEmi}
      />

      {/* Action Tabs */}
      <div className="flex gap-6 border-b">
        <button
          onClick={() => setSidebarType("apply")}
          className="border-b-2 border-green-600 text-green-600"
        >
          Apply Loan
        </button>

        <button onClick={() => setSidebarType("emi")}>
          View EMI Schedule
        </button>
      </div>

      {/* Backend limitation notice */}
      <div className="p-4 bg-yellow-50 border rounded text-sm text-gray-700">
        Transaction history and EMI payments will be available once
        backend support is implemented.
      </div>

      {/* Sidebar */}
      {sidebarType && (
        <div className="fixed inset-0 z-50">
          {/* Overlay */}
          <div
            className="absolute inset-0 bg-black/40"
            onClick={() => setSidebarType(null)}
          />

          {/* Sidebar panel */}
          <div className="fixed right-0 top-0 h-screen w-[600px] bg-white shadow-xl p-6 overflow-y-auto z-[60]">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-lg font-semibold">
                {sidebarType === "apply"
                  ? "Apply for Loan"
                  : "EMI Schedule"}
              </h2>

              <button
                onClick={() => setSidebarType(null)}
                className="text-gray-500 hover:text-black text-xl"
              >
                ✕
              </button>
            </div>

            {sidebarType === "apply" && (
              <ApplyLoanForm user={userState} />
            )}

            {sidebarType === "emi" && (
              <EmiSchedule
                user={userState}
                transactions={[]} // backend not available yet
                onPayEmi={() => {}}
                onPayFine={() => {}}
              />
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default UserDashboard;
