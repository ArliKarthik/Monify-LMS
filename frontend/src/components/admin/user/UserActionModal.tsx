import { useState } from "react";
import type { User } from "../../../types/user";
import { CheckCircle, XCircle, AlertCircle } from "lucide-react"

const UserActionModal = ({ user }: { user: User }) => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [actionType, setActionType] = useState<
    "APPROVE" | "REJECT" | "DELETE" | null>(null);

  const handleSendRequest = () => {
    if (reason.trim().length < 10) {
      alert("Reason must be at least 10 characters");
      return;
    }

    console.log({
      userId: user.userId,
      action: actionType,
      reason,
    });

    alert("Request sent successfully");

    // reset
    setReason("");
    setIsModalOpen(false);
    setActionType(null);
  };

  const [reason, setReason] = useState("");


  return (
    <div className="bg-indigo-100 border border-indigo-200 rounded-xl p-6 mt-6">
      <h3 className="text-lg font-semibold text-indigo-900 mb-1">
        Admin Action Controls
      </h3>
      <p className="text-sm text-indigo-700 mb-4">
        As an admin, you can send requests to managers for user-related actions.
      </p>

    <div className=" grid grid-cols-1 gap-4 mt-4">
      <button
        onClick={() => {
          setActionType("APPROVE");
          setIsModalOpen(true);
        }}
        className="flex items-center justify-center gap-2 bg-green-600 text-white hover:bg-green-700  px-6 py-3 rounded-lg font-semibold"
      >
        
        <CheckCircle size={18} />
        Request Loan Approval
      </button>

      <button
        onClick={() => {
          setActionType("REJECT");
          setIsModalOpen(true);
        }}
        className="flex items-center justify-center gap-2 bg-red-600 hover:bg-red-700 text-white px-6 py-3 rounded-lg font-semibold"
      >
        <XCircle size={18} />
        Request Loan Rejection
      </button>

      <button
        onClick={() => {
          setActionType("DELETE");
          setIsModalOpen(true);
        }}
        className="flex items-center justify-center gap-2 bg-orange-600 hover:bg-orange-700 text-white px-6 py-3 rounded-lg font-semibold"
      >
        <AlertCircle size={18} />
        Request Account Deletion
      </button>
    </div>

    {/* MODAL */}
      {isModalOpen && (
        <div className="absolute inset-0 bg-black/30 flex items-center justify-center z-50">
          <div className="bg-white w-[90%] rounded-lg p-5 shadow-xl">
            <h2 className="text-lg font-semibold mb-3">
              {actionType === "APPROVE" && "Request Loan Approval"}
              {actionType === "REJECT" && "Request Loan Rejection"}
              {actionType === "DELETE" && "Request Account Deletion"}
            </h2>

            <textarea
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Enter reason..."
              rows={4}
              className="w-full border rounded-md p-3 text-sm mb-4"
            />

            <div className="flex justify-end gap-3">
              <button
                onClick={() => {
                  setIsModalOpen(false);
                  setActionType(null);
                  setReason("");
                }}
                className="px-4 py-2 rounded border text-gray-600"
              >
                Cancel
              </button>

              <button
                onClick={handleSendRequest}
                className="px-4 py-2 rounded bg-green-600 text-white"
              >
                Send Request
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default UserActionModal;
