import { useEffect, useMemo, useState } from "react";
import { QueryService, type QueryMessage } from "../../services/query.service";
import { useToast } from "../../context/ToastContext";
import { useNavigate } from "react-router-dom";
import { AuthService } from "../../services/auth.service";
import monifyLogo from "../../assets/monify-logo.png";

type AssignedUser = {
  user_id: string;
  name: string;
  phone?: string;
  approval_status?: string;
  kyc_status?: string;
};

const QueriesPage = () => {
  const toast = useToast();
  const navigate = useNavigate();
  const [users, setUsers] = useState<AssignedUser[]>([]);
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);
  const [messages, setMessages] = useState<QueryMessage[]>([]);
  const [loadingUsers, setLoadingUsers] = useState(false);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [sending, setSending] = useState(false);
  const [text, setText] = useState("");

  const selected = useMemo(() => users.find((u) => u.user_id === selectedUserId) || null, [users, selectedUserId]);

  const refreshUsers = async () => {
    setLoadingUsers(true);
    try {
      const u = await QueryService.listAssignedUsers();
      setUsers(u as any);
      if (!selectedUserId && u.length > 0) setSelectedUserId(u[0].user_id);
    } catch (e: any) {
      toast.push({ type: "error", message: e?.response?.data?.detail || "Failed to load queries" });
    } finally {
      setLoadingUsers(false);
    }
  };

  const refreshMessages = async (userId: string) => {
    setLoadingMessages(true);
    try {
      const msgs = await QueryService.listMessagesForUser(userId);
      setMessages(msgs);
    } catch (e: any) {
      toast.push({ type: "error", message: e?.response?.data?.detail || "Failed to load messages" });
    } finally {
      setLoadingMessages(false);
    }
  };

  useEffect(() => {
    void refreshUsers();
  }, []);

  useEffect(() => {
    if (!selectedUserId) return;
    void refreshMessages(selectedUserId);
    const t = window.setInterval(() => void refreshMessages(selectedUserId), 5000);
    return () => window.clearInterval(t);
  }, [selectedUserId]);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between bg-white rounded-xl border shadow-sm px-4 py-3">
        <div className="flex items-center gap-3">
          <img src={monifyLogo} alt="Monify" className="h-8 w-auto" />
          <div className="font-semibold text-gray-900">Bank Manager</div>
        </div>
        <div className="flex items-center gap-4 text-sm text-gray-800">
          <button type="button" onClick={() => navigate("/bank-manager/dashboard")} className="hover:text-green-700">
            Dashboard
          </button>
          <span className="font-semibold text-green-700">Queries</span>
          <button
            type="button"
            onClick={() => {
              AuthService.logout();
              navigate("/home", { replace: true });
            }}
            className="font-semibold text-red-600 hover:text-red-700"
          >
            Logout
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      <div className="bg-white rounded-xl border shadow-sm p-4">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-lg font-semibold">Queries</h2>
          <button className="text-sm px-3 py-1 border rounded" onClick={() => void refreshUsers()} disabled={loadingUsers}>
            {loadingUsers ? "Refreshing..." : "Refresh"}
          </button>
        </div>

        {users.length === 0 ? (
          <div className="text-sm text-gray-500">No users assigned to you yet.</div>
        ) : (
          <div className="space-y-2">
            {users.map((u) => (
              <button
                key={u.user_id}
                type="button"
                onClick={() => setSelectedUserId(u.user_id)}
                className={`w-full text-left px-3 py-2 rounded border ${
                  selectedUserId === u.user_id ? "border-green-500 bg-green-50" : "border-gray-200 hover:bg-gray-50"
                }`}
              >
                <div className="font-medium text-gray-900">{u.name || u.user_id}</div>
                <div className="text-xs text-gray-600">{u.phone || "-"}</div>
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="bg-white rounded-xl border shadow-sm p-4 lg:col-span-2">
        <div className="flex items-center justify-between mb-3">
          <div>
            <h2 className="text-lg font-semibold">Chat</h2>
            <div className="text-xs text-gray-500">
              {selected ? `User: ${selected.name} (${selected.user_id})` : "Select a user"}
            </div>
          </div>
        </div>

        <div className="h-[60vh] overflow-auto bg-gray-50 border rounded p-3">
          {loadingMessages ? (
            <div className="text-sm text-gray-500">Loading messages...</div>
          ) : messages.length === 0 ? (
            <div className="text-sm text-gray-500">No messages yet.</div>
          ) : (
            <div className="space-y-2">
              {messages.map((m, idx) => (
                <div key={m._id || `${m.created_at}-${idx}`} className={`flex ${m.sender_role === "BANK_MANAGER" ? "justify-end" : "justify-start"}`}>
                  <div
                    className={`max-w-[85%] rounded-2xl px-3 py-2 text-sm shadow ${
                      m.sender_role === "BANK_MANAGER" ? "bg-green-600 text-white" : "bg-white border text-gray-900"
                    }`}
                  >
                    <div>{m.message}</div>
                    <div className="text-[10px] opacity-75 mt-1">
                      {m.created_at ? new Date(m.created_at).toLocaleString("en-IN") : ""}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="mt-3 flex gap-2">
          <input
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Type reply..."
            className="flex-1 border rounded-lg px-3 py-2"
            disabled={!selectedUserId || sending}
          />
          <button
            type="button"
            disabled={!selectedUserId || sending}
            onClick={async () => {
              const msg = text.trim();
              if (!selectedUserId || !msg) return;
              setSending(true);
              try {
                await QueryService.replyToUser(selectedUserId, msg);
                setText("");
                await refreshMessages(selectedUserId);
              } catch (e: any) {
                toast.push({ type: "error", message: e?.response?.data?.detail || "Failed to send" });
              } finally {
                setSending(false);
              }
            }}
            className="px-4 py-2 bg-green-600 text-white rounded-lg disabled:opacity-50"
          >
            Send
          </button>
        </div>
      </div>
    </div>
    </div>
  );
};

export default QueriesPage;
