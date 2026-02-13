import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import ProtectedRoute from './components/ProtectedRoute';
import DashboardLayout from './components/DashboardLayout';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Companies from './pages/Companies';
import Users from './pages/Users';
import Artikli from './pages/Artikli';
import Partneri from './pages/Partneri';
import OrganizacioneJedinice from './pages/OrganizacioneJedinice';
import Klasifikacije from './pages/Klasifikacije';
import Settings from './pages/Settings';
import './App.css';

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<Login />} />
          
          <Route
            path="/dashboard"
            element={
              <ProtectedRoute>
                <DashboardLayout>
                  <Dashboard />
                </DashboardLayout>
              </ProtectedRoute>
            }
          />
          
          <Route
            path="/companies"
            element={
              <ProtectedRoute requireSuperAdmin={true}>
                <DashboardLayout>
                  <Companies />
                </DashboardLayout>
              </ProtectedRoute>
            }
          />
          
          <Route
            path="/users"
            element={
              <ProtectedRoute requireCompanyAdmin={true}>
                <DashboardLayout>
                  <Users />
                </DashboardLayout>
              </ProtectedRoute>
            }
          />
          
          <Route
            path="/artikli"
            element={
              <ProtectedRoute>
                <DashboardLayout>
                  <Artikli />
                </DashboardLayout>
              </ProtectedRoute>
            }
          />
          
          <Route
            path="/partneri"
            element={
              <ProtectedRoute>
                <DashboardLayout>
                  <Partneri />
                </DashboardLayout>
              </ProtectedRoute>
            }
          />
          
          <Route
            path="/organizacione-jedinice"
            element={
              <ProtectedRoute>
                <DashboardLayout>
                  <OrganizacioneJedinice />
                </DashboardLayout>
              </ProtectedRoute>
            }
          />
          
          <Route
            path="/klasifikacije"
            element={
              <ProtectedRoute>
                <DashboardLayout>
                  <Klasifikacije />
                </DashboardLayout>
              </ProtectedRoute>
            }
          />
          
          <Route
            path="/settings"
            element={
              <ProtectedRoute>
                <DashboardLayout>
                  <Settings />
                </DashboardLayout>
              </ProtectedRoute>
            }
          />
          
          <Route path="/" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
