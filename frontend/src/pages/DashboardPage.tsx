import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import api from '../lib/api';
import Nav from '../components/Nav';
import { toast } from '../components/Toast';

interface Run { id: string; icpQuery: string; mode: string; createdAt: number; emailSent: boolean; status: string; result: { selectedCompany?: { name: string; icpScore?: number } } | null; }

export default function DashboardPage() {
  const navigate = useNavigate();
  const [balance, setBalance] = useState<number | null>(null);
  const [runs, setRuns] = useState<Run[]>([]);

  useEffect(() => {
    api.get('/api/credits').then((r) => setBalance(r.data.balance)).catch(() => toast('Failed to load credits', 'error'));
    api.get('/api/history').then((r) => setRuns(r.data)).catch(() => toast('Failed to load history', 'error'));
  }, []);

  return (
    <>
      <Nav />
      <div className="page">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem', flexWrap: 'wrap', gap: '1rem' }}>
          <div>
            <h1 style={{ fontSize: '2.5rem' }}>Dashboard</h1>
            <p style={{ color: '#888' }}>Your outbound sales command center</p>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
            <div className="glass-card" style={{ padding: '0.75rem 1.25rem', textAlign: 'center' }}>
              <div style={{ fontSize: '0.75rem', color: '#888' }}>Credits</div>
              <div style={{ fontSize: '1.5rem', fontWeight: 700, color: '#ff8c42' }}>{balance ?? '—'}</div>
            </div>
            <button className="btn-fire" onClick={() => navigate('/run')}>+ New Run</button>
          </div>
        </div>

        <h2 style={{ fontSize: '1.5rem', marginBottom: '1rem' }}>Recent Runs</h2>
        {runs.length === 0 ? (
          <div className="glass-card" style={{ padding: '3rem', textAlign: 'center', color: '#888' }}>
            <p style={{ fontSize: '1.1rem', marginBottom: '1rem' }}>No runs yet</p>
            <button className="btn-fire" onClick={() => navigate('/run')}>Start your first run</button>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            {runs.map((run, i) => (
              <motion.div key={run.id} className="glass-card" style={{ padding: '1.25rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}
                initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}>
                <div>
                  <div style={{ fontWeight: 600, marginBottom: '0.25rem' }}>{run.icpQuery || 'Unnamed run'}</div>
                  <div style={{ fontSize: '0.8rem', color: '#888' }}>{new Date(run.createdAt).toLocaleDateString()} · {run.mode} mode</div>
                </div>
                <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                  {run.result?.selectedCompany && <span style={{ color: '#ff8c42', fontSize: '0.9rem' }}>{run.result.selectedCompany.name}</span>}
                  <span className={`badge badge-${run.emailSent ? 'completed' : 'pending'}`}>{run.emailSent ? 'Email sent' : 'Pending'}</span>
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </div>
    </>
  );
}
