import React, { createContext, useContext, useState, useEffect } from 'react';

const AuthContext = createContext();

export const API_BASE = 'http://localhost:3000/api';

export function AuthProvider({ children }) {
  const [saToken, setSaToken] = useState(() => localStorage.getItem('sa_token') || null);
  const [adminToken, setAdminToken] = useState(() => localStorage.getItem('admin_token') || null);
  const [adminEmail, setAdminEmail] = useState(() => localStorage.getItem('admin_email') || null);
  const [adminOrgId, setAdminOrgId] = useState(() => localStorage.getItem('admin_org_id') || null);

  // Super Admin actions
  const loginSuperAdmin = (token) => {
    setSaToken(token);
    localStorage.setItem('sa_token', token);
  };

  const logoutSuperAdmin = () => {
    setSaToken(null);
    localStorage.removeItem('sa_token');
  };

  // Org Admin actions
  const loginAdmin = (token, email, orgId) => {
    setAdminToken(token);
    setAdminEmail(email);
    setAdminOrgId(orgId);
    localStorage.setItem('admin_token', token);
    localStorage.setItem('admin_email', email);
    localStorage.setItem('admin_org_id', orgId);
  };

  const logoutAdmin = () => {
    setAdminToken(null);
    setAdminEmail(null);
    setAdminOrgId(null);
    localStorage.removeItem('admin_token');
    localStorage.removeItem('admin_email');
    localStorage.removeItem('admin_org_id');
  };

  return (
    <AuthContext.Provider
      value={{
        saToken,
        loginSuperAdmin,
        logoutSuperAdmin,
        adminToken,
        adminEmail,
        adminOrgId,
        loginAdmin,
        logoutAdmin,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
