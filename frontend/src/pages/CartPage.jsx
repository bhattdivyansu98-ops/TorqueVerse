import React from 'react';
import { Link } from 'react-router-dom';

function CartPage({ bookings, setBookings }) {
  return (
    <div style={{ backgroundColor: '#32436f', minHeight: '100vh', color: '#FFF', padding: '40px 5%', fontFamily: 'system-ui' }}>
      <Link to="/" style={{ color: '#00F2FE', textDecoration: 'none', fontWeight: '700' }}>← Back to Showroom</Link>
      
      <h1 style={{ marginTop: '20px' }}>📅 Active Test Drive Appointments ({bookings.length})</h1>
      <p style={{ color: '#9CA3AF', marginBottom: '40px' }}>Manage and monitor your requested virtual sessions.</p>

      {bookings.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '50px', backgroundColor: '#0144ff', borderRadius: '12px' }}>
          <h3 style={{ color: '#9CA3AF' }}>No active bookings found. Select a car to schedule a test drive!</h3>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          {bookings.map(booking => (
            <div key={booking.id} style={{ backgroundColor: '#151B2C', borderRadius: '12px', border: '1px solid #1F293D', padding: '20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap' }}>
              <div>
                <span style={{ backgroundColor: '#059669', color: '#FFF', padding: '3px 10px', borderRadius: '20px', fontSize: '11px', fontWeight: '700' }}>{booking.status}</span>
                <h3 style={{ fontSize: '20px', color: '#00F2FE', margin: '8px 0 4px 0' }}>{booking.carName}</h3>
                <p style={{ margin: 0, color: '#9CA3AF', fontSize: '13px' }}>📍 Mode: {booking.location}</p>
                <p style={{ margin: '6px 0 0 0', color: '#9CA3AF', fontSize: '13px' }}>🧾 {booking.bookingType || booking.paymentType || 'Test Drive'}</p>
                <p style={{ margin: '4px 0 0 0', color: '#9CA3AF', fontSize: '13px' }}>💳 Token: ₹{booking.tokenAmount?.toLocaleString('en-IN') || '20'}</p>
              </div>
              <div style={{ textAlign: 'right', backgroundColor: '#0B0F19', padding: '10px 20px', borderRadius: '6px', border: '1px solid #1F293D' }}>
                <span style={{ display: 'block', fontSize: '12px', color: '#9CA3AF' }}>SCHEDULED ON</span>
                <span style={{ fontSize: '15px', fontWeight: '700', color: '#FFF' }}>{booking.date}</span>
                <span style={{ display: 'block', fontSize: '13px', color: '#00F2FE', fontWeight: '600' }}>{booking.time}</span>
                <span style={{ display: 'block', fontSize: '12px', color: '#9CA3AF', marginTop: '6px' }}>Paid: ₹{booking.amount.toLocaleString('en-IN')}</span>
                <Link to="/receipts" style={{ display: 'inline-block', marginTop: '12px', backgroundColor: '#00F2FE', color: '#0B0F19', padding: '8px 14px', borderRadius: '8px', fontWeight: '800', textDecoration: 'none' }}>View Receipt</Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default CartPage;