import React from 'react';
import { Link } from 'react-router-dom';

function ReceiptPage({ bookings }) {
  return (
    <div style={styles.page}>
      <Link to="/" style={styles.backLink}>← Back to Showroom</Link>
      <h1 style={styles.title}>🧾 My Receipts ({bookings.length})</h1>
      <p style={styles.subTitle}>All booking and purchase receipts are stored here for your reference.</p>

      {bookings.length === 0 ? (
        <div style={styles.emptyCard}>
          <h3 style={styles.emptyTitle}>No receipts found yet.</h3>
          <p style={styles.emptyText}>Book a car or a test drive to generate a receipt.</p>
        </div>
      ) : (
        <div style={styles.grid}>
          {bookings.map((booking) => {
            const receipt = booking.receipt || {};
            return (
              <div key={booking.id} style={styles.card}>
                <div style={styles.cardHeader}>
                  <div>
                    <span style={styles.statusBadge}>{booking.status}</span>
                    <h2 style={styles.carName}>{booking.carName}</h2>
                    <p style={styles.bookingType}>{receipt.bookingType || booking.bookingType || booking.paymentType || 'Test Drive'}</p>
                  </div>
                  <div style={styles.amount}>₹{(booking.amount || receipt.amountPaid || 0).toLocaleString('en-IN')}</div>
                </div>

                <div style={styles.detailRow}><span>Receipt #</span><strong>{receipt.receiptNumber || booking.transactionId}</strong></div>
                <div style={styles.detailRow}><span>Date</span><strong>{receipt.date || booking.date}</strong></div>
                <div style={styles.detailRow}><span>Time</span><strong>{receipt.time || booking.time}</strong></div>
                <div style={styles.detailRow}><span>Phone</span><strong>{booking.phone || receipt.phone || 'N/A'}</strong></div>
                <div style={styles.detailRow}><span>Token Paid</span><strong>₹{(booking.tokenAmount || receipt.tokenAmount || 20).toLocaleString('en-IN')}</strong></div>
                <div style={styles.detailRow}><span>Delivery</span><strong>{receipt.deliveryEstimate || 'Within 1 day'}</strong></div>
                {receipt.qrUrl && (
                  <div style={styles.qrContainer}>
                    <img src={receipt.qrUrl} alt="Booking QR" style={styles.receiptQr} />
                    <div style={styles.qrText}>Scan this QR to view your booking payment details in your UPI app.</div>
                  </div>
                )}
                <div style={styles.receiptNote}>{receipt.note || 'A copy of this receipt is stored in your account and can be accessed anytime.'}</div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

const styles = {
  page: { backgroundColor: '#0B0F19', minHeight: '100vh', color: '#FFF', padding: '40px 5%', fontFamily: 'system-ui' },
  backLink: { color: '#00F2FE', textDecoration: 'none', fontWeight: '700' },
  title: { marginTop: '20px', fontSize: '32px' },
  subTitle: { color: '#9CA3AF', marginBottom: '30px', maxWidth: '620px' },
  emptyCard: { backgroundColor: '#151B2C', borderRadius: '14px', padding: '40px', border: '1px solid #1F293D', textAlign: 'center' },
  emptyTitle: { color: '#FFF', marginBottom: '10px' },
  emptyText: { color: '#9CA3AF' },
  grid: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '20px' },
  card: { backgroundColor: '#151B2C', borderRadius: '16px', border: '1px solid #1F293D', padding: '24px', boxShadow: '0 10px 30px rgba(0, 242, 254, 0.08)' },
  cardHeader: { display: 'flex', justifyContent: 'space-between', gap: '20px', alignItems: 'flex-start', marginBottom: '18px' },
  statusBadge: { display: 'inline-flex', padding: '5px 12px', borderRadius: '999px', backgroundColor: '#059669', color: '#FFF', fontSize: '11px', fontWeight: '700', marginBottom: '10px' },
  carName: { margin: '0 0 8px 0', fontSize: '20px' },
  bookingType: { color: '#9CA3AF', margin: 0, fontSize: '13px' },
  amount: { color: '#00F2FE', fontWeight: '800', fontSize: '18px' },
  detailRow: { display: 'flex', justifyContent: 'space-between', color: '#D1D5DB', fontSize: '13px', margin: '10px 0' },
  receiptNote: { marginTop: '18px', color: '#9CA3AF', fontSize: '13px', lineHeight: '1.6' },
  qrContainer: { marginTop: '18px', textAlign: 'center', padding: '16px', borderRadius: '14px', backgroundColor: '#0B1121', border: '1px solid #1F293D' },
  receiptQr: { width: '180px', height: '180px', borderRadius: '14px', marginBottom: '12px' },
  qrText: { color: '#9CA3AF', fontSize: '13px', lineHeight: '1.6' }
};

export default ReceiptPage;
