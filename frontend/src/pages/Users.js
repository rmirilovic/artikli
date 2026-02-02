import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../utils/api';

const Users = () => {
  const { user: currentUser, isSuperAdmin } = useAuth();
  const [users, setUsers] = useState([]);
  const [companies, setCompanies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingUser, setEditingUser] = useState(null);
  const [formData, setFormData] = useState({
    email: '',
    password: '',
    first_name: '',
    last_name: '',
    role: 'USER',
    company_id: ''
  });
  const [error, setError] = useState('');
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [selectedUser, setSelectedUser] = useState(null);
  const [newPassword, setNewPassword] = useState('');

  useEffect(() => {
    fetchUsers();
    if (isSuperAdmin()) {
      fetchCompanies();
    }
  }, []);

  const fetchUsers = async () => {
    try {
      const response = await api.get('/users');
      setUsers(response.data);
    } catch (err) {
      setError('Greška pri učitavanju korisnika');
    }
    setLoading(false);
  };

  const fetchCompanies = async () => {
    try {
      const response = await api.get('/companies');
      setCompanies(response.data);
    } catch (err) {
      console.error('Greška pri učitavanju firmi');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    // Set company_id for company admin
    const dataToSend = { ...formData };
    if (!isSuperAdmin()) {
      dataToSend.company_id = currentUser.company_id;
    }

    try {
      if (editingUser) {
        // When editing, don't send password if empty
        const updateData = { ...dataToSend };
        delete updateData.password;
        delete updateData.company_id;
        await api.put(`/users/${editingUser.id}`, updateData);
      } else {
        await api.post('/users', dataToSend);
      }
      setShowModal(false);
      resetForm();
      fetchUsers();
    } catch (err) {
      setError(err.response?.data?.detail || 'Greška pri čuvanju korisnika');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Da li ste sigurni da želite obrisati ovog korisnika?')) return;

    try {
      await api.delete(`/users/${id}`);
      fetchUsers();
    } catch (err) {
      alert(err.response?.data?.detail || 'Greška pri brisanju korisnika');
    }
  };

  const handleEdit = (user) => {
    setEditingUser(user);
    setFormData({
      email: user.email,
      password: '',
      first_name: user.first_name || '',
      last_name: user.last_name || '',
      role: user.role,
      company_id: user.company_id || ''
    });
    setShowModal(true);
  };

  const resetForm = () => {
    setFormData({
      email: '',
      password: '',
      first_name: '',
      last_name: '',
      role: 'USER',
      company_id: ''
    });
    setEditingUser(null);
    setError('');
  };

  const handleSetPassword = (user) => {
    setSelectedUser(user);
    setNewPassword('');
    setShowPasswordModal(true);
  };

  const handlePasswordSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (newPassword.length < 6) {
      setError('Lozinka mora imati najmanje 6 karaktera');
      return;
    }

    try {
      await api.put(`/users/${selectedUser.id}/set-password`, null, {
        params: {
          new_password: newPassword
        }
      });
      alert(`Lozinka uspešno postavljena za korisnika ${selectedUser.email}`);
      setShowPasswordModal(false);
      setSelectedUser(null);
      setNewPassword('');
    } catch (err) {
      setError(err.response?.data?.detail || 'Greška pri postavljanju lozinke');
    }
  };

  const getCompanyName = (companyId) => {
    const company = companies.find(c => c.id === companyId);
    return company ? company.name : 'N/A';
  };

  if (loading) {
    return <div>Učitavanje...</div>;
  }

  return (
    <div data-testid="users-page">
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-3xl font-bold text-gray-900">Korisnici</h2>
        <button
          onClick={() => setShowModal(true)}
          className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700"
          data-testid="add-user-button"
        >
          + Dodaj korisnika
        </button>
      </div>

      <div className="bg-white shadow rounded-lg overflow-hidden">
        <table className="min-w-full divide-y divide-gray-200" data-testid="users-table">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Email</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Ime</th>
              {isSuperAdmin() && (
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Firma</th>
              )}
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Uloga</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
              <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">Akcije</th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {users.map((user) => (
              <tr key={user.id}>
                <td className="px-6 py-4 whitespace-nowrap">{user.email}</td>
                <td className="px-6 py-4 whitespace-nowrap">
                  {user.first_name} {user.last_name}
                </td>
                {isSuperAdmin() && (
                  <td className="px-6 py-4 whitespace-nowrap">
                    {user.company_id ? getCompanyName(user.company_id) : 'Super Admin'}
                  </td>
                )}
                <td className="px-6 py-4 whitespace-nowrap">
                  <span className={`px-2 py-1 text-xs rounded ${
                    user.role === 'SUPER_ADMIN' ? 'bg-purple-100 text-purple-800' :
                    user.role === 'COMPANY_ADMIN' ? 'bg-blue-100 text-blue-800' :
                    'bg-gray-100 text-gray-800'
                  }`}>
                    {user.role === 'SUPER_ADMIN' ? 'Super Admin' : 
                     user.role === 'COMPANY_ADMIN' ? 'Administrator' : 'Korisnik'}
                  </span>
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <span className={`px-2 py-1 text-xs rounded ${user.is_active ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
                    {user.is_active ? 'Aktivan' : 'Neaktivan'}
                  </span>
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-right text-sm">
                  {user.id !== currentUser.id && (
                    <>
                      <button
                        onClick={() => handleSetPassword(user)}
                        className="text-purple-600 hover:text-purple-900 mr-4"
                        data-testid={`set-password-${user.id}`}
                      >
                        Postavi lozinku
                      </button>
                      <button
                        onClick={() => handleEdit(user)}
                        className="text-blue-600 hover:text-blue-900 mr-4"
                        data-testid={`edit-user-${user.id}`}
                      >
                        Izmeni
                      </button>
                      <button
                        onClick={() => handleDelete(user.id)}
                        className="text-red-600 hover:text-red-900"
                        data-testid={`delete-user-${user.id}`}
                      >
                        Obriši
                      </button>
                    </>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-8 max-w-md w-full" data-testid="user-modal">
            <h3 className="text-xl font-bold mb-4">
              {editingUser ? 'Izmeni korisnika' : 'Dodaj novog korisnika'}
            </h3>
            {error && (
              <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-4">
                {error}
              </div>
            )}
            <form onSubmit={handleSubmit}>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Email *
                  </label>
                  <input
                    type="email"
                    required
                    className="w-full border border-gray-300 rounded px-3 py-2"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    data-testid="user-email-input"
                    disabled={editingUser !== null}
                  />
                </div>
                {!editingUser && (
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Lozinka *
                    </label>
                    <input
                      type="password"
                      required={!editingUser}
                      className="w-full border border-gray-300 rounded px-3 py-2"
                      value={formData.password}
                      onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                      data-testid="user-password-input"
                    />
                  </div>
                )}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Ime</label>
                  <input
                    type="text"
                    className="w-full border border-gray-300 rounded px-3 py-2"
                    value={formData.first_name}
                    onChange={(e) => setFormData({ ...formData, first_name: e.target.value })}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Prezime</label>
                  <input
                    type="text"
                    className="w-full border border-gray-300 rounded px-3 py-2"
                    value={formData.last_name}
                    onChange={(e) => setFormData({ ...formData, last_name: e.target.value })}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Uloga *</label>
                  <select
                    required
                    className="w-full border border-gray-300 rounded px-3 py-2"
                    value={formData.role}
                    onChange={(e) => setFormData({ ...formData, role: e.target.value })}
                    data-testid="user-role-select"
                  >
                    <option value="USER">Korisnik</option>
                    <option value="COMPANY_ADMIN">Administrator</option>
                    {isSuperAdmin() && <option value="SUPER_ADMIN">Super Admin</option>}
                  </select>
                </div>
                {isSuperAdmin() && !editingUser && (
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Firma</label>
                    <select
                      className="w-full border border-gray-300 rounded px-3 py-2"
                      value={formData.company_id}
                      onChange={(e) => setFormData({ ...formData, company_id: e.target.value })}
                    >
                      <option value="">Super Admin (bez firme)</option>
                      {companies.map((company) => (
                        <option key={company.id} value={company.id}>
                          {company.name}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>
              <div className="mt-6 flex justify-end space-x-3">
                <button
                  type="button"
                  onClick={() => {
                    setShowModal(false);
                    resetForm();
                  }}
                  className="px-4 py-2 border border-gray-300 rounded text-gray-700 hover:bg-gray-50"
                >
                  Otkaži
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
                  data-testid="save-user-button"
                >
                  Sačuvaj
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Password Modal */}
      {showPasswordModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-8 max-w-md w-full" data-testid="password-modal">
            <h3 className="text-xl font-bold mb-4">
              Postavi lozinku za korisnika
            </h3>
            <p className="text-sm text-gray-600 mb-4">
              Korisnik: <strong>{selectedUser?.email}</strong>
            </p>
            {error && (
              <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-4">
                {error}
              </div>
            )}
            <form onSubmit={handlePasswordSubmit}>
              <div className="mb-4">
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
                  data-testid="set-password-input"
                  placeholder="Minimum 6 karaktera"
                />
              </div>
              <div className="bg-yellow-50 border border-yellow-200 rounded p-3 mb-4">
                <p className="text-xs text-yellow-800">
                  💡 Zabeležite lozinku i javite korisniku na siguran način.
                </p>
              </div>
              <div className="flex justify-end space-x-3">
                <button
                  type="button"
                  onClick={() => {
                    setShowPasswordModal(false);
                    setSelectedUser(null);
                    setNewPassword('');
                    setError('');
                  }}
                  className="px-4 py-2 border border-gray-300 rounded text-gray-700 hover:bg-gray-50"
                >
                  Otkaži
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-purple-600 text-white rounded hover:bg-purple-700"
                  data-testid="confirm-set-password-button"
                >
                  Postavi lozinku
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Users;
