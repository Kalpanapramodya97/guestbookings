export default function Footer() {
  return (
    <footer className="footer">
      <div className="container">
        <div className="footer-brand">🌴 MirissaGuestBookings</div>
        <p>Beach Road, Mirissa, Southern Province, Sri Lanka</p>
        <p style={{ marginTop: '0.5rem', fontSize: '0.85rem', opacity: 0.6 }}>
          © {new Date().getFullYear()} MirissaGuestBookings. All rights reserved.
        </p>
      </div>
    </footer>
  );
}
