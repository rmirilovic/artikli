import React, { useState, useEffect, useMemo } from 'react';
import api from '../utils/api';
import ImportDialog from '../components/ImportDialog';
import { useAuth } from '../context/AuthContext';

// TreeView Node Component
const TreeNode = ({ 
  node, 
  childrenMap, 
  level, 
  expandedNodes, 
  toggleNode, 
  onEdit, 
  onDelete,
  getNazivNadklase 
}) => {
  const hasChildren = childrenMap[node.sifra] && childrenMap[node.sifra].length > 0;
  const isExpanded = expandedNodes.has(node.sifra);
  const children = childrenMap[node.sifra] || [];

  return (
    <>
      <tr className="hover:bg-gray-50 transition-colors">
        <td className="px-6 py-3 whitespace-nowrap text-sm font-medium text-gray-900">
          <div className="flex items-center" style={{ paddingLeft: `${level * 24}px` }}>
            {hasChildren ? (
              <button
                onClick={() => toggleNode(node.sifra)}
                className="mr-2 w-5 h-5 flex items-center justify-center text-gray-500 hover:text-gray-700 hover:bg-gray-200 rounded"
                data-testid={`toggle-${node.sifra}`}
              >
                {isExpanded ? (
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                  </svg>
                ) : (
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                  </svg>
                )}
              </button>
            ) : (
              <span className="mr-2 w-5 h-5 flex items-center justify-center text-gray-300">
                <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 24 24">
                  <circle cx="12" cy="12" r="4" />
                </svg>
              </span>
            )}
            <span className={hasChildren ? 'font-semibold' : ''}>{node.sifra}</span>
          </div>
        </td>
        <td className="px-6 py-3 text-sm text-gray-900">
          <span className={hasChildren ? 'font-semibold' : ''}>{node.naziv}</span>
          {hasChildren && (
            <span className="ml-2 text-xs text-gray-400">
              ({children.length} podklasa)
            </span>
          )}
        </td>
        <td className="px-6 py-3 whitespace-nowrap text-sm text-gray-500">
          {node.nadklasa ? (
            <span className="text-gray-600">{node.nadklasa}</span>
          ) : (
            <span className="text-gray-400">-</span>
          )}
        </td>
        <td className="px-6 py-3 whitespace-nowrap text-sm">
          {level === 0 ? (
            <span className="px-2 py-1 text-xs bg-green-100 text-green-800 rounded-full font-medium">
              Glavni nivo
            </span>
          ) : (
            <span className="px-2 py-1 text-xs bg-blue-100 text-blue-800 rounded-full">
              Nivo {level + 1}
            </span>
          )}
        </td>
        <td className="px-6 py-3 whitespace-nowrap text-right text-sm font-medium">
          <button
            onClick={() => onEdit(node)}
            className="text-indigo-600 hover:text-indigo-900 mr-4"
          >
            Izmeni
          </button>
          <button
            onClick={() => onDelete(node.id)}
            className="text-red-600 hover:text-red-900"
          >
            Obriši
          </button>
        </td>
      </tr>
      {isExpanded && children.map(child => (
        <TreeNode
          key={child.id}
          node={child}
          childrenMap={childrenMap}
          level={level + 1}
          expandedNodes={expandedNodes}
          toggleNode={toggleNode}
          onEdit={onEdit}
          onDelete={onDelete}
          getNazivNadklase={getNazivNadklase}
        />
      ))}
    </>
  );
};

