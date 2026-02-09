import { useState } from "react";
import type { Manager } from "../../../types/manager";
import EditManagerModal from "./EditManagerModal";
import DeleteManagerModal from "./DeleteManagerModal";


type ManagerWithPhone = Manager & {phone?: string};

interface Props {
  managers: Manager[];
  setManagers: React.Dispatch<React.SetStateAction<Manager[]>>;
  onView: (manager: Manager) => void;
}

const ManagerTable = ({ managers, setManagers, onView}: Props) => {
  const [editManager, setEditManager] = useState<ManagerWithPhone | null>(null);
  const [deleteManager, setDeleteManager] = useState<Manager | null>(null);


  const toggleStatus = (id: string) => {
    setManagers((prev) =>
      prev.map((m) =>
        m.id === id
          ? {
              ...m,
              status: m.status === "ACTIVE" ? "DISABLED" : "ACTIVE",
            }
          : m
      )
    );
  };

  const handleSaveEdit = (updatedManager: ManagerWithPhone) => {
    setManagers((prev) => 
      prev.map((m) =>
        m.id === updatedManager.id ? updatedManager : m
      )
    );
  };

  const handleDelete = () => {
      if (!deleteManager) return;

      setManagers((prev) =>
        prev.filter((m) => m.id !== deleteManager.id)
      );

      setDeleteManager(null);
    };


  return (
    <div className="w-full overflow-x-auto">
      <table className="min-w-[900px] w-full border rounded">
        <thead className="bg-green-100">
          <tr>
            <th className="p-2 border">Name</th>
            <th className="p-2 border">Manager ID</th>
            <th className="p-2 border">Role</th>
            <th className="p-2 border">Status</th>
            <th className="p-2 border">Action</th>
          </tr>
        </thead>

        <tbody>
          {managers.map((m) => (
            <tr key={m.id}>
              <td className="p-2 border">{m.name}</td>
              <td className="p-2 border">{m.id}</td>
              <td className="p-2 border">{m.role}</td>
              <td className="p-2 border">
                <span
                  className={`px-2 py-1 rounded text-sm ${
                    m.status === "ACTIVE"
                      ? "bg-green-100 text-green-700"
                      : "bg-red-100 text-red-700"
                  }`}
                >
                  {m.status}
                </span>
              </td>

              <td className="p-2 border space-x-3">
                <button
                  onClick={() => onView(m)}
                  className="text-green-600 font-semibold"
                >
                  View
                </button>


                <button
                  onClick={() => setEditManager(m)}
                  className="text-blue-600 font-semibold"
                >
                  Edit
                </button>

                <button
                  onClick={() => toggleStatus(m.id)}
                  className={`font-semibold ${
                    m.status === "ACTIVE" ? "text-red-600" : "text-purple-600"
                  }`} >
                  {m.status === "ACTIVE" ? "Disable" : "Enable"}
                </button>

                <button
                  onClick={() => setDeleteManager(m)}
                  className="text-red-600 font-semibold"
                >
                  Delete
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      {editManager && (
        <EditManagerModal
          manager={editManager}
          onClose={() => setEditManager(null)}
          onSave={handleSaveEdit}
        />
      )}

      {deleteManager && (
        <DeleteManagerModal
          manager={deleteManager}
          onCancel={() => setDeleteManager(null)}
          onConfirm={handleDelete}
        />
      )}

    </div>
  );
};

export default ManagerTable;
