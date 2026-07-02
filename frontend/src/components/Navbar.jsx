import React from 'react';
import { NavLink } from 'react-router-dom';
import { Shield, Settings, Search, Flag } from 'lucide-react';

export default function Navbar() {
  return (
    <nav className="navbar">
      <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
        <div style={{
          background: 'linear-gradient(135deg, #6366f1, #a855f7)',
          padding: '8px',
          borderRadius: '10px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          color: 'white'
        }}>
          <Flag size={20} />
        </div>
        <div>
          <h2 style={{ fontSize: '16px', fontWeight: '700', letterSpacing: '0.5px' }}>FeatureFlag SaaS</h2>
          <p style={{ fontSize: '11px', color: 'var(--text-muted)' }}>Multi-Tenant Management Portal</p>
        </div>
      </div>

      <div className="nav-links">
        <NavLink to="/user" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
          <Search size={16} />
          End User Portal
        </NavLink>
        <NavLink to="/admin" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
          <Settings size={16} />
          Org Admin Portal
        </NavLink>
        <NavLink to="/super-admin" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
          <Shield size={16} />
          Super Admin Portal
        </NavLink>
      </div>
    </nav>
  );
}
