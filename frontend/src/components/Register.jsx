import React, { useState } from 'react';
import { UserPlus, Mail, MapPin, Lock, Check, AlertCircle } from 'lucide-react';
import api from '../utils/api';

export default function Register({ onNavigateToLogin }) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [address, setAddress] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);

  // Live validations
  const isEmailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  
  const nameCriteria = {
    length: name.length >= 20 && name.length <= 60
  };

  const addressCriteria = {
    length: address.length > 0 && address.length <= 400
  };

  const passwordCriteria = {
    length: password.length >= 8 && password.length <= 16,
    uppercase: /[A-Z]/.test(password),
    specialChar: /[^A-Za-z0-9]/.test(password),
    match: password !== '' && password === confirmPassword
  };

  const isFormValid = 
    nameCriteria.length && 
    isEmailValid && 
    addressCriteria.length && 
    passwordCriteria.length && 
    passwordCriteria.uppercase && 
    passwordCriteria.specialChar && 
    passwordCriteria.match;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!isFormValid) return;

    setLoading(true);
    setError('');
    setSuccess('');

    try {
      await api.register(name, email, address, password);
      setSuccess('Account created successfully! Redirecting to login...');
      setTimeout(() => {
        onNavigateToLogin();
      }, 2000);
    } catch (err) {
      setError(err.message || 'Registration failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ display: 'flex', minHeight: '80vh', alignItems: 'center', justifyContent: 'center', padding: '12px' }}>
      <div className="glass-panel" style={{ width: '100%', maxWidth: '550px', padding: '32px' }}>
        <div style={{ textAlign: 'center', marginBottom: '24px' }}>
          <div style={{ display: 'inline-flex', padding: '12px', background: 'rgba(99, 102, 241, 0.1)', color: 'var(--primary)', borderRadius: '12px', marginBottom: '12px' }}>
            <UserPlus size={28} />
          </div>
          <h2>Join Store Rating</h2>
          <p>Create a normal user account to rate stores</p>
        </div>

        {error && (
          <div className="alert-banner alert-banner-danger">
            <AlertCircle size={18} />
            <div className="alert-banner-content">
              <div className="alert-banner-desc">{error}</div>
            </div>
          </div>
        )}

        {success && (
          <div className="alert-banner alert-banner-success">
            <Check size={18} />
            <div className="alert-banner-content">
              <div className="alert-banner-desc">{success}</div>
            </div>
          </div>
        )}

        <form onSubmit={handleSubmit}>
          {/* Name Field */}
          <div className="form-group">
            <label className="form-label">Full Name</label>
            <input
              type="text"
              className={`form-input ${name.length > 0 && !nameCriteria.length ? 'invalid' : ''}`}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. John Alexander Doe Smith"
              required
            />
            {name.length > 0 && (
              <div className="validation-item" style={{ marginTop: '6px', color: nameCriteria.length ? 'var(--success)' : '#f87171' }}>
                <Check size={12} /> Name must be 20-60 characters (Current: {name.length} chars)
              </div>
            )}
          </div>

          {/* Email Field */}
          <div className="form-group">
            <label className="form-label">Email Address</label>
            <input
              type="email"
              className="form-input"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@example.com"
              required
            />
          </div>

          {/* Address Field */}
          <div className="form-group">
            <label className="form-label">Address</label>
            <textarea
              className="form-input"
              style={{ minHeight: '80px', resize: 'vertical' }}
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="Enter your street address..."
              required
            />
            {address.length > 0 && (
              <div className="validation-item" style={{ marginTop: '6px', color: addressCriteria.length ? 'var(--success)' : '#f87171' }}>
                <Check size={12} /> Max 400 characters (Current: {address.length}/400)
              </div>
            )}
          </div>

          {/* Password Fields */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
            <div className="form-group">
              <label className="form-label">Password</label>
              <input
                type="password"
                className="form-input"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                required
              />
            </div>
            <div className="form-group">
              <label className="form-label">Confirm Password</label>
              <input
                type="password"
                className="form-input"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="••••••••"
                required
              />
            </div>
          </div>

          {/* Password Validation Requirements */}
          {(password.length > 0 || confirmPassword.length > 0) && (
            <div className="validation-checklist" style={{ marginBottom: '20px' }}>
              <div className="form-label" style={{ marginBottom: '6px', fontSize: '0.8rem' }}>Password Requirements:</div>
              <div className={`validation-item ${passwordCriteria.length ? 'valid' : 'invalid'}`}>
                <Check size={12} /> 8-16 characters
              </div>
              <div className={`validation-item ${passwordCriteria.uppercase ? 'valid' : 'invalid'}`}>
                <Check size={12} /> At least one uppercase letter (A-Z)
              </div>
              <div className={`validation-item ${passwordCriteria.specialChar ? 'valid' : 'invalid'}`}>
                <Check size={12} /> At least one special character
              </div>
              <div className={`validation-item ${passwordCriteria.match ? 'valid' : 'invalid'}`}>
                <Check size={12} /> Passwords match
              </div>
            </div>
          )}

          <button type="submit" className="btn btn-primary" style={{ width: '100%' }} disabled={!isFormValid || loading}>
            {loading ? 'Creating Account...' : 'Register'}
          </button>
        </form>

        <div style={{ textAlign: 'center', marginTop: '20px', fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
          Already have an account?{' '}
          <button 
            type="button" 
            onClick={onNavigateToLogin} 
            style={{ background: 'none', border: 'none', color: 'var(--primary)', fontWeight: '600', cursor: 'pointer', padding: '0 4px' }}
          >
            Login here
          </button>
        </div>
      </div>
    </div>
  );
}
