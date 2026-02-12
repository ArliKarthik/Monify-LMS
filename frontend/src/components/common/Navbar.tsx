import { useState, useEffect } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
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
  const [mobileOpen, setMobileOpen] = useState(false);
  const [isLoginModalOpen, setIsLoginModalOpen] = useState(false);
  const [isRegisterModalOpen, setIsRegisterModalOpen] = useState(false);
  const [internalRole, setInternalRole] = useState<Role | null>(null);

  const role = propRole ?? internalRole;
  const setRole = propSetRole ?? setInternalRole;

  const navigate = useNavigate();
  const location = useLocation();

  // ====================================
  // Sync role from token
  // ====================================
  useEffect(() => {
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
  }, []);

  // ====================================
  // Scroll shadow effect
  // ====================================
  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 10);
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
  // Role Navigation Items
  // ====================================
  const navItems: Record<Role, { label: string; path: string }[]> = {
    ADMIN: [
      { label: "Dashboard", path: "/admin/dashboard" },
      { label: "Managers", path: "/admin/dashboard/managers" },
      { label: "Users", path: "/admin/dashboard/users" },
    ],
    USER: [
      { label: "Dashboard", path: "/user/dashboard" },
      { label: "Profile", path: "/user/profile" },
    ],
    LOAN_MANAGER: [
      { label: "Dashboard", path: "/loan-manager/dashboard" },
      { label: "Escalated", path: "/loan-manager/escalated" },
      { label: "History", path: "/loan-manager/history" },
    ],
    BANK_MANAGER: [
      { label: "Dashboard", path: "/bank-manager/dashboard" },
    ],
  };

  const isActive = (path: string) =>
    location.pathname.startsWith(path);

  return (
    <>
      <nav
        className={`fixed top-0 w-full z-50 transition-all duration-300 ${
          scrolled ? "bg-white shadow-md" : "bg-white/95"
        }`}
      >
        <div className="w-full h-16 flex items-center justify-between px-6 lg:px-10">

          {/* Logo */}
          <img
            src={logo}
            alt="Monify"
            className="h-10 cursor-pointer"
            onClick={() => navigate("/home")}
          />

          {/* Desktop Navigation */}
          <div className="hidden md:flex items-center gap-8 text-sm font-medium">

            {!role && (
              <>
                <button
                  onClick={() => setIsLoginModalOpen(true)}
                  className="hover:text-green-600 transition"
                >
                  Login
                </button>

                <button
                  onClick={() => setIsRegisterModalOpen(true)}
                  className="bg-green-600 text-white px-4 py-1.5 rounded hover:bg-green-700 transition"
                >
                  Register
                </button>
              </>
            )}

            {role &&
              navItems[role]?.map((item) => (
                <Link
                  key={item.path}
                  to={item.path}
                  className={`transition ${
                    isActive(item.path)
                      ? "text-green-600 font-semibold"
                      : "hover:text-green-600"
                  }`}
                >
                  {item.label}
                </Link>
              ))}

            {role && (
              <button
                onClick={handleLogout}
                className="text-red-600 hover:text-red-700 transition"
              >
                Logout
              </button>
            )}
          </div>

          {/* Mobile Hamburger */}
          <button
            className="md:hidden text-2xl"
            onClick={() => setMobileOpen(!mobileOpen)}
          >
            ☰
          </button>
        </div>

        {/* Mobile Menu */}
        {mobileOpen && (
          <div className="md:hidden bg-white border-t px-6 py-4 space-y-4">
            {!role && (
              <>
                <button
                  onClick={() => {
                    setIsLoginModalOpen(true);
                    setMobileOpen(false);
                  }}
                  className="block w-full text-left"
                >
                  Login
                </button>

                <button
                  onClick={() => {
                    setIsRegisterModalOpen(true);
                    setMobileOpen(false);
                  }}
                  className="block w-full text-left"
                >
                  Register
                </button>
              </>
            )}

            {role &&
              navItems[role]?.map((item) => (
                <Link
                  key={item.path}
                  to={item.path}
                  onClick={() => setMobileOpen(false)}
                  className={`block ${
                    isActive(item.path)
                      ? "text-green-600 font-semibold"
                      : ""
                  }`}
                >
                  {item.label}
                </Link>
              ))}

            {role && (
              <button
                onClick={handleLogout}
                className="block w-full text-left text-red-600"
              >
                Logout
              </button>
            )}
          </div>
        )}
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
