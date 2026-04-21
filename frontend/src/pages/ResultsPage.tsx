import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import api from '../lib/api';
import Nav from '../components/Nav';
import { toast } from '../components/Toast';

interface Signal { type: string; description: string; verified: boolean; }
interface Company { name: string; domain: string; industry: string; location: string; size: string; signals: Signal[]; icpScore?: number; rank?: number; }
interface Contact { name: string; title: string; email: string; }
interface PipelineResult { companies: Company[]; rankings: Company[]; selectedCompany: Company | null; contact: Contact | null; emailDraft: string; }

export default function ResultsPage() {
  const navigate = useNavigate();
  const [result, setResult] = useState<PipelineResult | null>(null);
  const [emailDraft, setEmailDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [selecting, setSelecting] = useState(false);

  useEffect(() => {
    const raw = sessionStorage.getItem('pipelineResult');
    if (!raw) { navigate('/dashboard'); return; }
    const r: PipelineResult = JSON.parse(raw);
    setResult(r);
    setEmailDraft(r.emailDraft ?? '');
  }, [navigate]);

  const selectCompany = async (company: Company) => {
    setSelecting(true);
    try {
      const raw = sessionStorage.getItem('runConfig');
      const icpInput = raw ? JSON.parse(raw) : {};
      const { data } = await api.post('/select-company', { icpInput, selectedCompany: company });
      setResult(data);
      setEmailDraft(data.emailDraft ?? '');
      sessionStorage.setItem('pipelineResult', JSON.stringify(data));
    } catch { toast('Failed to select company', 'error'); }
    finally { setSelecting(false); }
  };

  const sendEmail = async () => {
    if (!result?.contact) return;
    setSending(true);
    try {
      const runId = (result as unknown as { runId?: string }).runId ?? '';
      await api.post('/send-email', { to: result.contact.email, subject: `Reaching out from FireReach`, body: emailDraft, runId });
      toast('Email sent successfully!', 'success');
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { error?: string } } }).response?.data?.error ?? 'Failed to send email';
      toast(msg, 'error');
    } finally { setSending(false); }
  };

  if (!result) return null;

  const isManual = !result.selectedCompany;

  return (
    <>
      <Nav />
      <div className="page">
        <h1 style={{ fontSize: '2.5rem', marginBottom: '0.25rem' }}>Results</h1>
        <p style={{ color: '#888', marginBottom: '2rem' }}>{isManual ? 'Select a company to continue' : 'Your top match'}</p>

        {isManual ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            {result.rankings.map((company, i) => (
              <motion.div key={company.name} className="glass-card" style={{ padding: '1.5rem', cursor: 'pointer' }}
                initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}
                onClick={() => !selecting && selectCompany(company)}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
                  <div>
                    <div style={{ fontWeight: 700, fontSize: '1.2rem' }}>#{company.rank} {company.name}</div>
                    <div style={{ color: '#888', fontSize: '0.85rem' }}>{company.industry} · {company.location}</div>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <div style={{ color: '#ff8c42', fontWeight: 700, fontSize: '1.5rem' }}>{company.icpScore ?? '—'}</div>
                    <div style={{ color: '#888', fontSize: '0.75rem' }}>ICP Score</div>
                  </div>
                </div>
                {company.signals.length > 0 && (
                  <div style={{ marginTop: '0.75rem', display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                    {company.signals.slice(0, 3).map((s, j) => (
                      <span key={j} className={`badge ${s.verified ? 'badge-completed' : 'badge-pending'}`}>{s.type}</span>
                    ))}
                  </div>
                )}
              </motion.div>
            ))}
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '2rem', alignItems: 'start' }}>
            <div>
              <CompanyCard company={result.selectedCompany!} />
              {result.contact && <ContactCard contact={result.contact} />}
            </div>
            <div>
              <div className="glass-card" style={{ padding: '1.5rem' }}>
                <h3 style={{ marginBottom: '1rem', fontSize: '1.25rem' }}>Email Draft</h3>
                <textarea value={emailDraft} onChange={(e) => setEmailDraft(e.target.value)} rows={12} style={{ marginBottom: '1rem', resize: 'vertical' }} />
                <button className="btn-fire" style={{ width: '100%' }} onClick={sendEmail} disabled={sending || !result.contact}>
                  {sending ? 'Sending…' : '📤 Send Email'}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </>
  );
}

function CompanyCard({ company }: { company: Company }) {
  return (
    <div className="glass-card" style={{ padding: '1.5rem', marginBottom: '1rem' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1rem' }}>
        <div>
          <h2 style={{ fontSize: '1.75rem' }}>{company.name}</h2>
          <p style={{ color: '#888' }}>{company.industry} · {company.location} · {company.size}</p>
        </div>
        <div style={{ textAlign: 'right' }}>
          <div style={{ color: '#ff8c42', fontWeight: 700, fontSize: '2rem' }}>{company.icpScore ?? '—'}</div>
          <div style={{ color: '#888', fontSize: '0.75rem' }}>ICP Score</div>
        </div>
      </div>
      {company.signals.length > 0 && (
        <div>
          <div style={{ fontSize: '0.85rem', color: '#888', marginBottom: '0.5rem' }}>Signals</div>
          {company.signals.map((s, i) => (
            <div key={i} style={{ fontSize: '0.85rem', padding: '0.4rem 0', borderBottom: '1px solid rgba(255,255,255,0.05)', display: 'flex', gap: '0.5rem', alignItems: 'flex-start' }}>
              <span className={`badge ${s.verified ? 'badge-completed' : 'badge-pending'}`} style={{ flexShrink: 0 }}>{s.type}</span>
              <span style={{ color: '#ccc' }}>{s.description}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function ContactCard({ contact }: { contact: Contact }) {
  return (
    <div className="glass-card" style={{ padding: '1.25rem' }}>
      <div style={{ fontSize: '0.85rem', color: '#888', marginBottom: '0.5rem' }}>Decision Maker</div>
      <div style={{ fontWeight: 700, fontSize: '1.1rem' }}>{contact.name}</div>
      <div style={{ color: '#888', fontSize: '0.9rem' }}>{contact.title}</div>
      <div style={{ color: '#ff8c42', fontSize: '0.9rem', marginTop: '0.25rem' }}>{contact.email}</div>
    </div>
  );
}
