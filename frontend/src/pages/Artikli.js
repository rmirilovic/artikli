import React, { useState, useEffect, useMemo } from 'react';
import api from '../utils/api';
import { formatCurrency, formatQuantity, parseNumber, formatDateTime, validateNumberInput } from '../utils/format';
import ImportDialog from '../components/ImportDialog';
import { useAuth } from '../context/AuthContext';

// Sortable Header Component
const SortableHeader = ({ label, sortKey, currentSort, onSort, align = 'left' }) => {
  const isActive = currentSort.key === sortKey;
  const isAsc = currentSort.direction === 'asc';
  
  return (
    <th 
      className={`px-4 py-3 text-${align} text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100 select-none`}
      onClick={() => onSort(sortKey)}
    >
      <div className={`flex items-center ${align === 'right' ? 'justify-end' : ''} gap-1`}>
        <span>{label}</span>
        <div className="flex flex-col">
          <svg 
            className={`w-3 h-3 ${isActive && isAsc ? 'text-blue-600' : 'text-gray-300'}`} 
            fill="currentColor" 
            viewBox="0 0 24 24"
          >
            <path d="M7 14l5-5 5 5H7z"/>
          </svg>
          <svg 
            className={`w-3 h-3 -mt-1 ${isActive && !isAsc ? 'text-blue-600' : 'text-gray-300'}`} 
            fill="currentColor" 
            viewBox="0 0 24 24"
          >
            <path d="M7 10l5 5 5-5H7z"/>
          </svg>
        </div>
      </div>
    </th>
  );
};

// Filter Input Component
const FilterInput = ({ value, onChange, placeholder, type = 'text' }) => (
  <input
    type={type}
    value={value}
    onChange={(e) => onChange(e.target.value)}
    placeholder={placeholder}
    className="w-full px-2 py-1 text-xs border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500"
  />
);

