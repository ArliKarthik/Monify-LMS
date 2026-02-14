import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { BankManagerService } from "../../services/bankManager.service";
import { AuthService } from "../../services/auth.service";
import monifyLogo from "../../assets/monify-logo.png";
import { useToast } from "../../context/ToastContext";
import Footer from "../../components/common/Footer";

type ApprovalStatus = "PENDING" | "APPROVED" | "REJECTED" | "DELETED";
type KYCStatus = "PENDING" | "COMPLETED";

type BankUserRow = {
  user_id: string;
  name: string;
  phone?: string;
  kyc_status?: KYCStatus;
  approval_status?: ApprovalStatus;
  is_minor?: boolean;
  aadhaar?: string;
  deletion_requested?: boolean;
  created_at?: string;
};

type UserDetails = {
  user_id: string;
  name: string;
  phone?: string;
  kyc_status?: KYCStatus;
  approval_status?: ApprovalStatus;
  is_minor?: boolean;
  aadhaar?: string;
  pan?: string;
  dob?: string;
  gender?: string;
  occupation?: string;
  address?: {
    line1?: string;
    city?: string;
    state?: string;
    pincode?: string;
  };
  created_at?: string;
  updated_at?: string;
};

type KYCDetails = {
  user_id: string;
  name: string;
  phone?: string;
  approval_status?: ApprovalStatus;
  approved_by_manager_id?: string | null;
  created_at?: string;
  kyc?: {
    aadhaar?: string;
    pan?: string;
    dob?: string;
    gender?: string;
    occupation?: string;
    address?: {
      line1?: string;
      city?: string;
      state?: string;
      pincode?: string;
    };
  };
};

type FilterState = {
  approval_status: "ALL" | ApprovalStatus;
  kyc_status: "ALL" | KYCStatus;
  deletion_requested: "ALL" | "YES" | "NO";
};
type DeleteActionMode = "DIRECT_DELETE" | "ESCALATION_APPROVE";

const initialFilters: FilterState = {
  approval_status: "ALL",
  kyc_status: "ALL",
  deletion_requested: "ALL",
};

const formatDate = (value?: string) => {
  if (!value) return "-";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "-";
  return d.toLocaleString();
};

const formatAddress = (address?: {
  line1?: string;
  city?: string;
  state?: string;
  pincode?: string;
}) => {
  if (!address) return "-";
  return [address.line1, address.city, address.state, address.pincode]
    .filter(Boolean)
    .join(", ");
};

const approvalBadgeClass = (status?: ApprovalStatus) => {
  switch (status) {
    case "APPROVED":
      return "bg-green-100 text-green-700";
    case "REJECTED":
      return "bg-red-100 text-red-700";
    case "DELETED":
      return "bg-slate-200 text-slate-700";
    default:
      return "bg-amber-100 text-amber-700";
  }
};

const kycBadgeClass = (status?: KYCStatus) => {
  return status === "COMPLETED"
    ? "bg-green-100 text-green-700"
    : "bg-amber-100 text-amber-700";
};

