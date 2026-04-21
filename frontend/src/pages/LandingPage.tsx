import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import Nav from '../components/Nav';

export default function LandingPage() {
  const navigate = useNavigate();
  return (
    <>
      <Nav />
      <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '2rem', textAlign: 'center' }}>
        <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }}>
          <h1 style={{ fontSize: 'clamp(3rem, 8vw, 6rem)', background: 'linear-gradient(135deg, #ff4e00, #ff8c42)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', marginBottom: '1rem' }}>
            FIREREACH
          </h1>
          <p style={{ fontSize: '1.25rem', color: '#aaa', maxWidth: 560, margin: '0 auto 2rem' }}>
            AI-powered outbound sales engine. Define your ICP, let the pipeline do the rest.
          </p>
          <div style={{ display: 'flex', gap: '1rem', justifyContent: 'center', flexWrap: 'wrap', marginBottom: '3rem' }}>
            <button className="btn-fire" style={{ fontSize: '1.1rem', padding: '0.9rem 2rem' }} onClick={() => navigate('/signup')}>Get Started Free</button>
            <button className="btn-ghost" style={{ fontSize: '1.1rem', padding: '0.9rem 2rem' }} onClick={() => navigate('/login')}>Login</button>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1.5rem', maxWidth: 700, margin: '0 auto' }}>
            {[
              { icon: '🎯', title: 'ICP Targeting', desc: 'Define your ideal customer and let AI find the best matches' },
              { icon: '📡', title: 'Signal Harvesting', desc: 'Real-time buying signals: hiring, funding, news' },
              { icon: '✉️', title: 'Auto Outreach', desc: 'Personalized emails generated and sent automatically' },
            ].map((f) => (
              <motion.div key={f.title} className="glass-card" style={{ padding: '1.5rem' }}
                initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}>
                <div style={{ fontSize: '2rem', marginBottom: '0.5rem' }}>{f.icon}</div>
                <h3 style={{ marginBottom: '0.5rem', fontSize: '1.1rem' }}>{f.title}</h3>
                <p style={{ color: '#888', fontSize: '0.9rem' }}>{f.desc}</p>
              </motion.div>
            ))}
          </div>
        </motion.div>
      </div>
    </>
  );
}
