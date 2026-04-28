import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../services/api';
import RoomCard from '../components/RoomCard';

export default function Home() {
  const [rooms, setRooms] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/rooms')
      .then((res) => setRooms(res.data.slice(0, 4)))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  return (
    <>
      {/* ── Hero ── */}
      <section className="hero" id="hero">
        <div className="hero-content">
          <h1>Your Tropical Paradise in Mirissa</h1>
          <p className="hero-subtitle">
            Wake up to the sound of waves, enjoy golden sunsets, and experience
            the warmth of Sri Lankan hospitality. Book your dream stay today.
          </p>
          <div style={{ display: 'flex', gap: '1rem', justifyContent: 'center', flexWrap: 'wrap' }}>
            <Link to="/rooms" className="btn btn-accent" id="cta-explore">
              🏖️ Explore Rooms
            </Link>
            <Link to="/register" className="btn btn-outline" style={{ color: 'white', borderColor: 'white' }}>
              ✨ Create Account
            </Link>
          </div>
        </div>
        <div className="hero-wave">
          <svg viewBox="0 0 1440 80" preserveAspectRatio="none">
            <path fill="#f8fafc" d="M0,40 C360,80 720,0 1080,40 C1260,60 1380,50 1440,40 L1440,80 L0,80 Z" />
          </svg>
        </div>
      </section>

      {/* ── Features ── */}
      <section className="section" id="features">
        <div className="container">
          <div className="section-header">
            <h2>Why Choose Mirissa?</h2>
            <p>Experience the best of southern Sri Lanka's coastline</p>
          </div>
          <div className="features-grid">
            <div className="feature-card">
              <div className="feature-icon">🐋</div>
              <h3>Whale Watching</h3>
              <p>Mirissa is one of the best spots in the world for blue whale and dolphin sightings.</p>
            </div>
            <div className="feature-card">
              <div className="feature-icon">🏄</div>
              <h3>World-Class Surfing</h3>
              <p>Perfect waves for beginners and experienced surfers alike, year-round.</p>
            </div>
            <div className="feature-card">
              <div className="feature-icon">🌅</div>
              <h3>Stunning Sunsets</h3>
              <p>Watch the sun dip below the Indian Ocean from our beachfront rooms.</p>
            </div>
            <div className="feature-card">
              <div className="feature-icon">🍛</div>
              <h3>Authentic Cuisine</h3>
              <p>Fresh seafood and traditional Sri Lankan dishes prepared daily.</p>
            </div>
          </div>
        </div>
      </section>

      {/* ── Featured Rooms ── */}
      <section className="section" style={{ background: 'var(--color-surface-alt)' }} id="featured-rooms">
        <div className="container">
          <div className="section-header">
            <h2>Featured Rooms</h2>
            <p>Handpicked accommodations for an unforgettable stay</p>
          </div>
          {loading ? (
            <div className="spinner" />
          ) : rooms.length > 0 ? (
            <>
              <div className="room-grid">
                {rooms.map((room) => (
                  <RoomCard key={room.id} room={room} />
                ))}
              </div>
              <div style={{ textAlign: 'center', marginTop: '2rem' }}>
                <Link to="/rooms" className="btn btn-primary">View All Rooms →</Link>
              </div>
            </>
          ) : (
            <p style={{ textAlign: 'center', color: 'var(--color-text-secondary)' }}>
              No rooms available yet. Check back soon!
            </p>
          )}
        </div>
      </section>
    </>
  );
}
