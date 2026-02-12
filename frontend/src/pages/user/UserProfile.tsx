import { useEffect, useMemo, useState } from "react";
import { Pencil, Save, X } from "lucide-react";
import { UserService } from "../../services/user.service";
import type { User } from "../../types/user";
import { useToast } from "../../context/ToastContext";

const relations = ["Father", "Mother", "Spouse", "Brother", "Sister", "Other"];

type ProfileForm = {
  aadhaar: string;
  pan: string;
  dob: string;
  gender: "" | "MALE" | "FEMALE" | "OTHER";
  occupation: string;
  address: {
    line1: string;
    city: string;
    state: string;
    pincode: string;
  };
  nominee: {
    name: string;
    relation: string;
  };
  guarantor: {
    name: string;
    relation: string;
    contact_no: string;
  };
};

type EditState = {
  personal: boolean;
  address: boolean;
  nominee: boolean;
  guarantor: boolean;
};

const emptyForm: ProfileForm = {
  aadhaar: "",
  pan: "",
  dob: "",
  gender: "",
  occupation: "",
  address: {
    line1: "",
    city: "",
    state: "",
    pincode: "",
  },
  nominee: {
    name: "",
    relation: "",
  },
  guarantor: {
    name: "",
    relation: "",
    contact_no: "",
  },
};

const formatDate = (iso?: string) => {
  if (!iso) return "-";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "-";
  return d.toLocaleDateString("en-IN");
};

const valueOrDash = (value?: string) => {
  if (!value || !String(value).trim()) return "-";
  return value;
};

