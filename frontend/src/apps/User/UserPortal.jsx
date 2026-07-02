import React, { useState } from 'react';
import { API_BASE } from '../../context/AuthContext';
import Alert from '../../components/Alert';
import { Search, CheckCircle2, XCircle, AlertCircle, Sparkles } from 'lucide-react';

export default function UserPortal() {
  const [orgName, setOrgName] = useState('Acme Corp');
  const [featureKey, setFeatureKey] = useState('dark_mode');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');

  const handleCheck = async (e) => {
    e?.preventDefault();
    setError('');
    setResult(null);

    if (!orgName.trim() || !featureKey.trim()) {
      setError('Please enter both Organization Name and Feature Key.');
      return;
    }

    setLoading(true);
    try {
      const params = new URLSearchParams({
        org_name: orgName.trim(),
        feature_key: featureKey.trim(),
      });
      const res = await fetch(`${API_BASE}/flags/check?${params}`);
      const data = await res.json();

      if (!res.ok) {
        setError(data.error || 'Failed to check feature flag.');
      } else {
        setResult(data);
      }
    } catch (err) {
      setError('Cannot connect to API server. Make sure backend is running on port 3000.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container" style={{ maxWidth: '560px' }}>
      <div className="glass-card">
        <div style={{ textAlign: 'center', marginBottom: '28px' }}>
          <div style={{
            display: 'inline-flex',
            padding: '12px',
            background: 'rgba(99, 102, 241, 0.15)',
            borderRadius: '50%',
            color: '#818cf8',
            marginBottom: '12px'
          }}>
            <Sparkles size={28} />
          </div>
          <h1 style={{ fontSize: '24px', fontWeight: '700', marginBottom: '6px' }}>End User Flag Checker</h1>
          <p style={{ color: 'var(--text-muted)', fontSize: '14px' }}>
            Verify real-time feature flag availability for your organization
          </p>
        </div>

        <Alert type="error" message={error} />

        <form onSubmit={handleCheck}>
          <label>Organization Name</label>
          <input
            type="text"
            placeholder="e.g. Acme Corp"
            value={orgName}
            onChange={(e) => setOrgName(e.target.value)}
          />

          <label>Feature Key</label>
          <input
            type="text"
            placeholder="e.g. dark_mode, ai_assistant"
            value={featureKey}
            onChange={(e) => setFeatureKey(e.target.value)}
          />

          <button type="submit" className="btn" disabled={loading}>
            <Search size={18} />
            {loading ? 'Checking Status...' : 'Check Feature Flag'}
          </button>
        </form>

        {result && (
          <div style={{
            marginTop: '28px',
            padding: '24px',
            background: 'rgba(15, 23, 42, 0.6)',
            borderRadius: '12px',
            border: '1px solid rgba(255, 255, 255, 0.1)',
            textAlign: 'center',
            animation: 'slideIn 0.3s ease-out'
          }}>
            <p style={{ fontSize: '13px', color: 'var(--text-muted)', marginBottom: '8px' }}>
              Status for <strong style={{ color: '#fff' }}>{result.feature_key}</strong> in <strong style={{ color: '#fff' }}>{result.org_name}</strong>:
            </p>

            {!result.found ? (
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', color: '#fbbf24', fontSize: '18px', fontWeight: '600', marginTop: '12px' }}>
                <AlertCircle size={24} />
                <span>Feature Flag Not Found</span>
              </div>
            ) : result.is_enabled ? (
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', color: '#34d399', fontSize: '20px', fontWeight: '700', marginTop: '12px' }}>
                <CheckCircle2 size={26} />
                <span>ENABLED</span>
              </div>
            ) : (
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', color: '#f87171', fontSize: '20px', fontWeight: '700', marginTop: '12px' }}>
                <XCircle size={26} />
                <span>DISABLED</span>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
