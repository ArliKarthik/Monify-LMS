import { Outlet } from "react-router-dom";
import Navbar from "../components/common/Navbar";
import Footer from "../components/common/Footer";

const AdminLayout = () => {
  return (
    <div className="flex flex-col min-h-screen w-full">
      <Navbar />

      <main className="flex-1 pt-24 bg-gray-50 w-full">
        {/* FULL WIDTH CONTENT */}
        <div className="w-full max-w-none px-6">
          <Outlet />
        </div>
      </main>

      <Footer />
    </div>
  );
};

export default AdminLayout;
