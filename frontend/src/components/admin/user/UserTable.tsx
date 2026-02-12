import { useState, useEffect } from 'react';
import type { User } from "../../../types/user";
import noDataImg from "../../../assets/no-data.png";
import Pagination from "../../common/Pagination";

interface Props {
  users: User[];
  onView: (user: User) => void;
  onRequestDeletion: (user: User) => void; // NEW
}


const UserTable = ({ users, onView, onRequestDeletion }: Props) => {
  const ITEMS_PER_PAGE = 5;

  const [currentPage, setCurrentPage] = useState(1);

  const [filters, setFilters] = useState({
    name: "",
    userId: "",
    loanStatus: "",
    accountStatus: "",
    minLoan: "",
    maxLoan: "",
  });

  useEffect(() => {
  setCurrentPage(1);
  }, [filters]);

  const handleFilterChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>
  ) => {
    setFilters({
      ...filters,
      [e.target.name]: e.target.value,
    });
  };

  const filteredUsers = users.filter((user) => {
    const min = filters.minLoan ? Number(filters.minLoan) : 0;
    const max = filters.maxLoan ? Number(filters.maxLoan) : Infinity;

    const name = (user.name ?? "").toLowerCase();
    const userId = (user.userId ?? "").toLowerCase();
    const searchName = filters.name.toLowerCase();
    const searchUserId = filters.userId.toLowerCase();

    return (
      name.includes(searchName) &&
      userId.includes(searchUserId) &&
      (user.loanAmount ?? 0) >= min &&
      (user.loanAmount ?? 0) <= max &&
      (filters.loanStatus === "" || user.loanStatus === filters.loanStatus) &&
      (filters.accountStatus === "" ||
        user.accountStatus === filters.accountStatus)
    );
  });

  const totalPages = Math.ceil(filteredUsers.length / ITEMS_PER_PAGE);

  const paginatedUsers = filteredUsers.slice(
    (currentPage - 1) * ITEMS_PER_PAGE,
    currentPage * ITEMS_PER_PAGE
  );


  return (
    <div className='w-full overflow-x-auto'>
    <table className="min-w-[900px] w-full border rounded">
      <thead className="bg-green-100 ">
        <tr>
          <th className="p-2 border">
            Name <br />
            <input
              type="text"
              name="name"
              placeholder="Search"
              value={filters.name}
              onChange={handleFilterChange}
              className="mt-1 w-90 border rounded px-2 py-1 text-sm"
            /></th>
          <th className="p-2 border">
            User ID <br />
            <input
              type="text"
              name="userId"
              placeholder="Search"
              value={filters.userId}
              onChange={handleFilterChange}
              className="mt-1 w-[80%] border rounded px-2 py-1 text-sm"
            /></th>
          <th className="p-2 border">Loan Amount
            <div className="flex justify-center gap-1 mt-1">
              <input
                type="number"
                name="minLoan"
                placeholder="Min"
                value={filters.minLoan}
                onChange={handleFilterChange}
                className="w-20 border rounded px-1 py-1 text-sm"
              />
              <span className="text-gray-400">-</span>
              <input
                type="number"
                name="maxLoan"
                placeholder="Max"
                value={filters.maxLoan}
                onChange={handleFilterChange}
                className="w-20 border rounded px-1 py-1 text-sm"
              />
            </div> </th>
          <th className="p-2 border">Loan Status
            <select
              name="loanStatus"
              value={filters.loanStatus}
              onChange={handleFilterChange}
              className="mt-1 w-[70%] border rounded px-2 py-1 text-sm"
            >
              <option value="">All</option>
              <option value="APPROVED">Approved</option>
              <option value="PENDING">Pending</option>
              <option value="REJECTED">Rejected</option>
              <option value="NO_LOAN">No Loan</option>
            </select>
          </th>
          <th className="p-2 border">Account <br />
            <select
              name="accountStatus"
              value={filters.accountStatus}
              onChange={handleFilterChange}
              className="mt-1 w-50 border rounded px-2 py-1 text-sm"
            >
              <option value="">All</option>
              <option value="APPROVED">Approved</option>
              <option value="PENDING">Pending</option>
              <option value="REJECTED">Rejected</option>
            </select>
          </th>
          <th className="p-2 border">Action</th>
        </tr>
      </thead>

      <tbody>
        {filteredUsers.length === 0 ? (
          <tr>
            <td colSpan={6} className="py-10 text-center">
              <div className="flex flex-col items-center justify-center gap-3">
                <img
                  src={noDataImg}
                  alt="No data"
                  className="w-40 opacity-80"
                />
                <p className="text-gray-500 font-medium">
                  No data found
                </p>
              </div>
            </td>
          </tr>
        ) : (
        paginatedUsers.map((u, index) => (
          <tr key={u.userId ?? `${u.userId}-${index}`} className="border-t justify-center text-center">
            <td>{u.name}</td>
            <td>{u.userId}</td>
            <td>₹{(u.loanAmount ?? 0).toLocaleString()}</td>
            <td>
              <StatusBadge value={u.loanStatus} />
            </td>
            <td>
              <StatusBadge value={u.accountStatus} />
            </td>
            <td className="flex justify-center gap-3">
              <button
                className="text-blue-600"
                onClick={() => onView(u)}
              >
                View
              </button>

              {(u.accountStatus === "APPROVED" || u.accountStatus === "PENDING") && (
                <button
                  disabled={u.accountStatus === "PENDING"}
                  className={`font-medium ${
                    u.accountStatus === "PENDING"
                      ? "text-gray-400 cursor-not-allowed"
                      : "text-red-600"
                  }`}
                  onClick={() => {
                    if (u.accountStatus === "APPROVED") {
                      onRequestDeletion(u);
                    }
                  }}
                >
                  {u.accountStatus === "PENDING"
                    ? "Deletion Requested"
                    : "Request Deletion"}
                </button>
              )}
            </td>
          </tr>
        )))}
      </tbody>
      
    </table>
    <div className='flex justify-center py-4'>
      <Pagination
          currentPage={currentPage}
          totalPages={totalPages}
          onPageChange={setCurrentPage}
        />
      </div>
    </div>

  );
};

const StatusBadge = ({ value }: { value?: string }) => {
  const v = value ?? "UNKNOWN";

  const color =
    v === "APPROVED" || v === "ACTIVE"
      ? "bg-green-100 text-green-700"
      : v === "PENDING"
      ? "bg-yellow-100 text-yellow-700"
      : "bg-red-100 text-red-700";

  return (
    <span className={`px-2 py-1 rounded text-xs ${color}`}>
      {v}
    </span>
  );
};


export default UserTable;