const UserProfile = () => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState<ProfileForm>(emptyForm);
  const [edit, setEdit] = useState<EditState>({
    personal: false,
    address: false,
    nominee: false,
    guarantor: false,
  });

  const toast = useToast();

  const applyUserToForm = (u: User) => {
    setForm({
      aadhaar: "",
      pan: u.pan || "",
      dob: u.dob ? u.dob.split("T")[0] : "",
      gender: (u.gender || "") as ProfileForm["gender"],
      occupation: u.occupation || "",
      address: {
        line1: u.address?.line1 || "",
        city: u.address?.city || "",
        state: u.address?.state || "",
        pincode: u.address?.pincode || "",
      },
      nominee: {
        name: u.nominee?.name || "",
        relation: u.nominee?.relation || "",
      },
      guarantor: {
        name: u.guarantor?.name || "",
        relation: u.guarantor?.relation || "",
        contact_no: u.guarantor?.contact_no || "",
      },
    });
  };

  useEffect(() => {
    const load = async () => {
      try {
        setLoading(true);
        const u = await UserService.getMyFullDetails();
        setUser(u);
        applyUserToForm(u);
      } catch {
        setUser(null);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const isAnyEditing = useMemo(
    () => Object.values(edit).some(Boolean),
    [edit]
  );

  const toggleEdit = (section: keyof EditState) => {
    setEdit((prev) => ({ ...prev, [section]: !prev[section] }));
  };

  const handleSave = async () => {
    const isFirstKycSubmission = user.kycStatus !== "COMPLETED";

    if (isFirstKycSubmission) {
      if (!/^\d{12}$/.test(form.aadhaar)) {
        toast.push({ type: "error", message: "Enter a valid 12-digit Aadhaar for KYC submission" });
        return;
      }
    }

    if (!form.pan.trim()) {
      toast.push({ type: "error", message: "PAN is required" });
      return;
    }
    if (!form.dob) {
      toast.push({ type: "error", message: "DOB is required" });
      return;
    }
    if (!form.gender) {
      toast.push({ type: "error", message: "Gender is required" });
      return;
    }
    if (!form.occupation.trim()) {
      toast.push({ type: "error", message: "Occupation is required" });
      return;
    }
    if (!form.address.pincode.trim()) {
      toast.push({ type: "error", message: "Address pincode is required" });
      return;
    }

    try {
      setSaving(true);
      if (isFirstKycSubmission) {
        await UserService.submitKYC(form);
        toast.push({ type: "success", message: "KYC submitted successfully. Waiting for Bank Manager approval." });
      } else {
        await UserService.updateProfile(form);
        toast.push({ type: "success", message: "Profile updated successfully" });
      }
      setEdit({
        personal: false,
        address: false,
        nominee: false,
        guarantor: false,
      });
      const updated = await UserService.getMyFullDetails();
      setUser(updated);
      applyUserToForm(updated);
    } catch (error: unknown) {
      const maybe = error as { response?: { data?: { detail?: string } } };
      toast.push({
        type: "error",
        message: maybe?.response?.data?.detail || "Failed to update profile",
      });
    } finally {
      setSaving(false);
    }
  };

  const handleCancel = () => {
    if (user) {
      applyUserToForm(user);
    }
    setEdit({
      personal: false,
      address: false,
      nominee: false,
      guarantor: false,
    });
  };

  if (loading) {
    return <div className="p-6 text-gray-600">Loading profile...</div>;
  }

  if (!user) {
    return <div className="p-6 text-red-600">Unable to load profile.</div>;
  }

  return (
    <div className="max-w-6xl mx-auto p-4 sm:p-6 space-y-6">
      {user.kycStatus !== "COMPLETED" && (
        <div className="rounded border border-blue-200 bg-blue-50 p-3 text-sm text-blue-800">
          DigiPIN is set. Please complete KYC now. After submission, Bank Manager will approve or reject your account.
        </div>
      )}
      {user.kycStatus === "COMPLETED" && user.accountStatus === "PENDING" && (
        <div className="rounded border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">
          KYC completed. Your account is waiting for Bank Manager approval.
        </div>
      )}
      {user.accountStatus === "REJECTED" && (
        <div className="rounded border border-red-200 bg-red-50 p-3 text-sm text-red-800">
          KYC/Profile rejected by Bank Manager. Update editable fields and save again.
        </div>
      )}

      <section className="bg-white rounded-xl shadow-sm border border-gray-200 p-5 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="h-14 w-14 rounded-full bg-green-100 text-green-700 flex items-center justify-center font-bold text-lg">
              {(user.name || "U").slice(0, 1).toUpperCase()}
            </div>
            <div>
              <h1 className="text-2xl font-semibold text-gray-900">My Profile</h1>
              <p className="text-sm text-gray-500">
                View account details and edit only allowed fields
              </p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-6">
          <div className="rounded-lg border border-gray-200 p-4">
            <p className="text-xs text-gray-500 uppercase tracking-wide">Name</p>
            <p className="mt-1 font-semibold text-gray-900">{valueOrDash(user.name)}</p>
          </div>
          <div className="rounded-lg border border-gray-200 p-4">
            <p className="text-xs text-gray-500 uppercase tracking-wide">Phone</p>
            <p className="mt-1 font-semibold text-gray-900">{valueOrDash(user.phone)}</p>
          </div>
          <div className="rounded-lg border border-gray-200 p-4">
            <p className="text-xs text-gray-500 uppercase tracking-wide">Aadhaar</p>
            <p className="mt-1 font-semibold text-gray-900">{valueOrDash(user.aadhaar)}</p>
          </div>
          <div className="rounded-lg border border-gray-200 p-4">
            <p className="text-xs text-gray-500 uppercase tracking-wide">KYC Status</p>
            <p className="mt-1 font-semibold text-gray-900">{valueOrDash(user.kycStatus)}</p>
          </div>
          <div className="rounded-lg border border-gray-200 p-4">
            <p className="text-xs text-gray-500 uppercase tracking-wide">Account Status</p>
            <p className="mt-1 font-semibold text-gray-900">{valueOrDash(user.accountStatus)}</p>
          </div>
          <div className="rounded-lg border border-gray-200 p-4">
            <p className="text-xs text-gray-500 uppercase tracking-wide">Created On</p>
            <p className="mt-1 font-semibold text-gray-900">{formatDate(user.createdAt)}</p>
          </div>
        </div>
      </section>

      <section className="bg-white rounded-xl shadow-sm border border-gray-200 p-5 sm:p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-gray-900">Personal Details</h2>
          <button
            onClick={() => toggleEdit("personal")}
            className="inline-flex items-center gap-2 text-sm text-green-700 hover:text-green-800"
            type="button"
          >
            <Pencil size={16} />
            {edit.personal ? "Done" : "Edit"}
          </button>
        </div>

        {edit.personal ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {user.kycStatus !== "COMPLETED" && (
              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-gray-700 mb-1">Aadhaar (12 digits for KYC submit)</label>
                <input
                  value={form.aadhaar}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, aadhaar: e.target.value.replace(/[^\d]/g, "").slice(0, 12) }))
                  }
                  className="w-full border rounded-lg px-3 py-2"
                  placeholder="Enter your Aadhaar number"
                />
              </div>
            )}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">PAN</label>
              <input
                value={form.pan}
                onChange={(e) => setForm((prev) => ({ ...prev, pan: e.target.value }))}
                className="w-full border rounded-lg px-3 py-2"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">DOB</label>
              <input
                type="date"
                value={form.dob}
                onChange={(e) => setForm((prev) => ({ ...prev, dob: e.target.value }))}
                className="w-full border rounded-lg px-3 py-2"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Gender</label>
              <select
                value={form.gender}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, gender: e.target.value as ProfileForm["gender"] }))
                }
                className="w-full border rounded-lg px-3 py-2"
              >
                <option value="">Select</option>
                <option value="MALE">Male</option>
                <option value="FEMALE">Female</option>
                <option value="OTHER">Other</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Occupation</label>
              <input
                value={form.occupation}
                onChange={(e) => setForm((prev) => ({ ...prev, occupation: e.target.value }))}
                className="w-full border rounded-lg px-3 py-2"
              />
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="rounded-lg bg-gray-50 border border-gray-200 p-3">
              <p className="text-xs text-gray-500">PAN</p>
              <p className="font-medium text-gray-900 mt-1">{valueOrDash(form.pan)}</p>
            </div>
            <div className="rounded-lg bg-gray-50 border border-gray-200 p-3">
              <p className="text-xs text-gray-500">DOB</p>
              <p className="font-medium text-gray-900 mt-1">
                {form.dob ? formatDate(form.dob) : "-"}
              </p>
            </div>
            <div className="rounded-lg bg-gray-50 border border-gray-200 p-3">
              <p className="text-xs text-gray-500">Gender</p>
              <p className="font-medium text-gray-900 mt-1">{valueOrDash(form.gender)}</p>
            </div>
            <div className="rounded-lg bg-gray-50 border border-gray-200 p-3">
              <p className="text-xs text-gray-500">Occupation</p>
              <p className="font-medium text-gray-900 mt-1">{valueOrDash(form.occupation)}</p>
            </div>
          </div>
        )}
      </section>

      <section className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-5 sm:p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-gray-900">Address</h3>
            <button
              onClick={() => toggleEdit("address")}
              className="inline-flex items-center gap-2 text-sm text-green-700 hover:text-green-800"
              type="button"
            >
              <Pencil size={16} />
              {edit.address ? "Done" : "Edit"}
            </button>
          </div>

          {edit.address ? (
            <div className="space-y-3">
              <input
                placeholder="Address line"
                value={form.address.line1}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    address: { ...prev.address, line1: e.target.value },
                  }))
                }
                className="w-full border rounded-lg px-3 py-2"
              />
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <input
                  placeholder="City"
                  value={form.address.city}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      address: { ...prev.address, city: e.target.value },
                    }))
                  }
                  className="w-full border rounded-lg px-3 py-2"
                />
                <input
                  placeholder="State"
                  value={form.address.state}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      address: { ...prev.address, state: e.target.value },
                    }))
                  }
                  className="w-full border rounded-lg px-3 py-2"
                />
                <input
                  placeholder="Pincode"
                  value={form.address.pincode}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      address: { ...prev.address, pincode: e.target.value },
                    }))
                  }
                  className="w-full border rounded-lg px-3 py-2"
                />
              </div>
            </div>
          ) : (
            <div className="space-y-2">
              <p className="font-medium text-gray-900">{valueOrDash(form.address.line1)}</p>
              <p className="text-gray-700">
                {[form.address.city, form.address.state, form.address.pincode]
                  .filter((x) => x && x.trim())
                  .join(", ") || "-"}
              </p>
            </div>
          )}
        </div>

        <div className="space-y-6">
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-5 sm:p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-gray-900">Nominee</h3>
              <button
                onClick={() => toggleEdit("nominee")}
                className="inline-flex items-center gap-2 text-sm text-green-700 hover:text-green-800"
                type="button"
              >
                <Pencil size={16} />
                {edit.nominee ? "Done" : "Edit"}
              </button>
            </div>

            {edit.nominee ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  placeholder="Nominee name"
                  value={form.nominee.name}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      nominee: { ...prev.nominee, name: e.target.value },
                    }))
                  }
                  className="w-full border rounded-lg px-3 py-2"
                />
                <select
                  value={form.nominee.relation}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      nominee: { ...prev.nominee, relation: e.target.value },
                    }))
                  }
                  className="w-full border rounded-lg px-3 py-2"
                >
                  <option value="">Relation</option>
                  {relations.map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
              </div>
            ) : (
              <div className="space-y-2">
                <p className="text-gray-900 font-medium">{valueOrDash(form.nominee.name)}</p>
                <p className="text-gray-700">{valueOrDash(form.nominee.relation)}</p>
              </div>
            )}
          </div>

          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-5 sm:p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-gray-900">Guarantor</h3>
              <button
                onClick={() => toggleEdit("guarantor")}
                className="inline-flex items-center gap-2 text-sm text-green-700 hover:text-green-800"
                type="button"
              >
                <Pencil size={16} />
                {edit.guarantor ? "Done" : "Edit"}
              </button>
            </div>

            {edit.guarantor ? (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <input
                  placeholder="Guarantor name"
                  value={form.guarantor.name}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      guarantor: { ...prev.guarantor, name: e.target.value },
                    }))
                  }
                  className="w-full border rounded-lg px-3 py-2"
                />
                <select
                  value={form.guarantor.relation}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      guarantor: { ...prev.guarantor, relation: e.target.value },
                    }))
                  }
                  className="w-full border rounded-lg px-3 py-2"
                >
                  <option value="">Relation</option>
                  {relations.map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
                <input
                  placeholder="Contact number"
                  value={form.guarantor.contact_no}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      guarantor: { ...prev.guarantor, contact_no: e.target.value },
                    }))
                  }
                  className="w-full border rounded-lg px-3 py-2"
                />
              </div>
            ) : (
              <div className="space-y-2">
                <p className="text-gray-900 font-medium">{valueOrDash(form.guarantor.name)}</p>
                <p className="text-gray-700">
                  {valueOrDash(form.guarantor.relation)} | {valueOrDash(form.guarantor.contact_no)}
                </p>
              </div>
            )}
          </div>
        </div>
      </section>

      <div className="flex flex-wrap items-center gap-3 justify-end">
        {isAnyEditing && (
          <button
            onClick={handleCancel}
            type="button"
            className="inline-flex items-center gap-2 px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50"
          >
            <X size={16} />
            Cancel
          </button>
        )}
        <button
          onClick={handleSave}
          disabled={saving || !isAnyEditing}
          type="button"
          className="inline-flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg disabled:opacity-50"
        >
          <Save size={16} />
          {saving ? "Saving..." : user.kycStatus !== "COMPLETED" ? "Submit KYC" : "Save Changes"}
        </button>
      </div>
    </div>
  );
};

export default UserProfile;
