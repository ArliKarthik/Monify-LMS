import { NavLink, Outlet } from "react-router-dom";

const AdminDashboard = () => {
  return (
    <div>
      {/* TABS */}
      <div className="flex justify-between items-center mb-6 border-b pb-2">
        <div className="flex gap-6">
          <NavLink
            to="managers"
            className={({ isActive }) =>
              `font-semibold pb-2 ${
                isActive
                  ? "border-b-2 border-green-600 text-green-600"
                  : "text-gray-500"
              }`
            }
          >
            Managers
          </NavLink>

          <NavLink
            to="users"
            className={({ isActive }) =>
              `font-semibold pb-2 ${
                isActive
                  ? "border-b-2 border-green-600 text-green-600"
                  : "text-gray-500"
              }`
            }
          >
            Users
          </NavLink>
        </div>
      </div>

      {/* TAB CONTENT */}
      <Outlet />
    </div>
  );
};

export default AdminDashboard;
