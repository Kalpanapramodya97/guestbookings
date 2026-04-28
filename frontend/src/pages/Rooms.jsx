import { useState, useEffect } from 'react';
import api from '../services/api';
import RoomCard from '../components/RoomCard';

export default function Rooms() {
  const [rooms, setRooms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('');

  useEffect(() => {
    const params = filter ? { type: filter } : {};
    api.get('/rooms', { params })
      .then((res) => setRooms(res.data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [filter]);

  return (
    <section className="section">
      <div className="container">
        <div className="section-header">
          <h2>Our Rooms</h2>
          <p>Find the perfect room for your Mirissa getaway</p>
        </div>

        {/* Filters */}
        <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'center', marginBottom: '2rem', flexWrap: 'wrap' }}>
          {['', 'single', 'double', 'suite', 'family'].map((type) => (
            <button
              key={type}
              className={`btn btn-sm ${filter === type ? 'btn-primary' : 'btn-outline'}`}
              onClick={() => { setFilter(type); setLoading(true); }}
              id={`filter-${type || 'all'}`}
            >
              {type ? type.charAt(0).toUpperCase() + type.slice(1) : 'All'}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="spinner" />
        ) : rooms.length > 0 ? (
          <div className="room-grid">
            {rooms.map((room) => (
              <RoomCard key={room.id} room={room} />
            ))}
          </div>
        ) : (
          <p style={{ textAlign: 'center', color: 'var(--color-text-secondary)', padding: '3rem' }}>
            No rooms found for this filter. Try a different type.
          </p>
        )}
      </div>
    </section>
  );
}
