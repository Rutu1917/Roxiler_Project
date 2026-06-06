const express = require('express');
const cors = require('cors');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const db = require('./db');
const { 
  authenticateToken, 
  isAdmin, 
  isUser, 
  isStoreOwner 
} = require('./authMiddleware');

require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 5000;
const JWT_SECRET = process.env.JWT_SECRET || 'super_secret_key_for_store_rating_platform_2026';

// Middleware
app.use(cors());
app.use(express.json());

// Input validation helper
function validateInputs({ name, email, password, address }) {
  const errors = [];
  
  if (name !== undefined) {
    if (name.length < 20 || name.length > 60) {
      errors.push('Name must be between 20 and 60 characters.');
    }
  }
  
  if (email !== undefined) {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      errors.push('Please enter a valid email address.');
    }
  }
  
  if (password !== undefined) {
    if (password.length < 8 || password.length > 16) {
      errors.push('Password must be between 8 and 16 characters.');
    }
    const hasUppercase = /[A-Z]/.test(password);
    const hasSpecialChar = /[^A-Za-z0-9]/.test(password);
    if (!hasUppercase) {
      errors.push('Password must contain at least one uppercase letter.');
    }
    if (!hasSpecialChar) {
      errors.push('Password must contain at least one special character.');
    }
  }
  
  if (address !== undefined) {
    if (address.length > 400) {
      errors.push('Address must not exceed 400 characters.');
    }
    if (address.trim().length === 0) {
      errors.push('Address is required.');
    }
  }
  
  return errors;
}

// -------------------------------------------------------------
// 1. AUTHENTICATION ROUTES
// -------------------------------------------------------------

// Sign Up (Normal Users only)
app.post('/api/auth/register', async (req, res) => {
  const { name, email, password, address } = req.body;
  
  // Validate
  const validationErrors = validateInputs({ name, email, password, address });
  if (validationErrors.length > 0) {
    return res.status(400).json({ errors: validationErrors });
  }

  try {
    // Check if email already exists
    const [existing] = await db.query('SELECT id FROM users WHERE email = ?', [email]);
    if (existing.length > 0) {
      return res.status(400).json({ message: 'Email is already registered.' });
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Insert user (default role is User)
    await db.query(
      'INSERT INTO users (name, email, password, address, role) VALUES (?, ?, ?, ?, ?)',
      [name, email, hashedPassword, address, 'User']
    );

    res.status(201).json({ message: 'Registration successful! You can now log in.' });
  } catch (error) {
    console.error('Registration error:', error);
    res.status(500).json({ message: 'Server error during registration.' });
  }
});

// Single Login for all roles
app.post('/api/auth/login', async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ message: 'Email and password are required.' });
  }

  try {
    // Find user
    const [users] = await db.query('SELECT * FROM users WHERE email = ?', [email]);
    if (users.length === 0) {
      return res.status(401).json({ message: 'Invalid email or password.' });
    }

    const user = users[0];

    // Check password
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json({ message: 'Invalid email or password.' });
    }

    // Generate JWT token
    const token = jwt.sign(
      { id: user.id, email: user.email, role: user.role, name: user.name },
      JWT_SECRET,
      { expiresIn: '24h' }
    );

    res.json({
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        address: user.address
      }
    });

  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ message: 'Server error during login.' });
  }
});

app.get('/api/auth/me', authenticateToken, async (req, res) => {
  try {
    const [users] = await db.query('SELECT id, name, email, role, address FROM users WHERE id = ?', [req.user.id]);

    if (users.length === 0) {
      return res.status(404).json({ message: 'User not found.' });
    }

    res.json({
      user: {
        id: users[0].id,
        name: users[0].name,
        email: users[0].email,
        role: users[0].role,
        address: users[0].address
      }
    });
  } catch (error) {
    console.error('Profile fetch error:', error);
    res.status(500).json({ message: 'Server error while loading profile.' });
  }
});

// Update Password (logged in users)
app.post('/api/auth/update-password', authenticateToken, async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  const userId = req.user.id;

  const validationErrors = validateInputs({ password: newPassword });
  if (validationErrors.length > 0) {
    return res.status(400).json({ errors: validationErrors });
  }

  try {
    // Retrieve password
    const [users] = await db.query('SELECT password FROM users WHERE id = ?', [userId]);
    if (users.length === 0) {
      return res.status(404).json({ message: 'User not found.' });
    }

    const isMatch = await bcrypt.compare(currentPassword, users[0].password);
    if (!isMatch) {
      return res.status(400).json({ message: 'Current password is incorrect.' });
    }

    // Hash new password
    const hashedNewPassword = await bcrypt.hash(newPassword, 10);
    await db.query('UPDATE users SET password = ? WHERE id = ?', [hashedNewPassword, userId]);

    res.json({ message: 'Password updated successfully!' });
  } catch (error) {
    console.error('Update password error:', error);
    res.status(500).json({ message: 'Server error while updating password.' });
  }
});

