import React, { useState, useEffect } from 'react';
import api from '../utils/api';
import { formatCurrency, formatQuantity, parseNumber, formatDateTime, validateNumberInput } from '../utils/format';
import ImportDialog from '../components/ImportDialog';
import { useAuth } from '../context/AuthContext';

const Artikli = () => {
  const { isCompanyAdmin } = useAuth();
  const [artikli, setArtikli] = useState([]);
  const [filteredArtikli, setFilteredArtikli] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [showImportDialog, setShowImportDialog] = useState(false);
  const [editingArtikal, setEditingArtikal] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [formData, setFormData] = useState({
    sifra: '',
    naziv: '',
    jedinica_mere: 'kom',
    nabavna_cena: '',
    prodajna_cena: '',
    pdv: '20',
    kg_jm: '',
    kolicina_za_masu: '1',
    svk: '',
    opis: '',
    klasifikacija: ''
  });
  const [error, setError] = useState('');

  const artikliRequiredFields = [
    { key: 'sifra', label: 'Šifra' },
    { key: 'naziv', label: 'Naziv' },
  ];
  
  const artikliOptionalFields = [
    { key: 'jedinica_mere', label: 'Jedinica mere' },
    { key: 'nabavna_cena', label: 'Nabavna cena' },
    { key: 'prodajna_cena', label: 'Prodajna cena' },
    { key: 'pdv', label: 'PDV%' },
    { key: 'kg_jm', label: 'Kg po JM' },
    { key: 'kolicina_za_masu', label: 'Količina za masu' },
    { key: 'svk', label: 'SVK' },
    { key: 'opis', label: 'Opis' },
    { key: 'klasifikacija', label: 'Klasifikacija' },
  ];

  useEffect(() => {
    fetchArtikli();
  }, []);

  useEffect(() => {
    if (searchTerm) {
      const filtered = artikli.filter(a =>
        a.naziv.toLowerCase().includes(searchTerm.toLowerCase()) ||
        a.sifra.toLowerCase().includes(searchTerm.toLowerCase())
      );
      setFilteredArtikli(filtered);
    } else {
      setFilteredArtikli(artikli);
    }
  }, [searchTerm, artikli]);

  const fetchArtikli = async () => {
    try {
      const response = await api.get('/artikli');
      setArtikli(response.data);
      setFilteredArtikli(response.data);
    } catch (err) {
      setError('Greška pri učitavanju artikala');
    }
    setLoading(false);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    const dataToSend = {
      ...formData,
      nabavna_cena: parseNumber(formData.nabavna_cena),
      prodajna_cena: parseNumber(formData.prodajna_cena),
      pdv: parseNumber(formData.pdv),
      kg_jm: parseNumber(formData.kg_jm),
      kolicina_za_masu: parseNumber(formData.kolicina_za_masu)
    };

    try {
      if (editingArtikal) {
        await api.put(`/artikli/${editingArtikal.id}`, dataToSend);
      } else {
        await api.post('/artikli', dataToSend);
      }
      setShowModal(false);
      resetForm();
      fetchArtikli();
    } catch (err) {
      setError(err.response?.data?.detail || 'Greška pri čuvanju artikla');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Da li ste sigurni da želite obrisati ovaj artikal?')) return;

    try {
      await api.delete(`/artikli/${id}`);
      fetchArtikli();
    } catch (err) {
      alert(err.response?.data?.detail || 'Greška pri brisanju artikla');
    }
  };

  const handleEdit = (artikal) => {
    setEditingArtikal(artikal);
    setFormData({
      sifra: artikal.sifra,
      naziv: artikal.naziv,
      jedinica_mere: artikal.jedinica_mere,
      nabavna_cena: formatCurrency(artikal.nabavna_cena || 0),
      prodajna_cena: formatCurrency(artikal.prodajna_cena || 0),
      pdv: artikal.pdv != null ? String(artikal.pdv) : '20',
      kg_jm: formatQuantity(artikal.kg_jm || 0),
      kolicina_za_masu: formatQuantity(artikal.kolicina_za_masu || 1),
      svk: artikal.svk || '',
      opis: artikal.opis || '',
      klasifikacija: artikal.klasifikacija || ''
    });
    setShowModal(true);
  };

  const resetForm = () => {
    setFormData({
      sifra: '',
      naziv: '',
      jedinica_mere: 'kom',
      nabavna_cena: '',
      prodajna_cena: '',
      pdv: '20',
      kg_jm: '',
      kolicina_za_masu: '1',
      svk: '',
      opis: '',
      klasifikacija: ''
    });
    setEditingArtikal(null);
    setError('');
  };

  // Format PDV for display (20.0 -> "20", 10.5 -> "10,5")
  const formatPdv = (value) => {
    if (value == null) return '-';
    const num = parseFloat(value);
    if (Number.isInteger(num)) {
      return String(num);
    }
    return num.toFixed(1).replace('.', ',');
  };

  if (loading) {
    return <div>Učitavanje...</div>;
  }

  function handleExcelClick() {
    const tkn = localStorage.getItem('token');
    const apiUrl = process.env.REACT_APP_BACKEND_URL;
    const link = document.createElement('a');
    link.href = apiUrl + '/api/artikli/export/excel?token=' + encodeURIComponent(tkn);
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
    link.href = apiUrl + '/api/artikli/export/json?token=' + encodeURIComponent(tkn);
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
    link.href = apiUrl + '/api/artikli/export/pdf?token=' + encodeURIComponent(tkn);
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }

  return (
    <div data-testid="artikli-page">
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-3xl font-bold text-gray-900">Šifarnik artikala</h2>
        <div className="flex space-x-2">
          {isCompanyAdmin() && (
            <button
              type="button"
              onClick={() => setShowImportDialog(true)}
              className="bg-purple-600 text-white px-3 py-2 rounded hover:bg-purple-700 text-sm cursor-pointer"
              data-testid="import-button"
            >
              📥 Uvoz
            </button>
          )}
          <button
            type="button"
            onClick={handleExcelClick}
            className="bg-green-600 text-white px-3 py-2 rounded hover:bg-green-700 text-sm cursor-pointer"
            data-testid="export-excel-button"
          >
            📊 Excel
          </button>
          <button
            type="button"
            onClick={handleJsonClick}
            className="bg-gray-600 text-white px-3 py-2 rounded hover:bg-gray-700 text-sm cursor-pointer"
            data-testid="export-json-button"
          >
            📄 JSON
          </button>
          <button
            type="button"
            onClick={handlePdfClick}
            className="bg-red-600 text-white px-3 py-2 rounded hover:bg-red-700 text-sm cursor-pointer"
            data-testid="export-pdf-button"
          >
            📕 PDF
          </button>
          <button
            type="button"
            onClick={() => setShowModal(true)}
            className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700"
            data-testid="add-artikal-button"
          >
            + Dodaj artikal
          </button>
        </div>
      </div>

      <ImportDialog
        isOpen={showImportDialog}
        onClose={() => setShowImportDialog(false)}
        onSuccess={fetchArtikli}
        entityName="artikala"
        apiEndpoint="/artikli"
        requiredFields={artikliRequiredFields}
        optionalFields={artikliOptionalFields}
      />

      <div className="bg-white shadow rounded-lg p-4 mb-4">
        <input
          type="text"
          placeholder="Pretraži po nazivu ili šifri..."
          className="w-full border border-gray-300 rounded px-4 py-2"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          data-testid="search-input"
        />
      </div>

      <div className="bg-white shadow rounded-lg overflow-hidden">
        <table className="min-w-full divide-y divide-gray-200" data-testid="artikli-table">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Šifra</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Naziv</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">JM</th>
              <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">Nabavna cena</th>
              <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">Prodajna cena</th>
              <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">PDV%</th>
              <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">Kg/JM</th>
              <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">Količina za masu</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">SVK</th>
              <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">Akcije</th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {filteredArtikli.length === 0 ? (
              <tr>
                <td colSpan="10" className="px-6 py-4 text-center text-gray-500">
                  Nema artikala
                </td>
              </tr>
            ) : (
              filteredArtikli.map((artikal) => (
                <tr key={artikal.id}>
                  <td className="px-6 py-4 whitespace-nowrap font-medium">{artikal.sifra}</td>
                  <td className="px-6 py-4">{artikal.naziv}</td>
                  <td className="px-6 py-4 whitespace-nowrap">{artikal.jedinica_mere}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-right">{formatCurrency(artikal.nabavna_cena || 0)}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-right">{formatCurrency(artikal.prodajna_cena || 0)}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-right">{formatPdv(artikal.pdv)}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-right">{formatCurrency(artikal.kg_jm || 0)}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-right">{formatCurrency(artikal.kolicina_za_masu || 1)}</td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    {artikal.svk ? (
                      <span className="px-2 py-1 text-xs rounded bg-blue-100 text-blue-800">
                        {artikal.svk === '1' ? '1-Roba' :
                         artikal.svk === '2' ? '2-Materijal' :
                         artikal.svk === '6' ? '6-Rez.delovi' :
                         artikal.svk === '9' ? '9-Got.proizvodi' : artikal.svk}
                      </span>
                    ) : '-'}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-right text-sm">
                    <button
                      onClick={() => handleEdit(artikal)}
                      className="text-blue-600 hover:text-blue-900 mr-4"
                      data-testid={`edit-artikal-${artikal.id}`}
                    >
                      Izmeni
                    </button>
                    <button
                      onClick={() => handleDelete(artikal.id)}
                      className="text-red-600 hover:text-red-900"
                      data-testid={`delete-artikal-${artikal.id}`}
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
          <div className="bg-white rounded-lg p-8 max-w-md w-full" data-testid="artikal-modal">
            <h3 className="text-xl font-bold mb-4">
              {editingArtikal ? 'Izmeni artikal' : 'Dodaj novi artikal'}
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
                    data-testid="artikal-sifra-input"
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
                    data-testid="artikal-naziv-input"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Jedinica mere *
                  </label>
                  <select
                    required
                    className="w-full border border-gray-300 rounded px-3 py-2"
                    value={formData.jedinica_mere}
                    onChange={(e) => setFormData({ ...formData, jedinica_mere: e.target.value })}
                  >
                    <option value="kom">kom (komad)</option>
                    <option value="kg">kg (kilogram)</option>
                    <option value="l">l (litar)</option>
                    <option value="m">m (metar)</option>
                    <option value="m2">m² (kvadratni metar)</option>
                    <option value="m3">m³ (kubni metar)</option>
                    <option value="t">t (tona)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Nabavna cena (RSD) *
                  </label>
                  <input
                    type="text"
                    required
                    className="w-full border border-gray-300 rounded px-3 py-2"
                    value={formData.nabavna_cena}
                    onChange={(e) => {
                      const value = e.target.value;
                      if (validateNumberInput(value)) {
                        setFormData({ ...formData, nabavna_cena: value });
                      }
                    }}
                    onBlur={(e) => {
                      const parsed = parseNumber(e.target.value);
                      if (!isNaN(parsed)) {
                        setFormData({ ...formData, nabavna_cena: formatCurrency(parsed) });
                      }
                    }}
                    placeholder="npr. 1.500,50"
                    data-testid="artikal-nabavna-cena-input"
                  />
                  <p className="text-xs text-gray-500 mt-1">Koristite zarez (,) za decimale</p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Prodajna cena (RSD) *
                  </label>
                  <input
                    type="text"
                    required
                    className="w-full border border-gray-300 rounded px-3 py-2"
                    value={formData.prodajna_cena}
                    onChange={(e) => {
                      const value = e.target.value;
                      if (validateNumberInput(value)) {
                        setFormData({ ...formData, prodajna_cena: value });
                      }
                    }}
                    onBlur={(e) => {
                      const parsed = parseNumber(e.target.value);
                      if (!isNaN(parsed)) {
                        setFormData({ ...formData, prodajna_cena: formatCurrency(parsed) });
                      }
                    }}
                    placeholder="npr. 2.000,00"
                    data-testid="artikal-prodajna-cena-input"
                  />
                  <p className="text-xs text-gray-500 mt-1">Koristite zarez (,) za decimale</p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    PDV%
                  </label>
                  <input
                    type="text"
                    className="w-full border border-gray-300 rounded px-3 py-2"
                    value={formData.pdv}
                    onChange={(e) => {
                      const value = e.target.value;
                      if (validateNumberInput(value)) {
                        setFormData({ ...formData, pdv: value });
                      }
                    }}
                    placeholder="npr. 20"
                    data-testid="artikal-pdv-input"
                  />
                  <p className="text-xs text-gray-500 mt-1">Procenat PDV-a (npr. 20, 10, 0)</p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Kg/JM (Masa po jedinici mere)
                  </label>
                  <input
                    type="text"
                    className="w-full border border-gray-300 rounded px-3 py-2"
                    value={formData.kg_jm}
                    onChange={(e) => {
                      const value = e.target.value;
                      if (validateNumberInput(value)) {
                        setFormData({ ...formData, kg_jm: value });
                      }
                    }}
                    onBlur={(e) => {
                      const parsed = parseNumber(e.target.value);
                      if (!isNaN(parsed)) {
                        setFormData({ ...formData, kg_jm: formatCurrency(parsed) });
                      }
                    }}
                    placeholder="npr. 0,12 ili 120"
                    data-testid="artikal-kg-jm-input"
                  />
                  <p className="text-xs text-gray-500 mt-1">Masa u kg</p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Količina za masu
                  </label>
                  <input
                    type="text"
                    className="w-full border border-gray-300 rounded px-3 py-2"
                    value={formData.kolicina_za_masu}
                    onChange={(e) => {
                      const value = e.target.value;
                      if (validateNumberInput(value)) {
                        setFormData({ ...formData, kolicina_za_masu: value });
                      }
                    }}
                    onBlur={(e) => {
                      const parsed = parseNumber(e.target.value);
                      if (!isNaN(parsed) && parsed !== 0) {
                        setFormData({ ...formData, kolicina_za_masu: formatCurrency(parsed) });
                      }
                    }}
                    placeholder="npr. 1 ili 1000"
                    data-testid="artikal-kolicina-za-masu-input"
                  />
                  <p className="text-xs text-gray-500 mt-1">Primer: 0,12kg/1JM ili 120kg/1000JM</p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    SVK (Standardna Vrsta Knjiženja)
                  </label>
                  <select
                    className="w-full border border-gray-300 rounded px-3 py-2"
                    value={formData.svk}
                    onChange={(e) => setFormData({ ...formData, svk: e.target.value })}
                    data-testid="artikal-svk-select"
                  >
                    <option value="">-- Izaberite --</option>
                    <option value="1">1 - Roba</option>
                    <option value="2">2 - Materijal</option>
                    <option value="6">6 - Rezervni delovi</option>
                    <option value="9">9 - Gotovi proizvodi</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Klasifikacija</label>
                  <input
                    type="text"
                    className="w-full border border-gray-300 rounded px-3 py-2"
                    value={formData.klasifikacija}
                    onChange={(e) => setFormData({ ...formData, klasifikacija: e.target.value })}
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
                  data-testid="save-artikal-button"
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

export default Artikli;
