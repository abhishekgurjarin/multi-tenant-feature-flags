import React, { useState, useEffect } from 'react';
import { useAuth, API_BASE } from '../../context/AuthContext';
import Alert from '../../components/Alert';
import { Settings, Plus, Trash2, LogOut, Key, Building2, UserCheck, ToggleLeft, ToggleRight } from 'lucide-react';

export default function AdminPortal() {
  const { adminToken, adminEmail, adminOrgId, loginAdmin, logoutAdmin } = useAuth();

  // Auth form state
  const [activeTab, setActiveTab] = useState('login');
  const [email, setEmail] = useState('admin@acme.com');
  const [password, setPassword] = useState('password123');
  const [orgIdInput, setOrgIdInput] = useState('1');
  const [authMsg, setAuthMsg] = useState({ type: '', text: '' });
  const [authLoading, setAuthLoading] = useState(false);

  // Dashboard state
  const [flags, setFlags] = useState([]);
  const [newKey, setNewKey] = useState('');
  const [dashMsg, setDashMsg] = useState({ type: '', text: '' });
  const [loadingFlags, setLoadingFlags] = useState(false);

  useEffect(() => {
    if (adminToken) {
      fetchFlags();
    }
  }, [adminToken]);

  // --- Auth Handlers ---
  const handleAuth = async (e) => {
    e.preventDefault();
    setAuthMsg({ type: '', text: '' });

    if (!email.trim() || !password) {
      return setAuthMsg({ type: 'error', text: 'Please fill in all required fields.' });
    }

    const endpoint = activeTab === 'login' ? '/auth/admin/login' : '/auth/admin/signup';
    const payload = activeTab === 'login'
      ? { email: email.trim(), password }
      : { email: email.trim(), password, organization_id: parseInt(orgIdInput, 10) };

    setAuthLoading(true);
    try {
      const res = await fetch(`${API_BASE}${endpoint}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();

      if (!res.ok) {
        setAuthMsg({ type: 'error', text: data.error || 'Authentication failed.' });
      } else {
        loginAdmin(data.token, data.email, data.organization_id);
      }
    } catch (err) {
      setAuthMsg({ type: 'error', text: 'Cannot connect to server.' });
    } finally {
      setAuthLoading(false);
    }
  };

  // --- Flag Handlers ---
  const fetchFlags = async () => {
    setLoadingFlags(true);
    try {
      const res = await fetch(`${API_BASE}/flags`, {
        headers: { 'Authorization': `Bearer ${adminToken}` },
      });
      if (res.status === 401) {
        logoutAdmin();
        return;
      }
      const data = await res.json();
      setFlags(data || []);
    } catch (err) {
      setDashMsg({ type: 'error', text: 'Failed to load feature flags.' });
    } finally {
      setLoadingFlags(false);
    }
  };

  const handleCreateFlag = async (e) => {
    e.preventDefault();
    setDashMsg({ type: '', text: '' });
    if (!newKey.trim()) {
      return setDashMsg({ type: 'error', text: 'Feature key is required.' });
    }

    try {
      const res = await fetch(`${API_BASE}/flags`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${adminToken}`,
        },
        body: JSON.stringify({ feature_key: newKey.trim() }),
      });
      const data = await res.json();

      if (!res.ok) {
        setDashMsg({ type: 'error', text: data.error || 'Failed to create flag.' });
      } else {
        setDashMsg({ type: 'success', text: `Flag "${data.feature_key}" created successfully!` });
        setNewKey('');
        fetchFlags();
      }
    } catch (err) {
      setDashMsg({ type: 'error', text: 'Cannot connect to server.' });
    }
  };

  const handleToggle = async (id, currentStatus) => {
    try {
      const res = await fetch(`${API_BASE}/flags/${id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${adminToken}`,
        },
        body: JSON.stringify({ is_enabled: !currentStatus }),
      });
      if (res.ok) {
        setFlags(flags.map(f => f.id === id ? { ...f, is_enabled: !currentStatus } : f));
      } else {
        const data = await res.json();
        setDashMsg({ type: 'error', text: data.error || 'Failed to toggle flag.' });
      }
    } catch (err) {
      setDashMsg({ type: 'error', text: 'Cannot connect to server.' });
    }
  };

  const handleDelete = async (id, name) => {
    if (!window.confirm(`Are you sure you want to delete feature flag "${name}"?`)) return;

    try {
      const res = await fetch(`${API_BASE}/flags/${id}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${adminToken}` },
      });
      if (res.ok) {
        setFlags(flags.filter(f => f.id !== id));
        setDashMsg({ type: 'success', text: `Deleted "${name}".` });
      } else {
        const data = await res.json();
        setDashMsg({ type: 'error', text: data.error || 'Failed to delete.' });
      }
    } catch (err) {
      setDashMsg({ type: 'error', text: 'Cannot connect to server.' });
    }
  };

  // --- Render Login/Signup View ---
  if (!adminToken) {
    return (
      <div className="container" style={{ maxWidth: '480px' }}>
        <div className="glass-card">
          <div style={{ textAlign: 'center', marginBottom: '24px' }}>
            <h1 style={{ fontSize: '22px', fontWeight: '700' }}>Organization Admin Portal</h1>
            <p style={{ color: 'var(--text-muted)', fontSize: '13px' }}>Manage multi-tenant feature flags for your team</p>
          </div>

          <div className="tabs">
            <button
              className={`tab-btn ${activeTab === 'login' ? 'active' : ''}`}
              onClick={() => setActiveTab('login')}
            >
              Login
            </button>
            <button
              className={`tab-btn ${activeTab === 'signup' ? 'active' : ''}`}
              onClick={() => setActiveTab('signup')}
            >
              Sign Up
            </button>
          </div>

          <Alert type={authMsg.type} message={authMsg.text} onClose={() => setAuthMsg({ type: '', text: '' })} />

          <form onSubmit={handleAuth}>
            <label>Email Address</label>
            <input
              type="email"
              placeholder="admin@acme.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />

            <label>Password</label>
            <input
              type="password"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />

            {activeTab === 'signup' && (
              <>
                <label>Organization ID</label>
                <input
                  type="text"
                  placeholder="e.g. 1 (ask your Super Admin)"
                  value={orgIdInput}
                  onChange={(e) => setOrgIdInput(e.target.value)}
                />
              </>
            )}

            <button type="submit" className="btn" disabled={authLoading}>
              {authLoading ? 'Authenticating...' : activeTab === 'login' ? 'Login to Portal' : 'Create Admin Account'}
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
          <h1 style={{ fontSize: '24px', fontWeight: '700' }}>Feature Flag Management</h1>
          <p style={{ color: 'var(--text-muted)', fontSize: '14px', display: 'flex', alignItems: 'center', gap: '8px', marginTop: '4px' }}>
            <UserCheck size={16} color="#6366f1" /> {adminEmail} • <Building2 size={16} color="#10b981" /> Organization #{adminOrgId}
          </p>
        </div>
        <button onClick={logoutAdmin} className="btn btn-sm btn-danger">
          <LogOut size={16} /> Logout
        </button>
      </div>

      <Alert type={dashMsg.type} message={dashMsg.text} onClose={() => setDashMsg({ type: '', text: '' })} />

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: '24px' }}>
        {/* Create Flag Card */}
        <div className="glass-card" style={{ height: 'fit-content' }}>
          <h3 style={{ fontSize: '18px', fontWeight: '600', marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Plus size={20} color="#6366f1" /> Create New Flag
          </h3>
          <form onSubmit={handleCreateFlag}>
            <label>Feature Key</label>
            <input
              type="text"
              placeholder="e.g. dark_mode, beta_ai"
              value={newKey}
              onChange={(e) => setNewKey(e.target.value)}
            />
            <button type="submit" className="btn">
              Create Flag
            </button>
          </form>
        </div>

        {/* Flag List Table */}
        <div className="glass-card">
          <h3 style={{ fontSize: '18px', fontWeight: '600', marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Settings size={20} color="#6366f1" /> Active Feature Flags ({flags.length})
          </h3>

          {loadingFlags ? (
            <p style={{ color: 'var(--text-muted)', textAlign: 'center', padding: '24px' }}>Loading feature flags...</p>
          ) : flags.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '36px', color: 'var(--text-muted)' }}>
              <Key size={36} style={{ opacity: 0.4, marginBottom: '12px' }} />
              <p>No feature flags created yet for your organization.</p>
            </div>
          ) : (
            <div className="table-container">
              <table>
                <thead>
                  <tr>
                    <th>Feature Key</th>
                    <th>Status</th>
                    <th>Toggle</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {flags.map((flag) => (
                    <tr key={flag.id}>
                      <td>
                        <code style={{ background: 'rgba(0,0,0,0.3)', padding: '4px 8px', borderRadius: '6px', color: '#38bdf8' }}>
                          {flag.feature_key}
                        </code>
                      </td>
                      <td>
                        <span className={`badge ${flag.is_enabled ? 'badge-enabled' : 'badge-disabled'}`}>
                          {flag.is_enabled ? 'Enabled' : 'Disabled'}
                        </span>
                      </td>
                      <td>
                        <label className="toggle-switch">
                          <input
                            type="checkbox"
                            checked={flag.is_enabled}
                            onChange={() => handleToggle(flag.id, flag.is_enabled)}
                          />
                          <span className="slider"></span>
                        </label>
                      </td>
                      <td>
                        <button
                          onClick={() => handleDelete(flag.id, flag.feature_key)}
                          className="btn-sm btn-danger"
                          style={{ padding: '6px 10px' }}
                          title="Delete Flag"
                        >
                          <Trash2 size={15} />
                        </button>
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