const Artikli = () => {
  const { isCompanyAdmin } = useAuth();
  const [artikli, setArtikli] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [showImportDialog, setShowImportDialog] = useState(false);
  const [editingArtikal, setEditingArtikal] = useState(null);
  const [showFilters, setShowFilters] = useState(false);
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

  // Filters state
  const [filters, setFilters] = useState({
    sifra: '',
    naziv: '',
    jedinica_mere: '',
    nabavna_cena_min: '',
    nabavna_cena_max: '',
    prodajna_cena_min: '',
    prodajna_cena_max: '',
    pdv: '',
    svk: '',
    klasifikacija: ''
  });

  // Sort state
  const [sort, setSort] = useState({ key: 'sifra', direction: 'asc' });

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

  // Filtered and sorted data
  const filteredAndSortedArtikli = useMemo(() => {
    let result = [...artikli];

    // Apply filters
    if (filters.sifra) {
      result = result.filter(a => a.sifra.toLowerCase().includes(filters.sifra.toLowerCase()));
    }
    if (filters.naziv) {
      result = result.filter(a => a.naziv.toLowerCase().includes(filters.naziv.toLowerCase()));
    }
    if (filters.jedinica_mere) {
      result = result.filter(a => a.jedinica_mere.toLowerCase().includes(filters.jedinica_mere.toLowerCase()));
    }
    if (filters.nabavna_cena_min) {
      const min = parseFloat(filters.nabavna_cena_min.replace(',', '.'));
      result = result.filter(a => (a.nabavna_cena || 0) >= min);
    }
    if (filters.nabavna_cena_max) {
      const max = parseFloat(filters.nabavna_cena_max.replace(',', '.'));
      result = result.filter(a => (a.nabavna_cena || 0) <= max);
    }
    if (filters.prodajna_cena_min) {
      const min = parseFloat(filters.prodajna_cena_min.replace(',', '.'));
      result = result.filter(a => (a.prodajna_cena || 0) >= min);
    }
    if (filters.prodajna_cena_max) {
      const max = parseFloat(filters.prodajna_cena_max.replace(',', '.'));
      result = result.filter(a => (a.prodajna_cena || 0) <= max);
    }
    if (filters.pdv) {
      result = result.filter(a => String(a.pdv || 20).includes(filters.pdv));
    }
    if (filters.svk) {
      result = result.filter(a => (a.svk || '').toLowerCase().includes(filters.svk.toLowerCase()));
    }
    if (filters.klasifikacija) {
      result = result.filter(a => (a.klasifikacija || '').toLowerCase().includes(filters.klasifikacija.toLowerCase()));
    }

    // Apply sorting
    result.sort((a, b) => {
      let aVal = a[sort.key];
      let bVal = b[sort.key];

      // Handle null/undefined
      if (aVal == null) aVal = '';
      if (bVal == null) bVal = '';

      // Numeric sorting for price fields
      if (['nabavna_cena', 'prodajna_cena', 'pdv', 'kg_jm', 'kolicina_za_masu'].includes(sort.key)) {
        aVal = parseFloat(aVal) || 0;
        bVal = parseFloat(bVal) || 0;
      } else {
        // String sorting (case insensitive)
        aVal = String(aVal).toLowerCase();
        bVal = String(bVal).toLowerCase();
      }

      if (aVal < bVal) return sort.direction === 'asc' ? -1 : 1;
      if (aVal > bVal) return sort.direction === 'asc' ? 1 : -1;
      return 0;
    });

    return result;
  }, [artikli, filters, sort]);

  const handleSort = (key) => {
    setSort(prev => ({
      key,
      direction: prev.key === key && prev.direction === 'asc' ? 'desc' : 'asc'
    }));
  };

  const clearFilters = () => {
    setFilters({
      sifra: '',
      naziv: '',
      jedinica_mere: '',
      nabavna_cena_min: '',
      nabavna_cena_max: '',
      prodajna_cena_min: '',
      prodajna_cena_max: '',
      pdv: '',
      svk: '',
      klasifikacija: ''
    });
  };

  const hasActiveFilters = Object.values(filters).some(v => v !== '');

  const fetchArtikli = async () => {
    try {
      const response = await api.get('/artikli');
      setArtikli(response.data);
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
    <div data-testid="artikli-page" className="h-full flex flex-col">
      {/* Fixed Header */}
      <div className="flex-shrink-0 pb-4">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-3xl font-bold text-gray-900">Šifarnik artikala</h2>
          <div className="flex space-x-2">
            {isCompanyAdmin() && (
              <button
                type="button"
                onClick={() => setShowImportDialog(true)}
                className="bg-purple-600 text-white px-3 py-2 rounded hover:bg-purple-700 text-sm"
                data-testid="import-button"
              >
                Uvoz
              </button>
            )}
            <button type="button" onClick={handleExcelClick} className="bg-green-600 text-white px-3 py-2 rounded hover:bg-green-700 text-sm">
              Excel
            </button>
            <button type="button" onClick={handleJsonClick} className="bg-gray-600 text-white px-3 py-2 rounded hover:bg-gray-700 text-sm">
              JSON
            </button>
            <button type="button" onClick={handlePdfClick} className="bg-red-600 text-white px-3 py-2 rounded hover:bg-red-700 text-sm">
              PDF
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

        {/* Filter Controls */}
        <div className="flex items-center gap-4 mb-2">
          <button
            onClick={() => setShowFilters(!showFilters)}
            className={`flex items-center gap-2 px-3 py-2 rounded border ${showFilters ? 'bg-blue-50 border-blue-300 text-blue-700' : 'bg-white border-gray-300 text-gray-700'} hover:bg-gray-50`}
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.293A1 1 0 013 6.586V4z" />
            </svg>
            Filteri
            {hasActiveFilters && (
              <span className="bg-blue-600 text-white text-xs px-1.5 py-0.5 rounded-full">!</span>
            )}
          </button>
          
          {hasActiveFilters && (
            <button
              onClick={clearFilters}
              className="text-sm text-red-600 hover:text-red-800"
            >
              Obriši filtere
            </button>
          )}

          <div className="flex-1" />
          
          <span className="text-sm text-gray-500">
            Prikazano: <strong>{filteredAndSortedArtikli.length}</strong> od {artikli.length} artikala
          </span>
        </div>
      </div>

      <ImportDialog
        isOpen={showImportDialog}
        onClose={() => setShowImportDialog(false)}
        onSuccess={fetchArtikli}
        entityName="artikal"
        apiEndpoint="/artikli"
        requiredFields={artikliRequiredFields}
        optionalFields={artikliOptionalFields}
      />

      {/* Scrollable Table */}
      <div className="flex-1 overflow-auto bg-white shadow rounded-lg">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50 sticky top-0 z-10">
            {/* Sort Headers */}
            <tr>
              <SortableHeader label="Šifra" sortKey="sifra" currentSort={sort} onSort={handleSort} />
              <SortableHeader label="Naziv" sortKey="naziv" currentSort={sort} onSort={handleSort} />
              <SortableHeader label="JM" sortKey="jedinica_mere" currentSort={sort} onSort={handleSort} />
              <SortableHeader label="Nabavna cena" sortKey="nabavna_cena" currentSort={sort} onSort={handleSort} align="right" />
              <SortableHeader label="Prodajna cena" sortKey="prodajna_cena" currentSort={sort} onSort={handleSort} align="right" />
              <SortableHeader label="PDV%" sortKey="pdv" currentSort={sort} onSort={handleSort} align="right" />
              <SortableHeader label="Kg/JM" sortKey="kg_jm" currentSort={sort} onSort={handleSort} align="right" />
              <SortableHeader label="Klasifikacija" sortKey="klasifikacija" currentSort={sort} onSort={handleSort} />
              <SortableHeader label="SVK" sortKey="svk" currentSort={sort} onSort={handleSort} />
              <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase bg-gray-50">Akcije</th>
            </tr>
            
            {/* Filter Row */}
            {showFilters && (
              <tr className="bg-gray-100">
                <th className="px-2 py-2">
                  <FilterInput 
                    value={filters.sifra} 
                    onChange={(v) => setFilters({...filters, sifra: v})}
                    placeholder="Filtriraj..."
                  />
                </th>
                <th className="px-2 py-2">
                  <FilterInput 
                    value={filters.naziv} 
                    onChange={(v) => setFilters({...filters, naziv: v})}
                    placeholder="Filtriraj..."
                  />
                </th>
                <th className="px-2 py-2">
                  <FilterInput 
                    value={filters.jedinica_mere} 
                    onChange={(v) => setFilters({...filters, jedinica_mere: v})}
                    placeholder="JM..."
                  />
                </th>
                <th className="px-2 py-2">
                  <div className="flex gap-1">
                    <FilterInput 
                      value={filters.nabavna_cena_min} 
                      onChange={(v) => setFilters({...filters, nabavna_cena_min: v})}
                      placeholder="Od"
                    />
                    <FilterInput 
                      value={filters.nabavna_cena_max} 
                      onChange={(v) => setFilters({...filters, nabavna_cena_max: v})}
                      placeholder="Do"
                    />
                  </div>
                </th>
                <th className="px-2 py-2">
                  <div className="flex gap-1">
                    <FilterInput 
                      value={filters.prodajna_cena_min} 
                      onChange={(v) => setFilters({...filters, prodajna_cena_min: v})}
                      placeholder="Od"
                    />
                    <FilterInput 
                      value={filters.prodajna_cena_max} 
                      onChange={(v) => setFilters({...filters, prodajna_cena_max: v})}
                      placeholder="Do"
                    />
                  </div>
                </th>
                <th className="px-2 py-2">
                  <FilterInput 
                    value={filters.pdv} 
                    onChange={(v) => setFilters({...filters, pdv: v})}
                    placeholder="PDV..."
                  />
                </th>
                <th className="px-2 py-2">
                  {/* Kg/JM - no filter needed */}
                </th>
                <th className="px-2 py-2">
                  <FilterInput 
                    value={filters.klasifikacija} 
                    onChange={(v) => setFilters({...filters, klasifikacija: v})}
                    placeholder="Klasa..."
                  />
                </th>
                <th className="px-2 py-2">
                  <FilterInput 
                    value={filters.svk} 
                    onChange={(v) => setFilters({...filters, svk: v})}
                    placeholder="SVK..."
                  />
                </th>
                <th className="px-2 py-2 bg-gray-100"></th>
              </tr>
            )}
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {filteredAndSortedArtikli.length === 0 ? (
              <tr>
                <td colSpan="10" className="px-6 py-4 text-center text-gray-500">
                  {hasActiveFilters ? 'Nema artikala koji odgovaraju filterima' : 'Nema artikala'}
                </td>
              </tr>
            ) : (
              filteredAndSortedArtikli.map((artikal) => (
                <tr key={artikal.id} className="hover:bg-gray-50">
                  <td className="px-4 py-3 whitespace-nowrap font-medium text-sm">{artikal.sifra}</td>
                  <td className="px-4 py-3 text-sm">{artikal.naziv}</td>
                  <td className="px-4 py-3 whitespace-nowrap text-sm">{artikal.jedinica_mere}</td>
                  <td className="px-4 py-3 whitespace-nowrap text-right text-sm">{formatCurrency(artikal.nabavna_cena || 0)}</td>
                  <td className="px-4 py-3 whitespace-nowrap text-right text-sm">{formatCurrency(artikal.prodajna_cena || 0)}</td>
                  <td className="px-4 py-3 whitespace-nowrap text-right text-sm">{formatPdv(artikal.pdv)}</td>
                  <td className="px-4 py-3 whitespace-nowrap text-right text-sm">{formatCurrency(artikal.kg_jm || 0)}</td>
                  <td className="px-4 py-3 whitespace-nowrap text-sm">{artikal.klasifikacija || '-'}</td>
                  <td className="px-4 py-3 whitespace-nowrap text-sm">
                    {artikal.svk ? (
                      <span className="px-2 py-1 text-xs rounded bg-blue-100 text-blue-800">
                        {artikal.svk === '1' ? '1-Roba' :
                         artikal.svk === '2' ? '2-Materijal' :
                         artikal.svk === '6' ? '6-Rez.delovi' :
                         artikal.svk === '9' ? '9-Got.proizvodi' : artikal.svk}
                      </span>
                    ) : '-'}
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap text-right text-sm">
                    <button
                      onClick={() => handleEdit(artikal)}
                      className="text-blue-600 hover:text-blue-900 mr-3"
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

      {/* Modal for Add/Edit */}
      {showModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 max-w-2xl w-full mx-4 max-h-[90vh] overflow-y-auto">
            <h3 className="text-lg font-bold mb-4">
              {editingArtikal ? 'Izmeni artikal' : 'Dodaj novi artikal'}
            </h3>
            
            {error && <div className="mb-4 p-3 bg-red-100 text-red-700 rounded">{error}</div>}
            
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
                    data-testid="artikal-sifra-input"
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
                    data-testid="artikal-naziv-input"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Jedinica mere</label>
                  <select
                    className="w-full border border-gray-300 rounded px-3 py-2"
                    value={formData.jedinica_mere}
                    onChange={(e) => setFormData({ ...formData, jedinica_mere: e.target.value })}
                  >
                    <option value="kom">kom</option>
                    <option value="kg">kg</option>
                    <option value="l">l</option>
                    <option value="m">m</option>
                    <option value="m2">m²</option>
                    <option value="m3">m³</option>
                    <option value="pak">pak</option>
                    <option value="set">set</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Klasifikacija</label>
                  <input
                    type="text"
                    className="w-full border border-gray-300 rounded px-3 py-2"
                    value={formData.klasifikacija}
                    onChange={(e) => setFormData({ ...formData, klasifikacija: e.target.value })}
                    placeholder="Šifra klasifikacije"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Nabavna cena (RSD)</label>
                  <input
                    type="text"
                    className="w-full border border-gray-300 rounded px-3 py-2"
                    value={formData.nabavna_cena}
                    onChange={(e) => {
                      if (validateNumberInput(e.target.value)) {
                        setFormData({ ...formData, nabavna_cena: e.target.value });
                      }
                    }}
                    onBlur={(e) => {
                      const parsed = parseNumber(e.target.value);
                      if (!isNaN(parsed)) {
                        setFormData({ ...formData, nabavna_cena: formatCurrency(parsed) });
                      }
                    }}
                    placeholder="npr. 1.000,00"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Prodajna cena (RSD)</label>
                  <input
                    type="text"
                    className="w-full border border-gray-300 rounded px-3 py-2"
                    value={formData.prodajna_cena}
                    onChange={(e) => {
                      if (validateNumberInput(e.target.value)) {
                        setFormData({ ...formData, prodajna_cena: e.target.value });
                      }
                    }}
                    onBlur={(e) => {
                      const parsed = parseNumber(e.target.value);
                      if (!isNaN(parsed)) {
                        setFormData({ ...formData, prodajna_cena: formatCurrency(parsed) });
                      }
                    }}
                    placeholder="npr. 2.000,00"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">PDV%</label>
                  <input
                    type="text"
                    className="w-full border border-gray-300 rounded px-3 py-2"
                    value={formData.pdv}
                    onChange={(e) => {
                      if (validateNumberInput(e.target.value)) {
                        setFormData({ ...formData, pdv: e.target.value });
                      }
                    }}
                    placeholder="npr. 20"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">SVK</label>
                  <select
                    className="w-full border border-gray-300 rounded px-3 py-2"
                    value={formData.svk}
                    onChange={(e) => setFormData({ ...formData, svk: e.target.value })}
                  >
                    <option value="">-- Izaberi --</option>
                    <option value="1">1 - Roba</option>
                    <option value="2">2 - Materijal</option>
                    <option value="6">6 - Rezervni delovi</option>
                    <option value="9">9 - Gotovi proizvodi</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Kg/JM</label>
                  <input
                    type="text"
                    className="w-full border border-gray-300 rounded px-3 py-2"
                    value={formData.kg_jm}
                    onChange={(e) => {
                      if (validateNumberInput(e.target.value)) {
                        setFormData({ ...formData, kg_jm: e.target.value });
                      }
                    }}
                    placeholder="npr. 0,5"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Količina za masu</label>
                  <input
                    type="text"
                    className="w-full border border-gray-300 rounded px-3 py-2"
                    value={formData.kolicina_za_masu}
                    onChange={(e) => {
                      if (validateNumberInput(e.target.value)) {
                        setFormData({ ...formData, kolicina_za_masu: e.target.value });
                      }
                    }}
                    placeholder="npr. 1"
                  />
                </div>
                <div className="col-span-2">
                  <label className="block text-sm font-medium text-gray-700 mb-1">Opis</label>
                  <textarea
                    className="w-full border border-gray-300 rounded px-3 py-2"
                    value={formData.opis}
                    onChange={(e) => setFormData({ ...formData, opis: e.target.value })}
                    rows={2}
                  />
                </div>
              </div>
              
              <div className="flex justify-end space-x-3 mt-6">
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
                  {editingArtikal ? 'Sačuvaj' : 'Dodaj'}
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
