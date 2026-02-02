import React, { useState } from 'react';
import api from '../utils/api';

const Settings = () => {
  const [oldPassword, setOldPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    // Validation
    if (newPassword !== confirmPassword) {
      setError('Nova lozinka i potvrda lozinke se ne poklapaju');
      return;
    }

    if (newPassword.length < 6) {
      setError('Nova lozinka mora imati najmanje 6 karaktera');
      return;
    }

    if (oldPassword === newPassword) {
      setError('Nova lozinka mora biti različita od stare');
      return;
    }

    setLoading(true);

    try {
      await api.post('/auth/change-password', null, {
        params: {
          old_password: oldPassword,
          new_password: newPassword
        }
      });
      
      setSuccess('Lozinka uspešno promenjena!');
      setOldPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (err) {
      setError(err.response?.data?.detail || 'Greška pri promeni lozinke');
    }
    
    setLoading(false);
  };

  return (
    <div data-testid="settings-page">
      <h2 className="text-3xl font-bold text-gray-900 mb-6">Podešavanja</h2>

      <div className="bg-white shadow rounded-lg p-6 max-w-2xl">
        <h3 className="text-xl font-semibold mb-4">Promena lozinke</h3>
        
        {error && (
          <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-4" data-testid="error-message">
            {error}
          </div>
        )}
        
        {success && (
          <div className="bg-green-100 border border-green-400 text-green-700 px-4 py-3 rounded mb-4" data-testid="success-message">
            {success}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Stara lozinka *
              </label>
              <input
                type="password"
                required
                className="w-full border border-gray-300 rounded px-3 py-2"
                value={oldPassword}
                onChange={(e) => setOldPassword(e.target.value)}
                data-testid="old-password-input"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Nova lozinka *
              </label>
              <input
                type="password"
                required
                minLength={6}
                className="w-full border border-gray-300 rounded px-3 py-2"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                data-testid="new-password-input"
              />
              <p className="text-xs text-gray-500 mt-1">Minimum 6 karaktera</p>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Potvrdi novu lozinku *
              </label>
              <input
                type="password"
                required
                className="w-full border border-gray-300 rounded px-3 py-2"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                data-testid="confirm-password-input"
              />
            </div>
          </div>

          <div className="mt-6">
            <button
              type="submit"
              disabled={loading}
              className="px-6 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 disabled:bg-gray-400"
              data-testid="change-password-button"
            >
              {loading ? 'Čuvanje...' : 'Promeni lozinku'}
            </button>
          </div>
        </form>

        <div className="mt-8 p-4 bg-blue-50 border border-blue-200 rounded">
          <h4 className="font-semibold text-blue-900 mb-2">📝 Napomena</h4>
          <p className="text-sm text-blue-800">
            Ako ste zaboravili lozinku, obratite se administratoru firme ili Super Admin-u koji će vam postaviti novu lozinku.
          </p>
        </div>
      </div>
    </div>
  );
};

export default Settings;
