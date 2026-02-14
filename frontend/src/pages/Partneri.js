import React, { useState, useEffect, useMemo } from 'react';
import api from '../utils/api';
import ImportDialog from '../components/ImportDialog';
import { useAuth } from '../context/AuthContext';

// Sortable Header Component
const SortableHeader = ({ label, sortKey, currentSort, onSort, align = 'left' }) => {
  const isActive = currentSort.key === sortKey;
  const isAsc = currentSort.direction === 'asc';
  
  return (
    <th 
      className={`px-4 py-3 text-${align} text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100 select-none bg-gray-50`}
      onClick={() => onSort(sortKey)}
    >
      <div className={`flex items-center ${align === 'right' ? 'justify-end' : ''} gap-1`}>
        <span>{label}</span>
        <div className="flex flex-col">
          <svg className={`w-3 h-3 ${isActive && isAsc ? 'text-blue-600' : 'text-gray-300'}`} fill="currentColor" viewBox="0 0 24 24">
            <path d="M7 14l5-5 5 5H7z"/>
          </svg>
          <svg className={`w-3 h-3 -mt-1 ${isActive && !isAsc ? 'text-blue-600' : 'text-gray-300'}`} fill="currentColor" viewBox="0 0 24 24">
            <path d="M7 10l5 5 5-5H7z"/>
          </svg>
        </div>
      </div>
    </th>
  );
};

// Filter Input Component
const FilterInput = ({ value, onChange, placeholder }) => (
  <input
    type="text"
    value={value}
    onChange={(e) => onChange(e.target.value)}
    placeholder={placeholder}
    className="w-full px-2 py-1 text-xs border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500"
  />
);

