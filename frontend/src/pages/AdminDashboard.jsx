import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';

export default function AdminDashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [bookings, setBookings] = useState([]);
  const [rooms, setRooms] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user || user.role !== 'admin') { navigate('/login'); return; }
    Promise.all([
      api.get('/bookings'),
      api.get('/rooms'),
    ])
      .then(([bRes, rRes]) => {
        setBookings(bRes.data);
        setRooms(rRes.data);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [user, navigate]);

  const updateStatus = async (id, status) => {
    try {
      await api.put(`/bookings/${id}`, { status });
      setBookings(bookings.map((b) => b.id === id ? { ...b, status } : b));
    } catch {
      alert('Failed to update booking.');
    }
  };

  if (loading) return <div className="spinner" />;

  const stats = {
    total: bookings.length,
    pending: bookings.filter((b) => b.status === 'pending').length,
    confirmed: bookings.filter((b) => b.status === 'confirmed').length,
    revenue: bookings
      .filter((b) => b.status === 'confirmed' || b.status === 'completed')
      .reduce((sum, b) => sum + parseFloat(b.total_price || 0), 0),
  };

  return (
    <section className="section">
      <div className="container">
        <div className="section-header">
          <h2>Admin Dashboard</h2>
          <p>Manage bookings, rooms, and guests</p>
        </div>

        {/* Stats */}
        <div className="admin-stats">
          <div className="stat-card">
            <div className="stat-number">{stats.total}</div>
            <div className="stat-label">Total Bookings</div>
          </div>
          <div className="stat-card">
            <div className="stat-number" style={{ color: 'var(--color-warning)' }}>{stats.pending}</div>
            <div className="stat-label">Pending</div>
          </div>
          <div className="stat-card">
            <div className="stat-number" style={{ color: 'var(--color-success)' }}>{stats.confirmed}</div>
            <div className="stat-label">Confirmed</div>
          </div>
          <div className="stat-card">
            <div className="stat-number">${stats.revenue.toFixed(0)}</div>
            <div className="stat-label">Revenue</div>
          </div>
        </div>

        {/* Rooms count */}
        <h3 style={{ marginBottom: '1rem' }}>🛏️ Rooms ({rooms.length})</h3>
        <div className="table-wrapper" style={{ marginBottom: '2rem' }}>
          <table className="data-table">
            <thead>
              <tr>
                <th>Room</th>
                <th>Type</th>
                <th>Guests</th>
                <th>Price/Night</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {rooms.map((r) => (
                <tr key={r.id}>
                  <td><strong>{r.name}</strong></td>
                  <td><span className="badge badge-type">{r.room_type}</span></td>
                  <td>{r.max_guests}</td>
                  <td>${parseFloat(r.price_per_night).toFixed(2)}</td>
                  <td>{r.is_active ? '✅ Active' : '❌ Inactive'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Bookings */}
        <h3 style={{ marginBottom: '1rem' }}>📋 All Bookings</h3>
        {bookings.length === 0 ? (
          <p style={{ color: 'var(--color-text-secondary)' }}>No bookings yet.</p>
        ) : (
          <div className="table-wrapper">
            <table className="data-table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Guest</th>
                  <th>Room</th>
                  <th>Check-in</th>
                  <th>Check-out</th>
                  <th>Total</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {bookings.map((b) => (
                  <tr key={b.id}>
                    <td>#{b.id}</td>
                    <td>{b.user_name || b.guest_name || '—'}<br /><small>{b.user_email || b.guest_email}</small></td>
                    <td>{b.room_name}</td>
                    <td>{new Date(b.check_in_date).toLocaleDateString()}</td>
                    <td>{new Date(b.check_out_date).toLocaleDateString()}</td>
                    <td><strong>${parseFloat(b.total_price || 0).toFixed(2)}</strong></td>
                    <td><span className={`badge badge-${b.status}`}>{b.status}</span></td>
                    <td>
                      <div style={{ display: 'flex', gap: '0.25rem', flexWrap: 'wrap' }}>
                        {b.status === 'pending' && (
                          <button
                            className="btn btn-primary btn-sm"
                            onClick={() => updateStatus(b.id, 'confirmed')}
                            id={`confirm-${b.id}`}
                          >
                            ✓ Confirm
                          </button>
                        )}
                        {(b.status === 'pending' || b.status === 'confirmed') && (
                          <button
                            className="btn btn-danger btn-sm"
                            onClick={() => updateStatus(b.id, 'cancelled')}
                            id={`cancel-${b.id}`}
                          >
                            ✗ Cancel
                          </button>
                        )}
                        {b.status === 'confirmed' && (
                          <button
                            className="btn btn-sm"
                            style={{ background: 'var(--color-info)', color: 'white' }}
                            onClick={() => updateStatus(b.id, 'completed')}
                            id={`complete-${b.id}`}
                          >
                            ✓ Complete
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
}
