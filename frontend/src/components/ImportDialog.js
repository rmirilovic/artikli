import React, { useState, useRef } from 'react';
import api from '../utils/api';

const ImportDialog = ({ isOpen, onClose, onSuccess, entityName, apiEndpoint, requiredFields, optionalFields }) => {
  const [step, setStep] = useState(1);
  const [file, setFile] = useState(null);
  const [importType, setImportType] = useState('excel');
  const [excelHeaders, setExcelHeaders] = useState([]);
  const [columnMapping, setColumnMapping] = useState({});
  const [importing, setImporting] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const fileInputRef = useRef(null);

  const resetDialog = () => {
    setStep(1);
    setFile(null);
    setExcelHeaders([]);
    setColumnMapping({});
    setResult(null);
    setError('');
    setImporting(false);
  };

  const handleClose = () => {
    resetDialog();
    onClose();
  };

  const handleFileSelect = async (e) => {
    const selectedFile = e.target.files[0];
    if (!selectedFile) return;
    
    setFile(selectedFile);
    setError('');
    
    if (importType === 'excel') {
      const formData = new FormData();
      formData.append('file', selectedFile);
      
      try {
        const response = await api.post(apiEndpoint + '/import/excel-headers', formData, {
          headers: { 'Content-Type': 'multipart/form-data' }
        });
        const headers = response.data.headers;
        setExcelHeaders(headers);
        
        // Auto-map
        const autoMap = {};
        const allFieldsList = [...requiredFields, ...optionalFields];
        headers.forEach(h => {
          const found = allFieldsList.find(f => f.key.toLowerCase() === h.toLowerCase() || f.label.toLowerCase() === h.toLowerCase());
          if (found) autoMap[found.key] = h;
        });
        setColumnMapping(autoMap);
        setStep(2);
      } catch (err) {
        setError(err.response?.data?.detail || 'Greška');
      }
    } else {
      doImport(selectedFile);
    }
  };

  const doImport = async (uploadFile) => {
    setImporting(true);
    setStep(3);
    setError('');
    
    const formData = new FormData();
    formData.append('file', uploadFile || file);
    if (importType === 'excel') {
      formData.append('column_mapping', JSON.stringify(columnMapping));
    }
    
    try {
      const url = importType === 'excel' ? apiEndpoint + '/import/excel' : apiEndpoint + '/import/json';
      const response = await api.post(url, formData, { headers: { 'Content-Type': 'multipart/form-data' } });
      setResult(response.data);
      setStep(4);
      if (response.data.imported > 0) onSuccess();
    } catch (err) {
      setError(err.response?.data?.detail || 'Greška');
      setStep(2);
    } finally {
      setImporting(false);
    }
  };

  const updateMapping = (key, val) => {
    setColumnMapping(prev => ({ ...prev, [key]: val }));
  };

  const canSubmit = requiredFields.every(f => columnMapping[f.key]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-gray-600 bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg p-6 max-w-2xl w-full mx-4 max-h-screen overflow-y-auto">
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-lg font-bold">Uvoz {entityName}</h3>
          <button onClick={handleClose} className="text-gray-500 hover:text-gray-700 text-2xl">×</button>
        </div>

        {error && <div className="mb-4 p-3 bg-red-100 text-red-700 rounded">{error}</div>}

        {step === 1 && (
          <div>
            <div className="mb-4">
              <label className="block text-sm font-medium mb-2">Tip fajla</label>
              <label className="mr-4"><input type="radio" value="excel" checked={importType === 'excel'} onChange={e => setImportType(e.target.value)} className="mr-1" />Excel</label>
              <label><input type="radio" value="json" checked={importType === 'json'} onChange={e => setImportType(e.target.value)} className="mr-1" />JSON</label>
            </div>
            <div className="mb-4">
              <label className="block text-sm font-medium mb-2">Fajl</label>
              <input ref={fileInputRef} type="file" accept={importType === 'excel' ? '.xlsx,.xls' : '.json'} onChange={handleFileSelect} className="w-full border p-2 rounded" />
            </div>
            <div className="bg-gray-50 p-3 rounded text-sm">
              <b>Obavezna:</b> {requiredFields.map(f => f.label).join(', ')}<br/>
              <b>Opciona:</b> {optionalFields.map(f => f.label).join(', ')}
            </div>
          </div>
        )}

        {step === 2 && (
          <div>
            <p className="mb-4 text-sm text-gray-600">Mapiranje kolona iz Excel fajla</p>
            <div className="space-y-2 mb-4">
              {requiredFields.map(f => (
                <div key={f.key} className="flex items-center">
                  <span className="w-1/3 font-medium">{f.label} *</span>
                  <select value={columnMapping[f.key] || ''} onChange={e => updateMapping(f.key, e.target.value)} className="flex-1 border p-2 rounded">
                    <option value="">-- Izaberi --</option>
                    {excelHeaders.map(h => <option key={h} value={h}>{h}</option>)}
                  </select>
                </div>
              ))}
              {optionalFields.map(f => (
                <div key={f.key} className="flex items-center">
                  <span className="w-1/3">{f.label}</span>
                  <select value={columnMapping[f.key] || ''} onChange={e => updateMapping(f.key, e.target.value)} className="flex-1 border p-2 rounded">
                    <option value="">-- Ne uvozi --</option>
                    {excelHeaders.map(h => <option key={h} value={h}>{h}</option>)}
                  </select>
                </div>
              ))}
            </div>
            <div className="flex justify-end space-x-2">
              <button onClick={resetDialog} className="px-4 py-2 bg-gray-200 rounded">Nazad</button>
              <button onClick={() => doImport()} disabled={!canSubmit} className="px-4 py-2 bg-blue-600 text-white rounded disabled:bg-gray-400">Uvezi</button>
            </div>
          </div>
        )}

        {step === 3 && <div className="text-center py-8"><div className="animate-spin h-10 w-10 border-4 border-blue-600 border-t-transparent rounded-full mx-auto mb-2"></div>Uvoz...</div>}

        {step === 4 && result && (
          <div>
            <div className={`p-4 rounded mb-4 ${result.imported > 0 ? 'bg-green-100' : 'bg-yellow-100'}`}>
              <p>Ukupno: {result.total} | Uvezeno: {result.imported} | Grešaka: {result.errors?.length || 0}</p>
            </div>
            {result.errors?.length > 0 && (
              <div className="bg-red-50 p-3 rounded mb-4 max-h-40 overflow-y-auto text-sm text-red-600">
                {result.errors.map((e, i) => <div key={i}>{e}</div>)}
              </div>
            )}
            <button onClick={handleClose} className="px-4 py-2 bg-blue-600 text-white rounded">Zatvori</button>
          </div>
        )}
      </div>
    </div>
  );
};

export default ImportDialog;
