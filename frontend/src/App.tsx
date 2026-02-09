// ============================================
// APP.TSX - ROLE-BASED ROUTING (FINAL)
// ============================================
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import ProtectedRoute from "./routes/ProtectedRoute";
import { AuthService } from "./services/auth.service";

// ============================================
// Pages
// ============================================

// Public
import Home from "./pages/Home";
import Hero from "./components/Homepage/Hero";

// User
import UserDashboard from "./pages/user/UserDashboard";

// Admin
import AdminDashboard from "./pages/admin/AdminDashboard";
import ManagerPage from "./pages/admin/ManagerPage";
import UserPage from "./pages/admin/UserPage";

// ============================================
// Root Redirect (based on auth + role)
// ============================================
const RootRedirect = () => {
  const isAuthenticated = AuthService.isAuthenticated();

  if (!isAuthenticated) {
    return <Navigate to="/home" replace />;
  }

  const role = AuthService.getRole();

  switch (role) {
    case "USER":
      return <Navigate to="/user/dashboard" replace />;
    case "BANK_MANAGER":
      return <Navigate to="/bank-manager/dashboard" replace />;
    case "LOAN_MANAGER":
      return <Navigate to="/loan-manager/dashboard" replace />;
    case "ADMIN":
      return <Navigate to="/admin/dashboard" replace />;
    default:
      return <Navigate to="/home" replace />;
  }
};

// ============================================
// App Component
// ============================================
function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Root */}
        <Route path="/home" element={<div>Hello Home</div>} />

        <Route path="/" element={<RootRedirect />} />

        {/* Public */}
        <Route path="/home" element={<Home  />}>
        <Route index element={<Hero />} />
      </Route>

        {/* USER */}
        <Route
          path="/user/dashboard"
          element={
            <ProtectedRoute allowedRoles={["USER"]}>
              <UserDashboard />
            </ProtectedRoute>
          }
        />

        {/* BANK MANAGER (enable later) */}
        {/*
        <Route
          path="/bank-manager/dashboard"
          element={
            <ProtectedRoute allowedRoles={["BANK_MANAGER"]}>
              <BankManagerDashboard />
            </ProtectedRoute>
          }
        />
        */}

        {/* LOAN MANAGER (enable later) */}
        {/*
        <Route
          path="/loan-manager/dashboard"
          element={
            <ProtectedRoute allowedRoles={["LOAN_MANAGER"]}>
              <LoanManagerDashboard />
            </ProtectedRoute>
          }
        />
        */}

        {/* ADMIN */}
        <Route
          path="/admin/dashboard"
          element={
            <ProtectedRoute allowedRoles={["ADMIN"]}>
              <AdminDashboard />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/managers"
          element={
            <ProtectedRoute allowedRoles={["ADMIN"]}>
              <ManagerPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/users"
          element={
            <ProtectedRoute allowedRoles={["ADMIN"]}>
              <UserPage />
            </ProtectedRoute>
          }
        />

        {/* Catch-all */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
