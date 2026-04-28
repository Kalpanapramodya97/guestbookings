import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';

export default function MyBookings() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) { navigate('/login'); return; }
    api.get('/bookings')
      .then((res) => setBookings(res.data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [user, navigate]);

  const cancelBooking = async (id) => {
    if (!window.confirm('Are you sure you want to cancel this booking?')) return;
    try {
      await api.delete(`/bookings/${id}`);
      setBookings(bookings.map((b) => b.id === id ? { ...b, status: 'cancelled' } : b));
    } catch {
      alert('Failed to cancel booking.');
    }
  };

  if (loading) return <div className="spinner" />;

  return (
    <section className="section">
      <div className="container">
        <div className="section-header">
          <h2>My Bookings</h2>
          <p>View and manage your reservations</p>
        </div>

        {bookings.length === 0 ? (
          <p style={{ textAlign: 'center', color: 'var(--color-text-secondary)', padding: '3rem' }}>
            You haven't made any bookings yet. <a href="/rooms">Browse rooms</a> to get started!
          </p>
        ) : (
          <div className="table-wrapper">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Room</th>
                  <th>Check-in</th>
                  <th>Check-out</th>
                  <th>Guests</th>
                  <th>Total</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {bookings.map((b) => (
                  <tr key={b.id}>
                    <td><strong>{b.room_name}</strong><br /><small>{b.room_type}</small></td>
                    <td>{new Date(b.check_in_date).toLocaleDateString()}</td>
                    <td>{new Date(b.check_out_date).toLocaleDateString()}</td>
                    <td>{b.num_guests}</td>
                    <td><strong>${parseFloat(b.total_price).toFixed(2)}</strong></td>
                    <td><span className={`badge badge-${b.status}`}>{b.status}</span></td>
                    <td>
                      {(b.status === 'pending' || b.status === 'confirmed') && (
                        <button
                          className="btn btn-danger btn-sm"
                          onClick={() => cancelBooking(b.id)}
                          id={`cancel-booking-${b.id}`}
                        >
                          Cancel
                        </button>
                      )}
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