// -------------------------------------------------------------
// 2. SYSTEM ADMINISTRATOR ROUTES
// -------------------------------------------------------------

// Dashboard Stats
app.get('/api/admin/stats', authenticateToken, isAdmin, async (req, res) => {
  try {
    const [[{ totalUsers }]] = await db.query('SELECT COUNT(*) as totalUsers FROM users');
    const [[{ totalStores }]] = await db.query('SELECT COUNT(*) as totalStores FROM stores');
    const [[{ totalRatings }]] = await db.query('SELECT COUNT(*) as totalRatings FROM ratings');

    res.json({ totalUsers, totalStores, totalRatings });
  } catch (error) {
    console.error('Error fetching admin stats:', error);
    res.status(500).json({ message: 'Server error fetching statistics.' });
  }
});

// Get unassigned Store Owners (needed when creating a store)
app.get('/api/admin/store-owners', authenticateToken, isAdmin, async (req, res) => {
  try {
    const [owners] = await db.query(`
      SELECT id, name, email 
      FROM users 
      WHERE role = 'StoreOwner' 
        AND id NOT IN (SELECT owner_id FROM stores WHERE owner_id IS NOT NULL)
    `);
    res.json(owners);
  } catch (error) {
    console.error('Error fetching unassigned store owners:', error);
    res.status(500).json({ message: 'Server error fetching store owners.' });
  }
});

