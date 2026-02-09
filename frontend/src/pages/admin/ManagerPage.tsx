import { useEffect, useState } from "react";
import ManagerDetailsModal from "../../components/admin/manager/ManagerDetailModal";
import ManagerTable from "../../components/admin/manager/ManagerTable";
import ManagerStatsCards from "../../components/admin/manager/ManagerStatsCards";
import RegisterManagerModal from "../../components/admin/manager/RegisterManagerModal";
import type { Manager } from "../../types/manager";
import { AdminService } from "../../services/admin.service";

const ManagerPage = () => {
  const [managers, setManagers] = useState<Manager[]>([]);
  const [showRegister, setShowRegister] = useState(false);
  const [selectedManager, setSelectedManager] = useState<Manager | null>(null);

  // ====================================
  // Fetch managers from backend
  // ====================================
  useEffect(() => {
    AdminService.getManagers()
      .then(setManagers)
      .catch(console.error);
  }, []);

  // ====================================
  // Stats (frontend-derived)
  // ====================================
  const total = managers.length;
  const active = managers.filter(m => m.status === "ACTIVE").length;
  const disabled = managers.filter(m => m.status === "DISABLED").length;
  const pending = managers.filter(m => m.status === "PENDING").length;

  // ====================================
  // Register handler
  // ====================================
  const handleRegister = (manager: Manager) => {
    setManagers(prev => [...prev, manager]);
  };

  return (
    <div>
      <h2 className="text-xl font-semibold mb-4">Managers</h2>

      {/* 🔹 STATS */}
      <ManagerStatsCards
        total={total}
        active={active}
        disabled={disabled}
        pending={pending}
      />

      <button
        onClick={() => setShowRegister(true)}
        className="bg-green-600 text-white px-4 py-2 mb-3 rounded font-semibold"
      >
        + Register Manager
      </button>

      <ManagerTable
        managers={managers}
        setManagers={setManagers}
        onView={setSelectedManager}
      />

      {showRegister && (
        <RegisterManagerModal
          onClose={() => setShowRegister(false)}
          onRegister={handleRegister}
        />
      )}

      {selectedManager && (
        <ManagerDetailsModal
          manager={selectedManager}
          onClose={() => setSelectedManager(null)}
        />
      )}
    </div>
  );
};

export default ManagerPage;
