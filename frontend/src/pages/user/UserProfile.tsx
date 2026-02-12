import { useEffect, useState } from "react";
import { UserService } from "../../services/user.service";
import type { User } from "../../types/user";
import { useToast } from "../../context/ToastContext";

const relations = ["Father", "Mother", "Spouse", "Brother", "Sister", "Other"];

const UserProfile = () => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [success, setSuccess] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const toast = useToast();

  const [form, setForm] = useState<any>({});

  useEffect(() => {
    const load = async () => {
      try {
        setLoading(true);
        const u = await UserService.getMyFullDetails();
        setUser(u);
        // populate form with existing kyc data
        setForm({
          pan: u.pan || "",
          dob: u.dob ? u.dob.split("T")[0] : "",
          gender: u.gender || "",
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
      } catch (e) {
        setError("Failed to load profile");
      } finally {
        setLoading(false);
      }
    };

    load();
  }, []);

  const handleChange = (path: string, value: any) => {
    setForm((prev: any) => {
      const next = { ...prev };
      const parts = path.split(".");
      let cur: any = next;
      for (let i = 0; i < parts.length - 1; i++) {
        const p = parts[i];
        cur[p] = cur[p] || {};
        cur = cur[p];
      }
      cur[parts[parts.length - 1]] = value;
      return next;
    });
  };

  const handleSave = async () => {
    setError(null);
    setSuccess(null);
    try {
      // basic validation
      if (!form.pan || String(form.pan).trim().length === 0) {
        toast.push({ type: 'error', message: 'PAN is required' });
        return;
      }

      if (!form.address || !form.address.pincode) {
        toast.push({ type: 'error', message: 'Address pincode is required' });
        return;
      }

      setSaving(true);
      await UserService.updateProfile(form);
      toast.push({ type: 'success', message: 'Profile saved successfully' });
    } catch (e: any) {
      const msg = e?.response?.data?.detail || "Failed to save profile";
      toast.push({ type: 'error', message: msg });
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <div className="p-6 text-gray-600">Loading profile…</div>;
  }

  if (!user) {
    return <div className="p-6 text-red-600">Unable to load profile.</div>;
  }

  return (
    <div className="max-w-3xl mx-auto p-6 space-y-6">
      <div className="bg-white shadow rounded p-6">
        <h2 className="text-xl font-semibold mb-4">Profile</h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm text-gray-600">Name</label>
            <div className="mt-1 font-medium">{user.name}</div>
          </div>

          <div>
            <label className="block text-sm text-gray-600">Aadhaar</label>
            <div className="mt-1 font-medium">{user.aadhaar || "-"}</div>
          </div>

          <div>
            <label className="block text-sm font-medium mt-2">PAN (required)</label>
            <input
              value={form.pan}
              onChange={(e) => handleChange("pan", e.target.value)}
              className="w-full border rounded px-3 py-2 mt-1"
            />
          </div>

          <div>
            <label className="block text-sm font-medium mt-2">DOB</label>
            <input
              type="date"
              value={form.dob}
              onChange={(e) => handleChange("dob", e.target.value)}
              className="w-full border rounded px-3 py-2 mt-1"
            />
          </div>

          <div>
            <label className="block text-sm font-medium mt-2">Gender</label>
            <select
              value={form.gender}
              onChange={(e) => handleChange("gender", e.target.value)}
              className="w-full border rounded px-3 py-2 mt-1"
            >
              <option value="">Select</option>
              <option value="MALE">Male</option>
              <option value="FEMALE">Female</option>
              <option value="OTHER">Other</option>
            </select>
          </div>

          <div className="md:col-span-2">
            <label className="block text-sm font-medium mt-2">Occupation</label>
            <input
              value={form.occupation}
              onChange={(e) => handleChange("occupation", e.target.value)}
              className="w-full border rounded px-3 py-2 mt-1"
            />
          </div>

          <div className="md:col-span-2">
            <label className="block text-sm font-medium mt-2">Address</label>
            <input
              placeholder="Line 1"
              value={form.address?.line1}
              onChange={(e) => handleChange("address.line1", e.target.value)}
              className="w-full border rounded px-3 py-2 mt-1 mb-2"
            />

            <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
              <input
                placeholder="City"
                value={form.address?.city}
                onChange={(e) => handleChange("address.city", e.target.value)}
                className="border rounded px-3 py-2"
              />
              <input
                placeholder="State"
                value={form.address?.state}
                onChange={(e) => handleChange("address.state", e.target.value)}
                className="border rounded px-3 py-2"
              />
              <input
                placeholder="Pincode"
                value={form.address?.pincode}
                onChange={(e) => handleChange("address.pincode", e.target.value)}
                className="border rounded px-3 py-2"
              />
            </div>
          </div>

          <div className="md:col-span-2 mt-4">
            <h3 className="font-semibold">Nominee</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-2 mt-2">
              <input
                placeholder="Nominee name"
                value={form.nominee?.name}
                onChange={(e) => handleChange("nominee.name", e.target.value)}
                className="border rounded px-3 py-2"
              />

              <select
                value={form.nominee?.relation}
                onChange={(e) => handleChange("nominee.relation", e.target.value)}
                className="border rounded px-3 py-2"
              >
                <option value="">Relation</option>
                {relations.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="md:col-span-2 mt-4">
            <h3 className="font-semibold">Guarantor</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-2 mt-2">
              <input
                placeholder="Guarantor name"
                value={form.guarantor?.name}
                onChange={(e) => handleChange("guarantor.name", e.target.value)}
                className="border rounded px-3 py-2"
              />

              <select
                value={form.guarantor?.relation}
                onChange={(e) => handleChange("guarantor.relation", e.target.value)}
                className="border rounded px-3 py-2"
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
                value={form.guarantor?.contact_no}
                onChange={(e) => handleChange("guarantor.contact_no", e.target.value)}
                className="border rounded px-3 py-2"
              />
            </div>
          </div>
        </div>

        <div className="mt-6 flex items-center gap-3">
          <button
            onClick={handleSave}
            disabled={saving}
            className="px-4 py-2 bg-green-600 text-white rounded disabled:opacity-50"
          >
            {saving ? "Saving…" : "Save"}
          </button>

          
        </div>
      </div>
    </div>
  );
};

export default UserProfile;
