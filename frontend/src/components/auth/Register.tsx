// ============================================
// REGISTER COMPONENT - FINAL (Backend Aligned)
// ============================================

import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { AuthService } from "../../services/auth.service";
import { useToast } from "../../context/ToastContext";
import { aadhaarDigits, formatAadhaar, isValidAadhaarDigits } from "../../utils/aadhaar";

interface RegisterProps {
  isOpen?: boolean;
}

// ============================================
// Register Component
// ============================================

const Register = ({
  isOpen = true,
}: RegisterProps) => {
  const navigate = useNavigate();
  const toast = useToast();

  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [aadhaar, setAadhaar] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");

  if (!isOpen) return null;

  // ====================================
  // Handle Submit
  // ====================================

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    // ---------- Validation ----------
    if (password !== confirmPassword) {
      setError("Passwords do not match");
      return;
    }

    if (phone.length !== 10) {
      setError("Phone number must be 10 digits");
      return;
    }

    if (!isValidAadhaarDigits(aadhaar)) {
      setError("Aadhaar number must be in XXXX-XXXX-XXXX format");
      return;
    }

    setIsLoading(true);

    try {
      const aadhaarRaw = aadhaarDigits(aadhaar);
      await AuthService.registerUser({
        name,
        phone,
        aadhaar: aadhaarRaw,
        password,
      });
      localStorage.setItem("last_user_aadhaar", aadhaarRaw);
      toast.push({ type: 'success', message: 'Registration successful! Please login.' });
      navigate("/login");
    } catch (err: any) {
      console.error("Registration error:", err);
      setError(err.response?.data?.detail || "Registration failed");
    } finally {
      setIsLoading(false);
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
      <div className="w-full max-w-md bg-white p-8 rounded-lg shadow-md">
        <h2 className="text-2xl font-bold text-center mb-6">
          User Registration
        </h2>

        <form onSubmit={handleSubmit}>
          {/* Name */}
          <div className="mb-4">
            <label className="block text-sm font-medium mb-1">Name *</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-3 py-2 border rounded"
              required
            />
          </div>

          {/* Phone */}
          <div className="mb-4">
            <label className="block text-sm font-medium mb-1">Phone *</label>
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full px-3 py-2 border rounded"
              maxLength={10}
              required
            />
          </div>

          {/* Aadhaar */}
          <div className="mb-4">
            <label className="block text-sm font-medium mb-1">
              Aadhaar Number *
            </label>
            <input
              type="text"
              value={aadhaar}
              onChange={(e) => setAadhaar(formatAadhaar(e.target.value))}
              className="w-full px-3 py-2 border rounded"
              inputMode="numeric"
              maxLength={14}
              placeholder="XXXX-XXXX-XXXX"
              required
            />
          </div>

          {/* Password */}
          <div className="mb-4">
            <label className="block text-sm font-medium mb-1">Password *</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-3 py-2 border rounded"
              required
            />
          </div>

          {/* Confirm Password */}
          <div className="mb-6">
            <label className="block text-sm font-medium mb-1">
              Confirm Password *
            </label>
            <input
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="w-full px-3 py-2 border rounded"
              required
            />
          </div>

          {error && (
            <div className="mb-4 p-3 bg-red-100 text-red-700 rounded">
              {error}
            </div>
          )}

          <div className="flex gap-4">
            <button
              type="button"
              onClick={() => navigate("/login")}
              className="flex-1 bg-gray-200 text-gray-700 py-2 rounded hover:bg-gray-300"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={isLoading}
              className="flex-1 bg-green-600 text-white py-2 rounded hover:bg-green-700 disabled:bg-gray-400"
            >
              {isLoading ? "Registering..." : "Register"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default Register;
