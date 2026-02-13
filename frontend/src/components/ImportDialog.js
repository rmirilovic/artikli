import React, { useState, useRef } from 'react';
import api from '../utils/api';

const ImportDialog = ({ 
  isOpen, 
  onClose, 
  onSuccess, 
  entityName,
  apiEndpoint,
  requiredFields,
  optionalFields 
}) => {
  const [step, setStep] = useState(1); // 1: select file, 2: map columns, 3: importing
  const [file, setFile] = useState(null);
  const [importType, setImportType] = useState('excel'); // 'excel' or 'json'
  const [excelHeaders, setExcelHeaders] = useState([]);
  const [columnMapping, setColumnMapping] = useState({});
  const [importing, setImporting] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const fileInputRef = useRef(null);

  const allFields = [...requiredFields, ...optionalFields];

  const handleFileSelect = async (e) => {
    const selectedFile = e.target.files[0];
    if (!selectedFile) return;
    
    setFile(selectedFile);
    setError('');
    
    if (importType === 'excel') {
      // Get headers for mapping
      const formData = new FormData();
      formData.append('file', selectedFile);
      
      try {
        const response = await api.post(`${apiEndpoint}/import/excel-headers`, formData, {
          headers: { 'Content-Type': 'multipart/form-data' }
        });
        setExcelHeaders(response.data.headers);
        
        // Auto-map matching columns
        const autoMapping = {};
        response.data.headers.forEach(header => {
          const matchingField = allFields.find(f => 
            f.key.toLowerCase() === header.toLowerCase() ||
            f.label.toLowerCase() === header.toLowerCase()
          );
          if (matchingField) {
            autoMapping[matchingField.key] = header;
          }
        });
        setColumnMapping(autoMapping);
        
        setStep(2);
      } catch (err) {
        setError(err.response?.data?.detail || 'Greška pri čitanju fajla');
      }
    } else {
      // JSON - skip to import
      setStep(3);
      handleImport(selectedFile);
    }
  };

  const handleImport = async (fileToImport = file) => {
    setImporting(true);
    setError('');
    
    const formData = new FormData();
    formData.append('file', fileToImport);
    
    if (importType === 'excel') {
      formData.append('column_mapping', JSON.stringify(columnMapping));
    }
    
    try {
      const endpoint = importType === 'excel' 
        ? `${apiEndpoint}/import/excel`
        : `${apiEndpoint}/import/json`;
        
      const response = await api.post(endpoint, formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      
      setResult(response.data);
      setStep(4);
      
      if (response.data.imported > 0) {
        onSuccess();
      }
    } catch (err) {
      setError(err.response?.data?.detail || 'Greška pri uvozu');
    } finally {
      setImporting(false);
    }
  };

  const handleMappingChange = (fieldKey, excelColumn) => {
    setColumnMapping(prev => ({
      ...prev,
      [fieldKey]: excelColumn
    }));
  };

  const resetDialog = () => {
    setStep(1);
    setFile(null);
    setExcelHeaders([]);
    setColumnMapping({});
    setResult(null);
    setError('');
    setImporting(false);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleClose = () => {
    resetDialog();
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-gray-600 bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg p-6 max-w-2xl w-full mx-4 max-h-[90vh] overflow-y-auto">
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-lg font-bold">Uvoz {entityName}</h3>
          <button 
            onClick={handleClose}
            className="text-gray-500 hover:text-gray-700 text-2xl"
          >
            ×
          </button>
        </div>

        {error && (
          <div className="mb-4 p-3 bg-red-100 text-red-700 rounded">
            {error}
          </div>
        )}

        {/* Step 1: Select file type and file */}
        {step === 1 && (
          <div>
            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Tip fajla za uvoz
              </label>
              <div className="flex space-x-4">
                <label className="flex items-center">
                  <input
                    type="radio"
                    value="excel"
                    checked={importType === 'excel'}
                    onChange={(e) => setImportType(e.target.value)}
                    className="mr-2"
                  />
                  Excel (.xlsx)
                </label>
                <label className="flex items-center">
                  <input
                    type="radio"
                    value="json"
                    checked={importType === 'json'}
                    onChange={(e) => setImportType(e.target.value)}
                    className="mr-2"
                  />
                  JSON (.json)
                </label>
              </div>
            </div>
            
            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Izaberite fajl
              </label>
              <input
                ref={fileInputRef}
                type="file"
                accept={importType === 'excel' ? '.xlsx,.xls' : '.json'}
                onChange={handleFileSelect}
                className="w-full px-3 py-2 border rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            
            <div className="bg-gray-50 p-4 rounded">
              <h4 className="font-medium mb-2">Obavezna polja:</h4>
              <ul className="list-disc list-inside text-sm text-gray-600">
                {requiredFields.map(f => (
                  <li key={f.key}>{f.label} ({f.key})</li>
                ))}
              </ul>
              {optionalFields.length > 0 && (
                <>
                  <h4 className="font-medium mb-2 mt-3">Opciona polja:</h4>
                  <ul className="list-disc list-inside text-sm text-gray-600">
                    {optionalFields.map(f => (
                      <li key={f.key}>{f.label} ({f.key})</li>
                    ))}
                  </ul>
                </>
              )}
            </div>
          </div>
        )}

        {/* Step 2: Column mapping (Excel only) */}
        {step === 2 && (
          <div>
            <h4 className="font-medium mb-4">Mapiranje kolona</h4>
            <p className="text-sm text-gray-600 mb-4">
              Povežite kolone iz Excel fajla sa poljima u programu.
            </p>
            
            <div className="space-y-3 max-h-96 overflow-y-auto">
              <h5 className="font-medium text-sm text-gray-700">Obavezna polja:</h5>
              {requiredFields.map(field => (
                <div key={field.key} className="flex items-center space-x-3">
                  <label className="w-1/3 text-sm font-medium">
                    {field.label} *
                  </label>
                  <select
                    value={columnMapping[field.key] || ''}
                    onChange={(e) => handleMappingChange(field.key, e.target.value)}
                    className="flex-1 px-3 py-2 border rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="">-- Izaberite kolonu --</option>
                    {excelHeaders.map(header => (
                      <option key={header} value={header}>{header}</option>
                    ))}
                  </select>
                </div>
              ))}
              
              {optionalFields.length > 0 && (
                <>
                  <h5 className="font-medium text-sm text-gray-700 mt-4">Opciona polja:</h5>
                  {optionalFields.map(field => (
                    <div key={field.key} className="flex items-center space-x-3">
                      <label className="w-1/3 text-sm">
                        {field.label}
                      </label>
                      <select
                        value={columnMapping[field.key] || ''}
                        onChange={(e) => handleMappingChange(field.key, e.target.value)}
                        className="flex-1 px-3 py-2 border rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
                      >
                        <option value="">-- Ne uvozi --</option>
                        {excelHeaders.map(header => (
                          <option key={header} value={header}>{header}</option>
                        ))}
                      </select>
                    </div>
                  ))}
                </>
              )}
            </div>
            
            <div className="flex justify-end space-x-3 mt-6">
              <button
                type="button"
                onClick={() => { setStep(1); resetDialog(); }}
                className="px-4 py-2 text-gray-700 bg-gray-200 rounded hover:bg-gray-300"
              >
                Nazad
              </button>
              <button
                type="button"
                onClick={() => handleImport()}
                disabled={!requiredFields.every(f => columnMapping[f.key])}
                className="px-4 py-2 text-white bg-blue-600 rounded hover:bg-blue-700 disabled:bg-gray-400"
              >
                Uvezi podatke
              </button>
            </div>
          </div>
        )}

        {/* Step 3: Importing */}
        {step === 3 && importing && (
          <div className="text-center py-8">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
            <p>Uvoz u toku...</p>
          </div>
        )}

        {/* Step 4: Results */}
        {step === 4 && result && (
          <div>
            <div className={`p-4 rounded mb-4 ${result.imported > 0 ? 'bg-green-100' : 'bg-yellow-100'}`}>
              <h4 className="font-medium mb-2">Rezultat uvoza</h4>
              <p>Ukupno zapisa u fajlu: {result.total}</p>
              <p className="text-green-700">Uspešno uvezeno: {result.imported}</p>
              {result.errors.length > 0 && (
                <p className="text-red-700">Grešaka: {result.errors.length}</p>
              )}
            </div>
            
            {result.errors.length > 0 && (
              <div className="bg-red-50 p-4 rounded mb-4 max-h-48 overflow-y-auto">
                <h5 className="font-medium text-red-700 mb-2">Greške:</h5>
                <ul className="text-sm text-red-600 space-y-1">
                  {result.errors.map((err, idx) => (
                    <li key={idx}>{err}</li>
                  ))}
                </ul>
              </div>
            )}
            
            <div className="flex justify-end">
              <button
                type="button"
                onClick={handleClose}
                className="px-4 py-2 text-white bg-blue-600 rounded hover:bg-blue-700"
              >
                Zatvori
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default ImportDialog;