const BankManagerDashboard = () => {
  const navigate = useNavigate();
  const toast = useToast();
  const [rows, setRows] = useState<BankUserRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [filters, setFilters] = useState<FilterState>(initialFilters);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);
  const [details, setDetails] = useState<UserDetails | null>(null);
  const [kycDetails, setKycDetails] = useState<KYCDetails | null>(null);
  const [modalLoading, setModalLoading] = useState(false);

  const [decisionOpen, setDecisionOpen] = useState(false);
  const [decisionApproved, setDecisionApproved] = useState(true);
  const [decisionReason, setDecisionReason] = useState("");

  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleteReason, setDeleteReason] = useState("");
  const [deleteActionMode, setDeleteActionMode] = useState<DeleteActionMode>("DIRECT_DELETE");

  const selectedRow = useMemo(
    () => rows.find((r) => r.user_id === selectedUserId) ?? null,
    [rows, selectedUserId]
  );

  const stats = useMemo(() => {
    return {
      total: rows.length,
      pending: rows.filter((r) => r.approval_status === "PENDING").length,
      approved: rows.filter((r) => r.approval_status === "APPROVED").length,
      escalatedRequests: rows.filter((r) => r.deletion_requested).length,
    };
  }, [rows]);

  const fetchUsers = useCallback(async (showInitial = false) => {
    try {
      if (showInitial) {
        setLoading(true);
      } else {
        setRefreshing(true);
      }
      setError(null);

      const payload: {
        approval_status?: string;
        kyc_status?: string;
        deletion_requested?: boolean;
      } = {};

      if (filters.approval_status !== "ALL") {
        payload.approval_status = filters.approval_status;
      }
      if (filters.kyc_status !== "ALL") {
        payload.kyc_status = filters.kyc_status;
      }
      if (filters.deletion_requested !== "ALL") {
        payload.deletion_requested = filters.deletion_requested === "YES";
      }

      const data = await BankManagerService.listUsers(payload);
      setRows(Array.isArray(data) ? data : []);
      setPage(1);
    } catch (err: any) {
      const msg = err?.response?.data?.detail || "Failed to load users";
      setError(typeof msg === "string" ? msg : "Failed to load users");
      setRows([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [filters]);

  useEffect(() => {
    fetchUsers(true);
  }, [fetchUsers]);

  const filteredRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter((r) => {
      return (
        r.name?.toLowerCase().includes(q) ||
        r.phone?.toLowerCase().includes(q) ||
        r.user_id.toLowerCase().includes(q)
      );
    });
  }, [rows, search]);

  const total = filteredRows.length;
  const start = (page - 1) * pageSize;
  const displayed = filteredRows.slice(start, start + pageSize);

  const openDetails = async (userId: string) => {
    setSelectedUserId(userId);
    setDetails(null);
    setKycDetails(null);

    try {
      setModalLoading(true);
      const [detailsRes, kycRes] = await Promise.all([
        BankManagerService.getUserDetails(userId),
        BankManagerService.reviewKYC(userId).catch(() => null),
      ]);
      setDetails(detailsRes ?? null);
      setKycDetails(kycRes ?? null);
    } catch (err) {
      console.error("Failed to load user details", err);
      toast.push({ type: 'error', message: 'Failed to load user details' });
      setSelectedUserId(null);
    } finally {
      setModalLoading(false);
    }
  };

  const closeDetailsModal = () => {
    setSelectedUserId(null);
    setDetails(null);
    setKycDetails(null);
    setDecisionOpen(false);
    setDeleteOpen(false);
    setDecisionReason("");
    setDeleteReason("");
    setDeleteActionMode("DIRECT_DELETE");
  };

  const submitDecision = async () => {
    if (!selectedUserId) return;

    if (!decisionApproved && !decisionReason.trim()) {
      toast.push({ type: 'error', message: 'Rejection reason is required' });
      return;
    }

    try {
      setModalLoading(true);
      await BankManagerService.approveOrRejectUser(selectedUserId, {
        approved: decisionApproved,
        remarks: decisionReason.trim() || undefined,
      });

      setDecisionOpen(false);
      setDecisionReason("");
      await fetchUsers();
      await openDetails(selectedUserId);
    } catch (err: any) {
      const msg = err?.response?.data?.detail || "Failed to submit decision";
      toast.push({ type: 'error', message: typeof msg === "string" ? msg : "Failed to submit decision" });
    } finally {
      setModalLoading(false);
    }
  };

  const submitDelete = async () => {
    if (!selectedUserId) return;
    if (!deleteReason.trim()) {
      toast.push({ type: 'error', message: 'Deletion reason is required' });
      return;
    }

    try {
      setModalLoading(true);
      if (deleteActionMode === "ESCALATION_APPROVE") {
        await BankManagerService.handleDeleteEscalation(selectedUserId, {
          approved: true,
          reason: deleteReason.trim(),
        });
      } else {
        await BankManagerService.deleteUser(selectedUserId, deleteReason.trim());
      }

      setDeleteOpen(false);
      setDeleteReason("");
      setDeleteActionMode("DIRECT_DELETE");
      await fetchUsers();
      await openDetails(selectedUserId);
    } catch (err: any) {
      const msg = err?.response?.data?.detail || "Failed to delete user";
      toast.push({ type: 'error', message: typeof msg === "string" ? msg : "Failed to delete user" });
    } finally {
      setModalLoading(false);
    }
  };

  const submitEscalationDecline = async () => {
    if (!selectedUserId) return;
    try {
      setModalLoading(true);
      await BankManagerService.handleDeleteEscalation(selectedUserId, {
        approved: false,
      });
      await fetchUsers();
      await openDetails(selectedUserId);
    } catch (err: any) {
      const msg = err?.response?.data?.detail || "Failed to decline escalation request";
      toast.push({ type: 'error', message: typeof msg === "string" ? msg : "Failed to decline escalation request" });
    } finally {
      setModalLoading(false);
    }
  };

  const handleRefresh = async () => {
    await fetchUsers();
    if (selectedUserId) {
      await openDetails(selectedUserId);
    }
  };

  const handleLogout = () => {
    AuthService.logout();
    navigate("/home", { replace: true });
  };

  const currentApprovalStatus =
    details?.approval_status || selectedRow?.approval_status || "PENDING";
  const currentKycStatus = details?.kyc_status || selectedRow?.kyc_status || "PENDING";
  const canApproveReject =
    currentApprovalStatus === "PENDING" && currentKycStatus === "COMPLETED";
  const canDeleteUser = currentApprovalStatus !== "DELETED";
  const hasEscalatedRequest = !!selectedRow?.deletion_requested;

  return (
    <div className="min-h-screen bg-gray-100">
      <header className="border-b bg-white">
        <div className="mx-auto flex w-full max-w-[1280px] items-center justify-between px-4 py-4 sm:px-6 lg:px-8">
          <div className="flex items-center">
            <img src={monifyLogo} alt="Monify" className="h-8 w-auto" />
          </div>
          <nav className="flex items-center gap-6 text-sm text-gray-800">
            <button type="button" onClick={handleLogout} className="font-semibold text-red-600 hover:text-red-700">
              Logout
            </button>
          </nav>
        </div>
      </header>

      <main className="mx-auto w-full max-w-[1280px] px-4 py-6 sm:px-6 lg:px-8">
        <div className="mb-4 flex items-center justify-between">
          <h1 className="text-xl font-semibold text-gray-900">Users</h1>
          <button
            type="button"
            onClick={handleRefresh}
            className="rounded-md border border-gray-300 bg-white px-4 py-2 text-sm font-medium hover:bg-gray-50"
            disabled={refreshing || modalLoading}
          >
            {refreshing ? "Refreshing..." : "Refresh"}
          </button>
        </div>

        <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <div className="rounded-xl border border-gray-200 bg-white p-5">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm text-gray-500">Total Users</p>
                <p className="mt-2 text-3xl font-bold text-gray-900">{stats.total}</p>
              </div>
              <div className="rounded-xl bg-blue-100 p-3 text-blue-600">U</div>
            </div>
          </div>
          <div className="rounded-xl border border-gray-200 bg-white p-5">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm text-gray-500">Pending Users</p>
                <p className="mt-2 text-3xl font-bold text-gray-900">{stats.pending}</p>
              </div>
              <div className="rounded-xl bg-yellow-100 p-3 text-yellow-700">P</div>
            </div>
          </div>
          <div className="rounded-xl border border-gray-200 bg-white p-5">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm text-gray-500">Approved Users</p>
                <p className="mt-2 text-3xl font-bold text-gray-900">{stats.approved}</p>
              </div>
              <div className="rounded-xl bg-green-100 p-3 text-green-700">A</div>
            </div>
          </div>
          <div className="rounded-xl border border-gray-200 bg-white p-5">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm text-gray-500">Escalated Requests</p>
                <p className="mt-2 text-3xl font-bold text-gray-900">{stats.escalatedRequests}</p>
              </div>
              <div className="rounded-xl bg-red-100 p-3 text-red-700">D</div>
            </div>
          </div>
        </div>

        <div className="mb-3 rounded-lg border bg-white p-4">
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-5">
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by name, phone, user id"
              className="rounded-md border border-gray-300 px-3 py-2 text-sm lg:col-span-2"
            />

            <select
              value={filters.approval_status}
              onChange={(e) =>
                setFilters((prev) => ({
                  ...prev,
                  approval_status: e.target.value as FilterState["approval_status"],
                }))
              }
              className="rounded-md border border-gray-300 px-3 py-2 text-sm"
            >
              <option value="ALL">Approval: All</option>
              <option value="PENDING">Approval: Pending</option>
              <option value="APPROVED">Approval: Approved</option>
              <option value="REJECTED">Approval: Rejected</option>
              <option value="DELETED">Approval: Deleted</option>
            </select>

            <select
              value={filters.kyc_status}
              onChange={(e) =>
                setFilters((prev) => ({
                  ...prev,
                  kyc_status: e.target.value as FilterState["kyc_status"],
                }))
              }
              className="rounded-md border border-gray-300 px-3 py-2 text-sm"
            >
              <option value="ALL">KYC: All</option>
              <option value="PENDING">KYC: Pending</option>
              <option value="COMPLETED">KYC: Completed</option>
            </select>

            <select
              value={filters.deletion_requested}
              onChange={(e) =>
                setFilters((prev) => ({
                  ...prev,
                  deletion_requested: e.target.value as FilterState["deletion_requested"],
                }))
              }
              className="rounded-md border border-gray-300 px-3 py-2 text-sm"
            >
              <option value="ALL">Escalated Req: All</option>
              <option value="YES">Escalated Req: Yes</option>
              <option value="NO">Escalated Req: No</option>
            </select>
          </div>
        </div>

        <div className="overflow-hidden rounded border border-gray-200 bg-white">
          {loading ? (
            <div className="p-6 text-sm text-gray-500">Loading users...</div>
          ) : error ? (
            <div className="p-6 text-sm text-red-600">{error}</div>
          ) : filteredRows.length === 0 ? (
            <div className="p-6 text-sm text-gray-500">No users found.</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200 text-sm">
                <thead className="bg-green-100">
                  <tr>
                    <th className="px-4 py-3 text-left font-semibold text-gray-700">User</th>
                    <th className="px-4 py-3 text-left font-semibold text-gray-700">KYC</th>
                    <th className="px-4 py-3 text-left font-semibold text-gray-700">Approval</th>
                    <th className="px-4 py-3 text-left font-semibold text-gray-700">Escalated Req</th>
                    <th className="px-4 py-3 text-left font-semibold text-gray-700">Created</th>
                    <th className="px-4 py-3 text-right font-semibold text-gray-700">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 bg-white">
                  {displayed.map((row) => (
                    <tr key={row.user_id}>
                      <td className="px-4 py-3">
                        <p className="font-medium text-gray-900">{row.name || "-"}</p>
                        <p className="text-xs text-gray-500">{row.user_id}</p>
                        <p className="text-xs text-gray-500">{row.phone || "-"}</p>
                      </td>
                      <td className="px-4 py-3">
                        <span className={`inline-flex rounded-full px-2 py-1 text-xs font-medium ${kycBadgeClass(row.kyc_status)}`}>
                          {row.kyc_status || "PENDING"}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <span className={`inline-flex rounded-full px-2 py-1 text-xs font-medium ${approvalBadgeClass(row.approval_status)}`}>
                          {row.approval_status || "PENDING"}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <span className={row.deletion_requested ? "text-rose-600 font-medium" : "text-gray-600"}>
                          {row.deletion_requested ? "YES" : "NO"}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-gray-700">{formatDate(row.created_at)}</td>
                      <td className="px-4 py-3 text-right">
                        <button
                          type="button"
                          onClick={() => openDetails(row.user_id)}
                          className="font-semibold text-green-700 hover:text-green-800"
                        >
                          Review
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Pagination */}
        <div className="flex items-center justify-end mt-4">
          <div className="flex items-center gap-2">
            <label className="text-sm">Page size:</label>
            <select
              value={pageSize}
              onChange={(e) => { setPageSize(Number(e.target.value)); setPage(1); }}
              className="border rounded px-2 py-1 text-sm"
            >
              <option value={5}>5</option>
              <option value={10}>10</option>
              <option value={20}>20</option>
            </select>

            <div className="text-sm">
              {total === 0 ? 0 : start + 1} - {Math.min(start + pageSize, total)} of {total}
            </div>

            <button
              disabled={page === 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="px-2 py-1 border rounded text-sm"
            >
              Prev
            </button>
            <button
              disabled={start + pageSize >= total}
              onClick={() => setPage((p) => p + 1)}
              className="px-2 py-1 border rounded text-sm"
            >
              Next
            </button>
          </div>
        </div>
      </main>

      <Footer />

      {selectedUserId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-lg bg-white shadow-xl">
            <div className="sticky top-0 z-10 flex items-center justify-between border-b bg-white px-5 py-4">
              <h2 className="text-lg font-semibold text-gray-900">User Review</h2>
              <button
                type="button"
                onClick={closeDetailsModal}
                className="rounded-md px-2 py-1 text-gray-500 hover:bg-gray-100"
              >
                x
              </button>
            </div>

            {modalLoading && !details ? (
              <div className="p-6 text-sm text-gray-500">Loading details...</div>
            ) : (
              <div className="space-y-5 p-5">
                <div className="rounded-md border bg-gray-50 p-4">
                  <p className="text-sm font-semibold text-gray-800">Basic Details</p>
                  <div className="mt-3 grid grid-cols-1 gap-2 text-sm sm:grid-cols-2">
                    <p><span className="text-gray-500">User ID:</span> {details?.user_id || selectedUserId}</p>
                    <p><span className="text-gray-500">Name:</span> {details?.name || selectedRow?.name || "-"}</p>
                    <p><span className="text-gray-500">Phone:</span> {details?.phone || selectedRow?.phone || "-"}</p>
                    <p>
                      <span className="text-gray-500">Approval:</span>{" "}
                      <span className={`inline-flex rounded-full px-2 py-0.5 text-xs font-medium ${approvalBadgeClass(details?.approval_status || selectedRow?.approval_status)}`}>
                        {(details?.approval_status || selectedRow?.approval_status || "PENDING")}
                      </span>
                    </p>
                    <p>
                      <span className="text-gray-500">KYC:</span>{" "}
                      <span className={`inline-flex rounded-full px-2 py-0.5 text-xs font-medium ${kycBadgeClass(details?.kyc_status || selectedRow?.kyc_status)}`}>
                        {(details?.kyc_status || selectedRow?.kyc_status || "PENDING")}
                      </span>
                    </p>
                    <p><span className="text-gray-500">Escalated Request:</span> {hasEscalatedRequest ? "Yes" : "No"}</p>
                    <p><span className="text-gray-500">Minor:</span> {details?.is_minor ? "Yes" : "No"}</p>
                    <p><span className="text-gray-500">Created:</span> {formatDate(details?.created_at || selectedRow?.created_at)}</p>
                    <p><span className="text-gray-500">Updated:</span> {formatDate(details?.updated_at)}</p>
                  </div>
                </div>

                <div className="rounded-md border bg-gray-50 p-4">
                  <p className="text-sm font-semibold text-gray-800">KYC Details</p>
                  {kycDetails ? (
                    <div className="mt-3 grid grid-cols-1 gap-2 text-sm sm:grid-cols-2">
                      <p><span className="text-gray-500">Aadhaar:</span> {kycDetails.kyc?.aadhaar || details?.aadhaar || "-"}</p>
                      <p><span className="text-gray-500">PAN:</span> {kycDetails.kyc?.pan || details?.pan || "-"}</p>
                      <p><span className="text-gray-500">DOB:</span> {formatDate(kycDetails.kyc?.dob || details?.dob)}</p>
                      <p><span className="text-gray-500">Gender:</span> {kycDetails.kyc?.gender || details?.gender || "-"}</p>
                      <p><span className="text-gray-500">Occupation:</span> {kycDetails.kyc?.occupation || details?.occupation || "-"}</p>
                      <p><span className="text-gray-500">Address:</span> {formatAddress(kycDetails.kyc?.address || details?.address)}</p>
                    </div>
                  ) : (
                    <p className="mt-2 text-sm text-gray-500">KYC details unavailable or not completed.</p>
                  )}
                </div>

                <div className="rounded-md border bg-white p-4">
                  <p className="text-sm font-semibold text-gray-800">Actions</p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {canApproveReject && (
                      <>
                        <button
                          type="button"
                          onClick={() => {
                            setDecisionApproved(true);
                            setDecisionReason("");
                            setDecisionOpen(true);
                          }}
                          className="rounded-md bg-green-600 px-3 py-2 text-sm font-medium text-white hover:bg-green-700"
                          disabled={modalLoading}
                        >
                          Approve User
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setDecisionApproved(false);
                            setDecisionReason("");
                            setDecisionOpen(true);
                          }}
                          className="rounded-md bg-amber-600 px-3 py-2 text-sm font-medium text-white hover:bg-amber-700"
                          disabled={modalLoading}
                        >
                          Reject User
                        </button>
                      </>
                    )}

                    {canDeleteUser && hasEscalatedRequest && (
                      <>
                        <button
                          type="button"
                          onClick={() => {
                            setDeleteReason("");
                            setDeleteActionMode("ESCALATION_APPROVE");
                            setDeleteOpen(true);
                          }}
                          className="rounded-md bg-rose-600 px-3 py-2 text-sm font-medium text-white hover:bg-rose-700"
                          disabled={modalLoading}
                        >
                          Approve Escalated Delete
                        </button>
                        <button
                          type="button"
                          onClick={submitEscalationDecline}
                          className="rounded-md bg-slate-700 px-3 py-2 text-sm font-medium text-white hover:bg-slate-800"
                          disabled={modalLoading}
                        >
                          Decline Escalation
                        </button>
                      </>
                    )}

                    {canDeleteUser && !hasEscalatedRequest && (
                      <button
                        type="button"
                        onClick={() => {
                          setDeleteReason("");
                          setDeleteActionMode("DIRECT_DELETE");
                          setDeleteOpen(true);
                        }}
                        className="rounded-md bg-rose-600 px-3 py-2 text-sm font-medium text-white hover:bg-rose-700"
                        disabled={modalLoading}
                      >
                        Delete User
                      </button>
                    )}

                    {!canApproveReject && !canDeleteUser && (
                      <p className="text-sm text-gray-500">No actions available for this user.</p>
                    )}
                  </div>
                </div>

                {decisionOpen && (
                  <div className="rounded-md border border-blue-200 bg-blue-50 p-4">
                    <p className="text-sm font-semibold text-blue-900">
                      {decisionApproved ? "Approve user" : "Reject user"}
                    </p>
                    <textarea
                      value={decisionReason}
                      onChange={(e) => setDecisionReason(e.target.value)}
                      className="mt-3 w-full rounded-md border border-blue-300 bg-white px-3 py-2 text-sm"
                      rows={3}
                      placeholder={decisionApproved ? "Optional remarks" : "Rejection reason (required)"}
                    />
                    <div className="mt-3 flex gap-2">
                      <button
                        type="button"
                        onClick={submitDecision}
                        className="rounded-md bg-blue-600 px-3 py-2 text-sm font-medium text-white hover:bg-blue-700"
                        disabled={modalLoading}
                      >
                        Submit decision
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setDecisionOpen(false);
                          setDecisionReason("");
                        }}
                        className="rounded-md border border-blue-300 bg-white px-3 py-2 text-sm font-medium text-blue-700"
                        disabled={modalLoading}
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                )}

                {deleteOpen && (
                  <div className="rounded-md border border-rose-200 bg-rose-50 p-4">
                    <p className="text-sm font-semibold text-rose-900">
                      {deleteActionMode === "ESCALATION_APPROVE"
                        ? "Approve escalated deletion"
                        : "Delete user"}
                    </p>
                    <textarea
                      value={deleteReason}
                      onChange={(e) => setDeleteReason(e.target.value)}
                      className="mt-3 w-full rounded-md border border-rose-300 bg-white px-3 py-2 text-sm"
                      rows={3}
                      placeholder="Deletion reason (required)"
                    />
                    <div className="mt-3 flex gap-2">
                      <button
                        type="button"
                        onClick={submitDelete}
                        className="rounded-md bg-rose-600 px-3 py-2 text-sm font-medium text-white hover:bg-rose-700"
                        disabled={modalLoading}
                      >
                        {deleteActionMode === "ESCALATION_APPROVE"
                          ? "Confirm escalation delete"
                          : "Confirm delete"}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setDeleteOpen(false);
                          setDeleteReason("");
                        }}
                        className="rounded-md border border-rose-300 bg-white px-3 py-2 text-sm font-medium text-rose-700"
                        disabled={modalLoading}
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default BankManagerDashboard;
