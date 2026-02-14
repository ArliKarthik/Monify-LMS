import { Outlet } from "react-router-dom";
import Navbar from "../components/common/Navbar";
import DashboardFooter from "../components/common/DashboardFooter";
import type { Role } from "../types/auth";

interface Props {
  role: Role | null;
  setRole: (role: Role | null) => void;
}

const BankManagerLayout = ({role, setRole }: Props) => {
  return (
    <div className="flex flex-col min-h-screen w-full">
      <Navbar role={role} setRole={setRole} />

      {/* Push content below fixed navbar */}
      <main className="flex-1 pt-24 bg-gray-50 w-full">
        <div className="w-full px-4 sm:px-6 lg:px-8">
          <Outlet />
        </div>
      </main>

      <DashboardFooter />
    </div>
  );
};


export default BankManagerLayout;

