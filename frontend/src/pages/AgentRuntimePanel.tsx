import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { consumeStream } from '../lib/stream';
import Nav from '../components/Nav';
import { toast } from '../components/Toast';

const STAGES = [
  { name: 'Company Discovery', icon: '🔍' },
  { name: 'Signal Harvesting', icon: '📡' },
  { name: 'Signal Verification', icon: '✅' },
  { name: 'ICP Scoring', icon: '🎯' },
  { name: 'Ranking', icon: '🏆' },
  { name: 'Contact Discovery', icon: '👤' },
  { name: 'Outreach Generation', icon: '✉️' },
];

type Status = 'pending' | 'in-progress' | 'completed' | 'error';

export default function AgentRuntimePanel() {
  const navigate = useNavigate();
  const [statuses, setStatuses] = useState<Status[]>(Array(7).fill('pending'));
  const [statusMsg, setStatusMsg] = useState('Initializing pipeline…');
  const [isManual, setIsManual] = useState(false);

  useEffect(() => {
    const raw = sessionStorage.getItem('runConfig');
    if (!raw) { navigate('/run'); return; }
    const icpInput = JSON.parse(raw);
    setIsManual(icpInput.mode === 'manual');

    const apiBase = import.meta.env.VITE_API_URL ?? 'http://localhost:3001';

    consumeStream(
      `${apiBase}/run-agent?stream=true`,
      { icpInput },
      (event) => {
        const e = event as { type: string; stage?: number; stageName?: string; status?: string; message?: string; data?: unknown };
        if (e.type === 'step' && e.stage) {
          const idx = e.stage - 1;
          setStatuses((prev) => { const next = [...prev]; next[idx] = (e.status as Status) ?? 'pending'; return next; });
          setStatusMsg(`${e.stageName}: ${e.status}`);
        }
        if (e.type === 'manual-select') {
          const data = e.data as { companies: unknown[] };
          sessionStorage.setItem('pipelineResult', JSON.stringify({ companies: data.companies, rankings: data.companies, selectedCompany: null, contact: null, emailDraft: '' }));
          setStatusMsg('Select a company to continue…');
          setTimeout(() => navigate('/run/results'), 800);
        }
        if (e.type === 'result') {
          sessionStorage.setItem('pipelineResult', JSON.stringify(e.data));
          setStatusMsg('Pipeline complete!');
          setTimeout(() => navigate('/run/results'), 800);
        }
      },
      () => {},
      (err) => toast(err, 'error')
    );
  }, [navigate]);

  return (
    <>
      <Nav />
      <div className="page" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '2rem', alignItems: 'start' }}>
        <div>
          <h1 style={{ fontSize: '2rem', marginBottom: '0.25rem' }}>Pipeline Running</h1>
          <p style={{ color: '#888', marginBottom: '2rem' }}>{isManual ? 'Manual mode — you will select the company' : 'Auto mode — AI will select the best match'}</p>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            {STAGES.map((stage, i) => (
              <motion.div key={stage.name} className="glass-card" style={{ padding: '1rem 1.25rem', display: 'flex', alignItems: 'center', gap: '1rem' }}
                initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.08 }}>
                <span style={{ fontSize: '1.4rem' }}>{stage.icon}</span>
                <span style={{ flex: 1, fontWeight: 500 }}>{stage.name}</span>
                <span className={`badge badge-${statuses[i]}`}>{statuses[i]}</span>
              </motion.div>
            ))}
          </div>

          <div style={{ marginTop: '1.5rem', padding: '1rem', background: 'rgba(255,78,0,0.05)', border: '1px solid rgba(255,78,0,0.15)', borderRadius: 8, color: '#ff8c42', fontSize: '0.9rem' }}>
            {statusMsg}
          </div>
        </div>

        <div style={{ position: 'sticky', top: '5rem' }}>
          <PipelineViz statuses={statuses} />
        </div>
      </div>
    </>
  );
}

function PipelineViz({ statuses }: { statuses: Status[] }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.5rem', padding: '2rem' }}>
      {STAGES.map((stage, i) => {
        const s = statuses[i];
        const color = s === 'completed' ? '#ff4e00' : s === 'in-progress' ? '#ff8c42' : s === 'error' ? '#e53e3e' : '#333';
        return (
          <div key={stage.name} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
            <motion.div
              animate={{ boxShadow: s === 'in-progress' ? ['0 0 0px rgba(255,140,66,0)', '0 0 20px rgba(255,140,66,0.8)', '0 0 0px rgba(255,140,66,0)'] : 'none' }}
              transition={{ repeat: Infinity, duration: 1.2 }}
              style={{ width: 48, height: 48, borderRadius: '50%', background: color, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.2rem', border: `2px solid ${color}`, transition: 'background 0.3s' }}>
              {stage.icon}
            </motion.div>
            {i < STAGES.length - 1 && (
              <div style={{ width: 2, height: 24, background: statuses[i] === 'completed' ? '#ff4e00' : '#333', transition: 'background 0.3s' }} />
            )}
          </div>
        );
      })}
    </div>
  );
}
