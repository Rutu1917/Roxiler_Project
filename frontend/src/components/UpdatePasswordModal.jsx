import React, { useState } from 'react';
import { X, Lock, Check, AlertCircle } from 'lucide-react';
import api from '../utils/api';

export default function UpdatePasswordModal({ isOpen, onClose }) {
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);

  if (!isOpen) return null;

  // Real-time password validations
  const criteria = {
    length: newPassword.length >= 8 && newPassword.length <= 16,
    uppercase: /[A-Z]/.test(newPassword),
    specialChar: /[^A-Za-z0-9]/.test(newPassword),
    match: newPassword !== '' && newPassword === confirmPassword
  };

  const isFormValid = criteria.length && criteria.uppercase && criteria.specialChar && criteria.match && currentPassword !== '';

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!isFormValid) return;

    setLoading(true);
    setError('');
    setSuccess('');

    try {
      await api.updatePassword(currentPassword, newPassword);
      setSuccess('Password updated successfully!');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setTimeout(() => {
        onClose();
        setSuccess('');
      }, 2000);
    } catch (err) {
      setError(err.message || 'Failed to update password.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="modal-overlay">
      <div className="modal-content glass-panel">
        <div className="modal-header">
          <h2 style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Lock size={20} className="text-primary" /> Update Password
          </h2>
          <button onClick={onClose} className="modal-close">
            <X size={20} />
          </button>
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
          <div className="form-group">
            <label className="form-label">Current Password</label>
            <input
              type="password"
              className="form-input"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              placeholder="••••••••"
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label">New Password</label>
            <input
              type="password"
              className="form-input"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="••••••••"
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label">Confirm New Password</label>
            <input
              type="password"
              className="form-input"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="••••••••"
              required
            />
          </div>

          {/* Real-time criteria checklist */}
          <div className="validation-checklist">
            <div className="form-label" style={{ marginBottom: '6px', fontSize: '0.8rem' }}>Password Requirements:</div>
            <div className={`validation-item ${criteria.length ? 'valid' : 'invalid'}`}>
              <Check size={12} /> Length between 8 and 16 characters ({newPassword.length})
            </div>
            <div className={`validation-item ${criteria.uppercase ? 'valid' : 'invalid'}`}>
              <Check size={12} /> At least one uppercase letter (A-Z)
            </div>
            <div className={`validation-item ${criteria.specialChar ? 'valid' : 'invalid'}`}>
              <Check size={12} /> At least one special character (!@#$ etc.)
            </div>
            <div className={`validation-item ${criteria.match ? 'valid' : 'invalid'}`}>
              <Check size={12} /> Passwords match
            </div>
          </div>

          <div style={{ display: 'flex', gap: '12px', marginTop: '24px', justifyContent: 'flex-end' }}>
            <button type="button" onClick={onClose} className="btn btn-secondary">
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={!isFormValid || loading}>
              {loading ? 'Updating...' : 'Update Password'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
