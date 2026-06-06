import React, { useState, useEffect } from 'react';
import { Store, Star, Search, MapPin, LogOut, Key, Check, AlertCircle } from 'lucide-react';
import api from '../utils/api';
import UpdatePasswordModal from './UpdatePasswordModal';

export default function DashboardUser({ user, onLogout }) {
  const [stores, setStores] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [isPasswordModalOpen, setIsPasswordModalOpen] = useState(false);
  const [notification, setNotification] = useState(null);

  // Keep track of star hover state per store: { [storeId]: hoveredStarIndex }
  const [hoveredStars, setHoveredStars] = useState({});

  useEffect(() => {
    fetchStores();
  }, []);

  const fetchStores = async () => {
    try {
      const data = await api.user.getStores();
      setStores(data);
    } catch (error) {
      console.error('Error fetching stores:', error);
    }
  };

  const handleRateStore = async (storeId, ratingValue) => {
    try {
      const response = await api.user.submitRating(storeId, ratingValue);
      setNotification({
        type: 'success',
        message: response.message || 'Rating submitted successfully!'
      });
      fetchStores();
      setTimeout(() => setNotification(null), 3000);
    } catch (err) {
      setNotification({
        type: 'danger',
        message: err.message || 'Failed to submit rating.'
      });
      setTimeout(() => setNotification(null), 3000);
    }
  };

  // Search stores by Name and Address
  const filteredStores = stores.filter(store => {
    const query = searchQuery.toLowerCase();
    return (
      store.name.toLowerCase().includes(query) ||
      store.address.toLowerCase().includes(query)
    );
  });

  return (
    <div className="container">
      {/* Navigation */}
      <nav className="navbar glass-panel">
        <div className="navbar-brand">
          <Store size={24} /> Store Rating Platform
        </div>
        <div className="navbar-user">
          <div className="navbar-info">
            <div className="navbar-name">{user.name}</div>
            <div className="navbar-role">Normal User</div>
          </div>
          <button onClick={() => setIsPasswordModalOpen(true)} className="btn btn-secondary" style={{ padding: '8px 12px' }}>
            <Key size={14} /> Password
          </button>
          <button onClick={onLogout} className="btn btn-secondary" style={{ padding: '8px 16px' }}>
            <LogOut size={16} /> Log Out
          </button>
        </div>
      </nav>

      {/* Notifications */}
      {notification && (
        <div className={`alert-banner alert-banner-${notification.type}`}>
          {notification.type === 'success' ? <Check size={18} /> : <AlertCircle size={18} />}
          <div className="alert-banner-content">
            <div className="alert-banner-desc">{notification.message}</div>
          </div>
        </div>
      )}

      {/* Header and Search */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '16px', marginBottom: '32px' }}>
        <div>
          <h1>Explore Stores</h1>
          <p>Find stores, view overall ratings, and submit your review.</p>
        </div>

        <div className="glass-panel" style={{ display: 'flex', alignItems: 'center', padding: '6px 12px', width: '100%', maxWidth: '350px' }}>
          <Search size={18} className="text-muted" style={{ marginRight: '8px' }} />
          <input
            type="text"
            className="form-input"
            style={{ border: 'none', background: 'transparent', padding: '6px 4px', boxShadow: 'none' }}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search stores by name or address..."
          />
        </div>
      </div>

      {/* Store Listings */}
      {filteredStores.length === 0 ? (
        <div className="glass-panel empty-state">
          <Store size={48} className="empty-state-icon" />
          <h3>No stores found</h3>
          <p>Try searching for a different name or location.</p>
        </div>
      ) : (
        <div className="stores-list-grid">
          {filteredStores.map(store => {
            const overallRating = store.avg_rating ? parseFloat(store.avg_rating) : null;
            const userRating = store.user_rating;
            const hoveredVal = hoveredStars[store.id] || 0;

            return (
              <div key={store.id} className="store-card glass-panel">
                <div className="store-card-header">
                  <h3 className="store-card-title">{store.name}</h3>
                </div>

                <div className="store-card-address">
                  <MapPin size={16} className="text-muted" style={{ marginTop: '2px', flexShrink: 0 }} />
                  <span>{store.address}</span>
                </div>

                <div className="store-card-ratings-row">
                  <div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: '700' }}>Overall Rating</div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '4px', marginTop: '4px' }}>
                      <Star size={16} className="star-btn filled" />
                      <span style={{ fontSize: '1.1rem', fontWeight: '800' }}>
                        {overallRating ? overallRating.toFixed(1) : 'N/A'}
                      </span>
                      <span style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}>/ 5.0</span>
                    </div>
                  </div>

                  <div style={{ textAlign: 'right' }}>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: '700' }}>Your Rating</div>
                    <div style={{ marginTop: '4px', fontWeight: '700', color: userRating ? 'var(--warning)' : 'var(--text-muted)' }}>
                      {userRating ? `${userRating} Stars` : 'Not Rated Yet'}
                    </div>
                  </div>
                </div>

                <div className="store-card-action">
                  <span className="form-label" style={{ fontSize: '0.75rem', marginBottom: '0' }}>
                    {userRating ? 'Modify your rating:' : 'Submit a rating:'}
                  </span>
                  
                  <div className="stars-interactive">
                    {[1, 2, 3, 4, 5].map(index => {
                      // Star should highlight if it's <= user's rating, or <= hovered star index
                      const isHighlighted = (hoveredVal > 0 ? index <= hoveredVal : index <= (userRating || 0));

                      return (
                        <button
                          key={index}
                          className={`star-btn ${isHighlighted ? 'filled' : ''}`}
                          onMouseEnter={() => setHoveredStars({ ...hoveredStars, [store.id]: index })}
                          onMouseLeave={() => setHoveredStars({ ...hoveredStars, [store.id]: 0 })}
                          onClick={() => handleRateStore(store.id, index)}
                          title={`Rate ${index} Star${index > 1 ? 's' : ''}`}
                        >
                          <Star size={24} fill={isHighlighted ? 'currentColor' : 'none'} />
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Password Modal */}
      <UpdatePasswordModal
        isOpen={isPasswordModalOpen}
        onClose={() => setIsPasswordModalOpen(false)}
      />
    </div>
  );
}
