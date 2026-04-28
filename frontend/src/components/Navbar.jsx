import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Navbar() {
  const { user, logout } = useAuth();

  return (
    <nav className="navbar">
      <div className="navbar-inner">
        <Link to="/" className="navbar-brand">
          <span>🌴</span> MirissaGuest
        </Link>

        <ul className="navbar-links">
          <li><Link to="/">Home</Link></li>
          <li><Link to="/rooms">Rooms</Link></li>

          {user ? (
            <>
              <li><Link to="/my-bookings">My Bookings</Link></li>
              {user.role === 'admin' && (
                <li><Link to="/admin">Admin</Link></li>
              )}
              <li>
                <button
                  onClick={logout}
                  className="btn btn-outline btn-sm"
                  id="logout-btn"
                >
                  Logout
                </button>
              </li>
            </>
          ) : (
            <>
              <li><Link to="/login" className="btn btn-outline btn-sm">Login</Link></li>
              <li><Link to="/register" className="btn btn-primary btn-sm">Sign Up</Link></li>
            </>
          )}
        </ul>
      </div>
    </nav>
  );
}
