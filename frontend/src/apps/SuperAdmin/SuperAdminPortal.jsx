import React, { useState, useEffect } from 'react';
import { useAuth, API_BASE } from '../../context/AuthContext';
import Alert from '../../components/Alert';
import { Shield, Plus, LogOut, Building2, Calendar, ShieldAlert } from 'lucide-react';

export default function SuperAdminPortal() {
  const { saToken, loginSuperAdmin, logoutSuperAdmin } = useAuth();

  // Login form state
  const [email, setEmail] = useState('superadmin@system.com');
  const [password, setPassword] = useState('SuperAdmin123!');
  const [loginMsg, setLoginMsg] = useState({ type: '', text: '' });
  const [loginLoading, setLoginLoading] = useState(false);

  // Dashboard state
  const [orgs, setOrgs] = useState([]);
  const [orgName, setOrgName] = useState('');
  const [dashMsg, setDashMsg] = useState({ type: '', text: '' });
  const [loadingOrgs, setLoadingOrgs] = useState(false);

  useEffect(() => {
    if (saToken) {
      fetchOrgs();
    }
  }, [saToken]);

  // --- Login Handler ---
  const handleLogin = async (e) => {
    e.preventDefault();
    setLoginMsg({ type: '', text: '' });

    if (!email || !password) {
      return setLoginMsg({ type: 'error', text: 'Please provide credentials.' });
    }

    setLoginLoading(true);
    try {
      const res = await fetch(`${API_BASE}/auth/super-admin/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim(), password }),
      });
      const data = await res.json();

      if (!res.ok) {
        setLoginMsg({ type: 'error', text: data.error || 'Invalid Super Admin credentials.' });
      } else {
        loginSuperAdmin(data.token);
      }
    } catch (err) {
      setLoginMsg({ type: 'error', text: 'Cannot connect to server.' });
    } finally {
      setLoginLoading(false);
    }
  };

  // --- Org Handlers ---
  const fetchOrgs = async () => {
    setLoadingOrgs(true);
    try {
      const res = await fetch(`${API_BASE}/organizations`, {
        headers: { 'Authorization': `Bearer ${saToken}` },
      });
      if (res.status === 401) {
        logoutSuperAdmin();
        return;
      }
      const data = await res.json();
      setOrgs(data || []);
    } catch (err) {
      setDashMsg({ type: 'error', text: 'Failed to load organizations.' });
    } finally {
      setLoadingOrgs(false);
    }
  };

  const handleCreateOrg = async (e) => {
    e.preventDefault();
    setDashMsg({ type: '', text: '' });
    if (!orgName.trim()) {
      return setDashMsg({ type: 'error', text: 'Organization name is required.' });
    }

    try {
      const res = await fetch(`${API_BASE}/organizations`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${saToken}`,
        },
        body: JSON.stringify({ name: orgName.trim() }),
      });
      const data = await res.json();

      if (!res.ok) {
        setDashMsg({ type: 'error', text: data.error || 'Failed to create organization.' });
      } else {
        setDashMsg({ type: 'success', text: `Organization "${data.name}" created successfully!` });
        setOrgName('');
        fetchOrgs();
      }
    } catch (err) {
      setDashMsg({ type: 'error', text: 'Cannot connect to server.' });
    }
  };

  // --- Render Login View ---
  if (!saToken) {
    return (
      <div className="container" style={{ maxWidth: '460px' }}>
        <div className="glass-card">
          <div style={{ textAlign: 'center', marginBottom: '24px' }}>
            <div style={{
              display: 'inline-flex',
              padding: '12px',
              background: 'rgba(239, 68, 68, 0.15)',
              borderRadius: '50%',
              color: '#f87171',
              marginBottom: '12px'
            }}>
              <ShieldAlert size={32} />
            </div>
            <h1 style={{ fontSize: '22px', fontWeight: '700' }}>Super Admin Portal</h1>
            <p style={{ color: 'var(--text-muted)', fontSize: '13px' }}>System Host Configuration & Organization Setup</p>
          </div>

          <Alert type={loginMsg.type} message={loginMsg.text} onClose={() => setLoginMsg({ type: '', text: '' })} />

          <form onSubmit={handleLogin}>
            <label>Super Admin Email</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />

            <label>Password</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />

            <button type="submit" className="btn" style={{ background: '#e11d48' }} disabled={loginLoading}>
              <Shield size={18} />
              {loginLoading ? 'Authenticating...' : 'Login as Super Admin'}
            </button>
          </form>
        </div>
      </div>
    );
  }

  // --- Render Dashboard View ---
  return (
    <div className="container">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '28px' }}>
        <div>
          <h1 style={{ fontSize: '24px', fontWeight: '700', display: 'flex', alignItems: 'center', gap: '10px' }}>
            <Shield color="#e11d48" /> Super Admin Dashboard
          </h1>
          <p style={{ color: 'var(--text-muted)', fontSize: '14px', marginTop: '4px' }}>
            Managing multi-tenant organizations across the system host
          </p>
        </div>
        <button onClick={logoutSuperAdmin} className="btn btn-sm btn-danger">
          <LogOut size={16} /> Logout
        </button>
      </div>

      <Alert type={dashMsg.type} message={dashMsg.text} onClose={() => setDashMsg({ type: '', text: '' })} />

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: '24px' }}>
        {/* Create Org Card */}
        <div className="glass-card" style={{ height: 'fit-content' }}>
          <h3 style={{ fontSize: '18px', fontWeight: '600', marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Plus size={20} color="#e11d48" /> Create Organization
          </h3>
          <form onSubmit={handleCreateOrg}>
            <label>Organization Name</label>
            <input
              type="text"
              placeholder="e.g. Acme Corp, Beta Inc"
              value={orgName}
              onChange={(e) => setOrgName(e.target.value)}
            />
            <button type="submit" className="btn" style={{ background: '#e11d48' }}>
              Create Organization
            </button>
          </form>
        </div>

        {/* Org List Table */}
        <div className="glass-card">
          <h3 style={{ fontSize: '18px', fontWeight: '600', marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Building2 size={20} color="#e11d48" /> Registered Organizations ({orgs.length})
          </h3>

          {loadingOrgs ? (
            <p style={{ color: 'var(--text-muted)', textAlign: 'center', padding: '24px' }}>Loading organizations...</p>
          ) : orgs.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '36px', color: 'var(--text-muted)' }}>
              <Building2 size={36} style={{ opacity: 0.4, marginBottom: '12px' }} />
              <p>No organizations registered yet. Create one above.</p>
            </div>
          ) : (
            <div className="table-container">
              <table>
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Organization Name</th>
                    <th>Created At</th>
                  </tr>
                </thead>
                <tbody>
                  {orgs.map((org) => (
                    <tr key={org.id}>
                      <td><strong style={{ color: '#f43f5e' }}>#{org.id}</strong></td>
                      <td>
                        <span style={{ fontWeight: '600', color: '#fff' }}>
                          {org.name}
                        </span>
                      </td>
                      <td>
                        <span style={{ display: 'flex', alignItems: 'center', gap: '6px', color: 'var(--text-muted)', fontSize: '13px' }}>
                          <Calendar size={14} />
                          {new Date(org.created_at).toLocaleString()}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
