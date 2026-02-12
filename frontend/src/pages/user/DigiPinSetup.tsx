import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { UserService } from '../../services/user.service';
import { useToast } from '../../context/ToastContext';

const DigiPinSetup = () => {
  const [aadhaar, setAadhaar] = useState('');
  const [pin, setPin] = useState('');
  const [confirm, setConfirm] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const toast = useToast();

  useEffect(() => {
    // if user already has digi pin, redirect away
    (async () => {
      try {
        const p = await UserService.getProfile();
        if (p.has_digi_pin) navigate('/user/dashboard');
      } catch (e) {
        // ignore
      }
    })();
  }, [navigate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!/^[0-9]{12}$/.test(aadhaar)) {
      toast.push({ type: 'error', message: 'Enter a valid 12-digit Aadhaar' });
      return;
    }
    if (!/^[0-9]{4,6}$/.test(pin)) {
      toast.push({ type: 'error', message: 'DigiPIN must be 4-6 digits' });
      return;
    }
    if (pin !== confirm) {
      toast.push({ type: 'error', message: 'Pins do not match' });
      return;
    }

    try {
      setLoading(true);
      await UserService.setDigiPin(aadhaar, pin);
      toast.push({ type: 'success', message: 'DigiPIN set successfully. Please complete KYC next.' });
      navigate('/user/profile', { replace: true });
    } catch (e: any) {
      toast.push({ type: 'error', message: e?.response?.data?.detail || 'Failed to set DigiPIN' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 p-6">
      <div className="w-full max-w-md bg-white p-6 rounded shadow">
        <h2 className="text-xl font-semibold mb-4">Set up DigiPIN</h2>
        <p className="text-sm text-gray-600 mb-4">Enter your Aadhaar and choose a 4-6 digit DigiPIN. Aadhaar will be verified against your account.</p>

        <form onSubmit={handleSubmit} className="space-y-3">
          <div>
            <label className="block text-sm text-gray-700">Aadhaar Number</label>
            <input
              value={aadhaar}
              onChange={(e) => setAadhaar(e.target.value)}
              inputMode="numeric"
              maxLength={12}
              className="w-full border rounded px-3 py-2 mt-1"
              placeholder="Enter 12-digit Aadhaar"
            />
          </div>

          <div>
            <label className="block text-sm text-gray-700">DigiPIN</label>
            <input
              value={pin}
              onChange={(e) => setPin(e.target.value)}
              type="password"
              maxLength={6}
              className="w-full border rounded px-3 py-2 mt-1"
              placeholder="4-6 digit PIN"
            />
          </div>

          <div>
            <label className="block text-sm text-gray-700">Confirm DigiPIN</label>
            <input
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              type="password"
              maxLength={6}
              className="w-full border rounded px-3 py-2 mt-1"
              placeholder="Re-enter PIN"
            />
          </div>

          <div className="flex justify-end gap-2 mt-4">
            <button type="button" onClick={() => navigate('/user/dashboard')} className="px-3 py-2 border rounded">Cancel</button>
            <button type="submit" disabled={loading} className="px-3 py-2 bg-blue-600 text-white rounded disabled:opacity-50">{loading ? 'Saving…' : 'Set DigiPIN'}</button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default DigiPinSetup;