const Partneri = () => {
  const { isCompanyAdmin } = useAuth();
  const [partneri, setPartneri] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [showImportDialog, setShowImportDialog] = useState(false);
  const [editingPartner, setEditingPartner] = useState(null);
  const [showFilters, setShowFilters] = useState(false);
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

  // Filters state
  const [filters, setFilters] = useState({
    sifra: '',
    naziv: '',
    pib: '',
    grad: '',
    tip: ''
  });

  // Sort state
  const [sort, setSort] = useState({ key: 'sifra', direction: 'asc' });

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

  // Filtered and sorted data
  const filteredAndSortedPartneri = useMemo(() => {
    let result = [...partneri];

    // Apply filters
    if (filters.sifra) {
      result = result.filter(p => p.sifra.toLowerCase().includes(filters.sifra.toLowerCase()));
    }
    if (filters.naziv) {
      result = result.filter(p => p.naziv.toLowerCase().includes(filters.naziv.toLowerCase()));
    }
    if (filters.pib) {
      result = result.filter(p => (p.pib || '').includes(filters.pib));
    }
    if (filters.grad) {
      result = result.filter(p => (p.grad || '').toLowerCase().includes(filters.grad.toLowerCase()));
    }
    if (filters.tip) {
      result = result.filter(p => (p.tip || '').toLowerCase().includes(filters.tip.toLowerCase()));
    }

    // Apply sorting
    result.sort((a, b) => {
      let aVal = a[sort.key] || '';
      let bVal = b[sort.key] || '';
      aVal = String(aVal).toLowerCase();
      bVal = String(bVal).toLowerCase();

      if (aVal < bVal) return sort.direction === 'asc' ? -1 : 1;
      if (aVal > bVal) return sort.direction === 'asc' ? 1 : -1;
      return 0;
    });

    return result;
  }, [partneri, filters, sort]);

  const handleSort = (key) => {
    setSort(prev => ({
      key,
      direction: prev.key === key && prev.direction === 'asc' ? 'desc' : 'asc'
    }));
  };

  const clearFilters = () => {
    setFilters({ sifra: '', naziv: '', pib: '', grad: '', tip: '' });
  };

  const hasActiveFilters = Object.values(filters).some(v => v !== '');

  const fetchPartneri = async () => {
    try {
      const response = await api.get('/partneri');
      setPartneri(response.data);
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
      tip: partner.tip || 'oba'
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
    return <div className="flex items-center justify-center h-64"><div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div></div>;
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

  const getTipBadge = (tip) => {
    switch (tip) {
      case 'kupac':
        return <span className="px-2 py-1 text-xs bg-green-100 text-green-800 rounded">Kupac</span>;
      case 'dobavljac':
        return <span className="px-2 py-1 text-xs bg-blue-100 text-blue-800 rounded">Dobavljač</span>;
      case 'oba':
        return <span className="px-2 py-1 text-xs bg-purple-100 text-purple-800 rounded">Kupac/Dobavljač</span>;
      default:
        return <span className="px-2 py-1 text-xs bg-gray-100 text-gray-800 rounded">{tip}</span>;
    }
  };

  return (
    <div data-testid="partneri-page" className="h-full flex flex-col">
      {/* Fixed Header */}
      <div className="flex-shrink-0 pb-4">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-3xl font-bold text-gray-900">Poslovni partneri</h2>
          <div className="flex space-x-2">
            {isCompanyAdmin() && (
              <button type="button" onClick={() => setShowImportDialog(true)} className="bg-purple-600 text-white px-3 py-2 rounded hover:bg-purple-700 text-sm">
                Uvoz
              </button>
            )}
            <button type="button" onClick={handleExcelClick} className="bg-green-600 text-white px-3 py-2 rounded hover:bg-green-700 text-sm">Excel</button>
            <button type="button" onClick={handleJsonClick} className="bg-gray-600 text-white px-3 py-2 rounded hover:bg-gray-700 text-sm">JSON</button>
            <button type="button" onClick={handlePdfClick} className="bg-red-600 text-white px-3 py-2 rounded hover:bg-red-700 text-sm">PDF</button>
            <button type="button" onClick={() => setShowModal(true)} className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700" data-testid="add-partner-button">
              + Dodaj partnera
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
            {hasActiveFilters && <span className="bg-blue-600 text-white text-xs px-1.5 py-0.5 rounded-full">!</span>}
          </button>
          {hasActiveFilters && (
            <button onClick={clearFilters} className="text-sm text-red-600 hover:text-red-800">Obriši filtere</button>
          )}
          <div className="flex-1" />
          <span className="text-sm text-gray-500">
            Prikazano: <strong>{filteredAndSortedPartneri.length}</strong> od {partneri.length} partnera
          </span>
        </div>
      </div>

      <ImportDialog
        isOpen={showImportDialog}
        onClose={() => setShowImportDialog(false)}
        onSuccess={fetchPartneri}
        entityName="partner"
        apiEndpoint="/partneri"
        requiredFields={requiredFields}
        optionalFields={optionalFields}
      />

      {/* Scrollable Table */}
      <div className="flex-1 overflow-auto bg-white shadow rounded-lg">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50 sticky top-0 z-10">
            <tr>
              <SortableHeader label="Šifra" sortKey="sifra" currentSort={sort} onSort={handleSort} />
              <SortableHeader label="Naziv" sortKey="naziv" currentSort={sort} onSort={handleSort} />
              <SortableHeader label="PIB" sortKey="pib" currentSort={sort} onSort={handleSort} />
              <SortableHeader label="Grad" sortKey="grad" currentSort={sort} onSort={handleSort} />
              <SortableHeader label="Telefon" sortKey="telefon" currentSort={sort} onSort={handleSort} />
              <SortableHeader label="Tip" sortKey="tip" currentSort={sort} onSort={handleSort} />
              <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase bg-gray-50">Akcije</th>
            </tr>
            {showFilters && (
              <tr className="bg-gray-100">
                <th className="px-2 py-2"><FilterInput value={filters.sifra} onChange={(v) => setFilters({...filters, sifra: v})} placeholder="Filtriraj..." /></th>
                <th className="px-2 py-2"><FilterInput value={filters.naziv} onChange={(v) => setFilters({...filters, naziv: v})} placeholder="Filtriraj..." /></th>
                <th className="px-2 py-2"><FilterInput value={filters.pib} onChange={(v) => setFilters({...filters, pib: v})} placeholder="PIB..." /></th>
                <th className="px-2 py-2"><FilterInput value={filters.grad} onChange={(v) => setFilters({...filters, grad: v})} placeholder="Grad..." /></th>
                <th className="px-2 py-2"></th>
                <th className="px-2 py-2">
                  <select value={filters.tip} onChange={(e) => setFilters({...filters, tip: e.target.value})} className="w-full px-2 py-1 text-xs border border-gray-300 rounded">
                    <option value="">Svi</option>
                    <option value="kupac">Kupac</option>
                    <option value="dobavljac">Dobavljač</option>
                    <option value="oba">Oba</option>
                  </select>
                </th>
                <th className="px-2 py-2 bg-gray-100"></th>
              </tr>
            )}
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {filteredAndSortedPartneri.length === 0 ? (
              <tr><td colSpan="7" className="px-6 py-4 text-center text-gray-500">{hasActiveFilters ? 'Nema partnera koji odgovaraju filterima' : 'Nema partnera'}</td></tr>
            ) : (
              filteredAndSortedPartneri.map((partner) => (
                <tr key={partner.id} className="hover:bg-gray-50">
                  <td className="px-4 py-3 whitespace-nowrap font-medium text-sm">{partner.sifra}</td>
                  <td className="px-4 py-3 text-sm">{partner.naziv}</td>
                  <td className="px-4 py-3 whitespace-nowrap text-sm">{partner.pib || '-'}</td>
                  <td className="px-4 py-3 whitespace-nowrap text-sm">{partner.grad || '-'}</td>
                  <td className="px-4 py-3 whitespace-nowrap text-sm">{partner.telefon || '-'}</td>
                  <td className="px-4 py-3 whitespace-nowrap text-sm">{getTipBadge(partner.tip)}</td>
                  <td className="px-4 py-3 whitespace-nowrap text-right text-sm">
                    <button onClick={() => handleEdit(partner)} className="text-blue-600 hover:text-blue-900 mr-3">Izmeni</button>
                    <button onClick={() => handleDelete(partner.id)} className="text-red-600 hover:text-red-900">Obriši</button>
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
          <div className="bg-white rounded-lg p-6 max-w-2xl w-full mx-4 max-h-[90vh] overflow-y-auto">
            <h3 className="text-lg font-bold mb-4">{editingPartner ? 'Izmeni partnera' : 'Dodaj novog partnera'}</h3>
            {error && <div className="mb-4 p-3 bg-red-100 text-red-700 rounded">{error}</div>}
            <form onSubmit={handleSubmit}>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Šifra *</label>
                  <input type="text" required className="w-full border border-gray-300 rounded px-3 py-2" value={formData.sifra} onChange={(e) => setFormData({ ...formData, sifra: e.target.value })} />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Naziv *</label>
                  <input type="text" required className="w-full border border-gray-300 rounded px-3 py-2" value={formData.naziv} onChange={(e) => setFormData({ ...formData, naziv: e.target.value })} />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">PIB</label>
                  <input type="text" className="w-full border border-gray-300 rounded px-3 py-2" value={formData.pib} onChange={(e) => setFormData({ ...formData, pib: e.target.value })} />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Matični broj</label>
                  <input type="text" className="w-full border border-gray-300 rounded px-3 py-2" value={formData.maticni_broj} onChange={(e) => setFormData({ ...formData, maticni_broj: e.target.value })} />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Adresa</label>
                  <input type="text" className="w-full border border-gray-300 rounded px-3 py-2" value={formData.adresa} onChange={(e) => setFormData({ ...formData, adresa: e.target.value })} />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Grad</label>
                  <input type="text" className="w-full border border-gray-300 rounded px-3 py-2" value={formData.grad} onChange={(e) => setFormData({ ...formData, grad: e.target.value })} />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Poštanski broj</label>
                  <input type="text" className="w-full border border-gray-300 rounded px-3 py-2" value={formData.postanski_broj} onChange={(e) => setFormData({ ...formData, postanski_broj: e.target.value })} />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Telefon</label>
                  <input type="text" className="w-full border border-gray-300 rounded px-3 py-2" value={formData.telefon} onChange={(e) => setFormData({ ...formData, telefon: e.target.value })} />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
                  <input type="email" className="w-full border border-gray-300 rounded px-3 py-2" value={formData.email} onChange={(e) => setFormData({ ...formData, email: e.target.value })} />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Tip</label>
                  <select className="w-full border border-gray-300 rounded px-3 py-2" value={formData.tip} onChange={(e) => setFormData({ ...formData, tip: e.target.value })}>
                    <option value="kupac">Kupac</option>
                    <option value="dobavljac">Dobavljač</option>
                    <option value="oba">Kupac i Dobavljač</option>
                  </select>
                </div>
              </div>
              <div className="flex justify-end space-x-3 mt-6">
                <button type="button" onClick={() => { setShowModal(false); resetForm(); }} className="px-4 py-2 text-gray-700 bg-gray-200 rounded hover:bg-gray-300">Otkaži</button>
                <button type="submit" className="px-4 py-2 text-white bg-blue-600 rounded hover:bg-blue-700">{editingPartner ? 'Sačuvaj' : 'Dodaj'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Partneri;
