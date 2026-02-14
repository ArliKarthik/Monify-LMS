// ============================================
// LOGIN COMPONENT - FINAL
// ============================================

import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { AuthService } from "../../services/auth.service";
import { aadhaarDigits, formatAadhaar, isValidAadhaarDigits } from "../../utils/aadhaar";

// ============================================
// Types
// ============================================

type LoginType = "user" | "admin" | "manager";

interface LoginProps {
  isOpen?: boolean;
  setRole?: (role: string | null) => void;
}

// ============================================
// Login Component
// ============================================

const Login = ({
  isOpen = true,
  setRole = () => {},
}: LoginProps) => {
  const navigate = useNavigate();

  const [loginType, setLoginType] = useState<LoginType>("user");
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");

  if (!isOpen) return null;

  // ====================================
  // Handle Login
  // ====================================

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setIsLoading(true);

    try {
      if (loginType === "user") {
        if (!isValidAadhaarDigits(identifier)) {
          setError("Aadhaar number must be in XXXX-XXXX-XXXX format");
          setIsLoading(false);
          return;
        }
        const raw = aadhaarDigits(identifier);
        // Aadhaar + Password (JSON body)
        await AuthService.loginUser(raw, password);
        localStorage.setItem("last_user_aadhaar", raw);
      }

      if (loginType === "admin") {
        // OAuth2 form
        await AuthService.loginAdmin(identifier, password);
      }

      if (loginType === "manager") {
        // OAuth2 form
        await AuthService.loginManager(identifier, password);
      }

      const role = AuthService.getRole();
      setRole(role);
      navigateToDashboard(role);
    } catch (err: any) {
      console.error("Login error:", err);
      setError(err.response?.data?.detail || "Invalid credentials");
    } finally {
      setIsLoading(false);
    }
  };

  // ====================================
  // Navigate to Dashboard
  // ====================================

  const navigateToDashboard = (role: string | null) => {
    switch (role) {
      case "USER":
        navigate("/user/dashboard");
        break;

      case "BANK_MANAGER":
        navigate("/bank-manager/dashboard");
        break;

      case "LOAN_MANAGER":
        navigate("/loan-manager/dashboard");
        break;

      case "ADMIN":
        navigate("/admin/dashboard");
        break;

      default:
        navigate("/");
    }
  };

  // ====================================
  // Render
  // ====================================

  return (
    <div className="min-h-screen bg-gray-100 relative flex items-center justify-center">
      <button
        onClick={() => navigate("/home")}
        className="absolute top-6 left-6 text-green-600 hover:text-green-700 font-medium"
      >
        ← Back to Home
      </button>
      
      <div className="bg-white p-8 rounded-lg shadow-md w-full max-w-md">
        <h2 className="text-2xl font-bold text-center mb-6">
          Monify - Login
        </h2>

        {/* Login Type Selector */}
        <div className="flex gap-2 mb-6">
          {["user", "manager", "admin"].map((type) => (
            <button
              key={type}
              type="button"
              onClick={() => {
                setLoginType(type as LoginType);
                setIdentifier("");
                setPassword("");
                setError("");
              }}
              className={`flex-1 py-2 px-4 rounded ${
                loginType === type
                  ? "bg-green-600 text-white"
                  : "bg-gray-200 text-gray-700"
              }`}
            >
              {type === "user"
                ? "User"
                : type === "manager"
                ? "Manager"
                : "Admin"}
            </button>
          ))}
        </div>

        {/* Login Form */}
        <form onSubmit={handleLogin}>
          <div className="mb-4">
            <label className="block text-sm font-medium mb-2">
              {loginType === "user"
                ? "Aadhaar Number"
                : loginType === "admin"
                ? "Username"
                : "Manager ID"}
            </label>

            <input
              type="text"
              value={identifier}
              onChange={(e) => {
                if (loginType === "user") setIdentifier(formatAadhaar(e.target.value));
                else setIdentifier(e.target.value);
              }}
              className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
              placeholder={
                loginType === "user"
                  ? "XXXX-XXXX-XXXX"
                  : loginType === "admin"
                  ? "Enter admin username"
                  : "Enter manager ID"
              }
              required
            />
          </div>

          <div className="mb-6">
            <label className="block text-sm font-medium mb-2">
              Password
            </label>

            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
              placeholder="Enter password"
              required
            />
          </div>

          {error && (
            <div className="mb-4 p-3 bg-red-100 text-red-700 rounded">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={isLoading}
            className="w-full bg-green-600 text-white py-2 rounded-lg hover:bg-green-700 disabled:bg-gray-400"
          >
            {isLoading ? "Logging in..." : "Login"}
          </button>
        </form>

        {loginType === "user" && (
          <div className="mt-4 text-center">
            <button
              type="button"
              onClick={() => navigate("/register")}
              className="text-green-600 hover:underline"
            >
              Don&apos;t have an account? Register
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default Login;
