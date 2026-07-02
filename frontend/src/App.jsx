import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import Navbar from './components/Navbar';
import UserPortal from './apps/User/UserPortal';
import AdminPortal from './apps/Admin/AdminPortal';
import SuperAdminPortal from './apps/SuperAdmin/SuperAdminPortal';

export default function App() {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', minHeight: '100vh' }}>
      <Navbar />
      <main style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
        <Routes>
          <Route path="/" element={<Navigate to="/user" replace />} />
          <Route path="/user" element={<UserPortal />} />
          <Route path="/admin" element={<AdminPortal />} />
          <Route path="/super-admin" element={<SuperAdminPortal />} />
          <Route path="*" element={<Navigate to="/user" replace />} />
        </Routes>
      </main>
      <footer style={{
        textAlign: 'center',
        padding: '24px',
        color: 'var(--text-muted)',
        fontSize: '13px',
        borderTop: '1px solid var(--card-border)',
        background: 'rgba(15, 23, 42, 0.4)'
      }}>
        Multi-Tenant Feature Flag SaaS • Built with React, Vite & Node.js
      </footer>
    </div>
  );
}
