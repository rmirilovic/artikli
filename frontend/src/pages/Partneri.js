import React, { useState, useEffect } from 'react';
import api from '../utils/api';
import ImportDialog from '../components/ImportDialog';
import { useAuth } from '../context/AuthContext';

const Partneri = () => {
  const { isCompanyAdmin } = useAuth();
  const [partneri, setPartneri] = useState([]);
  const [filteredPartneri, setFilteredPartneri] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [showImportDialog, setShowImportDialog] = useState(false);
  const [editingPartner, setEditingPartner] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [formData, setFormData] = useState({
    sifra: '',
    naziv: '',
    pib: '',
    maticni_broj: '',
    adresa: '',
    grad: '',
    postanski_broj: '',
    telefon: '',
    email: '',
    tip: 'oba'
  });
  const [error, setError] = useState('');

  const requiredFields = [
    { key: 'sifra', label: 'Šifra' },
    { key: 'naziv', label: 'Naziv' },
  ];
  
  const optionalFields = [
    { key: 'pib', label: 'PIB' },
    { key: 'maticni_broj', label: 'Matični broj' },
    { key: 'adresa', label: 'Adresa' },
    { key: 'grad', label: 'Grad' },
    { key: 'postanski_broj', label: 'Poštanski broj' },
    { key: 'telefon', label: 'Telefon' },
    { key: 'email', label: 'Email' },
    { key: 'tip', label: 'Tip (kupac/dobavljac/oba)' },
  ];

  useEffect(() => {
    fetchPartneri();
  }, []);

  useEffect(() => {
    if (searchTerm) {
      const filtered = partneri.filter(p =>
        p.naziv.toLowerCase().includes(searchTerm.toLowerCase()) ||
        p.sifra.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (p.pib && p.pib.includes(searchTerm))
      );
      setFilteredPartneri(filtered);
    } else {
      setFilteredPartneri(partneri);
    }
  }, [searchTerm, partneri]);

  const fetchPartneri = async () => {
    try {
      const response = await api.get('/partneri');
      setPartneri(response.data);
      setFilteredPartneri(response.data);
    } catch (err) {
      setError('Greška pri učitavanju partnera');
    }
    setLoading(false);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    try {
      if (editingPartner) {
        await api.put(`/partneri/${editingPartner.id}`, formData);
      } else {
        await api.post('/partneri', formData);
      }
      setShowModal(false);
      resetForm();
      fetchPartneri();
    } catch (err) {
      setError(err.response?.data?.detail || 'Greška pri čuvanju partnera');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Da li ste sigurni da želite obrisati ovog partnera?')) return;

    try {
      await api.delete(`/partneri/${id}`);
      fetchPartneri();
    } catch (err) {
      alert(err.response?.data?.detail || 'Greška pri brisanju partnera');
    }
  };

  const handleEdit = (partner) => {
    setEditingPartner(partner);
    setFormData({
      sifra: partner.sifra,
      naziv: partner.naziv,
      pib: partner.pib || '',
      maticni_broj: partner.maticni_broj || '',
      adresa: partner.adresa || '',
      grad: partner.grad || '',
      postanski_broj: partner.postanski_broj || '',
      telefon: partner.telefon || '',
      email: partner.email || '',
      tip: partner.tip
    });
    setShowModal(true);
  };

  const resetForm = () => {
    setFormData({
      sifra: '',
      naziv: '',
      pib: '',
      maticni_broj: '',
      adresa: '',
      grad: '',
      postanski_broj: '',
      telefon: '',
      email: '',
      tip: 'oba'
    });
    setEditingPartner(null);
    setError('');
  };

  if (loading) {
    return <div>Učitavanje...</div>;
  }

  function handleExcelClick() {
    const tkn = localStorage.getItem('token');
    const apiUrl = process.env.REACT_APP_BACKEND_URL;
    const link = document.createElement('a');
    link.href = apiUrl + '/api/partneri/export/excel?token=' + encodeURIComponent(tkn);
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
    link.href = apiUrl + '/api/partneri/export/json?token=' + encodeURIComponent(tkn);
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
    link.href = apiUrl + '/api/partneri/export/pdf?token=' + encodeURIComponent(tkn);
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }

  return (
    <div data-testid="partneri-page">
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-3xl font-bold text-gray-900">Šifarnik poslovnih partnera</h2>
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
            onClick={() => setShowModal(true)}
            className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700"
            data-testid="add-partner-button"
          >
            + Dodaj partnera
          </button>
        </div>
      </div>

      <ImportDialog
        isOpen={showImportDialog}
        onClose={() => setShowImportDialog(false)}
        onSuccess={fetchPartneri}
        entityName="partnera"
        apiEndpoint="/partneri"
        requiredFields={requiredFields}
        optionalFields={optionalFields}
      />

      <div className="bg-white shadow rounded-lg p-4 mb-4">
        <input
          type="text"
          placeholder="Pretraži po nazivu, šifri ili PIB-u..."
          className="w-full border border-gray-300 rounded px-4 py-2"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
        />
      </div>

      <div className="bg-white shadow rounded-lg overflow-hidden">
        <table className="min-w-full divide-y divide-gray-200" data-testid="partneri-table">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Šifra</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Naziv</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">PIB</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Grad</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Tip</th>
              <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">Akcije</th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {filteredPartneri.length === 0 ? (
              <tr>
                <td colSpan="6" className="px-6 py-4 text-center text-gray-500">
                  Nema partnera
                </td>
              </tr>
            ) : (
              filteredPartneri.map((partner) => (
                <tr key={partner.id}>
                  <td className="px-6 py-4 whitespace-nowrap font-medium">{partner.sifra}</td>
                  <td className="px-6 py-4">{partner.naziv}</td>
                  <td className="px-6 py-4 whitespace-nowrap">{partner.pib || '-'}</td>
                  <td className="px-6 py-4 whitespace-nowrap">{partner.grad || '-'}</td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className={`px-2 py-1 text-xs rounded ${
                      partner.tip === 'kupac' ? 'bg-green-100 text-green-800' :
                      partner.tip === 'dobavljac' ? 'bg-blue-100 text-blue-800' :
                      'bg-purple-100 text-purple-800'
                    }`}>
                      {partner.tip === 'kupac' ? 'Kupac' : partner.tip === 'dobavljac' ? 'Dobavljač' : 'Oba'}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-right text-sm">
                    <button
                      onClick={() => handleEdit(partner)}
                      className="text-blue-600 hover:text-blue-900 mr-4"
                      data-testid={`edit-partner-${partner.id}`}
                    >
                      Izmeni
                    </button>
                    <button
                      onClick={() => handleDelete(partner.id)}
                      className="text-red-600 hover:text-red-900"
                      data-testid={`delete-partner-${partner.id}`}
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
          <div className="bg-white rounded-lg p-8 max-w-2xl w-full max-h-[90vh] overflow-y-auto" data-testid="partner-modal">
            <h3 className="text-xl font-bold mb-4">
              {editingPartner ? 'Izmeni partnera' : 'Dodaj novog partnera'}
            </h3>
            {error && (
              <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-4">
                {error}
              </div>
            )}
            <form onSubmit={handleSubmit}>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Šifra *</label>
                  <input
                    type="text"
                    required
                    className="w-full border border-gray-300 rounded px-3 py-2"
                    value={formData.sifra}
                    onChange={(e) => setFormData({ ...formData, sifra: e.target.value })}
                    data-testid="partner-sifra-input"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Naziv *</label>
                  <input
                    type="text"
                    required
                    className="w-full border border-gray-300 rounded px-3 py-2"
                    value={formData.naziv}
                    onChange={(e) => setFormData({ ...formData, naziv: e.target.value })}
                    data-testid="partner-naziv-input"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">PIB</label>
                  <input
                    type="text"
                    className="w-full border border-gray-300 rounded px-3 py-2"
                    value={formData.pib}
                    onChange={(e) => setFormData({ ...formData, pib: e.target.value })}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Matični broj</label>
                  <input
                    type="text"
                    className="w-full border border-gray-300 rounded px-3 py-2"
                    value={formData.maticni_broj}
                    onChange={(e) => setFormData({ ...formData, maticni_broj: e.target.value })}
                  />
                </div>
                <div className="col-span-2">
                  <label className="block text-sm font-medium text-gray-700 mb-1">Adresa</label>
                  <input
                    type="text"
                    className="w-full border border-gray-300 rounded px-3 py-2"
                    value={formData.adresa}
                    onChange={(e) => setFormData({ ...formData, adresa: e.target.value })}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Grad</label>
                  <input
                    type="text"
                    className="w-full border border-gray-300 rounded px-3 py-2"
                    value={formData.grad}
                    onChange={(e) => setFormData({ ...formData, grad: e.target.value })}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Poštanski broj</label>
                  <input
                    type="text"
                    className="w-full border border-gray-300 rounded px-3 py-2"
                    value={formData.postanski_broj}
                    onChange={(e) => setFormData({ ...formData, postanski_broj: e.target.value })}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Telefon</label>
                  <input
                    type="text"
                    className="w-full border border-gray-300 rounded px-3 py-2"
                    value={formData.telefon}
                    onChange={(e) => setFormData({ ...formData, telefon: e.target.value })}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
                  <input
                    type="email"
                    className="w-full border border-gray-300 rounded px-3 py-2"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  />
                </div>
                <div className="col-span-2">
                  <label className="block text-sm font-medium text-gray-700 mb-1">Tip partnera *</label>
                  <select
                    required
                    className="w-full border border-gray-300 rounded px-3 py-2"
                    value={formData.tip}
                    onChange={(e) => setFormData({ ...formData, tip: e.target.value })}
                  >
                    <option value="kupac">Kupac</option>
                    <option value="dobavljac">Dobavljač</option>
                    <option value="oba">Kupac i dobavljač</option>
                  </select>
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
                  data-testid="save-partner-button"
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

export default Partneri;