import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import api from '../lib/api';
import Nav from '../components/Nav';
import { toast } from '../components/Toast';

export default function RunConfigPage() {
  const navigate = useNavigate();
  const [form, setForm] = useState({ description: '', industry: '', location: '', companySize: '' });
  const [mode, setMode] = useState<'manual' | 'auto'>('manual');
  const [showConfirm, setShowConfirm] = useState(false);
  const [loading, setLoading] = useState(false);
  const cost = mode === 'manual' ? 5 : 10;

  const set = (k: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setForm((f) => ({ ...f, [k]: e.target.value }));

  const handleSubmit = (e: React.FormEvent) => { e.preventDefault(); setShowConfirm(true); };

  const confirm = async () => {
    setLoading(true);
    const icpInput = { ...form, mode };
    sessionStorage.setItem('runConfig', JSON.stringify(icpInput));
    try {
      // Check balance first
      const { data: { balance } } = await api.get('/api/credits');
      if (balance < cost) {
        toast(`Insufficient credits. Need ${cost}, have ${balance}.`, 'error');
        navigate('/credits');
        return;
      }
      navigate('/run/active');
    } catch {
      toast('Failed to start run', 'error');
    } finally {
      setLoading(false);
      setShowConfirm(false);
    }
  };

  return (
    <>
      <Nav />
      <div className="page" style={{ maxWidth: 640 }}>
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
          <h1 style={{ fontSize: '2.5rem', marginBottom: '0.25rem' }}>New Run</h1>
          <p style={{ color: '#888', marginBottom: '2rem' }}>Define your Ideal Customer Profile</p>

          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label>ICP Description</label>
              <textarea value={form.description} onChange={set('description')} required rows={3} placeholder="e.g. B2B SaaS companies with 50-200 employees focused on HR tech..." />
            </div>
            <div className="form-row">
              <div className="form-group">
                <label>Industry</label>
                <input value={form.industry} onChange={set('industry')} required placeholder="e.g. SaaS, Fintech" />
              </div>
              <div className="form-group">
                <label>Location</label>
                <input value={form.location} onChange={set('location')} required placeholder="e.g. San Francisco, USA" />
              </div>
            </div>
            <div className="form-group">
              <label>Company Size</label>
              <input value={form.companySize} onChange={set('companySize')} required placeholder="e.g. 50-200 employees" />
            </div>

            <div style={{ marginBottom: '1.5rem' }}>
              <label style={{ marginBottom: '0.75rem' }}>Run Mode</label>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                {(['manual', 'auto'] as const).map((m) => (
                  <div key={m} onClick={() => setMode(m)} className="glass-card" style={{ padding: '1.25rem', cursor: 'pointer', borderColor: mode === m ? '#ff4e00' : undefined, boxShadow: mode === m ? '0 0 16px rgba(255,78,0,0.2)' : undefined }}>
                    <div style={{ fontWeight: 700, fontSize: '1.1rem', textTransform: 'capitalize', marginBottom: '0.25rem' }}>{m} Mode</div>
                    <div style={{ color: '#888', fontSize: '0.85rem' }}>{m === 'manual' ? 'You pick the company' : 'AI picks automatically'}</div>
                    <div style={{ color: '#ff8c42', fontWeight: 700, marginTop: '0.5rem' }}>{m === 'manual' ? 5 : 10} credits</div>
                  </div>
                ))}
              </div>
            </div>

            <button className="btn-fire" type="submit" style={{ width: '100%' }}>Launch Pipeline →</button>
          </form>
        </motion.div>

        {showConfirm && (
          <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.7)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 200 }}>
            <div className="glass-card" style={{ padding: '2rem', maxWidth: 380, width: '90%', textAlign: 'center' }}>
              <h2 style={{ marginBottom: '0.75rem' }}>Confirm Run</h2>
              <p style={{ color: '#888', marginBottom: '1.5rem' }}>This will deduct <strong style={{ color: '#ff8c42' }}>{cost} credits</strong> from your balance.</p>
              <div style={{ display: 'flex', gap: '1rem' }}>
                <button className="btn-ghost" style={{ flex: 1 }} onClick={() => setShowConfirm(false)}>Cancel</button>
                <button className="btn-fire" style={{ flex: 1 }} onClick={confirm} disabled={loading}>{loading ? 'Starting…' : 'Confirm'}</button>
              </div>
            </div>
          </div>
        )}
      </div>
    </>
  );
}
