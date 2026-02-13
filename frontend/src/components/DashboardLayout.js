import React from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const DashboardLayout = ({ children }) => {
  const { user, logout, isSuperAdmin, isCompanyAdmin } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const isActive = (path) => {
    return location.pathname === path ? 'bg-blue-700' : '';
  };

  return (
    <div className="min-h-screen bg-gray-100">
      {/* Header */}
      <header className="bg-white shadow-sm" data-testid="dashboard-header">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex justify-between items-center">
          <h1 className="text-2xl font-bold text-gray-900">Mini ERP Sistem</h1>
          <div className="flex items-center space-x-4">
            <span className="text-sm text-gray-600" data-testid="user-email">
              {user?.email}
            </span>
            <span className="text-xs bg-blue-100 text-blue-800 px-2 py-1 rounded" data-testid="user-role">
              {user?.role === 'SUPER_ADMIN' ? 'Super Admin' : user?.role === 'COMPANY_ADMIN' ? 'Administrator' : 'Korisnik'}
            </span>
            <button
              onClick={handleLogout}
              className="text-sm text-red-600 hover:text-red-800"
              data-testid="logout-button"
            >
              Odjavi se
            </button>
          </div>
        </div>
      </header>

      <div className="flex">
        {/* Sidebar */}
        <aside className="w-64 bg-blue-900 min-h-screen shadow-lg" data-testid="sidebar">
          <nav className="mt-5 px-2">
            <Link
              to="/dashboard"
              className={`group flex items-center px-2 py-2 text-sm font-medium rounded-md text-white hover:bg-blue-700 ${isActive('/dashboard')}`}
              data-testid="nav-dashboard"
            >
              <svg className="mr-3 h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
              </svg>
              Početna
            </Link>

            {isSuperAdmin() && (
              <Link
                to="/companies"
                className={`group flex items-center px-2 py-2 text-sm font-medium rounded-md text-white hover:bg-blue-700 mt-1 ${isActive('/companies')}`}
                data-testid="nav-companies"
              >
                <svg className="mr-3 h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
                </svg>
                Firme
              </Link>
            )}

            {isCompanyAdmin() && (
              <Link
                to="/users"
                className={`group flex items-center px-2 py-2 text-sm font-medium rounded-md text-white hover:bg-blue-700 mt-1 ${isActive('/users')}`}
                data-testid="nav-users"
              >
                <svg className="mr-3 h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
                </svg>
                Korisnici
              </Link>
            )}

            <div className="mt-8">
              <h3 className="px-3 text-xs font-semibold text-gray-300 uppercase tracking-wider">
                Šifarnici
              </h3>
              <Link
                to="/artikli"
                className={`group flex items-center px-2 py-2 text-sm font-medium rounded-md text-white hover:bg-blue-700 mt-1 ${isActive('/artikli')}`}
                data-testid="nav-artikli"
              >
                <svg className="mr-3 h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
                </svg>
                Artikli
              </Link>
              <Link
                to="/klasifikacije"
                className={`group flex items-center px-2 py-2 text-sm font-medium rounded-md text-white hover:bg-blue-700 mt-1 ${isActive('/klasifikacije')}`}
                data-testid="nav-klasifikacije"
              >
                <svg className="mr-3 h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z" />
                </svg>
                Klasifikacija artikala
              </Link>
              <Link
                to="/partneri"
                className={`group flex items-center px-2 py-2 text-sm font-medium rounded-md text-white hover:bg-blue-700 mt-1 ${isActive('/partneri')}`}
                data-testid="nav-partneri"
              >
                <svg className="mr-3 h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                </svg>
                Poslovni partneri
              </Link>
              <Link
                to="/organizacione-jedinice"
                className={`group flex items-center px-2 py-2 text-sm font-medium rounded-md text-white hover:bg-blue-700 mt-1 ${isActive('/organizacione-jedinice')}`}
                data-testid="nav-org-jedinice"
              >
                <svg className="mr-3 h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
                </svg>
                Organizacione jedinice
              </Link>
              <Link
                to="/klasifikacije"
                className={`group flex items-center px-2 py-2 text-sm font-medium rounded-md text-white hover:bg-blue-700 mt-1 ${isActive('/klasifikacije')}`}
                data-testid="nav-klasifikacije"
              >
                <svg className="mr-3 h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z" />
                </svg>
                Klasifikacije
              </Link>
            </div>

            <div className="mt-8">
              <h3 className="px-3 text-xs font-semibold text-gray-300 uppercase tracking-wider">
                Sistem
              </h3>
              <Link
                to="/settings"
                className={`group flex items-center px-2 py-2 text-sm font-medium rounded-md text-white hover:bg-blue-700 mt-1 ${isActive('/settings')}`}
                data-testid="nav-settings"
              >
                <svg className="mr-3 h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                </svg>
                Podešavanja
              </Link>
            </div>
          </nav>
        </aside>

        {/* Main content */}
        <main className="flex-1 p-8">
          {children}
        </main>
      </div>
    </div>
  );
};

export default DashboardLayout;