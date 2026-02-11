import { Outlet } from "react-router-dom";
import Navbar from "../components/common/Navbar";
import Footer from "../components/common/Footer";

const LoanManagerLayout = () => {
  return (
    <div className="flex flex-col min-h-screen w-full">
      <Navbar />

      {/* Push content below fixed navbar */}
      <main className="flex-1 pt-24 bg-gray-50 w-full">
        <div className="w-full px-4 sm:px-6 lg:px-8">
          <Outlet />
        </div>
      </main>

      <Footer />
    </div>
  );
};


export default LoanManagerLayout;

