import React from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthContext';
import { AuthGuard, GuestGuard } from './components/Guards';

import Login from './pages/Login';
import Register from './pages/Register';
import ForgotPassword from './pages/ForgotPassword';
import Dashboard from './pages/Dashboard';
import WorkshopSettings from './pages/WorkshopSettings';
import CalculationSettings from './pages/CalculationSettings';
import ClientsList from './pages/ClientsList';
import MaterialsList from './pages/MaterialsList';
import InstallmentRates from './pages/InstallmentRates';
import InstallationCosts from './pages/InstallationCosts';
import QuotesList from './pages/QuotesList';
import Negotiations from './pages/Negotiations';
import QuoteEditor from './pages/QuoteEditor';

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          {/* Guest routes */}
          <Route element={<GuestGuard />}>
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route path="/forgot-password" element={<ForgotPassword />} />
          </Route>

          {/* Protected routes */}
          <Route element={<AuthGuard />}>
            <Route path="/" element={<Dashboard />} />
            <Route path="/workshop" element={<WorkshopSettings />} />
            <Route path="/settings" element={<CalculationSettings />} /> 
            <Route path="/clients" element={<ClientsList />} />
            <Route path="/materials" element={<MaterialsList />} />
            <Route path="/rates" element={<InstallmentRates />} />
            <Route path="/costs" element={<InstallationCosts />} />
            <Route path="/quotes" element={<QuotesList />} />
            <Route path="/negotiations" element={<Negotiations />} />

            <Route path="/quotes/new" element={<QuoteEditor />} />
            <Route path="/quotes/:id" element={<QuoteEditor />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

