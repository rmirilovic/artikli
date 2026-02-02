import React from 'react';
import { useAuth } from '../context/AuthContext';

const Dashboard = () => {
  const { user, isSuperAdmin, isCompanyAdmin } = useAuth();

  return (
    <div data-testid="dashboard-content">
      <h2 className="text-3xl font-bold text-gray-900 mb-6">Dobro došli u Mini ERP Sistem</h2>
      
      <div className="bg-white shadow rounded-lg p-6 mb-6">
        <h3 className="text-xl font-semibold mb-4">Informacije o nalogu</h3>
        <div className="space-y-2">
          <p><span className="font-medium">Email:</span> {user?.email}</p>
          <p><span className="font-medium">Uloga:</span> {user?.role === 'SUPER_ADMIN' ? 'Super Administrator' : user?.role === 'COMPANY_ADMIN' ? 'Administrator firme' : 'Korisnik'}</p>
          {user?.first_name && <p><span className="font-medium">Ime:</span> {user.first_name} {user.last_name}</p>}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {isSuperAdmin() && (
          <div className="bg-blue-50 border-l-4 border-blue-500 p-6 rounded-lg">
            <h4 className="text-lg font-semibold text-blue-900 mb-2">Upravljanje firmama</h4>
            <p className="text-blue-700 text-sm mb-4">
              Kreirajte nove firme i dodajte administratore
            </p>
            <a href="/companies" className="text-blue-600 hover:text-blue-800 font-medium">
              Idi na firme →
            </a>
          </div>
        )}

        {isCompanyAdmin() && (
          <div className="bg-green-50 border-l-4 border-green-500 p-6 rounded-lg">
            <h4 className="text-lg font-semibold text-green-900 mb-2">Upravljanje korisnicima</h4>
            <p className="text-green-700 text-sm mb-4">
              Dodajte korisnike i dodeljujte uloge
            </p>
            <a href="/users" className="text-green-600 hover:text-green-800 font-medium">
              Idi na korisnike →
            </a>
          </div>
        )}

        <div className="bg-purple-50 border-l-4 border-purple-500 p-6 rounded-lg">
          <h4 className="text-lg font-semibold text-purple-900 mb-2">Šifarnici</h4>
          <p className="text-purple-700 text-sm mb-4">
            Upravljajte artiklima, partnerima i organizacionim jedinicama
          </p>
          <a href="/artikli" className="text-purple-600 hover:text-purple-800 font-medium">
            Idi na šifarnike →
          </a>
        </div>
      </div>

      <div className="mt-8 bg-yellow-50 border border-yellow-200 rounded-lg p-6">
        <h4 className="text-lg font-semibold text-yellow-900 mb-2">🚀 FAZA 1 i 2 završene!</h4>
        <p className="text-yellow-800">
          Sistem autentifikacije i osnovni šifarnici su implementirani. Sledeće faze: Računovodstvo, Magacin, Nabavka, Prodaja, Proizvodnja.
        </p>
      </div>
    </div>
  );
};

export default Dashboard;