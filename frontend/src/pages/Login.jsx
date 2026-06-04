import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import axios from 'axios';

function Login({ setUser }) {
  const [isRegister, setIsRegister] = useState(false);
  const [formData, setFormData] = useState({ name: '', email: '', password: '', phone: '' });
  const [error, setError] = useState('');
  const navigate = useNavigate();

  // HIGH-QUALITY PURE AUTOMOTIVE IMAGES (FROM UNSPLASH)
  const automotiveImages = [
    "https://images.unsplash.com/photo-1555215695-3004980ad54e?w=1600&auto=format&fit=crop&q=80", // BMW Black Luxury
    "https://images.unsplash.com/photo-1611245555447-e806423dbdbf?w=1600&auto=format&fit=crop&q=80", // Ford Mustang Muscle
    "https://images.unsplash.com/photo-1580273916550-e323be2ae537?w=1600&auto=format&fit=crop&q=80", // Lamborghini Huracan (Search Result Match)
    "https://images.unsplash.com/photo-1601662528567-526cf06f674f?w=1600&auto=format&fit=crop&q=80"  // Rolls-Royce Phantom (Search Result Match)
    
  ];

  // Randomly select an image for each load
  const [backgroundImage] = useState(() => 
    automotiveImages[Math.floor(Math.random() * automotiveImages.length)]
  );

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    const endpoint = isRegister ? 'register' : 'login';
    try {
      const res = await axios.post(`http://127.0.0.1:5000/api/${endpoint}`, formData);
      localStorage.setItem('user', JSON.stringify(res.data.user));
      setUser(res.data.user);
      navigate('/');
    } catch (err) {
      setError(err.response?.data?.message || 'Something went wrong. Please try again.');
    }
  };

  return (
    // MAIN BACKGROUND WITH AUTOMOTIVE IMAGE
    <div style={{ 
      ...styles.mainContainer,
      backgroundImage: `url(${backgroundImage})`,
    }}>
      
      {/* SEMI-TRANSPARENT OVERLAY FOR TEXT READABILITY */}
      <div style={styles.overlay}>
        <form onSubmit={handleSubmit} style={styles.authForm}>
          
          <div style={styles.headerRow}>
            <h1 style={styles.brandTitle}>🏎️ TORQUEVERSE</h1>
            <h4 style={styles.subTitle}>{isRegister ? 'SIGN UP' : 'SIGN IN'}</h4>
          </div>

          {error && <div style={styles.errorAlert}>{error}</div>}
          
          {isRegister && (
            <input type="text" placeholder="Full Name" required style={styles.input} value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} />
          )}
          <input type="email" placeholder="Email Address" required style={styles.input} value={formData.email} onChange={e => setFormData({...formData, email: e.target.value})} />
          <input type="tel" placeholder="Phone Number" required style={styles.input} value={formData.phone} onChange={e => setFormData({...formData, phone: e.target.value})} />
          <input type="password" placeholder="Password" required style={styles.input} value={formData.password} onChange={e => setFormData({...formData, password: e.target.value})} />
          
          <button type="submit" style={styles.submitBtn}>{isRegister ? 'CREATE ACCOUNT' : 'SECURE SIGN IN'}</button>
          
          <p style={styles.toggleText} onClick={() => setIsRegister(!isRegister)}>
            {isRegister ? 'Already have an account? Login here.' : "New to TorqueVerse? Register for access."}
          </p>
          
        </form>
      </div>
    </div>
  );
}

const styles = {
  mainContainer: {
    height: '100vh',
    width: '100vw',
    backgroundSize: 'cover',
    backgroundPosition: 'center',
    backgroundRepeat: 'no-repeat',
    position: 'fixed',
    top: 0,
    left: 0,
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center'
  },
  overlay: {
    backgroundColor: 'rgba(11, 15, 25, 0.75)', // Blends background and form
    width: '100%',
    height: '100%',
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
    backdropFilter: 'blur(3px)' // Adds a modern frosted glass effect
  },
  authForm: {
    backgroundColor: '#151B2C',
    padding: '50px',
    borderRadius: '16px',
    border: '2px solid #1F293D',
    width: '100%',
    maxWidth: '380px',
    boxShadow: '0 20px 60px rgba(0, 0, 0, 0.5)'
  },
  headerRow: {
    textAlign: 'center',
    marginBottom: '35px'
  },
  brandTitle: {
    color: '#00F2FE',
    margin: '0 0 5px 0',
    fontSize: '28px',
    fontWeight: '800',
    letterSpacing: '1.5px',
    textShadow: '0 0 10px rgba(0, 242, 254, 0.5)'
  },
  subTitle: {
    color: '#E5E7EB',
    margin: 0,
    fontWeight: '600',
    fontSize: '15px'
  },
  errorAlert: {
    backgroundColor: '#EF4444',
    color: '#FFF',
    padding: '10px 15px',
    borderRadius: '6px',
    fontSize: '13px',
    marginBottom: '20px',
    textAlign: 'center'
  },
  input: {
    width: '100%',
    padding: '14px',
    marginBottom: '18px',
    borderRadius: '8px',
    border: '1px solid #374151',
    backgroundColor: '#0B0F19',
    color: '#FFF',
    outline: 'none',
    boxSizing: 'border-box'
  },
  submitBtn: {
    width: '100%',
    backgroundColor: '#00F2FE',
    color: '#0B0F19',
    padding: '14px',
    border: 'none',
    borderRadius: '8px',
    fontWeight: '800',
    cursor: 'pointer',
    fontSize: '16px',
    transition: '0.2s ease',
    ':hover': {
      backgroundColor: '#FFF',
      boxShadow: '0 0 15px rgba(0, 242, 254, 0.7)'
    }
  },
  toggleText: {
    textAlign: 'center',
    color: '#9CA3AF',
    fontSize: '13px',
    marginTop: '20px',
    cursor: 'pointer',
    ':hover': {
      color: '#00F2FE'
    }
  }
};

export default Login;