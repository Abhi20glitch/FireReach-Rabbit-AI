import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import api from '../lib/api';
import Nav from '../components/Nav';
import { toast } from '../components/Toast';

type Step = 'idle' | 'phone' | 'otp' | 'done';

export default function CreditsPage() {
  const [balance, setBalance] = useState<number | null>(null);
  const [step, setStep] = useState<Step>('idle');
  const [phone, setPhone] = useState('');
  const [otp, setOtp] = useState('');
  const [sessionId, setSessionId] = useState('');
  const [loading, setLoading] = useState(false);
  const CREDITS_TO_BUY = 50;

  const fetchBalance = () => api.get('/api/credits').then((r) => setBalance(r.data.balance)).catch(() => toast('Failed to load balance', 'error'));
  useEffect(() => { fetchBalance(); }, []);

  const createSession = async () => {
    setLoading(true);
    try {
      const { data } = await api.post('/api/payments/demo/create', { phone, credits: CREDITS_TO_BUY });
      setSessionId(data.sessionId);
      setStep('otp');
      toast('OTP sent! (Check server console if DEMO_OTP_DEBUG=true)', 'info');
      if (data.otp) toast(`Demo OTP: ${data.otp}`, 'info');
    } catch { toast('Failed to create payment session', 'error'); }
    finally { setLoading(false); }
  };

  const submitOtp = async () => {
    setLoading(true);
    try {
      await api.post(`/api/payments/demo/${sessionId}/submit`, { otp });
      setStep('done');
      await fetchBalance();
      toast(`${CREDITS_TO_BUY} credits added!`, 'success');
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { error?: string } } }).response?.data?.error ?? 'Invalid or expired OTP';
      toast(msg, 'error');
    } finally { setLoading(false); }
  };

  return (
    <>
      <Nav />
      <div className="page" style={{ maxWidth: 560 }}>
        <h1 style={{ fontSize: '2.5rem', marginBottom: '0.25rem' }}>Credits</h1>
        <p style={{ color: '#888', marginBottom: '2rem' }}>Manage your usage credits</p>

        <div className="glass-card" style={{ padding: '2rem', textAlign: 'center', marginBottom: '2rem' }}>
          <div style={{ fontSize: '0.85rem', color: '#888', marginBottom: '0.5rem' }}>Current Balance</div>
          <div style={{ fontSize: '4rem', fontWeight: 800, color: '#ff8c42', fontFamily: 'Barlow Condensed, sans-serif' }}>{balance ?? '—'}</div>
          <div style={{ color: '#888', fontSize: '0.9rem' }}>credits</div>
        </div>

        <div className="glass-card" style={{ padding: '1.5rem' }}>
          <h2 style={{ fontSize: '1.5rem', marginBottom: '0.5rem' }}>Buy Credits</h2>
          <p style={{ color: '#888', marginBottom: '1.5rem', fontSize: '0.9rem' }}>Demo checkout — {CREDITS_TO_BUY} credits for free</p>

          {step === 'idle' && (
            <motion.button className="btn-fire" style={{ width: '100%' }} onClick={() => setStep('phone')} initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
              Buy {CREDITS_TO_BUY} Credits
            </motion.button>
          )}

          {step === 'phone' && (
            <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
              <div className="form-group">
                <label>Phone Number</label>
                <input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+1 555 000 0000" type="tel" />
              </div>
              <div style={{ display: 'flex', gap: '1rem' }}>
                <button className="btn-ghost" style={{ flex: 1 }} onClick={() => setStep('idle')}>Cancel</button>
                <button className="btn-fire" style={{ flex: 1 }} onClick={createSession} disabled={loading || !phone}>{loading ? 'Sending…' : 'Send OTP'}</button>
              </div>
            </motion.div>
          )}

          {step === 'otp' && (
            <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
              <div className="form-group">
                <label>Enter OTP</label>
                <input value={otp} onChange={(e) => setOtp(e.target.value)} placeholder="6-digit code" maxLength={6} />
              </div>
              <div style={{ display: 'flex', gap: '1rem' }}>
                <button className="btn-ghost" style={{ flex: 1 }} onClick={() => setStep('idle')}>Cancel</button>
                <button className="btn-fire" style={{ flex: 1 }} onClick={submitOtp} disabled={loading || otp.length !== 6}>{loading ? 'Verifying…' : 'Verify OTP'}</button>
              </div>
            </motion.div>
          )}

          {step === 'done' && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} style={{ textAlign: 'center', color: '#68d391', padding: '1rem' }}>
              ✅ {CREDITS_TO_BUY} credits added successfully!
              <br />
              <button className="btn-ghost" style={{ marginTop: '1rem' }} onClick={() => setStep('idle')}>Buy More</button>
            </motion.div>
          )}
        </div>

        <div className="glass-card" style={{ padding: '1.25rem', marginTop: '1.5rem' }}>
          <h3 style={{ fontSize: '1.1rem', marginBottom: '0.75rem' }}>Credit Costs</h3>
          <div style={{ display: 'flex', justifyContent: 'space-between', padding: '0.5rem 0', borderBottom: '1px solid rgba(255,255,255,0.05)', fontSize: '0.9rem' }}>
            <span>Manual Mode run</span><span style={{ color: '#ff8c42', fontWeight: 600 }}>5 credits</span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', padding: '0.5rem 0', fontSize: '0.9rem' }}>
            <span>Auto Mode run</span><span style={{ color: '#ff8c42', fontWeight: 600 }}>10 credits</span>
          </div>
        </div>
      </div>
    </>
  );
}
