import { Outlet } from "react-router-dom";

// Bank manager pages currently render their own topbar/header.
const BankManagerLayout = () => {
  return (
    <div className="min-h-screen bg-gray-50">
      <div className="mx-auto w-full max-w-[1600px] px-4 sm:px-6 lg:px-8 py-6">
        <Outlet />
      </div>
    </div>
  );
};

export default BankManagerLayout;

