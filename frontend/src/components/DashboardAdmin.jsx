import React, { useState, useEffect } from 'react';
import { 
  Users, Store, Star, Plus, Search, Filter, ArrowUpDown, 
  Info, LogOut, Shield, User, FileText, Check, AlertCircle 
} from 'lucide-react';
import api from '../utils/api';

export default function DashboardAdmin({ user, onLogout }) {
  // Stats
  const [stats, setStats] = useState({ totalUsers: 0, totalStores: 0, totalRatings: 0 });
  
  // Data lists
  const [usersList, setUsersList] = useState([]);
  const [storesList, setStoresList] = useState([]);
  const [unassignedOwners, setUnassignedOwners] = useState([]);

  // Forms state
  const [userForm, setUserForm] = useState({ name: '', email: '', password: '', address: '', role: 'User' });
  const [storeForm, setStoreForm] = useState({ name: '', email: '', address: '', ownerId: '' });

  // Filters state
  const [filterName, setFilterName] = useState('');
  const [filterEmail, setFilterEmail] = useState('');
  const [filterAddress, setFilterAddress] = useState('');
  const [filterRole, setFilterRole] = useState('ALL');

  // Sorting state
  const [userSort, setUserSort] = useState({ key: 'name', direction: 'asc' });
  const [storeSort, setStoreSort] = useState({ key: 'name', direction: 'asc' });

  // Details Modal
  const [selectedUser, setSelectedUser] = useState(null);

  // Status banners
  const [userSuccess, setUserSuccess] = useState('');
  const [userError, setUserError] = useState('');
  const [storeSuccess, setStoreSuccess] = useState('');
  const [storeError, setStoreError] = useState('');

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      const statsData = await api.admin.getStats();
      setStats(statsData);

      const usersData = await api.admin.getUsers();
      setUsersList(usersData);

      const storesData = await api.admin.getStores();
      setStoresList(storesData);

      const ownersData = await api.admin.getStoreOwners();
      setUnassignedOwners(ownersData);
    } catch (error) {
      console.error('Error fetching admin data:', error);
    }
  };

  // User password validations (admin creation form)
  const isUserPasswordValid = 
    userForm.password.length >= 8 && 
    userForm.password.length <= 16 && 
    /[A-Z]/.test(userForm.password) && 
    /[^A-Za-z0-9]/.test(userForm.password);

  const isUserFormValid = 
    userForm.name.length >= 20 && 
    userForm.name.length <= 60 && 
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(userForm.email) && 
    userForm.address.length > 0 && 
    userForm.address.length <= 400 && 
    isUserPasswordValid;

  const handleAddUser = async (e) => {
    e.preventDefault();
    if (!isUserFormValid) return;

    setUserSuccess('');
    setUserError('');

    try {
      const response = await api.admin.createUser(userForm);
      setUserSuccess(response.message || 'User created successfully!');
      setUserForm({ name: '', email: '', password: '', address: '', role: 'User' });
      fetchDashboardData();
    } catch (err) {
      setUserError(err.message || 'Failed to create user.');
    }
  };

  const isStoreFormValid = 
    storeForm.name.length >= 20 && 
    storeForm.name.length <= 60 && 
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(storeForm.email) && 
    storeForm.address.length > 0 && 
    storeForm.address.length <= 400;

  const handleAddStore = async (e) => {
    e.preventDefault();
    if (!isStoreFormValid) return;

    setStoreSuccess('');
    setStoreError('');

    try {
      const response = await api.admin.createStore({
        ...storeForm,
        ownerId: storeForm.ownerId ? parseInt(storeForm.ownerId) : null
      });
      setStoreSuccess(response.message || 'Store added successfully!');
      setStoreForm({ name: '', email: '', address: '', ownerId: '' });
      fetchDashboardData();
    } catch (err) {
      setStoreError(err.message || 'Failed to create store.');
    }
  };

  // Sorting helper
  const handleSort = (type, key) => {
    if (type === 'users') {
      const direction = userSort.key === key && userSort.direction === 'asc' ? 'desc' : 'asc';
      setUserSort({ key, direction });
    } else {
      const direction = storeSort.key === key && storeSort.direction === 'asc' ? 'desc' : 'asc';
      setStoreSort({ key, direction });
    }
  };

  const sortArray = (arr, sortConfig) => {
    if (!sortConfig.key) return arr;
    return [...arr].sort((a, b) => {
      let valA = a[sortConfig.key];
      let valB = b[sortConfig.key];

      // Handle nulls
      if (valA === null || valA === undefined) return 1;
      if (valB === null || valB === undefined) return -1;

      // Lowercase strings for comparison
      if (typeof valA === 'string') valA = valA.toLowerCase();
      if (typeof valB === 'string') valB = valB.toLowerCase();

      if (valA < valB) return sortConfig.direction === 'asc' ? -1 : 1;
      if (valA > valB) return sortConfig.direction === 'asc' ? 1 : -1;
      return 0;
    });
  };

  // Filtering helper
  const matchesFilters = (item) => {
    const nameMatch = item.name.toLowerCase().includes(filterName.toLowerCase());
    const emailMatch = item.email ? item.email.toLowerCase().includes(filterEmail.toLowerCase()) : true;
    const addressMatch = item.address.toLowerCase().includes(filterAddress.toLowerCase());
    const roleMatch = filterRole === 'ALL' || item.role === filterRole;

    return nameMatch && emailMatch && addressMatch && roleMatch;
  };

  const filteredUsers = sortArray(usersList.filter(matchesFilters), userSort);
  const filteredStores = sortArray(storesList.filter(item => {
    // Stores don't have a role, so filterRole is ignored or must be ALL
    if (filterRole !== 'ALL') return false;
    return matchesFilters(item);
  }), storeSort);

  return (
    <div className="container">
      {/* Navigation */}
      <nav className="navbar glass-panel">
        <div className="navbar-brand">
          <Shield size={24} /> {user?.name || 'System Admin'}
        </div>
        <div className="navbar-user">
          <div className="navbar-info">
            <div className="navbar-name">{user.name}</div>
            <div className="navbar-role">System Admin</div>
          </div>
          <button onClick={onLogout} className="btn btn-secondary" style={{ padding: '8px 16px' }}>
            <LogOut size={16} /> Log Out
          </button>
        </div>
      </nav>

      {/* Stats Dashboard */}
      <div className="stats-grid">
        <div className="stat-card glass-panel">
          <div className="stat-icon"><Users size={24} /></div>
          <div className="stat-info">
            <span className="stat-value">{stats.totalUsers}</span>
            <span className="stat-label">Total Users</span>
          </div>
        </div>
        <div className="stat-card glass-panel">
          <div className="stat-icon" style={{ background: 'rgba(99, 102, 241, 0.1)' }}><Store size={24} /></div>
          <div className="stat-info">
            <span className="stat-value">{stats.totalStores}</span>
            <span className="stat-label">Total Stores</span>
          </div>
        </div>
        <div className="stat-card glass-panel">
          <div className="stat-icon" style={{ color: 'var(--warning)', background: 'rgba(245, 158, 11, 0.1)' }}><Star size={24} /></div>
          <div className="stat-info">
            <span className="stat-value">{stats.totalRatings}</span>
            <span className="stat-label">Submitted Ratings</span>
          </div>
        </div>
      </div>

      <div className="content-grid content-grid-split">
        {/* LEFT COLUMN: Add User & Add Store Forms */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '32px' }}>
          
          {/* Add User Form */}
          <div className="glass-panel" style={{ padding: '24px' }}>
            <h3 style={{ marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Plus size={18} /> Add New User
            </h3>

            {userSuccess && (
              <div className="alert-banner alert-banner-success" style={{ padding: '10px 12px', fontSize: '0.85rem' }}>
                <Check size={14} />
                <div className="alert-banner-content">{userSuccess}</div>
              </div>
            )}
            {userError && (
              <div className="alert-banner alert-banner-danger" style={{ padding: '10px 12px', fontSize: '0.85rem' }}>
                <AlertCircle size={14} />
                <div className="alert-banner-content">{userError}</div>
              </div>
            )}

            <form onSubmit={handleAddUser}>
              <div className="form-group" style={{ marginBottom: '12px' }}>
                <label className="form-label">Full Name</label>
                <input
                  type="text"
                  className="form-input"
                  value={userForm.name}
                  onChange={(e) => setUserForm({ ...userForm, name: e.target.value })}
                  placeholder="Min 20 characters..."
                  required
                />
              </div>

              <div className="form-group" style={{ marginBottom: '12px' }}>
                <label className="form-label">Email</label>
                <input
                  type="email"
                  className="form-input"
                  value={userForm.email}
                  onChange={(e) => setUserForm({ ...userForm, email: e.target.value })}
                  placeholder="email@example.com"
                  required
                />
              </div>

              <div className="form-group" style={{ marginBottom: '12px' }}>
                <label className="form-label">Address</label>
                <input
                  type="text"
                  className="form-input"
                  value={userForm.address}
                  onChange={(e) => setUserForm({ ...userForm, address: e.target.value })}
                  placeholder="Max 400 characters..."
                  required
                />
              </div>

              <div className="form-group" style={{ marginBottom: '12px' }}>
                <label className="form-label">Password</label>
                <input
                  type="password"
                  className="form-input"
                  value={userForm.password}
                  onChange={(e) => setUserForm({ ...userForm, password: e.target.value })}
                  placeholder="8-16 chars, Uppercase, Special..."
                  required
                />
              </div>

              <div className="form-group" style={{ marginBottom: '16px' }}>
                <label className="form-label">User Role</label>
                <select
                  className="form-input"
                  value={userForm.role}
                  onChange={(e) => setUserForm({ ...userForm, role: e.target.value })}
                  style={{ background: 'var(--bg-primary)' }}
                >
                  <option value="User">Normal User</option>
                  <option value="StoreOwner">Store Owner</option>
                  <option value="Admin">System Admin</option>
                </select>
              </div>

              <button type="submit" className="btn btn-primary" style={{ width: '100%' }} disabled={!isUserFormValid}>
                Create User
              </button>
            </form>
          </div>

          {/* Add Store Form */}
          <div className="glass-panel" style={{ padding: '24px' }}>
            <h3 style={{ marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Plus size={18} /> Add New Store
            </h3>

            {storeSuccess && (
              <div className="alert-banner alert-banner-success" style={{ padding: '10px 12px', fontSize: '0.85rem' }}>
                <Check size={14} />
                <div className="alert-banner-content">{storeSuccess}</div>
              </div>
            )}
            {storeError && (
              <div className="alert-banner alert-banner-danger" style={{ padding: '10px 12px', fontSize: '0.85rem' }}>
                <AlertCircle size={14} />
                <div className="alert-banner-content">{storeError}</div>
              </div>
            )}

            <form onSubmit={handleAddStore}>
              <div className="form-group" style={{ marginBottom: '12px' }}>
                <label className="form-label">Store Name</label>
                <input
                  type="text"
                  className="form-input"
                  value={storeForm.name}
                  onChange={(e) => setStoreForm({ ...storeForm, name: e.target.value })}
                  placeholder="Min 20 characters..."
                  required
                />
              </div>

              <div className="form-group" style={{ marginBottom: '12px' }}>
                <label className="form-label">Store Email</label>
                <input
                  type="email"
                  className="form-input"
                  value={storeForm.email}
                  onChange={(e) => setStoreForm({ ...storeForm, email: e.target.value })}
                  placeholder="store@example.com"
                  required
                />
              </div>

              <div className="form-group" style={{ marginBottom: '12px' }}>
                <label className="form-label">Store Address</label>
                <input
                  type="text"
                  className="form-input"
                  value={storeForm.address}
                  onChange={(e) => setStoreForm({ ...storeForm, address: e.target.value })}
                  placeholder="Max 400 characters..."
                  required
                />
              </div>

              <div className="form-group" style={{ marginBottom: '16px' }}>
                <label className="form-label">Store Owner (Unassigned)</label>
                <select
                  className="form-input"
                  value={storeForm.ownerId}
                  onChange={(e) => setStoreForm({ ...storeForm, ownerId: e.target.value })}
                  style={{ background: 'var(--bg-primary)' }}
                >
                  <option value="">-- Select Owner (Optional) --</option>
                  {unassignedOwners.map(owner => (
                    <option key={owner.id} value={owner.id}>
                      {owner.name} ({owner.email})
                    </option>
                  ))}
                </select>
              </div>

              <button type="submit" className="btn btn-primary" style={{ width: '100%' }} disabled={!isStoreFormValid}>
                Create Store
              </button>
            </form>
          </div>

        </div>

        {/* RIGHT COLUMN: Listings with Sorting and Filters */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '32px' }}>
          
          {/* Filters Panel */}
          <div className="glass-panel" style={{ padding: '20px' }}>
            <h3 style={{ marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Filter size={18} /> Filter Listings
            </h3>
            <div className="filters-panel">
              <div className="filter-input-wrapper">
                <label className="form-label" style={{ fontSize: '0.75rem' }}>Name</label>
                <input
                  type="text"
                  className="form-input"
                  style={{ padding: '8px 12px', fontSize: '0.85rem' }}
                  value={filterName}
                  onChange={(e) => setFilterName(e.target.value)}
                  placeholder="Search by Name..."
                />
              </div>
              <div className="filter-input-wrapper">
                <label className="form-label" style={{ fontSize: '0.75rem' }}>Email</label>
                <input
                  type="text"
                  className="form-input"
                  style={{ padding: '8px 12px', fontSize: '0.85rem' }}
                  value={filterEmail}
                  onChange={(e) => setFilterEmail(e.target.value)}
                  placeholder="Search by Email..."
                />
              </div>
              <div className="filter-input-wrapper">
                <label className="form-label" style={{ fontSize: '0.75rem' }}>Address</label>
                <input
                  type="text"
                  className="form-input"
                  style={{ padding: '8px 12px', fontSize: '0.85rem' }}
                  value={filterAddress}
                  onChange={(e) => setFilterAddress(e.target.value)}
                  placeholder="Search by Address..."
                />
              </div>
              <div className="filter-input-wrapper" style={{ maxWidth: '180px' }}>
                <label className="form-label" style={{ fontSize: '0.75rem' }}>Role</label>
                <select
                  className="form-input"
                  style={{ padding: '8px 12px', fontSize: '0.85rem', background: 'var(--bg-primary)' }}
                  value={filterRole}
                  onChange={(e) => setFilterRole(e.target.value)}
                >
                  <option value="ALL">All Roles</option>
                  <option value="User">Normal User</option>
                  <option value="StoreOwner">Store Owner</option>
                  <option value="Admin">Admin</option>
                </select>
              </div>
            </div>
          </div>

          {/* User Listings */}
          <div className="glass-panel" style={{ padding: '24px' }}>
            <h3 style={{ marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Users size={18} /> Registered Users
            </h3>
            <div className="table-container">
              <table className="data-table">
                <thead>
                  <tr>
                    <th onClick={() => handleSort('users', 'name')}>
                      Name <ArrowUpDown size={12} className="sort-icon" />
                    </th>
                    <th onClick={() => handleSort('users', 'email')}>
                      Email <ArrowUpDown size={12} className="sort-icon" />
                    </th>
                    <th onClick={() => handleSort('users', 'address')}>
                      Address <ArrowUpDown size={12} className="sort-icon" />
                    </th>
                    <th onClick={() => handleSort('users', 'role')}>
                      Role <ArrowUpDown size={12} className="sort-icon" />
                    </th>
                    <th style={{ cursor: 'default' }}>Details</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredUsers.length === 0 ? (
                    <tr>
                      <td colSpan="5" className="empty-state">No users match filter criteria.</td>
                    </tr>
                  ) : (
                    filteredUsers.map(u => (
                      <tr key={u.id}>
                        <td style={{ fontWeight: '600' }}>{u.name}</td>
                        <td>{u.email}</td>
                        <td style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>{u.address}</td>
                        <td>
                          <span className={`badge badge-${u.role.toLowerCase()}`}>
                            {u.role === 'StoreOwner' ? 'Store Owner' : u.role}
                          </span>
                        </td>
                        <td>
                          <button 
                            onClick={() => setSelectedUser(u)} 
                            className="btn btn-secondary" 
                            style={{ padding: '6px 10px', fontSize: '0.8rem' }}
                          >
                            <Info size={12} /> View
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Store Listings */}
          <div className="glass-panel" style={{ padding: '24px' }}>
            <h3 style={{ marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Store size={18} /> Registered Stores
            </h3>
            <div className="table-container">
              <table className="data-table">
                <thead>
                  <tr>
                    <th onClick={() => handleSort('stores', 'name')}>
                      Store Name <ArrowUpDown size={12} className="sort-icon" />
                    </th>
                    <th onClick={() => handleSort('stores', 'email')}>
                      Email <ArrowUpDown size={12} className="sort-icon" />
                    </th>
                    <th onClick={() => handleSort('stores', 'address')}>
                      Address <ArrowUpDown size={12} className="sort-icon" />
                    </th>
                    <th onClick={() => handleSort('stores', 'avg_rating')} style={{ textAlign: 'center' }}>
                      Overall Rating <ArrowUpDown size={12} className="sort-icon" />
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {filteredStores.length === 0 ? (
                    <tr>
                      <td colSpan="4" className="empty-state">No stores match filter criteria.</td>
                    </tr>
                  ) : (
                    filteredStores.map(s => (
                      <tr key={s.id}>
                        <td style={{ fontWeight: '600' }}>{s.name}</td>
                        <td>{s.email}</td>
                        <td style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>{s.address}</td>
                        <td style={{ textAlign: 'center' }}>
                          {s.avg_rating ? (
                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '4px' }}>
                              <Star size={14} className="star-btn filled" />
                              <span style={{ fontWeight: '700' }}>{parseFloat(s.avg_rating).toFixed(1)}</span>
                            </div>
                          ) : (
                            <span style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>No ratings</span>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

        </div>
      </div>

      {/* User Details Modal */}
      {selectedUser && (
        <div className="modal-overlay">
          <div className="modal-content glass-panel">
            <div className="modal-header">
              <h2>User Details</h2>
              <button onClick={() => setSelectedUser(null)} className="modal-close">
                X
              </button>
            </div>
            
            <div className="details-list" style={{ marginTop: '16px' }}>
              <div className="details-row">
                <span className="details-label">Name</span>
                <span className="details-value" style={{ fontWeight: '600' }}>{selectedUser.name}</span>
              </div>
              <div className="details-row">
                <span className="details-label">Email</span>
                <span className="details-value">{selectedUser.email}</span>
              </div>
              <div className="details-row">
                <span className="details-label">Address</span>
                <span className="details-value">{selectedUser.address}</span>
              </div>
              <div className="details-row">
                <span className="details-label">Role</span>
                <span className="details-value">
                  <span className={`badge badge-${selectedUser.role.toLowerCase()}`}>
                    {selectedUser.role}
                  </span>
                </span>
              </div>

              {selectedUser.role === 'StoreOwner' && (
                <>
                  <div className="details-row">
                    <span className="details-label">Associated Store</span>
                    <span className="details-value" style={{ fontStyle: selectedUser.store_name ? 'normal' : 'italic', color: selectedUser.store_name ? 'var(--text-primary)' : 'var(--text-muted)' }}>
                      {selectedUser.store_name || 'No store assigned'}
                    </span>
                  </div>
                  <div className="details-row">
                    <span className="details-label">Store Rating</span>
                    <span className="details-value">
                      {selectedUser.store_rating ? (
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', fontWeight: '700' }}>
                          <Star size={14} className="star-btn filled" />
                          {parseFloat(selectedUser.store_rating).toFixed(1)} / 5.0
                        </span>
                      ) : (
                        <span style={{ color: 'var(--text-muted)' }}>No ratings yet</span>
                      )}
                    </span>
                  </div>
                </>
              )}
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '28px' }}>
              <button onClick={() => setSelectedUser(null)} className="btn btn-primary">
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
