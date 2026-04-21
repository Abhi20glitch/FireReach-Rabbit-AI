import { useNavigate, Link } from 'react-router-dom';

export default function Nav() {
  const navigate = useNavigate();
  const token = localStorage.getItem('token');

  const logout = () => {
    localStorage.removeItem('token');
    navigate('/login');
  };

  return (
    <nav className="nav">
      <Link to={token ? '/dashboard' : '/'} className="nav-logo">🔥 FireReach</Link>
      <div className="nav-links">
        {token ? (
          <>
            <Link to="/dashboard">Dashboard</Link>
            <Link to="/history">History</Link>
            <Link to="/credits">Credits</Link>
            <button className="btn-ghost" style={{ padding: '0.4rem 1rem' }} onClick={logout}>Logout</button>
          </>
        ) : (
          <>
            <Link to="/login">Login</Link>
            <Link to="/signup"><button className="btn-fire" style={{ padding: '0.4rem 1rem' }}>Sign Up</button></Link>
          </>
        )}
      </div>
    </nav>
  );
}
