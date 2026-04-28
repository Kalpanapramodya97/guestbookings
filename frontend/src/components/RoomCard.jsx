import { Link } from 'react-router-dom';

export default function RoomCard({ room }) {
  const imageSrc = room.primary_image || '/uploads/placeholder.jpg';

  return (
    <div className="card room-card" id={`room-card-${room.id}`}>
      <img
        src={imageSrc}
        alt={room.name}
        className="card-image"
        onError={(e) => {
          e.target.style.background = 'linear-gradient(135deg, #0e7490 0%, #065f46 100%)';
          e.target.style.display = 'flex';
          e.target.alt = '';
        }}
      />
      <div className="card-body">
        <span className="badge badge-type">{room.room_type}</span>
        <h3 style={{ margin: '0.5rem 0' }}>{room.name}</h3>
        <div className="room-meta">
          <span>👥 Up to {room.max_guests} guests</span>
          <span>🏠 {room.guest_house_name}</span>
        </div>
        <p style={{ color: 'var(--color-text-secondary)', fontSize: '0.9rem', margin: '0.5rem 0' }}>
          {room.description?.substring(0, 100)}
          {room.description?.length > 100 ? '...' : ''}
        </p>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '1rem' }}>
          <div className="room-price">
            ${parseFloat(room.price_per_night).toFixed(0)}
            <span> / night</span>
          </div>
          <Link to={`/rooms/${room.id}`} className="btn btn-primary btn-sm">
            View & Book
          </Link>
        </div>
      </div>
    </div>
  );
}
