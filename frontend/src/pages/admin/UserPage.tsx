import { useState, useEffect } from "react";
import UserStatsCards from "../../components/admin/user/UserStatsCards";
import UserTable from "../../components/admin/user/UserTable";
import UserDetailsModal from "../../components/admin/user/UserDetailsModal";
import type { User } from "../../types/user";
import { AdminService } from "../../services/admin.service";

const UserPage = () => {
  const [users, setUsers] = useState<User[]>([]);
  const [selectedUser, setSelectedUser] = useState<User | null>(null);

  useEffect(() => {
    AdminService.listUsers()
      .then(setUsers)
      .catch(console.error);
  }, []);


  return (
    <>

    <h2 className="text-xl font-semibold mb-4">Users</h2>
    
      <UserStatsCards
        total={users.length}
        active={users.filter(u => u.accountStatus === "ACTIVE").length}
        approved={users.filter(u => u.loanStatus === "APPROVED").length}
        totalLoan={users.reduce((s, u) => s + u.loanAmount, 0)}
      />


      <UserTable users={users} onView={setSelectedUser} />


      {selectedUser && (
        <UserDetailsModal
          user={selectedUser}
          isOpen={true}
          onClose={() => setSelectedUser(null)}
        />
      )}
    </>
  );
};

export default UserPage;
