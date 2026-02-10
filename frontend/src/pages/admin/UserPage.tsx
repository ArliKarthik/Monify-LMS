import { useState, useEffect } from "react";

import UserStatsCards from "../../components/admin/user/UserStatsCards";
import UserTable from "../../components/admin/user/UserTable";
import UserDetailsModal from "../../components/admin/user/UserDetailsModal";

import type { User } from "../../types/user";
import type { LoanApplicationDTO } from "../../types/loan";

import { AdminService } from "../../services/admin.service";

const UserPage = () => {
  const [users, setUsers] = useState<User[]>([]);
  const [selectedUser, setSelectedUser] = useState<User | null>(null);

  useEffect(() => {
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
            deletionRequested: u.deletion_requested,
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

    fetchUsersWithLoans();
  }, []);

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
      <UserTable users={users} onView={setSelectedUser} />

      {/* Details */}
      {selectedUser && (
        <UserDetailsModal
          user={selectedUser}
          isOpen
          onClose={() => setSelectedUser(null)}
        />
      )}
    </div>
  );
};

export default UserPage;