const Klasifikacije = () => {
  const { isCompanyAdmin } = useAuth();
  const [klasifikacije, setKlasifikacije] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [showImportDialog, setShowImportDialog] = useState(false);
  const [editingKlasifikacija, setEditingKlasifikacija] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [error, setError] = useState('');
  const [expandedNodes, setExpandedNodes] = useState(new Set());
  const [viewMode, setViewMode] = useState('tree'); // 'tree' or 'flat'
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

  // Build hierarchy data
  const { rootKlasifikacije, childrenMap, allSifre } = useMemo(() => {
    const childrenMap = {};
    const allSifre = new Set();
    
    klasifikacije.forEach(k => {
      allSifre.add(k.sifra);
      if (k.nadklasa) {
        if (!childrenMap[k.nadklasa]) {
          childrenMap[k.nadklasa] = [];
        }
        childrenMap[k.nadklasa].push(k);
      }
    });

    // Sort children by sifra
    Object.keys(childrenMap).forEach(key => {
      childrenMap[key].sort((a, b) => a.sifra.localeCompare(b.sifra));
    });

    const rootKlasifikacije = klasifikacije
      .filter(k => !k.nadklasa)
      .sort((a, b) => a.sifra.localeCompare(b.sifra));

    return { rootKlasifikacije, childrenMap, allSifre };
  }, [klasifikacije]);

  // Filter for search
  const filteredRootKlasifikacije = useMemo(() => {
    if (!searchTerm) return rootKlasifikacije;
    
    const term = searchTerm.toLowerCase();
    
    // Find all matching items
    const matchingItems = klasifikacije.filter(k =>
      k.sifra.toLowerCase().includes(term) ||
      k.naziv.toLowerCase().includes(term)
    );

    // Get all ancestors of matching items
    const relevantSifre = new Set();
    matchingItems.forEach(item => {
      relevantSifre.add(item.sifra);
      // Add all ancestors
      let current = item;
      while (current.nadklasa) {
        relevantSifre.add(current.nadklasa);
        current = klasifikacije.find(k => k.sifra === current.nadklasa);
        if (!current) break;
      }
    });

    // Auto-expand when searching
    if (searchTerm) {
      setExpandedNodes(new Set(relevantSifre));
    }

    return rootKlasifikacije.filter(k => relevantSifre.has(k.sifra));
  }, [rootKlasifikacije, searchTerm, klasifikacije]);

  const toggleNode = (sifra) => {
    setExpandedNodes(prev => {
      const newSet = new Set(prev);
      if (newSet.has(sifra)) {
        newSet.delete(sifra);
      } else {
        newSet.add(sifra);
      }
      return newSet;
    });
  };

  const expandAll = () => {
    const allParentSifre = Object.keys(childrenMap);
    setExpandedNodes(new Set(allParentSifre));
  };

  const collapseAll = () => {
    setExpandedNodes(new Set());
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

  // Flat view filtered klasifikacije
  const filteredKlasifikacije = klasifikacije.filter(k =>
    k.sifra.toLowerCase().includes(searchTerm.toLowerCase()) ||
    k.naziv.toLowerCase().includes(searchTerm.toLowerCase())
  );

  if (loading) {
    return <div className="flex items-center justify-center h-64">
      <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
    </div>;
  }

  return (
    <div data-testid="klasifikacije-page" className="h-full flex flex-col">
      {/* Fixed Page Header */}
      <div className="flex-shrink-0 bg-gray-100 pb-4">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-3xl font-bold text-gray-900">Klasifikacija artikala</h2>
          <div className="flex space-x-2">
            {isCompanyAdmin() && (
              <button
                type="button"
                onClick={() => setShowImportDialog(true)}
                className="bg-purple-600 text-white px-3 py-2 rounded hover:bg-purple-700 text-sm cursor-pointer"
              >
                Uvoz
              </button>
            )}
            <button
              type="button"
              onClick={handleExcelClick}
              className="bg-green-600 text-white px-3 py-2 rounded hover:bg-green-700 text-sm cursor-pointer"
            >
              Excel
            </button>
            <button
              type="button"
              onClick={handleJsonClick}
              className="bg-gray-600 text-white px-3 py-2 rounded hover:bg-gray-700 text-sm cursor-pointer"
            >
              JSON
            </button>
            <button
              type="button"
              onClick={handlePdfClick}
              className="bg-red-600 text-white px-3 py-2 rounded hover:bg-red-700 text-sm cursor-pointer"
            >
              PDF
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

        {/* Controls */}
        <div className="flex flex-wrap gap-4 items-center">
          {/* Search */}
          <input
            type="text"
            placeholder="Pretraži po šifri ili nazivu..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="flex-1 min-w-[250px] max-w-md px-4 py-2 border rounded focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
          />
          
          {/* View Mode Toggle */}
          <div className="flex items-center bg-gray-200 rounded-lg p-1">
            <button
              onClick={() => setViewMode('tree')}
              className={`px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${
                viewMode === 'tree' 
                  ? 'bg-white text-blue-600 shadow-sm' 
                  : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              Stablo
            </button>
            <button
              onClick={() => setViewMode('flat')}
            className={`px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${
              viewMode === 'flat' 
                ? 'bg-white text-blue-600 shadow-sm' 
                : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            Lista
          </button>
        </div>

        {/* Expand/Collapse buttons - only in tree view */}
        {viewMode === 'tree' && (
          <div className="flex items-center space-x-2">
            <button
              onClick={expandAll}
              className="px-3 py-2 text-sm text-blue-600 hover:text-blue-800 hover:bg-blue-50 rounded border border-blue-300"
              title="Raširi sve"
            >
              Raširi sve
            </button>
            <button
              onClick={collapseAll}
              className="px-3 py-2 text-sm text-gray-600 hover:text-gray-800 hover:bg-gray-50 rounded border border-gray-300"
              title="Skupi sve"
            >
              Skupi sve
            </button>
          </div>
        )}

        {/* Stats */}
        <div className="text-sm text-gray-500">
          Ukupno: <span className="font-semibold">{klasifikacije.length}</span> klasifikacija
          {rootKlasifikacije.length > 0 && (
            <span className="ml-2">
              ({rootKlasifikacije.length} glavnih nivoa)
            </span>
          )}
        </div>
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

      {/* Scrollable Table Container */}
      <div className="flex-1 overflow-auto bg-white shadow rounded-lg">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50 sticky top-0 z-10">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider bg-gray-50">
                Šifra
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider bg-gray-50">
                Naziv
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider bg-gray-50">
                Nadklasa
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider bg-gray-50">
                Nivo
              </th>
              <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider bg-gray-50">
                Akcije
              </th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {viewMode === 'tree' ? (
              // Tree View
              filteredRootKlasifikacije.length === 0 ? (
                <tr>
                  <td colSpan="5" className="px-6 py-8 text-center text-gray-500">
                    {searchTerm ? 'Nema rezultata pretrage' : 'Nema klasifikacija'}
                  </td>
                </tr>
              ) : (
                filteredRootKlasifikacije.map(klasifikacija => (
                  <TreeNode
                    key={klasifikacija.id}
                    node={klasifikacija}
                    childrenMap={childrenMap}
                    level={0}
                    expandedNodes={expandedNodes}
                    toggleNode={toggleNode}
                    onEdit={handleEdit}
                    onDelete={handleDelete}
                    getNazivNadklase={getNazivNadklase}
                  />
                ))
              )
            ) : (
              // Flat View
              filteredKlasifikacije.length === 0 ? (
                <tr>
                  <td colSpan="5" className="px-6 py-8 text-center text-gray-500">
                    {searchTerm ? 'Nema rezultata pretrage' : 'Nema klasifikacija'}
                  </td>
                </tr>
              ) : (
                filteredKlasifikacije.map((klasifikacija) => (
                  <tr key={klasifikacija.id} className="hover:bg-gray-50">
                    <td className="px-6 py-3 whitespace-nowrap text-sm font-medium text-gray-900">
                      {klasifikacija.sifra}
                    </td>
                    <td className="px-6 py-3 text-sm text-gray-900">
                      {klasifikacija.naziv}
                    </td>
                    <td className="px-6 py-3 whitespace-nowrap text-sm text-gray-500">
                      {klasifikacija.nadklasa ? (
                        <span>{klasifikacija.nadklasa} - {getNazivNadklase(klasifikacija.nadklasa)}</span>
                      ) : (
                        <span className="text-gray-400">-</span>
                      )}
                    </td>
                    <td className="px-6 py-3 whitespace-nowrap text-sm">
                      {klasifikacija.nadklasa ? (
                        <span className="px-2 py-1 text-xs bg-blue-100 text-blue-800 rounded-full">Podklasa</span>
                      ) : (
                        <span className="px-2 py-1 text-xs bg-green-100 text-green-800 rounded-full font-medium">Glavni nivo</span>
                      )}
                    </td>
                    <td className="px-6 py-3 whitespace-nowrap text-right text-sm font-medium">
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
              )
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
                    .sort((a, b) => a.sifra.localeCompare(b.sifra))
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
