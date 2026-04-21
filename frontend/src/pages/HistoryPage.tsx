import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import api from '../lib/api';
import Nav from '../components/Nav';
import { toast } from '../components/Toast';

interface Run { id: string; icpQuery: string; mode: string; createdAt: number; emailSent: boolean; status: string; result: { selectedCompany?: { name: string; icpScore?: number }; contact?: { email: string } } | null; }

export default function HistoryPage() {
  const [runs, setRuns] = useState<Run[]>([]);
  const [expanded, setExpanded] = useState<string | null>(null);

  useEffect(() => {
    api.get('/api/history').then((r) => setRuns(r.data)).catch(() => toast('Failed to load history', 'error'));
  }, []);

  return (
    <>
      <Nav />
      <div className="page">
        <h1 style={{ fontSize: '2.5rem', marginBottom: '0.25rem' }}>Run History</h1>
        <p style={{ color: '#888', marginBottom: '2rem' }}>All your past pipeline runs</p>

        {runs.length === 0 ? (
          <div className="glass-card" style={{ padding: '3rem', textAlign: 'center', color: '#888' }}>No runs yet</div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr 1fr 80px 100px', gap: '1rem', padding: '0.5rem 1.25rem', fontSize: '0.8rem', color: '#888', fontWeight: 600, textTransform: 'uppercase' }}>
              <span>Date</span><span>ICP Query</span><span>Top Company</span><span>Score</span><span>Status</span>
            </div>
            {runs.map((run, i) => (
              <motion.div key={run.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04 }}>
                <div className="glass-card" style={{ padding: '1rem 1.25rem', cursor: 'pointer' }} onClick={() => setExpanded(expanded === run.id ? null : run.id)}>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr 1fr 80px 100px', gap: '1rem', alignItems: 'center' }}>
                    <span style={{ fontSize: '0.85rem', color: '#888' }}>{new Date(run.createdAt).toLocaleDateString()}</span>
                    <span style={{ fontWeight: 500, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{run.icpQuery || '—'}</span>
                    <span style={{ color: '#ff8c42', fontSize: '0.9rem' }}>{run.result?.selectedCompany?.name ?? '—'}</span>
                    <span style={{ fontWeight: 700 }}>{run.result?.selectedCompany?.icpScore ?? '—'}</span>
                    <span className={`badge badge-${run.emailSent ? 'completed' : 'pending'}`}>{run.emailSent ? 'Sent' : 'Pending'}</span>
                  </div>
                </div>
                <AnimatePresence>
                  {expanded === run.id && (
                    <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }}
                      style={{ overflow: 'hidden' }}>
                      <div className="glass-card" style={{ padding: '1.25rem', marginTop: '0.25rem', borderRadius: '0 0 12px 12px' }}>
                        <div style={{ fontSize: '0.8rem', color: '#888', marginBottom: '0.5rem' }}>Full Result</div>
                        <pre style={{ fontSize: '0.75rem', color: '#ccc', overflow: 'auto', maxHeight: 300, background: 'rgba(0,0,0,0.3)', padding: '1rem', borderRadius: 6 }}>
                          {JSON.stringify(run.result, null, 2)}
                        </pre>
                        <div style={{ marginTop: '0.75rem', fontSize: '0.85rem' }}>
                          Email sent: <span style={{ color: run.emailSent ? '#68d391' : '#888' }}>{run.emailSent ? 'Yes' : 'No'}</span>
                          {run.result?.contact?.email && <span style={{ marginLeft: '1rem', color: '#888' }}>To: {run.result.contact.email}</span>}
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.div>
            ))}
          </div>
        )}
      </div>
    </>
  );
}
