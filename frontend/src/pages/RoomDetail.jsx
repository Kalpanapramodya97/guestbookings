import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';

export default function RoomDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [room, setRoom] = useState(null);
  const [loading, setLoading] = useState(true);
  const [booking, setBooking] = useState({
    check_in_date: '',
    check_out_date: '',
    num_guests: 1,
    guest_name: '',
    guest_email: '',
    guest_phone: '',
    notes: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState(null);

  useEffect(() => {
    api.get(`/rooms/${id}`)
      .then((res) => setRoom(res.data))
      .catch(() => setMessage({ type: 'error', text: 'Room not found.' }))
      .finally(() => setLoading(false));
  }, [id]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!user) {
      navigate('/login');
      return;
    }
    setSubmitting(true);
    setMessage(null);
    try {
      await api.post('/bookings', { room_id: parseInt(id), ...booking });
      setMessage({ type: 'success', text: '🎉 Booking submitted! We will confirm shortly.' });
      setBooking({ check_in_date: '', check_out_date: '', num_guests: 1, guest_name: '', guest_email: '', guest_phone: '', notes: '' });
    } catch (err) {
      setMessage({ type: 'error', text: err.response?.data?.error || 'Booking failed.' });
    } finally {
      setSubmitting(false);
    }
  };

  // Calculate nights and total
  const nights = booking.check_in_date && booking.check_out_date
    ? Math.max(0, Math.ceil((new Date(booking.check_out_date) - new Date(booking.check_in_date)) / 86400000))
    : 0;
  const total = room ? (nights * parseFloat(room.price_per_night)).toFixed(2) : '0.00';

  if (loading) return <div className="spinner" />;
  if (!room) return <div className="container section"><p>Room not found.</p></div>;

  const imageSrc = room.images?.[0]?.image_path || '/uploads/placeholder.jpg';

  return (
    <section className="room-detail">
      <div className="container">
        <div className="room-detail-grid">
          {/* Left: Image & Info */}
          <div>
            <img
              src={imageSrc}
              alt={room.name}
              className="room-detail-image"
              onError={(e) => {
                e.target.style.background = 'linear-gradient(135deg, #0e7490, #065f46)';
              }}
            />
            <div style={{ marginTop: '1.5rem' }}>
              <span className="badge badge-type">{room.room_type}</span>
              <h1 style={{ margin: '0.75rem 0 0.5rem' }}>{room.name}</h1>
              <p style={{ color: 'var(--color-text-secondary)', fontSize: '0.95rem' }}>
                🏠 {room.guest_house_name}
              </p>
              <p style={{ margin: '1rem 0', lineHeight: 1.7 }}>{room.description}</p>
              <div style={{ display: 'flex', gap: '2rem', margin: '1.5rem 0' }}>
                <div>
                  <strong style={{ fontSize: '1.8rem', color: 'var(--color-primary)' }}>
                    ${parseFloat(room.price_per_night).toFixed(0)}
                  </strong>
                  <span style={{ color: 'var(--color-text-muted)' }}> / night</span>
                </div>
                <div style={{ color: 'var(--color-text-secondary)' }}>
                  <div>👥 Up to {room.max_guests} guests</div>
                </div>
              </div>
            </div>
          </div>

          {/* Right: Booking Form */}
          <div className="booking-form">
            <h3>📅 Book This Room</h3>

            {message && (
              <div className={`alert alert-${message.type}`}>{message.text}</div>
            )}

            <form onSubmit={handleSubmit}>
              <div className="form-row">
                <div className="form-group">
                  <label htmlFor="check_in">Check-in</label>
                  <input
                    type="date"
                    id="check_in"
                    className="form-input"
                    value={booking.check_in_date}
                    min={new Date().toISOString().split('T')[0]}
                    onChange={(e) => setBooking({ ...booking, check_in_date: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label htmlFor="check_out">Check-out</label>
                  <input
                    type="date"
                    id="check_out"
                    className="form-input"
                    value={booking.check_out_date}
                    min={booking.check_in_date || new Date().toISOString().split('T')[0]}
                    onChange={(e) => setBooking({ ...booking, check_out_date: e.target.value })}
                    required
                  />
                </div>
              </div>

              <div className="form-group">
                <label htmlFor="num_guests">Number of Guests</label>
                <select
                  id="num_guests"
                  className="form-input"
                  value={booking.num_guests}
                  onChange={(e) => setBooking({ ...booking, num_guests: parseInt(e.target.value) })}
                >
                  {Array.from({ length: room.max_guests }, (_, i) => i + 1).map((n) => (
                    <option key={n} value={n}>{n} guest{n > 1 ? 's' : ''}</option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label htmlFor="guest_name">Full Name</label>
                <input
                  type="text"
                  id="guest_name"
                  className="form-input"
                  placeholder="Your full name"
                  value={booking.guest_name}
                  onChange={(e) => setBooking({ ...booking, guest_name: e.target.value })}
                />
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label htmlFor="guest_email">Email</label>
                  <input
                    type="email"
                    id="guest_email"
                    className="form-input"
                    placeholder="you@email.com"
                    value={booking.guest_email}
                    onChange={(e) => setBooking({ ...booking, guest_email: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label htmlFor="guest_phone">Phone</label>
                  <input
                    type="tel"
                    id="guest_phone"
                    className="form-input"
                    placeholder="+94 77 123 4567"
                    value={booking.guest_phone}
                    onChange={(e) => setBooking({ ...booking, guest_phone: e.target.value })}
                  />
                </div>
              </div>

              <div className="form-group">
                <label htmlFor="notes">Special Requests</label>
                <textarea
                  id="notes"
                  className="form-input"
                  rows="3"
                  placeholder="Any special requests..."
                  value={booking.notes}
                  onChange={(e) => setBooking({ ...booking, notes: e.target.value })}
                />
              </div>

              {/* Price Summary */}
              {nights > 0 && (
                <div style={{
                  background: 'var(--color-primary-bg)',
                  padding: '1rem',
                  borderRadius: 'var(--radius-md)',
                  marginBottom: '1rem',
                }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.25rem' }}>
                    <span>${parseFloat(room.price_per_night).toFixed(0)} × {nights} night{nights > 1 ? 's' : ''}</span>
                    <strong>${total}</strong>
                  </div>
                </div>
              )}

              <button
                type="submit"
                className="btn btn-accent"
                style={{ width: '100%' }}
                disabled={submitting}
                id="submit-booking"
              >
                {submitting ? 'Submitting...' : user ? '🎉 Book Now' : '🔒 Login to Book'}
              </button>
            </form>
          </div>
        </div>
      </div>
    </section>
  );
}
