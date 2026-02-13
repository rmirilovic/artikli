import React from 'react';

const ImportDialog = ({ isOpen, onClose }) => {
  if (!isOpen) return null;
  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white p-6 rounded">
        <h3 className="font-bold mb-4">Uvoz podataka</h3>
        <p>Funkcija uvoza je u pripremi.</p>
        <button onClick={onClose} className="mt-4 px-4 py-2 bg-blue-600 text-white rounded">Zatvori</button>
      </div>
    </div>
  );
};

export default ImportDialog;
