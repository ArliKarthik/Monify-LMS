import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import logo from "../../assets/monify-logo.png";

import Login from "../auth/Login";
import Register from "../auth/Register";

import { AuthService } from "../../services/auth.service";
import type { Role } from "../../types/auth";

interface Props {
  role?: Role | null;
  setRole?: (r: Role | null) => void;
}

const Navbar = ({ role: propRole, setRole: propSetRole }: Props) => {
  const [scrolled, setScrolled] = useState(false);
  const [isLoginModalOpen, setIsLoginModalOpen] = useState(false);
  const [isRegisterModalOpen, setIsRegisterModalOpen] = useState(false);
  const [internalRole, setInternalRole] = useState<Role | null>(null);
  const role = propRole ?? internalRole;
  const setRole = propSetRole ?? setInternalRole;

  const navigate = useNavigate();

  // ====================================
  // Sync role from JWT (on mount + changes)
  // ====================================
  const syncRoleFromToken = () => {
    const tokenRole = AuthService.getRole();

    if (
      tokenRole === "USER" ||
      tokenRole === "ADMIN" ||
      tokenRole === "BANK_MANAGER" ||
      tokenRole === "LOAN_MANAGER"
    ) {
      setRole(tokenRole);
    } else {
      setRole(null);
    }
  };

  useEffect(() => {
    syncRoleFromToken();
  }, []);

  // ====================================
  // Scroll effect
  // ====================================
  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  // ====================================
  // Logout
  // ====================================
  const handleLogout = () => {
    AuthService.logout();
    setRole(null);
    navigate("/home", { replace: true });
  };

  // ====================================
  // Role-based nav items
  // ====================================
 const navItems: Record<Role, { label: string; path: string }[]> = {
    ADMIN: [
      { label: "Dashboard", path: "/admin/dashboard" },
      { label: "Managers", path: "/admin/dashboard/managers" },
      { label: "Users", path: "/admin/dashboard/users" },
    ],
    USER: [{ label: "Dashboard", path: "/user/dashboard" }],
    LOAN_MANAGER: [{ label: "Loans", path: "/loan-manager/dashboard" }],
    BANK_MANAGER: [{ label: "Users", path: "/bank-manager/dashboard" }],
  };


  return (
    <>
      <nav
        className={`fixed top-0 w-full z-50 transition ${
          scrolled ? "bg-white shadow" : "bg-white/80"
        }`}
      >
        <div className="max-w-7xl mx-auto px-10 py-4 flex justify-between items-center">
          <img
            src={logo}
            alt="Monify"
            className="h-12 cursor-pointer"
            onClick={() => navigate("/home")}
          />

          <div className="flex items-center gap-4">
            {!role && (
              <>
                <button
                  className="px-4 py-1 rounded hover:bg-green-200"
                  onClick={() => {
                    setIsRegisterModalOpen(false);
                    setIsLoginModalOpen(true);
                  }}
                >
                  Login
                </button>

                <button
                  className="px-4 py-1 rounded hover:bg-green-200"
                  onClick={() => {
                    setIsLoginModalOpen(false);
                    setIsRegisterModalOpen(true);
                  }}
                >
                  Register
                </button>
              </>
            )}

            {role &&
              navItems[role].map((item) => (
                <Link
                  key={item.path}
                  to={item.path}
                  className="hover:text-green-600"
                >
                  {item.label}
                </Link>
              ))}

            {role === "LOAN_MANAGER" && (
              <>
                <Link to="/loan-manager/escalated" className="hover:text-green-600">
                  Escalated
                </Link>
                <Link to="/loan-manager/history" className="hover:text-green-600">
                  Loan History
                </Link>
              </>
            )}

            {role && (
              <button
                onClick={handleLogout}
                className="text-red-600 font-semibold"
              >
                Logout
              </button>
            )}
          </div>
        </div>
      </nav>

      {/* Login Modal */}
      <Login
        isOpen={isLoginModalOpen}
        onClose={() => setIsLoginModalOpen(false)}
        onSwitchToRegister={() => {
          setIsLoginModalOpen(false);
          setIsRegisterModalOpen(true);
        }}
        setRole={(r) => {
          setRole(r as Role);
          setIsLoginModalOpen(false);
        }}
      />

      {/* Register Modal */}
      <Register
        isOpen={isRegisterModalOpen}
        onClose={() => setIsRegisterModalOpen(false)}
        onSwitchToLogin={() => {
          setIsRegisterModalOpen(false);
          setIsLoginModalOpen(true);
        }}
      />
    </>
  );
};

export default Navbar;
