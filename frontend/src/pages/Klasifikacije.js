import React, { useState, useEffect } from 'react';
import api from '../utils/api';
import ImportDialog from '../components/ImportDialog';
import { useAuth } from '../context/AuthContext';

const Klasifikacije = () => {
  const { isCompanyAdmin } = useAuth();
  const [klasifikacije, setKlasifikacije] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [showImportDialog, setShowImportDialog] = useState(false);
  const [editingKlasifikacija, setEditingKlasifikacija] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [error, setError] = useState('');
  const [formData, setFormData] = useState({
    sifra: '',
    naziv: '',
    nadklasa: ''
  });

  const requiredFields = [
    { key: 'sifra', label: 'Šifra' },
    { key: 'naziv', label: 'Naziv' },
  ];
  
  const optionalFields = [
    { key: 'nadklasa', label: 'Nadklasa (šifra)' },
  ];

  useEffect(() => {
    fetchKlasifikacije();
  }, []);

  const fetchKlasifikacije = async () => {
    try {
      const response = await api.get('/klasifikacije');
      setKlasifikacije(response.data);
    } catch (err) {
      console.error('Error fetching klasifikacije:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    
    try {
      const dataToSend = {
        ...formData,
        nadklasa: formData.nadklasa || null
      };
      
      if (editingKlasifikacija) {
        await api.put(`/klasifikacije/${editingKlasifikacija.id}`, dataToSend);
      } else {
        await api.post('/klasifikacije', dataToSend);
      }
      
      fetchKlasifikacije();
      setShowModal(false);
      resetForm();
    } catch (err) {
      setError(err.response?.data?.detail || 'Greška pri čuvanju');
    }
  };

  const handleEdit = (klasifikacija) => {
    setEditingKlasifikacija(klasifikacija);
    setFormData({
      sifra: klasifikacija.sifra,
      naziv: klasifikacija.naziv,
      nadklasa: klasifikacija.nadklasa || ''
    });
    setShowModal(true);
  };

  const handleDelete = async (id) => {
    if (window.confirm('Da li ste sigurni da želite da obrišete ovu klasifikaciju?')) {
      try {
        await api.delete(`/klasifikacije/${id}`);
        fetchKlasifikacije();
      } catch (err) {
        alert(err.response?.data?.detail || 'Greška pri brisanju');
      }
    }
  };

  const resetForm = () => {
    setFormData({
      sifra: '',
      naziv: '',
      nadklasa: ''
    });
    setEditingKlasifikacija(null);
    setError('');
  };

  const filteredKlasifikacije = klasifikacije.filter(k =>
    k.sifra.toLowerCase().includes(searchTerm.toLowerCase()) ||
    k.naziv.toLowerCase().includes(searchTerm.toLowerCase())
  );

  // Build hierarchy for display
  const getKlasifikacijeHierarchy = () => {
    const rootKlasifikacije = filteredKlasifikacije.filter(k => !k.nadklasa);
    const childrenMap = {};
    
    filteredKlasifikacije.forEach(k => {
      if (k.nadklasa) {
        if (!childrenMap[k.nadklasa]) {
          childrenMap[k.nadklasa] = [];
        }
        childrenMap[k.nadklasa].push(k);
      }
    });
    
    return { rootKlasifikacije, childrenMap };
  };

  const getNazivNadklase = (sifraNadklase) => {
    const nadklasa = klasifikacije.find(k => k.sifra === sifraNadklase);
    return nadklasa ? nadklasa.naziv : sifraNadklase;
  };

  function handleExcelClick() {
    const tkn = localStorage.getItem('token');
    const apiUrl = process.env.REACT_APP_BACKEND_URL;
    const link = document.createElement('a');
    link.href = apiUrl + '/api/klasifikacije/export/excel?token=' + encodeURIComponent(tkn);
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
    link.href = apiUrl + '/api/klasifikacije/export/json?token=' + encodeURIComponent(tkn);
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
    link.href = apiUrl + '/api/klasifikacije/export/pdf?token=' + encodeURIComponent(tkn);
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }

  if (loading) {
    return <div>Učitavanje...</div>;
  }

  return (
    <div data-testid="klasifikacije-page">
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-3xl font-bold text-gray-900">Klasifikacija artikala</h2>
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
            data-testid="add-klasifikacija-button"
          >
            + Dodaj klasifikaciju
          </button>
        </div>
      </div>

      <ImportDialog
        isOpen={showImportDialog}
        onClose={() => setShowImportDialog(false)}
        onSuccess={fetchKlasifikacije}
        entityName="klasifikacija"
        apiEndpoint="/klasifikacije"
        requiredFields={requiredFields}
        optionalFields={optionalFields}
      />

      {/* Search */}
      <div className="mb-4">
        <input
          type="text"
          placeholder="Pretraži po šifri ili nazivu..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="w-full md:w-1/3 px-4 py-2 border rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
      </div>

      {/* Table */}
      <div className="bg-white shadow rounded-lg overflow-hidden">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Šifra
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Naziv
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Nadklasa
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Nivo
              </th>
              <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                Akcije
              </th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {filteredKlasifikacije.length === 0 ? (
              <tr>
                <td colSpan="5" className="px-6 py-4 text-center text-gray-500">
                  Nema klasifikacija
                </td>
              </tr>
            ) : (
              filteredKlasifikacije.map((klasifikacija) => (
                <tr key={klasifikacija.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                    {klasifikacija.sifra}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {klasifikacija.nadklasa && <span className="text-gray-400 mr-2">└─</span>}
                    {klasifikacija.naziv}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {klasifikacija.nadklasa ? (
                      <span>{klasifikacija.nadklasa} - {getNazivNadklase(klasifikacija.nadklasa)}</span>
                    ) : (
                      <span className="text-gray-400">-</span>
                    )}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm">
                    {klasifikacija.nadklasa ? (
                      <span className="px-2 py-1 text-xs bg-blue-100 text-blue-800 rounded">Podklasa</span>
                    ) : (
                      <span className="px-2 py-1 text-xs bg-green-100 text-green-800 rounded">Glavni nivo</span>
                    )}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                    <button
                      onClick={() => handleEdit(klasifikacija)}
                      className="text-indigo-600 hover:text-indigo-900 mr-4"
                    >
                      Izmeni
                    </button>
                    <button
                      onClick={() => handleDelete(klasifikacija.id)}
                      className="text-red-600 hover:text-red-900"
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
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-8 max-w-md w-full mx-4">
            <h3 className="text-lg font-bold mb-4">
              {editingKlasifikacija ? 'Izmeni klasifikaciju' : 'Nova klasifikacija'}
            </h3>
            
            {error && (
              <div className="mb-4 p-3 bg-red-100 text-red-700 rounded">
                {error}
              </div>
            )}
            
            <form onSubmit={handleSubmit}>
              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Šifra *
                </label>
                <input
                  type="text"
                  value={formData.sifra}
                  onChange={(e) => setFormData({...formData, sifra: e.target.value})}
                  className="w-full px-3 py-2 border rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
                  required
                />
              </div>
              
              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Naziv *
                </label>
                <input
                  type="text"
                  value={formData.naziv}
                  onChange={(e) => setFormData({...formData, naziv: e.target.value})}
                  className="w-full px-3 py-2 border rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
                  required
                />
              </div>
              
              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Nadklasa (šifra)
                </label>
                <select
                  value={formData.nadklasa}
                  onChange={(e) => setFormData({...formData, nadklasa: e.target.value})}
                  className="w-full px-3 py-2 border rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="">-- Glavni nivo (bez nadklase) --</option>
                  {klasifikacije
                    .filter(k => k.id !== editingKlasifikacija?.id)
                    .map(k => (
                      <option key={k.id} value={k.sifra}>
                        {k.sifra} - {k.naziv}
                      </option>
                    ))
                  }
                </select>
                <p className="mt-1 text-xs text-gray-500">
                  Ostavite prazno ako je ovo glavni nivo klasifikacije
                </p>
              </div>
              
              <div className="flex justify-end space-x-3">
                <button
                  type="button"
                  onClick={() => {
                    setShowModal(false);
                    resetForm();
                  }}
                  className="px-4 py-2 text-gray-700 bg-gray-200 rounded hover:bg-gray-300"
                >
                  Otkaži
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-white bg-blue-600 rounded hover:bg-blue-700"
                >
                  {editingKlasifikacija ? 'Sačuvaj' : 'Dodaj'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Klasifikacije;
