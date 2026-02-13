import React, { useState, useEffect } from 'react';
import api from '../utils/api';
import ImportDialog from '../components/ImportDialog';
import { useAuth } from '../context/AuthContext';

const OrganizacioneJedinice = () => {
  const { isCompanyAdmin } = useAuth();
  const [jedinice, setJedinice] = useState([]);
  const [filteredJedinice, setFilteredJedinice] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [showImportDialog, setShowImportDialog] = useState(false);
  const [editingJedinica, setEditingJedinica] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [formData, setFormData] = useState({
    sifra: '',
    naziv: '',
    opis: ''
  });
  const [error, setError] = useState('');

  const requiredFields = [
    { key: 'sifra', label: 'Šifra' },
    { key: 'naziv', label: 'Naziv' },
  ];
  
  const optionalFields = [
    { key: 'opis', label: 'Opis' },
  ];

  useEffect(() => {
    fetchJedinice();
  }, []);

  useEffect(() => {
    if (searchTerm) {
      const filtered = jedinice.filter(j =>
        j.naziv.toLowerCase().includes(searchTerm.toLowerCase()) ||
        j.sifra.toLowerCase().includes(searchTerm.toLowerCase())
      );
      setFilteredJedinice(filtered);
    } else {
      setFilteredJedinice(jedinice);
    }
  }, [searchTerm, jedinice]);

  const fetchJedinice = async () => {
    try {
      const response = await api.get('/organizacione-jedinice');
      setJedinice(response.data);
      setFilteredJedinice(response.data);
    } catch (err) {
      setError('Greška pri učitavanju organizacionih jedinica');
    }
    setLoading(false);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    try {
      if (editingJedinica) {
        await api.put(`/organizacione-jedinice/${editingJedinica.id}`, formData);
      } else {
        await api.post('/organizacione-jedinice', formData);
      }
      setShowModal(false);
      resetForm();
      fetchJedinice();
    } catch (err) {
      setError(err.response?.data?.detail || 'Greška pri čuvanju organizacione jedinice');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Da li ste sigurni da želite obrisati ovu organizacionu jedinicu?')) return;

    try {
      await api.delete(`/organizacione-jedinice/${id}`);
      fetchJedinice();
    } catch (err) {
      alert(err.response?.data?.detail || 'Greška pri brisanju organizacione jedinice');
    }
  };

  const handleEdit = (jedinica) => {
    setEditingJedinica(jedinica);
    setFormData({
      sifra: jedinica.sifra,
      naziv: jedinica.naziv,
      opis: jedinica.opis || ''
    });
    setShowModal(true);
  };

  const resetForm = () => {
    setFormData({
      sifra: '',
      naziv: '',
      opis: ''
    });
    setEditingJedinica(null);
    setError('');
  };

  if (loading) {
    return <div>Učitavanje...</div>;
  }

  function handleExcelClick() {
    const tkn = localStorage.getItem('token');
    const apiUrl = process.env.REACT_APP_BACKEND_URL;
    const link = document.createElement('a');
    link.href = apiUrl + '/api/organizacione-jedinice/export/excel?token=' + encodeURIComponent(tkn);
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }

  function handleJsonClick() {
    const tkn = localStorage.getItem('token');
    const apiUrl = process.env.REACT_APP_BACKEND_URL;
    const link = document.createElement('a');
    link.href = apiUrl + '/api/organizacione-jedinice/export/json?token=' + encodeURIComponent(tkn);
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }

  function handlePdfClick() {
    const tkn = localStorage.getItem('token');
    const apiUrl = process.env.REACT_APP_BACKEND_URL;
    const link = document.createElement('a');
    link.href = apiUrl + '/api/organizacione-jedinice/export/pdf?token=' + encodeURIComponent(tkn);
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }

  return (
    <div data-testid="org-jedinice-page">
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-3xl font-bold text-gray-900">Šifarnik organizacionih jedinica</h2>
        <div className="flex space-x-2">
          {isCompanyAdmin() && (
            <button
              type="button"
              onClick={() => setShowImportDialog(true)}
              className="bg-purple-600 text-white px-3 py-2 rounded hover:bg-purple-700 text-sm cursor-pointer"
            >
              📥 Uvoz
            </button>
          )}
          <button
            type="button"
            onClick={handleExcelClick}
            className="bg-green-600 text-white px-3 py-2 rounded hover:bg-green-700 text-sm cursor-pointer"
          >
            📊 Excel
          </button>
          <button
            type="button"
            onClick={handleJsonClick}
            className="bg-gray-600 text-white px-3 py-2 rounded hover:bg-gray-700 text-sm cursor-pointer"
          >
            📄 JSON
          </button>
          <button
            type="button"
            onClick={handlePdfClick}
            className="bg-red-600 text-white px-3 py-2 rounded hover:bg-red-700 text-sm cursor-pointer"
          >
            📕 PDF
          </button>
          <button
            type="button"
            onClick={() => setShowModal(true)}
            className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700"
            data-testid="add-jedinica-button"
          >
            + Dodaj jedinicu
          </button>
        </div>
      </div>

      <ImportDialog
        isOpen={showImportDialog}
        onClose={() => setShowImportDialog(false)}
        onSuccess={fetchJedinice}
        entityName="organizacionih jedinica"
        apiEndpoint="/organizacione-jedinice"
        requiredFields={requiredFields}
        optionalFields={optionalFields}
      />

      <div className="bg-white shadow rounded-lg p-4 mb-4">
        <input
          type="text"
          placeholder="Pretraži po nazivu ili šifri..."
          className="w-full border border-gray-300 rounded px-4 py-2"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
        />
      </div>

      <div className="bg-white shadow rounded-lg overflow-hidden">
        <table className="min-w-full divide-y divide-gray-200" data-testid="jedinice-table">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Šifra</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Naziv</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Opis</th>
              <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">Akcije</th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {filteredJedinice.length === 0 ? (
              <tr>
                <td colSpan="4" className="px-6 py-4 text-center text-gray-500">
                  Nema organizacionih jedinica
                </td>
              </tr>
            ) : (
              filteredJedinice.map((jedinica) => (
                <tr key={jedinica.id}>
                  <td className="px-6 py-4 whitespace-nowrap font-medium">{jedinica.sifra}</td>
                  <td className="px-6 py-4">{jedinica.naziv}</td>
                  <td className="px-6 py-4">{jedinica.opis || '-'}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-right text-sm">
                    <button
                      onClick={() => handleEdit(jedinica)}
                      className="text-blue-600 hover:text-blue-900 mr-4"
                      data-testid={`edit-jedinica-${jedinica.id}`}
                    >
                      Izmeni
                    </button>
                    <button
                      onClick={() => handleDelete(jedinica.id)}
                      className="text-red-600 hover:text-red-900"
                      data-testid={`delete-jedinica-${jedinica.id}`}
                    >
                      Obriši
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-8 max-w-md w-full" data-testid="jedinica-modal">
            <h3 className="text-xl font-bold mb-4">
              {editingJedinica ? 'Izmeni organizacionu jedinicu' : 'Dodaj novu organizacionu jedinicu'}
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
                    Šifra *
                  </label>
                  <input
                    type="text"
                    required
                    className="w-full border border-gray-300 rounded px-3 py-2"
                    value={formData.sifra}
                    onChange={(e) => setFormData({ ...formData, sifra: e.target.value })}
                    data-testid="jedinica-sifra-input"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Naziv *
                  </label>
                  <input
                    type="text"
                    required
                    className="w-full border border-gray-300 rounded px-3 py-2"
                    value={formData.naziv}
                    onChange={(e) => setFormData({ ...formData, naziv: e.target.value })}
                    data-testid="jedinica-naziv-input"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Opis</label>
                  <textarea
                    className="w-full border border-gray-300 rounded px-3 py-2"
                    rows="3"
                    value={formData.opis}
                    onChange={(e) => setFormData({ ...formData, opis: e.target.value })}
                  />
                </div>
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
                  data-testid="save-jedinica-button"
                >
                  Sačuvaj
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default OrganizacioneJedinice;
