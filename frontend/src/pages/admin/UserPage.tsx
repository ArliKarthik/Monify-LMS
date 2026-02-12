import { useState, useEffect } from "react";

import UserStatsCards from "../../components/admin/user/UserStatsCards";
import UserTable from "../../components/admin/user/UserTable";
import UserDetailsModal from "../../components/admin/user/UserDetailsModal";

import type { User } from "../../types/user";
import type { LoanApplicationDTO } from "../../types/loan";

import { AdminService } from "../../services/admin.service";

const UserPage = () => {
  const [deletionUser, setDeletionUser] = useState<User | null>(null);
  const [deletionReason, setDeletionReason] = useState("");

  const [users, setUsers] = useState<User[]>([]);
  const [selectedUser, setSelectedUser] = useState<User | null>(null);

  const fetchUsersWithLoans = async () => {
      try {
        // 1️⃣ Fetch users + loans
        const [usersRes, loansRes]: [any[], LoanApplicationDTO[]] =
          await Promise.all([
            AdminService.listUsers(),
            AdminService.listLoans(),
          ]);

        // 2️⃣ Map loans by user_id
        const loanMap = new Map<string, LoanApplicationDTO>(
          loansRes.map((loan) => [String(loan.user_id), loan])
        );


        // 3️⃣ Merge into User model
        const mergedUsers: User[] = usersRes.map((u) => {
          const loan = loanMap.get(String(u.user_id));

          return {
            id: u.user_id,
            userId: u.user_id,
            name: u.name,

            phone: u.phone,
            accountStatus: u.approval_status,
            kycStatus: u.kyc_status,
            createdAt: u.created_at,

            // 🔥 loan info
            loanAmount: loan?.loan_amount ?? 0,
            loanStatus: loan?.loan_status ?? "NO_LOAN",
          };
        });

        setUsers(mergedUsers);
      } catch (error) {
        console.error("Failed to fetch users or loans", error);
      }
    };

  useEffect(() => {
    fetchUsersWithLoans();
  }, []);

  const submitDeletionRequest = async () => {
    if (!deletionUser) return;

    if (deletionReason.trim().length < 10) {
      alert("Reason must be at least 10 characters");
      return;
    }

    try {
      await AdminService.requestUserDeletion(deletionUser.userId, {
        reason: deletionReason,
      });

      setDeletionUser(null);
      setDeletionReason("");

      await fetchUsersWithLoans();

    } catch (error) {
      console.error("Deletion request failed", error);
    }
  };


  return (
    <div className="w-full max-w-none">
      <h2 className="text-xl font-semibold mb-4">Users</h2>

      {/* Stats */}
      <UserStatsCards
        total={users.length}
        active={users.filter(
            (u) =>
              u.accountStatus === "APPROVED" &&
              u.loanStatus === "APPROVED"
          ).length
        }
        approved={users.filter((u) => u.loanStatus === "APPROVED").length}
        totalLoan={users.reduce(
          (sum, u) => sum + (u.loanAmount ?? 0),
          0
        )}
      />


      {/* Table */}
      <UserTable
        users={users}
        onView={setSelectedUser}
        onRequestDeletion={setDeletionUser}
      />

      {/* Details */}
      {selectedUser && (
        <UserDetailsModal
          user={selectedUser}
          isOpen
          onClose={() => setSelectedUser(null)}
        />
      )}
      {deletionUser && (
        <div className="fixed inset-0 bg-black/30 flex items-center justify-center z-50">
          <div className="bg-white w-[400px] rounded-lg p-6 shadow-xl">
            <h3 className="text-lg font-semibold mb-3">
              Request Account Deletion
            </h3>

            <textarea
              value={deletionReason}
              onChange={(e) => setDeletionReason(e.target.value)}
              placeholder="Enter reason (minimum 10 characters)..."
              rows={4}
              className="w-full border rounded-md p-3 text-sm mb-4"
            />

            <div className="flex justify-end gap-3">
              <button
                onClick={() => {
                  setDeletionUser(null);
                  setDeletionReason("");
                }}
                className="px-4 py-2 rounded border text-gray-600"
              >
                Cancel
              </button>

              <button
                onClick={submitDeletionRequest}
                className="px-4 py-2 rounded bg-red-600 text-white"
              >
                Submit Request
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default UserPage;
