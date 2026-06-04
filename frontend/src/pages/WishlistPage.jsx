// src/pages/WishlistPage.jsx

import React from 'react';
import { Link } from 'react-router-dom';

function WishlistPage({ wishlist, setWishlist }) {
  const defaultCarImage = 'https://stimg.cardekho.com/images/carexteriorimages/930x620/Mahindra/XUV700/10794/1762509966753/side-view-(left)-90.jpg';

  const handleImageError = (event) => {
    if (event.target.src !== defaultCarImage) {
      event.target.src = defaultCarImage;
    }
  };

  return (
    <div
      style={{
        backgroundColor: '#0B0F19',
        minHeight: '100vh',
        color: '#FFF',
        padding: '40px 5%',
        fontFamily: 'system-ui'
      }}
    >

      <Link
        to="/"
        style={{
          color: '#00F2FE',
          textDecoration: 'none',
          fontWeight: '700'
        }}
      >
        ← Back to Showroom
      </Link>

      <h1 style={{ marginTop: '20px' }}>
        ❤️ My Garage Wishlist ({wishlist.length})
      </h1>

      <p
        style={{
          color: '#9CA3AF',
          marginBottom: '40px'
        }}
      >
        Real-time shortlisted vehicles from your current session.
      </p>

      {wishlist.length === 0 ? (

        <div
          style={{
            textAlign: 'center',
            padding: '50px',
            backgroundColor: '#151B2C',
            borderRadius: '12px'
          }}
        >

          <h3 style={{ color: '#9CA3AF' }}>
            Your garage is currently empty.
            Go shortlist some cars!
          </h3>

        </div>

      ) : (

        <div
          style={{
            display: 'grid',
            gridTemplateColumns:
              'repeat(auto-fill, minmax(280px, 1fr))',
            gap: '25px'
          }}
        >

          {wishlist.map(car => (

            <div
              key={car.id}
              style={{
                backgroundColor: '#151B2C',
                borderRadius: '12px',
                border: '1px solid #1F293D',
                overflow: 'hidden'
              }}
            >

              <img
                src={car.image || defaultCarImage}
                alt={car.name}
                style={{
                  width: '100%',
                  height: '180px',
                  objectFit: 'cover'
                }}
                onError={handleImageError}
              />

              <div style={{ padding: '15px' }}>

                <span
                  style={{
                    fontSize: '11px',
                    color: '#00F2FE',
                    fontWeight: '700'
                  }}
                >
                  {car.category}
                </span>

                <h3
                  style={{
                    fontSize: '16px',
                    margin: '5px 0 10px 0'
                  }}
                >
                  {car.name}
                </h3>

                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center'
                  }}
                >

                  <p
                    style={{
                      color: '#00F2FE',
                      fontWeight: '800',
                      margin: 0
                    }}
                  >
                    ₹{(car.price / 100000).toFixed(2)} Lakh
                  </p>

                  <button
                    onClick={() =>
                      setWishlist(
                        wishlist.filter(
                          item => item.id !== car.id
                        )
                      )
                    }
                    style={{
                      backgroundColor: '#EF4444',
                      color: '#FFF',
                      border: 'none',
                      padding: '5px 10px',
                      borderRadius: '4px',
                      cursor: 'pointer',
                      fontSize: '12px'
                    }}
                  >
                    Remove
                  </button>

                </div>

              </div>

            </div>

          ))}

        </div>

      )}

    </div>
  );
}

export default WishlistPage;