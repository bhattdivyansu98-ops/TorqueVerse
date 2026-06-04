import React, { useState, useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Home from './pages/Home';
import Login from './pages/Login';
import Register from './pages/Register';
import WishlistPage from './pages/WishlistPage';
import CartPage from './pages/CartPage';
import ReceiptPage from './pages/ReceiptPage';

function App() {
  const [user, setUser] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('user')) || null;
    } catch {
      return null;
    }
  });

  const [wishlist, setWishlist] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('wishlist')) || [];
    } catch {
      return [];
    }
  });

  const [bookings, setBookings] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('bookings')) || [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    if (user) {
      localStorage.setItem('user', JSON.stringify(user));
    } else {
      localStorage.removeItem('user');
    }
  }, [user]);

  useEffect(() => {
    localStorage.setItem('wishlist', JSON.stringify(wishlist));
  }, [wishlist]);

  useEffect(() => {
    localStorage.setItem('bookings', JSON.stringify(bookings));
  }, [bookings]);

  return (
    <BrowserRouter>
      <Routes>
        <Route
          path="/"
          element={user ? (
            <Home
              user={user}
              setUser={setUser}
              wishlist={wishlist}
              setWishlist={setWishlist}
              bookings={bookings}
              setBookings={setBookings}
            />
          ) : (
            <Navigate replace to="/login" />
          )}
        />
        <Route
          path="/login"
          element={<Login setUser={setUser} />}
        />
        <Route
          path="/register"
          element={<Register setUser={setUser} />}
        />
        <Route
          path="/wishlist"
          element={user ? (
            <WishlistPage wishlist={wishlist} setWishlist={setWishlist} />
          ) : (
            <Navigate replace to="/login" />
          )}
        />
        <Route
          path="/cart"
          element={user ? (
            <CartPage bookings={bookings} setBookings={setBookings} />
          ) : (
            <Navigate replace to="/login" />
          )}
        />
        <Route
          path="/receipts"
          element={user ? (
            <ReceiptPage bookings={bookings} />
          ) : (
            <Navigate replace to="/login" />
          )}
        />
        <Route path="*" element={<Navigate replace to={user ? '/' : '/login'} />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
