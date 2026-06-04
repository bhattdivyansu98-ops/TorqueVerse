import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import axios from 'axios';

function Register({ setUser }) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [phone, setPhone] = useState('');
  const navigate = useNavigate();

  const handleRegister = (e) => {
    e.preventDefault();
    axios.post('http://127.0.0.1:5000/api/register', { name, email, password, phone })
      .then(res => {
        localStorage.setItem('user', JSON.stringify(res.data.user));
        setUser(res.data.user);
        navigate('/');
      })
      .catch(err => alert(err.response?.data?.message || "Registration Failed"));
  };

  return (
    <div style={styles.container}>
      <form onSubmit={handleRegister} style={styles.card}>
        <h2 style={{color: '#00F2FE', textAlign: 'center'}}>Create Account 🛒</h2>
        <input type="text" placeholder="Full Name" required style={styles.input} value={name} onChange={e=>setName(e.target.value)}/>
        <input type="email" placeholder="Email Address" required style={styles.input} value={email} onChange={e=>setEmail(e.target.value)}/>
        <input type="tel" placeholder="Phone Number" required style={styles.input} value={phone} onChange={e=>setPhone(e.target.value)}/>
        <input type="password" placeholder="Password" required style={styles.input} value={password} onChange={e=>setPassword(e.target.value)}/>
        <button type="submit" style={styles.btn}>Register Now</button>
        <p style={{textAlign:'center', marginTop:'15px'}}>Already have an account? <Link to="/login" style={{color:'#00F2FE'}}>Login</Link></p>
      </form>
    </div>
  );
}

const styles = {
  container: { display:'flex', justifyContent:'center', alignItems:'center', height:'100vh', backgroundColor:'#0B0F19' },
  card: { backgroundColor:'#151B2C', padding:'40px', borderRadius:'12px', border:'1px solid #1F293D', width:'320px' },
  input: { width:'93%', padding:'10px', margin:'10px 0', borderRadius:'6px', border:'1px solid #374151', backgroundColor:'#0B0F19', color:'#FFF' },
  btn: { width:'100%', padding:'12px', backgroundColor:'#00F2FE', border:'none', borderRadius:'6px', fontWeight:'700', cursor:'pointer', marginTop:'10px' }
};

export default Register;