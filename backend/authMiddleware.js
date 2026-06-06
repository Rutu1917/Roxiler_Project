const jwt = require('jsonwebtoken');
require('dotenv').config();

const JWT_SECRET = process.env.JWT_SECRET || 'super_secret_key_for_store_rating_platform_2026';

function authenticateToken(req, res, next) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ message: 'Access token required. Please log in.' });
  }

  jwt.verify(token, JWT_SECRET, (err, decoded) => {
    if (err) {
      return res.status(403).json({ message: 'Session expired or invalid token. Please log in again.' });
    }
    
    // Decoded token contains: id, email, role, name
    req.user = decoded;
    next();
  });
}

function requireRole(roles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ message: 'Unauthorized. Authentication required.' });
    }

    if (!roles.includes(req.user.role)) {
      return res.status(403).json({ message: 'Forbidden. You do not have permission to access this resource.' });
    }

    next();
  };
}

module.exports = {
  authenticateToken,
  requireRole,
  isAdmin: requireRole(['Admin']),
  isUser: requireRole(['User']),
  isStoreOwner: requireRole(['StoreOwner']),
  isUserOrOwner: requireRole(['User', 'StoreOwner']),
  isAdminOrOwner: requireRole(['Admin', 'StoreOwner'])
};
