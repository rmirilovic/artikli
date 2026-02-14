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

const OrganizacioneJedinice = () => {
  const { isCompanyAdmin } = useAuth();
  const [jedinice, setJedinice] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [showImportDialog, setShowImportDialog] = useState(false);
  const [editingJedinica, setEditingJedinica] = useState(null);
  const [showFilters, setShowFilters] = useState(false);
  const [formData, setFormData] = useState({
    sifra: '',
    naziv: '',
    opis: ''
  });
  const [error, setError] = useState('');

  // Filters state
  const [filters, setFilters] = useState({
    sifra: '',
    naziv: '',
    opis: ''
  });

  // Sort state
  const [sort, setSort] = useState({ key: 'sifra', direction: 'asc' });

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

  // Filtered and sorted data
  const filteredAndSortedJedinice = useMemo(() => {
    let result = [...jedinice];

    // Apply filters
    if (filters.sifra) {
      result = result.filter(j => j.sifra.toLowerCase().includes(filters.sifra.toLowerCase()));
    }
    if (filters.naziv) {
      result = result.filter(j => j.naziv.toLowerCase().includes(filters.naziv.toLowerCase()));
    }
    if (filters.opis) {
      result = result.filter(j => (j.opis || '').toLowerCase().includes(filters.opis.toLowerCase()));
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
  }, [jedinice, filters, sort]);

  const handleSort = (key) => {
    setSort(prev => ({
      key,
      direction: prev.key === key && prev.direction === 'asc' ? 'desc' : 'asc'
    }));
  };

  const clearFilters = () => {
    setFilters({ sifra: '', naziv: '', opis: '' });
  };

  const hasActiveFilters = Object.values(filters).some(v => v !== '');

  const fetchJedinice = async () => {
    try {
      const response = await api.get('/organizacione-jedinice');
      setJedinice(response.data);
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
      setError(err.response?.data?.detail || 'Greška pri čuvanju');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Da li ste sigurni da želite obrisati ovu organizacionu jedinicu?')) return;

    try {
      await api.delete(`/organizacione-jedinice/${id}`);
      fetchJedinice();
    } catch (err) {
      alert(err.response?.data?.detail || 'Greška pri brisanju');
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
    setFormData({ sifra: '', naziv: '', opis: '' });
    setEditingJedinica(null);
    setError('');
  };

  if (loading) {
    return <div className="flex items-center justify-center h-64"><div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div></div>;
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
    <div data-testid="org-jedinice-page" className="h-full flex flex-col">
      {/* Fixed Header */}
      <div className="flex-shrink-0 pb-4">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-3xl font-bold text-gray-900">Organizacione jedinice</h2>
          <div className="flex space-x-2">
            {isCompanyAdmin() && (
              <button type="button" onClick={() => setShowImportDialog(true)} className="bg-purple-600 text-white px-3 py-2 rounded hover:bg-purple-700 text-sm">Uvoz</button>
            )}
            <button type="button" onClick={handleExcelClick} className="bg-green-600 text-white px-3 py-2 rounded hover:bg-green-700 text-sm">Excel</button>
            <button type="button" onClick={handleJsonClick} className="bg-gray-600 text-white px-3 py-2 rounded hover:bg-gray-700 text-sm">JSON</button>
            <button type="button" onClick={handlePdfClick} className="bg-red-600 text-white px-3 py-2 rounded hover:bg-red-700 text-sm">PDF</button>
            <button type="button" onClick={() => setShowModal(true)} className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700" data-testid="add-jedinica-button">+ Dodaj jedinicu</button>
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
            Prikazano: <strong>{filteredAndSortedJedinice.length}</strong> od {jedinice.length} jedinica
          </span>
        </div>
      </div>

      <ImportDialog
        isOpen={showImportDialog}
        onClose={() => setShowImportDialog(false)}
        onSuccess={fetchJedinice}
        entityName="organizaciona jedinica"
        apiEndpoint="/organizacione-jedinice"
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
              <SortableHeader label="Opis" sortKey="opis" currentSort={sort} onSort={handleSort} />
              <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase bg-gray-50">Akcije</th>
            </tr>
            {showFilters && (
              <tr className="bg-gray-100">
                <th className="px-2 py-2"><FilterInput value={filters.sifra} onChange={(v) => setFilters({...filters, sifra: v})} placeholder="Filtriraj..." /></th>
                <th className="px-2 py-2"><FilterInput value={filters.naziv} onChange={(v) => setFilters({...filters, naziv: v})} placeholder="Filtriraj..." /></th>
                <th className="px-2 py-2"><FilterInput value={filters.opis} onChange={(v) => setFilters({...filters, opis: v})} placeholder="Filtriraj..." /></th>
                <th className="px-2 py-2 bg-gray-100"></th>
              </tr>
            )}
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {filteredAndSortedJedinice.length === 0 ? (
              <tr><td colSpan="4" className="px-6 py-4 text-center text-gray-500">{hasActiveFilters ? 'Nema jedinica koje odgovaraju filterima' : 'Nema organizacionih jedinica'}</td></tr>
            ) : (
              filteredAndSortedJedinice.map((jedinica) => (
                <tr key={jedinica.id} className="hover:bg-gray-50">
                  <td className="px-4 py-3 whitespace-nowrap font-medium text-sm">{jedinica.sifra}</td>
                  <td className="px-4 py-3 text-sm">{jedinica.naziv}</td>
                  <td className="px-4 py-3 text-sm text-gray-500">{jedinica.opis || '-'}</td>
                  <td className="px-4 py-3 whitespace-nowrap text-right text-sm">
                    <button onClick={() => handleEdit(jedinica)} className="text-blue-600 hover:text-blue-900 mr-3">Izmeni</button>
                    <button onClick={() => handleDelete(jedinica.id)} className="text-red-600 hover:text-red-900">Obriši</button>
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
          <div className="bg-white rounded-lg p-6 max-w-md w-full mx-4">
            <h3 className="text-lg font-bold mb-4">{editingJedinica ? 'Izmeni organizacionu jedinicu' : 'Dodaj novu organizacionu jedinicu'}</h3>
            {error && <div className="mb-4 p-3 bg-red-100 text-red-700 rounded">{error}</div>}
            <form onSubmit={handleSubmit}>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Šifra *</label>
                  <input type="text" required className="w-full border border-gray-300 rounded px-3 py-2" value={formData.sifra} onChange={(e) => setFormData({ ...formData, sifra: e.target.value })} />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Naziv *</label>
                  <input type="text" required className="w-full border border-gray-300 rounded px-3 py-2" value={formData.naziv} onChange={(e) => setFormData({ ...formData, naziv: e.target.value })} />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Opis</label>
                  <textarea className="w-full border border-gray-300 rounded px-3 py-2" value={formData.opis} onChange={(e) => setFormData({ ...formData, opis: e.target.value })} rows={3} />
                </div>
              </div>
              <div className="flex justify-end space-x-3 mt-6">
                <button type="button" onClick={() => { setShowModal(false); resetForm(); }} className="px-4 py-2 text-gray-700 bg-gray-200 rounded hover:bg-gray-300">Otkaži</button>
                <button type="submit" className="px-4 py-2 text-white bg-blue-600 rounded hover:bg-blue-700">{editingJedinica ? 'Sačuvaj' : 'Dodaj'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default OrganizacioneJedinice;
