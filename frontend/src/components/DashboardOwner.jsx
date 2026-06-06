import React, { useState, useEffect } from 'react';
import { Store, Star, ArrowUpDown, Calendar, LogOut, Key, AlertCircle, FileText } from 'lucide-react';
import api from '../utils/api';
import UpdatePasswordModal from './UpdatePasswordModal';

export default function DashboardOwner({ user, onLogout }) {
  const [store, setStore] = useState(null);
  const [ratings, setRatings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [isPasswordModalOpen, setIsPasswordModalOpen] = useState(false);
  const [sortConfig, setSortConfig] = useState({ key: 'rating', direction: 'desc' });

  useEffect(() => {
    fetchOwnerData();
  }, []);

  const fetchOwnerData = async () => {
    setLoading(true);
    setError('');
    try {
      // Get store details
      const storeData = await api.owner.getStoreDetails();
      setStore(storeData);

      // Get reviews
      const ratingsData = await api.owner.getRatings();
      setRatings(ratingsData);
    } catch (err) {
      console.error('Error fetching owner store:', err);
      setError(err.message || 'Could not fetch store details.');
    } finally {
      setLoading(false);
    }
  };

  const handleSort = (key) => {
    const direction = sortConfig.key === key && sortConfig.direction === 'asc' ? 'desc' : 'asc';
    setSortConfig({ key, direction });
  };

  const sortedRatings = [...ratings].sort((a, b) => {
    let valA = a[sortConfig.key];
    let valB = b[sortConfig.key];

    if (valA === null || valA === undefined) return 1;
    if (valB === null || valB === undefined) return -1;

    if (typeof valA === 'string') valA = valA.toLowerCase();
    if (typeof valB === 'string') valB = valB.toLowerCase();

    if (valA < valB) return sortConfig.direction === 'asc' ? -1 : 1;
    if (valA > valB) return sortConfig.direction === 'asc' ? 1 : -1;
    return 0;
  });

  return (
    <div className="container">
      {/* Navigation */}
      <nav className="navbar glass-panel">
        <div className="navbar-brand">
          <Store size={24} /> Store Owner Panel
        </div>
        <div className="navbar-user">
          <div className="navbar-info">
            <div className="navbar-name">{user.name}</div>
            <div className="navbar-role">Store Owner</div>
          </div>
          <button onClick={() => setIsPasswordModalOpen(true)} className="btn btn-secondary" style={{ padding: '8px 12px' }}>
            <Key size={14} /> Password
          </button>
          <button onClick={onLogout} className="btn btn-secondary" style={{ padding: '8px 16px' }}>
            <LogOut size={16} /> Log Out
          </button>
        </div>
      </nav>

      {loading ? (
        <div style={{ textAlign: 'center', padding: '48px' }}>
          <h2>Loading dashboard...</h2>
        </div>
      ) : error || !store ? (
        /* Handle cases where owner does not own a store yet */
        <div className="glass-panel empty-state" style={{ maxWidth: '600px', margin: '0 auto' }}>
          <AlertCircle size={48} className="empty-state-icon" style={{ color: 'var(--danger)' }} />
          <h2 style={{ marginBottom: '12px' }}>No Store Assigned</h2>
          <p>
            Your account is currently registered as a Store Owner, but no store is associated with it yet.
            Please contact the System Administrator to create and assign a store to your account.
          </p>
        </div>
      ) : (
        <div>
          {/* Header & Stats Banner */}
          <div style={{ marginBottom: '32px' }}>
            <h1>{store.name}</h1>
            <p style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
              <span>{store.email}</span> • <span>{store.address}</span>
            </p>
          </div>

          <div className="stats-grid">
            <div className="stat-card glass-panel">
              <div className="stat-icon" style={{ color: 'var(--warning)', background: 'rgba(245, 158, 11, 0.1)' }}>
                <Star size={24} />
              </div>
              <div className="stat-info">
                <span className="stat-value">
                  {store.avg_rating ? parseFloat(store.avg_rating).toFixed(1) : 'N/A'}
                </span>
                <span className="stat-label">Average Store Rating</span>
              </div>
            </div>
            <div className="stat-card glass-panel">
              <div className="stat-icon">
                <FileText size={24} />
              </div>
              <div className="stat-info">
                <span className="stat-value">{ratings.length}</span>
                <span className="stat-label">Total Submissions</span>
              </div>
            </div>
          </div>

          {/* Ratings list table */}
          <div className="glass-panel" style={{ padding: '24px' }}>
            <h3 style={{ marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
              Review Submissions
            </h3>
            
            <div className="table-container">
              <table className="data-table">
                <thead>
                  <tr>
                    <th onClick={() => handleSort('user_name')}>
                      User Name <ArrowUpDown size={12} className="sort-icon" />
                    </th>
                    <th onClick={() => handleSort('user_email')}>
                      User Email <ArrowUpDown size={12} className="sort-icon" />
                    </th>
                    <th onClick={() => handleSort('user_address')}>
                      User Address <ArrowUpDown size={12} className="sort-icon" />
                    </th>
                    <th onClick={() => handleSort('rating')} style={{ textAlign: 'center' }}>
                      Rating <ArrowUpDown size={12} className="sort-icon" />
                    </th>
                    <th onClick={() => handleSort('created_at')}>
                      Submission Date <ArrowUpDown size={12} className="sort-icon" />
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {sortedRatings.length === 0 ? (
                    <tr>
                      <td colSpan="5" className="empty-state">No ratings have been submitted for your store yet.</td>
                    </tr>
                  ) : (
                    sortedRatings.map((r, i) => (
                      <tr key={i}>
                        <td style={{ fontWeight: '600' }}>{r.user_name}</td>
                        <td>{r.user_email}</td>
                        <td style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>{r.user_address}</td>
                        <td style={{ textAlign: 'center' }}>
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', fontWeight: '700', color: 'var(--warning)' }}>
                            <Star size={14} className="star-btn filled" />
                            {r.rating}
                          </span>
                        </td>
                        <td>
                          <span style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                            <Calendar size={12} />
                            {new Date(r.created_at).toLocaleDateString()}
                          </span>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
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