// Add New User (Admin, StoreOwner, Normal User)
app.post('/api/admin/users', authenticateToken, isAdmin, async (req, res) => {
  const { name, email, password, address, role } = req.body;

  const validationErrors = validateInputs({ name, email, password, address });
  if (validationErrors.length > 0) {
    return res.status(400).json({ errors: validationErrors });
  }

  if (!['Admin', 'User', 'StoreOwner'].includes(role)) {
    return res.status(400).json({ message: 'Invalid role specified.' });
  }

  try {
    // Check if email exists
    const [existing] = await db.query('SELECT id FROM users WHERE email = ?', [email]);
    if (existing.length > 0) {
      return res.status(400).json({ message: 'Email already exists.' });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    await db.query(
      'INSERT INTO users (name, email, password, address, role) VALUES (?, ?, ?, ?, ?)',
      [name, email, hashedPassword, address, role]
    );

    res.status(201).json({ message: 'User created successfully!' });
  } catch (error) {
    console.error('Admin user creation error:', error);
    res.status(500).json({ message: 'Server error while creating user.' });
  }
});

// Add New Store
app.post('/api/admin/stores', authenticateToken, isAdmin, async (req, res) => {
  const { name, email, address, ownerId } = req.body;

  // Name (20-60), Email, Address validation
  const validationErrors = validateInputs({ name, email, address });
  if (validationErrors.length > 0) {
    return res.status(400).json({ errors: validationErrors });
  }

  try {
    // Check store email
    const [existing] = await db.query('SELECT id FROM stores WHERE email = ?', [email]);
    if (existing.length > 0) {
      return res.status(400).json({ message: 'Store email already exists.' });
    }

    // Verify owner exists and is a StoreOwner if ownerId is provided
    if (ownerId) {
      const [owner] = await db.query('SELECT id, role FROM users WHERE id = ?', [ownerId]);
      if (owner.length === 0 || owner[0].role !== 'StoreOwner') {
        return res.status(400).json({ message: 'Selected owner is not a valid Store Owner.' });
      }

      // Check if this owner already owns a store
      const [existingStore] = await db.query('SELECT id FROM stores WHERE owner_id = ?', [ownerId]);
      if (existingStore.length > 0) {
        return res.status(400).json({ message: 'This owner is already assigned to a store.' });
      }
    }

    await db.query(
      'INSERT INTO stores (name, email, address, owner_id) VALUES (?, ?, ?, ?)',
      [name, email, address, ownerId || null]
    );

    res.status(201).json({ message: 'Store added successfully!' });
  } catch (error) {
    console.error('Admin store creation error:', error);
    res.status(500).json({ message: 'Server error while creating store.' });
  }
});

// View all Users (Admin list)
app.get('/api/admin/users', authenticateToken, isAdmin, async (req, res) => {
  try {
    // If a user is a StoreOwner, we display their store's rating (calculated as average ratings submitted for their store)
    const [users] = await db.query(`
      SELECT 
        u.id, 
        u.name, 
        u.email, 
        u.address, 
        u.role,
        s.name AS store_name,
        (SELECT AVG(r.rating) FROM ratings r WHERE r.store_id = s.id) AS store_rating
      FROM users u
      LEFT JOIN stores s ON u.id = s.owner_id
    `);

    res.json(users);
  } catch (error) {
    console.error('Error fetching admin users list:', error);
    res.status(500).json({ message: 'Server error fetching users.' });
  }
});

// View all Stores (Admin list)
app.get('/api/admin/stores', authenticateToken, isAdmin, async (req, res) => {
  try {
    const [stores] = await db.query(`
      SELECT 
        s.id, 
        s.name, 
        s.email, 
        s.address, 
        s.owner_id, 
        u.name AS owner_name, 
        AVG(r.rating) AS avg_rating
      FROM stores s
      LEFT JOIN users u ON s.owner_id = u.id
      LEFT JOIN ratings r ON s.id = r.store_id
      GROUP BY s.id
    `);

    res.json(stores);
  } catch (error) {
    console.error('Error fetching admin stores list:', error);
    res.status(500).json({ message: 'Server error fetching stores.' });
  }
});

// -------------------------------------------------------------
// 3. NORMAL USER ROUTES
// -------------------------------------------------------------

// List all stores with ratings
app.get('/api/user/stores', authenticateToken, isUser, async (req, res) => {
  const userId = req.user.id;

  try {
    const [stores] = await db.query(`
      SELECT 
        s.id, 
        s.name, 
        s.address, 
        AVG(r.rating) AS avg_rating,
        (SELECT rating FROM ratings WHERE user_id = ? AND store_id = s.id) AS user_rating
      FROM stores s
      LEFT JOIN ratings r ON s.id = r.store_id
      GROUP BY s.id
    `, [userId]);

    res.json(stores);
  } catch (error) {
    console.error('Error fetching user stores list:', error);
    res.status(500).json({ message: 'Server error fetching store list.' });
  }
});

// Submit / Edit rating for a store
app.post('/api/user/ratings', authenticateToken, isUser, async (req, res) => {
  const userId = req.user.id;
  const { storeId, rating } = req.body;

  if (!storeId || !rating || rating < 1 || rating > 5) {
    return res.status(400).json({ message: 'Invalid rating. Must be between 1 and 5.' });
  }

  try {
    // Check if store exists
    const [store] = await db.query('SELECT id FROM stores WHERE id = ?', [storeId]);
    if (store.length === 0) {
      return res.status(404).json({ message: 'Store not found.' });
    }

    // Submit or update rating
    await db.query(`
      INSERT INTO ratings (user_id, store_id, rating) 
      VALUES (?, ?, ?) 
      ON DUPLICATE KEY UPDATE rating = ?
    `, [userId, storeId, rating, rating]);

    res.json({ message: 'Rating saved successfully!' });
  } catch (error) {
    console.error('Error saving rating:', error);
    res.status(500).json({ message: 'Server error saving rating.' });
  }
});

// -------------------------------------------------------------
// 4. STORE OWNER ROUTES
// -------------------------------------------------------------

// Get store average rating for owner
app.get('/api/owner/store', authenticateToken, isStoreOwner, async (req, res) => {
  const ownerId = req.user.id;

  try {
    const [store] = await db.query(`
      SELECT 
        s.id, 
        s.name, 
        s.email, 
        s.address, 
        AVG(r.rating) AS avg_rating
      FROM stores s
      LEFT JOIN ratings r ON s.id = r.store_id
      WHERE s.owner_id = ?
      GROUP BY s.id
    `, [ownerId]);

    if (store.length === 0) {
      return res.status(404).json({ message: 'No store is currently associated with this owner.' });
    }

    res.json(store[0]);
  } catch (error) {
    console.error('Error fetching owner store:', error);
    res.status(500).json({ message: 'Server error fetching store details.' });
  }
});

// Get users who rated the store
app.get('/api/owner/ratings', authenticateToken, isStoreOwner, async (req, res) => {
  const ownerId = req.user.id;

  try {
    const [ratings] = await db.query(`
      SELECT 
        u.name AS user_name, 
        u.email AS user_email, 
        u.address AS user_address, 
        r.rating, 
        r.created_at
      FROM ratings r
      JOIN users u ON r.user_id = u.id
      JOIN stores s ON r.store_id = s.id
      WHERE s.owner_id = ?
    `, [ownerId]);

    res.json(ratings);
  } catch (error) {
    console.error('Error fetching owner store ratings:', error);
    res.status(500).json({ message: 'Server error fetching reviews.' });
  }
});

// Start Server after database initialization
db.initializeDatabase().then(() => {
  app.listen(PORT, () => {
    console.log(`Backend server is running on port ${PORT}`);
  });
}).catch(err => {
  console.error('Failed to initialize database, server stopped.', err);
});
