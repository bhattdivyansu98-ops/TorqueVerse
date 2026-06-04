import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import axios from 'axios';

function Home({ user, setUser, wishlist, setWishlist, bookings, setBookings }) {
  const [cars, setCars] = useState([]);
  const [filteredCars, setFilteredCars] = useState([]);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All');
  
  const [selectedCar, setSelectedCar] = useState(null);
  const [hoveredCard, setHoveredCard] = useState(null);
  const [paymentMethod, setPaymentMethod] = useState('UPI');
  const [paymentType, setPaymentType] = useState('token');
  const [receiptInfo, setReceiptInfo] = useState(null);
  const [paymentSession, setPaymentSession] = useState(null);
  const [isProcessingPayment, setIsProcessingPayment] = useState(false);
  const [paidConfirmed, setPaidConfirmed] = useState(false);

  const defaultCarImage = 'https://stimg.cardekho.com/images/carexteriorimages/930x620/Mahindra/XUV700/10794/1762509966753/side-view-(left)-90.jpg';

  const handleCarImageError = (event) => {
    if (event.target.src !== defaultCarImage) {
      event.target.src = defaultCarImage;
    }
  };

  const navigate = useNavigate();

  useEffect(() => {
    axios.get('http://127.0.0.1:5000/api/products')
      .then(res => {
        setCars(res.data);
        setFilteredCars(res.data);
      })
      .catch(err => console.log(err));
  }, []);

  useEffect(() => {
    if (user?.email && user?.phone) {
      axios.get('http://127.0.0.1:5000/api/bookings', {
        params: {
          email: user.email,
          phone: user.phone
        }
      })
      .then(res => {
        setBookings(res.data || []);
      })
      .catch(err => {
        console.log('Could not fetch bookings:', err?.response?.data?.message || err.message);
      });
    }
  }, [user, setBookings]);

  useEffect(() => {
    let result = cars;
    if (category !== 'All') {
      result = result.filter(c => c.category === category);
    }
    if (search !== '') {
      result = result.filter(c => c.name.toLowerCase().includes(search.toLowerCase()));
    }
    setFilteredCars(result);
  }, [search, category, cars]);

  const handleLogout = () => {
    localStorage.removeItem('user');
    setUser(null);
    navigate('/login');
  };

  const toggleWishlist = (car) => {
    if (wishlist.find(item => item.id === car.id)) {
      setWishlist(wishlist.filter(item => item.id !== car.id));
    } else {
      setWishlist([...wishlist, car]);
    }
  };

  const handleStartPayment = async (car) => {
    if (!user?.email || !user?.phone) {
      return alert('⚠️ Please log in with your phone number before booking.');
    }

    if (paymentMethod !== 'UPI') {
      alert('⚠️ Only UPI payment is supported right now. Please choose UPI.');
      return;
    }

    try {
      setIsProcessingPayment(true);
      const payment = await axios.post('http://127.0.0.1:5000/api/pay', {
        email: user.email,
        phone: user.phone,
        productId: car.id,
        paymentMethod,
        paymentType
      });

      if (payment.data.success && payment.data.qrUrl) {
        setPaidConfirmed(false);
        setPaymentSession({
          car,
          paymentConfirmed: false,
          ...payment.data
        });
        // Don't close the modal, keep it open for payment
      } else {
        alert('⚠️ QR code generation failed. Please try again.');
      }
    } catch (err) {
      alert('❌ ' + (err.response?.data?.message || 'Unable to start payment. Please try again.'));
    } finally {
      setIsProcessingPayment(false);
    }
  };

  const handleConfirmPayment = async () => {
    if (!paymentSession || !paymentSession.transactionId) {
      return alert('⚠️ No payment session found. Please try again.');
    }

    if (!paidConfirmed) {
      return alert('⚠️ Please confirm that you have paid the amount using UPI before booking.');
    }

    const carName = paymentSession.car.name;

    try {
      setIsProcessingPayment(true);
      const bookingRes = await axios.post('http://127.0.0.1:5000/api/book', {
        email: user.email,
        phone: user.phone,
        productId: paymentSession.car.id,
        paymentMethod,
        paymentType,
        transactionId: paymentSession.transactionId,
        paymentConfirmed: true
      });

      if (bookingRes.data.success || bookingRes.data.booking) {
        setBookings([...bookings, bookingRes.data.booking]);
        setReceiptInfo(bookingRes.data.booking.receipt || null);
        setPaymentSession(null);
        setSelectedCar(null);
        setPaidConfirmed(false);
        alert(bookingRes.data.message || `✅ ${bookingRes.data.booking.bookingType} confirmed for ${carName}!`);
      }
    } catch (err) {
      alert('❌ ' + (err.response?.data?.message || 'Unable to confirm booking. Please pay first and try again.'));
    } finally {
      setIsProcessingPayment(false);
    }
  };

  const calculateEMI = (principal) => {
    const interestRate = 9.5 / 12 / 100;
    const months = 60;
    const emi = (principal * interestRate * Math.pow(1 + interestRate, months)) / (Math.pow(1 + interestRate, months) - 1);
    return Math.round(emi).toLocaleString('en-IN');
  };

  return (
    <div style={{ backgroundColor: '#0B0F19', minHeight: '100vh', color: '#FFF', paddingBottom: '60px', fontFamily: 'system-ui' }}>
      
      {/* NAVBAR */}
      <nav style={styles.nav}>
        <h2 style={styles.logo}>🏎️ TORQUEVERSE</h2>
        <input 
          type="text" 
          placeholder="Search by model, specs, transmission..." 
          style={styles.search} 
          value={search} 
          onChange={(e) => setSearch(e.target.value)}
        />
        <div style={styles.navLinks}>
          <Link to="/wishlist" style={styles.badgeLink}>❤️ Garage Wishlist ({wishlist.length})</Link>
          <Link to="/cart" style={styles.badgeLink}>📅 Bookings ({bookings.length})</Link>
          <Link to="/receipts" style={styles.badgeLink}>🧾 Receipts ({bookings.length})</Link>
          <span style={{ color: '#00F2FE', fontWeight: '700' }}>Hi, {user?.name}</span>
          <button onClick={handleLogout} style={styles.logoutBtn}>Logout</button>
        </div>
      </nav>

      {/* FILTER BUTTONS */}
      <div style={styles.categoryScroll}>
        {['All', 'Sedan', 'Compact SUVs', 'Big SUVs', 'Offroading Cars', 'EVs', 'Sports Cars', 'Luxury Cars'].map(cat => (
          <button 
            key={cat} 
            style={{
              ...styles.catCard, 
              backgroundColor: category === cat ? '#00F2FE' : '#151B2C', 
              color: category === cat ? '#0B0F19' : '#FFF',
              boxShadow: category === cat ? '0 0 15px rgba(0, 242, 254, 0.4)' : 'none'
            }} 
            onClick={() => setCategory(cat)}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* CAR SHOWROOM GRID WITH EMPTY STATE HANDLER */}
      {filteredCars.length > 0 ? (
        <div style={styles.gridContainer}>
          {filteredCars.map(car => {
            const isWishlisted = wishlist.some(item => item.id === car.id);
            return (
              <div 
                key={car.id} 
                style={{
                  ...styles.productCard,
                  transform: hoveredCard === car.id ? 'translateY(-10px)' : 'translateY(0)',
                  boxShadow: hoveredCard === car.id ? '0 15px 35px rgba(0, 242, 254, 0.2)' : 'none',
                  borderColor: hoveredCard === car.id ? '#00F2FE' : '#1F293D'
                }}
                onMouseEnter={() => setHoveredCard(car.id)}
                onMouseLeave={() => setHoveredCard(null)}
              >
                <div style={{ position: 'relative', overflow: 'hidden', cursor: 'pointer' }} onClick={() => setSelectedCar(car)}>
                  <img src={car.image || defaultCarImage} alt={car.name} style={styles.prodImg} onError={handleCarImageError} />
                  <span style={styles.categoryBadge}>{car.category}</span>
                </div>
                
                <div style={{ padding: '20px', display: 'flex', flexDirection: 'column', flex: 1 }}>
                  <h3 style={styles.prodName} onClick={() => setSelectedCar(car)}>{car.name}</h3>
                  <p style={styles.description}>{car.description?.split('|')[0]} | {car.description?.split('|')[1]}</p>
                  
                  <div style={styles.metaRow}>
                    <span style={styles.ratingRow}>⭐ {car.rating}</span>
                    <span style={styles.priceRow}>₹{(car.price / 100000).toFixed(2)} Lakh+</span>
                  </div>

                  <div style={styles.btnGroup}>
                    <button 
                      style={{ ...styles.wishBtn, backgroundColor: isWishlisted ? '#EF4444' : '#1F293D' }} 
                      onClick={() => toggleWishlist(car)}
                    >
                      {isWishlisted ? '❤️' : '🤍'}
                    </button>
                    <button style={styles.cartBtn} onClick={() => setSelectedCar(car)}>View Details & Book</button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        /* APNA DYNAMIC EMPTY STATE CODE */
        <div style={styles.emptyContainer}>
          <div style={styles.emptyIcon}>🏎️💨</div>
          <h2 style={styles.emptyTitle}>No Models Available Right Now</h2>
          <p style={styles.emptyText}>The hottest custom builds and specs for "{category}" category are arriving soon. Stay tuned to TorqueVerse!</p>
        </div>
      )}

      {/* MODAL DESIGN */}
      {receiptInfo && (
        <div style={styles.receiptBanner}>
          <div style={styles.receiptHeader}>Receipt Generated</div>
          <div style={styles.receiptText}>You will receive a confirmation receipt with booking details on your phone.</div>
          <div style={styles.receiptMeta}>
            <div>Car: {receiptInfo.carName}</div>
            <div>Type: {receiptInfo.bookingType}</div>
            <div>Amount Paid: ₹{receiptInfo.amountPaid.toLocaleString('en-IN')}</div>
            <div>Token: ₹{receiptInfo.tokenAmount.toLocaleString('en-IN')}</div>
          </div>
        </div>
      )}
      {paymentSession && (
        <div style={styles.paymentModalOverlay} onClick={() => setPaymentSession(null)}>
          <div style={styles.paymentModalContent} onClick={e => e.stopPropagation()}>
            <button style={styles.closeBtn} onClick={() => setPaymentSession(null)}>✕</button>
            <div style={styles.paymentModalBody}>
              <h2 style={styles.paymentModalTitle}>💳 Complete Payment</h2>
              <p style={styles.paymentModalText}>
                Scan this QR code with any UPI app ({paymentSession.payeeId || 'TorqueVerse'}) to pay ₹{paymentSession.amount.toLocaleString('en-IN')}.
              </p>
              {paymentSession.qrUrl && (
                <img src={paymentSession.qrUrl} alt="Payment QR" style={styles.qrImage} />
              )}
              <div style={styles.upiInfo}>
                <div>💰 <strong>Amount:</strong> ₹{paymentSession.amount.toLocaleString('en-IN')}</div>
                <div>🚗 <strong>Car:</strong> {paymentSession.car.name}</div>
                <div>📋 <strong>Ref ID:</strong> {paymentSession.transactionId}</div>
              </div>
              <label style={styles.paymentConfirmBox}>
                <input
                  type="checkbox"
                  checked={paidConfirmed}
                  onChange={(e) => setPaidConfirmed(e.target.checked)}
                  style={styles.paymentCheckbox}
                />
                <span>I have paid the amount using UPI and want to generate the receipt.</span>
              </label>
              <button 
                style={{
                  ...styles.confirmBtn,
                  opacity: isProcessingPayment ? 0.6 : 1,
                  cursor: isProcessingPayment ? 'not-allowed' : 'pointer'
                }} 
                onClick={handleConfirmPayment}
                disabled={isProcessingPayment}
              >
                {isProcessingPayment ? '⏳ Processing...' : '✅ I have paid, confirm booking'}
              </button>
              <p style={styles.paymentHint}>After scanning and paying, click the button above to confirm your booking.</p>
            </div>
          </div>
        </div>
      )}
      {selectedCar && (
        <div style={styles.modalOverlay} onClick={() => setSelectedCar(null)}>
          <div style={styles.modalContent} onClick={(e) => e.stopPropagation()}>
            <button style={styles.closeBtn} onClick={() => setSelectedCar(null)}>✕</button>
            
            <div style={styles.modalScrollableBody}>
              <img src={selectedCar.image || defaultCarImage} alt={selectedCar.name} style={styles.modalImg} onError={handleCarImageError} />
              
              <div style={{ padding: '25px' }}>
                <span style={styles.modalBadge}>{selectedCar.category}</span>
                <h2 style={{ color: '#00F2FE', margin: '10px 0 15px 0', fontSize: '26px' }}>{selectedCar.name}</h2>
                
                <h4 style={{ color: '#9CA3AF', marginBottom: '8px' }}>⚙️ Technical Specifications:</h4>
                <div style={styles.specsContainer}>
                  {selectedCar.description?.split('|').map((spec, i) => (
                    <span key={i} style={styles.specChip}>{spec.trim()}</span>
                  ))}
                </div>

                <div style={styles.paymentContainer}>
                  <div style={styles.paymentRow}>
                    <label style={styles.paymentLabel}>Booking action</label>
                    <select
                      value={paymentType}
                      onChange={(e) => setPaymentType(e.target.value)}
                      style={styles.paymentSelect}
                    >
                      <option value="token">Test Drive Token ₹20</option>
                      <option value="purchase">Purchase Full Payment</option>
                    </select>
                  </div>

                  <div style={styles.paymentRow}>
                    <label style={styles.paymentLabel}>Payment method</label>
                    <select
                      value={paymentMethod}
                      onChange={(e) => setPaymentMethod(e.target.value)}
                      style={styles.paymentSelect}
                    >
                      <option value="UPI">UPI</option>
                      <option value="Card" disabled>Card (coming soon)</option>
                      <option value="Wallet" disabled>Wallet (coming soon)</option>
                    </select>
                  </div>
                </div>
                
                <div style={styles.priceBox}>
                  <div>
                    <span style={{ fontSize: '12px', color: '#9CA3AF', display: 'block' }}>EX-SHOWROOM PRICE</span>
                    <span style={{ fontSize: '22px', fontWeight: '800', color: '#FFF' }}>₹{selectedCar.price.toLocaleString('en-IN')}</span>
                  </div>
                  <div style={{ textAlign: 'right', borderLeft: '1px solid #374151', paddingLeft: '20px' }}>
                    <span style={{ fontSize: '12px', color: '#00F2FE', display: 'block', fontWeight: '700' }}>💰 ESTIMATED EMI</span>
                    <span style={{ fontSize: '22px', fontWeight: '800', color: '#00F2FE' }}>₹{calculateEMI(selectedCar.price)}/mo</span>
                  </div>
                </div>

                <button style={styles.bookBtn} onClick={() => handleStartPayment(selectedCar)} disabled={isProcessingPayment}>
                  {isProcessingPayment ? '⏳ Loading QR Code...' : (paymentType === 'token' ? 'Pay ₹20 & Book Test Drive' : `Pay ₹${selectedCar.price.toLocaleString('en-IN')} & Confirm Purchase`)}
                </button>
              </div>
            </div>

          </div>
        </div>
      )}
    </div>
  );
}

const styles = {
  nav: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '15px 5%', backgroundColor: '#151B2C', borderBottom: '2px solid #1F293D', position: 'sticky', top: 0, zIndex: 100 },
  logo: { color: '#00F2FE', letterSpacing: '1.5px', margin: 0, fontWeight: '800' },
  search: { width: '35%', padding: '10px 16px', borderRadius: '8px', border: '1px solid #374151', backgroundColor: '#0B0F19', color: '#FFF', outline: 'none' },
  navLinks: { display: 'flex', alignItems: 'center', gap: '20px' },
  badgeLink: { color: '#FFF', fontSize: '13px', fontWeight: '700', backgroundColor: '#1F293D', padding: '8px 14px', borderRadius: '20px', border: '1px solid #374151', textDecoration: 'none' },
  logoutBtn: { backgroundColor: '#EF4444', color: '#FFF', border: 'none', padding: '8px 15px', borderRadius: '6px', cursor: 'pointer', fontWeight: '700' },
  categoryScroll: { display: 'flex', justifyContent: 'flex-start', gap: '12px', margin: '30px 5%', overflowX: 'auto', paddingBottom: '10px' },
  catCard: { padding: '10px 24px', borderRadius: '30px', border: 'none', cursor: 'pointer', fontWeight: '700', whiteSpace: 'nowrap' },
  gridContainer: { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: '30px', padding: '0 5%' },
  productCard: { backgroundColor: '#151B2C', borderRadius: '14px', border: '1px solid #1F293D', display: 'flex', flexDirection: 'column', overflow: 'hidden', transition: 'all 0.3s' },
  prodImg: { width: '100%', height: '200px', objectFit: 'cover' },
  categoryBadge: { position: 'absolute', top: '12px', right: '12px', backgroundColor: 'rgba(11, 15, 25, 0.85)', color: '#00F2FE', padding: '4px 12px', borderRadius: '6px', fontSize: '11px', fontWeight: '700' },
  prodName: { fontSize: '18px', fontWeight: '700', color: '#FFF', margin: '0 0 8px 0', cursor: 'pointer' },
  description: { fontSize: '13px', color: '#9CA3AF', margin: '0 0 15px 0' },
  metaRow: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', borderTop: '1px solid #1F293D', paddingTop: '15px' },
  ratingRow: { backgroundColor: '#059669', color: '#FFF', padding: '3px 10px', borderRadius: '6px', fontSize: '12px', fontWeight: '700' },
  priceRow: { fontSize: '16px', fontWeight: '700', color: '#00F2FE' },
  btnGroup: { display: 'flex', gap: '12px', marginTop: 'auto' },
  wishBtn: { border: '1px solid #374151', padding: '12px', borderRadius: '8px', cursor: 'pointer', fontSize: '16px', transition: '0.2s' },
  cartBtn: { flex: 1, backgroundColor: '#00F2FE', color: '#0B0F19', border: 'none', padding: '12px', borderRadius: '8px', fontWeight: '800', cursor: 'pointer' },
  
  // STYLES FOR THE EMPTY STATE INTERFACE
  emptyContainer: { display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', margin: '60px auto', padding: '40px 20px', maxWidth: '600px', backgroundColor: '#151B2C', borderRadius: '16px', border: '2px dashed #00F2FE', textAlign: 'center', boxShadow: '0 0 20px rgba(0, 242, 254, 0.1)' },
  emptyIcon: { fontSize: '50px', marginBottom: '15px', animation: 'pulse 2s infinite' },
  emptyTitle: { color: '#00F2FE', fontSize: '24px', fontWeight: '800', margin: '0 0 10px 0' },
  emptyText: { color: '#9CA3AF', fontSize: '14px', lineHeight: '1.6', margin: 0 },

  modalOverlay: { position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.85)', display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 1000, padding: '20px' },
  modalContent: { backgroundColor: '#151B2C', borderRadius: '16px', width: '100%', maxWidth: '550px', maxHeight: '85vh', overflow: 'hidden', border: '1px solid #00F2FE', position: 'relative' },
  modalScrollableBody: { overflowY: 'auto', maxHeight: '85vh', paddingBottom: '20px' },
  closeBtn: { position: 'absolute', top: '15px', right: '15px', backgroundColor: 'rgba(0,0,0,0.6)', color: '#FFF', border: 'none', borderRadius: '50%', width: '32px', height: '32px', cursor: 'pointer', fontSize: '14px', zIndex: 10 },
  modalImg: { width: '100%', height: '240px', objectFit: 'cover' },
  modalBadge: { backgroundColor: '#1F293D', color: '#00F2FE', padding: '4px 12px', borderRadius: '6px', fontSize: '12px', fontWeight: '700' },
  specsContainer: { display: 'flex', flexWrap: 'wrap', gap: '8px', margin: '12px 0' },
  specChip: { backgroundColor: '#0B0F19', border: '1px solid #1F293D', padding: '6px 12px', borderRadius: '6px', fontSize: '13px', color: '#E5E7EB' },
  priceBox: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', backgroundColor: '#0B0F19', padding: '15px', borderRadius: '10px', margin: '20px 0', border: '1px solid #1F293D' },
  paymentContainer: { margin: '20px 0', display: 'flex', flexDirection: 'column', gap: '12px' },
  paymentRow: { display: 'flex', flexDirection: 'column', gap: '8px' },
  paymentLabel: { color: '#9CA3AF', fontSize: '13px', fontWeight: '700' },
  paymentSelect: { width: '100%', padding: '12px', borderRadius: '10px', border: '1px solid #374151', backgroundColor: '#0B0F19', color: '#FFF', outline: 'none' },
  receiptBanner: { backgroundColor: '#0F172A', border: '1px solid #00F2FE', padding: '18px', margin: '20px 5%', borderRadius: '14px', color: '#E5E7EB' },
  receiptHeader: { fontSize: '18px', fontWeight: '800', color: '#00F2FE', marginBottom: '8px' },
  receiptText: { color: '#9CA3AF', marginBottom: '12px' },
  receiptMeta: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: '10px', color: '#D1D5DB' },
  paymentModalOverlay: { position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.9)', display: 'flex', justifyContent: 'center', alignItems: 'center', padding: '20px', zIndex: 1100 },
  paymentModalContent: { backgroundColor: '#111827', borderRadius: '18px', width: '100%', maxWidth: '520px', overflow: 'hidden', border: '1px solid #00F2FE', position: 'relative' },
  paymentModalBody: { padding: '28px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '18px', color: '#E5E7EB' },
  paymentModalTitle: { fontSize: '22px', fontWeight: '800', color: '#00F2FE', margin: 0 },
  paymentModalText: { fontSize: '14px', color: '#9CA3AF', textAlign: 'center', lineHeight: 1.6, maxWidth: '420px' },
  qrImage: { width: '220px', height: '220px', borderRadius: '18px', border: '1px solid #0F172A', backgroundColor: '#0B0F19' },
  upiInfo: { display: 'grid', gap: '8px', backgroundColor: '#0B1121', padding: '16px', borderRadius: '14px', width: '100%', border: '1px solid #1F293D', color: '#D1D5DB', fontSize: '13px' },
  confirmBtn: { width: '100%', backgroundColor: '#10B981', color: '#FFF', border: 'none', padding: '14px', borderRadius: '12px', fontWeight: '800', cursor: 'pointer', fontSize: '15px' },
  paymentHint: { fontSize: '12px', color: '#9CA3AF', textAlign: 'center' },
  bookBtn: { width: '100%', backgroundColor: '#00F2FE', color: '#0B0F19', border: 'none', padding: '14px', borderRadius: '8px', fontWeight: '800', cursor: 'pointer', fontSize: '15px' }
};

export default Home;