import React, { useState, useRef } from 'react';
import api from '../utils/api';

const ImportDialog = ({ isOpen, onClose, onSuccess, entityName, apiEndpoint, requiredFields, optionalFields }) => {
  const [step, setStep] = useState(1);
  const [importType, setImportType] = useState('excel');
  const [headers, setHeaders] = useState([]);
  const [mapping, setMapping] = useState({});
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [err, setErr] = useState('');
  const inputRef = useRef();

  const reset = () => {
    setStep(1);
    setHeaders([]);
    setMapping({});
    setResult(null);
    setErr('');
    setLoading(false);
  };

  const close = () => { reset(); onClose(); };

  const selectFile = async (e) => {
    const f = e.target.files[0];
    if (!f) return;
    setErr('');

    if (importType === 'json') {
      await runImport(f);
      return;
    }

    const fd = new FormData();
    fd.append('file', f);
    try {
      const res = await api.post(apiEndpoint + '/import/excel-headers', fd, { headers: { 'Content-Type': 'multipart/form-data' } });
      setHeaders(res.data.headers || []);
      const auto = {};
      const all = [...requiredFields, ...optionalFields];
      (res.data.headers || []).forEach(h => {
        const m = all.find(x => x.key.toLowerCase() === h.toLowerCase() || x.label.toLowerCase() === h.toLowerCase());
        if (m) auto[m.key] = h;
      });
      setMapping(auto);
      setStep(2);
    } catch (ex) {
      setErr(ex.response?.data?.detail || 'Greška');
    }
  };

  const runImport = async (fileObj) => {
    const f = fileObj || inputRef.current?.files[0];
    if (!f) return;
    setLoading(true);
    setErr('');
    setStep(3);

    const fd = new FormData();
    fd.append('file', f);
    if (importType === 'excel') fd.append('column_mapping', JSON.stringify(mapping));

    try {
      const url = importType === 'excel' ? apiEndpoint + '/import/excel' : apiEndpoint + '/import/json';
      const res = await api.post(url, fd, { headers: { 'Content-Type': 'multipart/form-data' } });
      setResult(res.data);
      setStep(4);
      if (res.data.imported > 0) onSuccess();
    } catch (ex) {
      setErr(ex.response?.data?.detail || 'Greška');
      setStep(2);
    }
    setLoading(false);
  };

  const setMap = (k, v) => setMapping(p => ({ ...p, [k]: v }));
  const valid = requiredFields.every(x => mapping[x.key]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg p-6 max-w-xl w-full mx-4 max-h-screen overflow-auto">
        <div className="flex justify-between mb-4">
          <h3 className="text-lg font-bold">Uvoz {entityName}</h3>
          <button onClick={close} className="text-2xl text-gray-500">×</button>
        </div>

        {err && <div className="mb-3 p-2 bg-red-100 text-red-700 rounded text-sm">{err}</div>}

        {step === 1 && (
          <div>
            <div className="mb-3">
              <span className="mr-4">
                <input type="radio" checked={importType === 'excel'} onChange={() => setImportType('excel')} /> Excel
              </span>
              <span>
                <input type="radio" checked={importType === 'json'} onChange={() => setImportType('json')} /> JSON
              </span>
            </div>
            <input ref={inputRef} type="file" accept={importType === 'excel' ? '.xlsx' : '.json'} onChange={selectFile} className="w-full border p-2 rounded mb-3" />
            <div className="text-sm text-gray-600">
              <b>Obavezno:</b> {requiredFields.map(x => x.label).join(', ')}<br />
              <b>Opciono:</b> {optionalFields.map(x => x.label).join(', ')}
            </div>
          </div>
        )}

        {step === 2 && (
          <div>
            <p className="mb-3 text-sm">Povežite Excel kolone sa poljima:</p>
            {requiredFields.map(x => (
              <div key={x.key} className="flex mb-2">
                <span className="w-1/3">{x.label} *</span>
                <select value={mapping[x.key] || ''} onChange={e => setMap(x.key, e.target.value)} className="flex-1 border p-1 rounded">
                  <option value="">--</option>
                  {headers.map(h => <option key={h} value={h}>{h}</option>)}
                </select>
              </div>
            ))}
            {optionalFields.map(x => (
              <div key={x.key} className="flex mb-2">
                <span className="w-1/3">{x.label}</span>
                <select value={mapping[x.key] || ''} onChange={e => setMap(x.key, e.target.value)} className="flex-1 border p-1 rounded">
                  <option value="">--</option>
                  {headers.map(h => <option key={h} value={h}>{h}</option>)}
                </select>
              </div>
            ))}
            <div className="flex justify-end mt-4 space-x-2">
              <button onClick={reset} className="px-3 py-1 bg-gray-200 rounded">Nazad</button>
              <button onClick={() => runImport()} disabled={!valid} className="px-3 py-1 bg-blue-600 text-white rounded disabled:bg-gray-400">Uvezi</button>
            </div>
          </div>
        )}

        {step === 3 && <div className="text-center py-6"><div className="animate-spin h-8 w-8 border-4 border-blue-600 border-t-transparent rounded-full mx-auto"></div><p className="mt-2">Uvoz...</p></div>}

        {step === 4 && result && (
          <div>
            <div className="p-3 rounded mb-3 bg-green-100">
              Uvezeno: {result.imported} od {result.total}
              {result.errors?.length > 0 && <span className="text-red-600 ml-2">| Grešaka: {result.errors.length}</span>}
            </div>
            {result.errors?.length > 0 && (
              <div className="bg-red-50 p-2 rounded mb-3 max-h-32 overflow-auto text-xs text-red-600">
                {result.errors.map((e, i) => <div key={i}>{e}</div>)}
              </div>
            )}
            <button onClick={close} className="px-4 py-2 bg-blue-600 text-white rounded">OK</button>
          </div>
        )}
      </div>
    </div>
  );
};

export default ImportDialog;
