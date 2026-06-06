const mysql = require('mysql2/promise');
const bcrypt = require('bcryptjs');
const fs = require('fs');
const path = require('path');

require('dotenv').config();

const dbConfig = {
  host: process.env.DB_HOST || 'localhost',
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  port: parseInt(process.env.DB_PORT || '3306')
};

const FALLBACK_FILE = path.join(__dirname, 'db_fallback.json');
let pool = null;
let isFallbackMode = false;
let fallbackData = {
  users: [],
  stores: [],
  ratings: []
};

// Seeding function for fallback file database
async function seedFallbackData() {
  console.log('Seeding initial fallback data...');
  const ownerPasswordHash = await bcrypt.hash('OwnerPassword123!', 10);
  const adminPasswordHash = await bcrypt.hash('AdminPassword123!', 10);
  const userPasswordHash = await bcrypt.hash('UserPassword123!', 10);

  fallbackData.users = [
    {
      id: 1,
      name: 'Rutuja Musmade',
      email: 'admin@example.com',
      password: adminPasswordHash,
      address: 'System Admin Main Office, City Center, 100001',
      role: 'Admin',
      created_at: new Date().toISOString()
    },
    {
      id: 2,
      name: 'Store Owner Akash Sharma',
      email: 'owner1@example.com',
      password: ownerPasswordHash,
      address: 'Store 1 Address Road, Area 51',
      role: 'StoreOwner',
      created_at: new Date().toISOString()
    },
    {
      id: 3,
      name: 'Store Owner Bobby Josheph',
      email: 'owner2@example.com',
      password: ownerPasswordHash,
      address: 'Store 2 Address Road, Area 52',
      role: 'StoreOwner',
      created_at: new Date().toISOString()
    },
    {
      id: 4,
      name: 'Normal User Siddharth Bhatia',
      email: 'Bhatia@example.com',
      password: userPasswordHash,
      address: '789 Residential Way, Pune',
      role: 'User',
      created_at: new Date().toISOString()
    },
    {
      id: 5,
      name: 'Normal User Rohit David ',
      email: 'david@example.com',
      password: userPasswordHash,
      address: '321 Suburban Crescent, Riverdale',
      role: 'User',
      created_at: new Date().toISOString()
    }
  ];

  fallbackData.stores = [
    {
      id: 1,
      name: 'Premium Grocery Superstore',
      email: 'grocery@example.com',
      address: '123 Grocery Lane, Shopping District',
      owner_id: 2,
      created_at: new Date().toISOString()
    },
    {
      id: 2,
      name: 'Modern Electronics Outlet',
      email: 'electronics@example.com',
      address: '456 Tech Boulevard, Silicon Valley',
      owner_id: 3,
      created_at: new Date().toISOString()
    }
  ];

  fallbackData.ratings = [
    { id: 1, user_id: 4, store_id: 1, rating: 4, created_at: new Date().toISOString() },
    { id: 2, user_id: 4, store_id: 2, rating: 5, created_at: new Date().toISOString() },
    { id: 3, user_id: 5, store_id: 1, rating: 5, created_at: new Date().toISOString() },
    { id: 4, user_id: 5, store_id: 2, rating: 3, created_at: new Date().toISOString() }
  ];

  saveFallbackData();
}

function saveFallbackData() {
  try {
    fs.writeFileSync(FALLBACK_FILE, JSON.stringify(fallbackData, null, 2), 'utf8');
  } catch (e) {
    console.error('Error writing fallback database file:', e);
  }
}

function loadFallbackData() {
  if (fs.existsSync(FALLBACK_FILE)) {
    try {
      fallbackData = JSON.parse(fs.readFileSync(FALLBACK_FILE, 'utf8'));
      console.log('Loaded fallback file-based database successfully.');
    } catch (e) {
      console.error('Failed to parse fallback file-based database. Re-seeding...');
      seedFallbackData();
    }
  } else {
    seedFallbackData();
  }
}

async function initializeDatabase() {
  let connection;
  try {
    // Attempt MySQL connection
    connection = await mysql.createConnection(dbConfig);
    console.log('Successfully connected to MySQL server.');

    const dbName = process.env.DB_NAME || 'store_rating_db';
    await connection.query(`CREATE DATABASE IF NOT EXISTS \`${dbName}\`;`);
    await connection.end();

    pool = mysql.createPool({
      ...dbConfig,
      database: dbName,
      waitForConnections: true,
      connectionLimit: 10,
      queueLimit: 0
    });

    await createTables();
    await seedDatabase();
    isFallbackMode = false;
    console.log(`Application is running on MySQL database [${dbName}].`);
  } catch (error) {
    console.warn('\n========================================================================');
    console.warn('[WARNING] MySQL connection failed. Error:', error.message);
    console.warn(`[FALLBACK] Using persistent JSON database at: ${FALLBACK_FILE}`);
    console.warn('To use MySQL, make sure MySQL is running on port 3306 and restart this server.');
    console.warn('========================================================================\n');
    
    isFallbackMode = true;
    loadFallbackData();
  }
}

async function createTables() {
  const connection = await pool.getConnection();
  try {
    await connection.query(`
      CREATE TABLE IF NOT EXISTS users (
        id INT AUTO_INCREMENT PRIMARY KEY,
        name VARCHAR(60) NOT NULL,
        email VARCHAR(255) NOT NULL UNIQUE,
        password VARCHAR(255) NOT NULL,
        address VARCHAR(400) NOT NULL,
        role ENUM('Admin', 'User', 'StoreOwner') NOT NULL DEFAULT 'User',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      ) ENGINE=InnoDB;
    `);

    await connection.query(`
      CREATE TABLE IF NOT EXISTS stores (
        id INT AUTO_INCREMENT PRIMARY KEY,
        name VARCHAR(60) NOT NULL,
        email VARCHAR(255) NOT NULL UNIQUE,
        address VARCHAR(400) NOT NULL,
        owner_id INT UNIQUE,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (owner_id) REFERENCES users(id) ON DELETE SET NULL
      ) ENGINE=InnoDB;
    `);

    await connection.query(`
      CREATE TABLE IF NOT EXISTS ratings (
        id INT AUTO_INCREMENT PRIMARY KEY,
        user_id INT NOT NULL,
        store_id INT NOT NULL,
        rating INT NOT NULL CHECK (rating >= 1 AND rating <= 5),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        UNIQUE KEY unique_user_store (user_id, store_id),
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
        FOREIGN KEY (store_id) REFERENCES stores(id) ON DELETE CASCADE
      ) ENGINE=InnoDB;
    `);
  } finally {
    connection.release();
  }
}

async function seedDatabase() {
  const connection = await pool.getConnection();
  try {
    const [users] = await connection.query('SELECT COUNT(*) as count FROM users');
    if (users[0].count > 0) return;

    console.log('Seeding initial MySQL data...');

    const hashPassword = async (pwd) => await bcrypt.hash(pwd, 10);

    const adminHash = await hashPassword('AdminPassword123!');
    const ownerHash = await hashPassword('OwnerPassword123!');
    const userHash = await hashPassword('UserPassword123!');

    await connection.query(
      'INSERT INTO users (name, email, password, address, role) VALUES (?, ?, ?, ?, ?)',
      ['Rutuja Musmade', 'admin@example.com', adminHash, 'System Admin Main Office, City Center, 100001', 'Admin']
    );

    const [owner1] = await connection.query(
      'INSERT INTO users (name, email, password, address, role) VALUES (?, ?, ?, ?, ?)',
      ['Store Owner Alice Smith', 'owner1@example.com', ownerHash, 'Store 1 Address Road, Area 51', 'StoreOwner']
    );

    const [owner2] = await connection.query(
      'INSERT INTO users (name, email, password, address, role) VALUES (?, ?, ?, ?, ?)',
      ['Store Owner Bob Johnson', 'owner2@example.com', ownerHash, 'Store 2 Address Road, Area 52', 'StoreOwner']
    );

    const [store1] = await connection.query(
      'INSERT INTO stores (name, email, address, owner_id) VALUES (?, ?, ?, ?)',
      ['Premium Grocery Superstore', 'grocery@example.com', '123 Grocery Lane, Shopping District', owner1.insertId]
    );

    const [store2] = await connection.query(
      'INSERT INTO stores (name, email, address, owner_id) VALUES (?, ?, ?, ?)',
      ['Modern Electronics Outlet', 'electronics@example.com', '456 Tech Boulevard, Silicon Valley', owner2.insertId]
    );

    const [charlie] = await connection.query(
      'INSERT INTO users (name, email, password, address, role) VALUES (?, ?, ?, ?, ?)',
      ['Normal User Charlie Brown', 'user@example.com', userHash, '789 Residential Way, Greenfield', 'User']
    );

    const [david] = await connection.query(
      'INSERT INTO users (name, email, password, address, role) VALUES (?, ?, ?, ?, ?)',
      ['Normal User David Miller', 'david@example.com', userHash, '321 Suburban Crescent, Riverdale', 'User']
    );

    await connection.query(
      'INSERT INTO ratings (user_id, store_id, rating) VALUES (?, ?, ?), (?, ?, ?), (?, ?, ?), (?, ?, ?)',
      [
        charlie.insertId, store1.insertId, 4,
        charlie.insertId, store2.insertId, 5,
        david.insertId, store1.insertId, 5,
        david.insertId, store2.insertId, 3
      ]
    );

    console.log('MySQL database seeded successfully!');
  } finally {
    connection.release();
  }
}

// SIMULATION ENGINE FOR JSON FILE FALLBACK
async function handleFallbackQuery(sql, params = []) {
  const normalizedSql = sql.trim().replace(/\s+/g, ' ');

  // 1. SELECT id FROM users WHERE email = ?
  if (normalizedSql.startsWith('SELECT id FROM users WHERE email =')) {
    const email = params[0];
    const match = fallbackData.users.filter(u => u.email === email);
    return [match.map(u => ({ id: u.id }))];
  }

  // 2. INSERT INTO users (name, email, password, address, role)
  if (normalizedSql.startsWith('INSERT INTO users')) {
    const [name, email, password, address, role] = params;
    const newId = fallbackData.users.length > 0 ? Math.max(...fallbackData.users.map(u => u.id)) + 1 : 1;
    const newUser = {
      id: newId,
      name,
      email,
      password,
      address,
      role,
      created_at: new Date().toISOString()
    };
    fallbackData.users.push(newUser);
    saveFallbackData();
    return [{ insertId: newId }];
  }

  // 3. SELECT * FROM users WHERE email = ?
  if (normalizedSql.startsWith('SELECT * FROM users WHERE email =')) {
    const email = params[0];
    const match = fallbackData.users.filter(u => u.email === email);
    return [match];
  }

  // 4. SELECT password FROM users WHERE id = ?
  if (normalizedSql.startsWith('SELECT password FROM users WHERE id =')) {
    const id = params[0];
    const match = fallbackData.users.filter(u => u.id == id);
    return [match.map(u => ({ password: u.password }))];
  }

  // 5. UPDATE users SET password = ? WHERE id = ?
  if (normalizedSql.startsWith('UPDATE users SET password =')) {
    const [password, id] = params;
    fallbackData.users = fallbackData.users.map(u => u.id == id ? { ...u, password } : u);
    saveFallbackData();
    return [{ affectedRows: 1 }];
  }

  // 6. Stats counts
  if (normalizedSql === 'SELECT COUNT(*) as totalUsers FROM users') {
    return [[{ totalUsers: fallbackData.users.length }]];
  }
  if (normalizedSql === 'SELECT COUNT(*) as totalStores FROM stores') {
    return [[{ totalStores: fallbackData.stores.length }]];
  }
  if (normalizedSql === 'SELECT COUNT(*) as totalRatings FROM ratings') {
    return [[{ totalRatings: fallbackData.ratings.length }]];
  }

  // 7. GET unassigned store owners
  if (normalizedSql.includes('SELECT id, name, email FROM users WHERE role = \'StoreOwner\' AND id NOT IN')) {
    const assignedIds = fallbackData.stores.map(s => s.owner_id).filter(id => id != null);
    const unassigned = fallbackData.users.filter(u => u.role === 'StoreOwner' && !assignedIds.includes(u.id));
    return [unassigned.map(u => ({ id: u.id, name: u.name, email: u.email }))];
  }

  // 8. SELECT id FROM stores WHERE email = ?
  if (normalizedSql.startsWith('SELECT id FROM stores WHERE email =')) {
    const email = params[0];
    const match = fallbackData.stores.filter(s => s.email === email);
    return [match.map(s => ({ id: s.id }))];
  }

  // 9. SELECT id, role FROM users WHERE id = ?
  if (normalizedSql.startsWith('SELECT id, role FROM users WHERE id =')) {
    const id = params[0];
    const match = fallbackData.users.filter(u => u.id == id);
    return [match.map(u => ({ id: u.id, role: u.role }))];
  }

  // 10. SELECT id FROM stores WHERE owner_id = ?
  if (normalizedSql.startsWith('SELECT id FROM stores WHERE owner_id =')) {
    const ownerId = params[0];
    const match = fallbackData.stores.filter(s => s.owner_id == ownerId);
    return [match.map(s => ({ id: s.id }))];
  }

  // 10.5. SELECT id FROM stores WHERE id = ?
  if (normalizedSql.startsWith('SELECT id FROM stores WHERE id =')) {
    const storeId = params[0];
    const match = fallbackData.stores.filter(s => s.id == storeId);
    return [match.map(s => ({ id: s.id }))];
  }

  // 11. INSERT INTO stores
  if (normalizedSql.startsWith('INSERT INTO stores')) {
    const [name, email, address, ownerId] = params;
    const newId = fallbackData.stores.length > 0 ? Math.max(...fallbackData.stores.map(s => s.id)) + 1 : 1;
    const newStore = {
      id: newId,
      name,
      email,
      address,
      owner_id: ownerId ? parseInt(ownerId) : null,
      created_at: new Date().toISOString()
    };
    fallbackData.stores.push(newStore);
    saveFallbackData();
    return [{ insertId: newId }];
  }

  // 12. GET all users for Admin
  if (normalizedSql.includes('SELECT u.id, u.name, u.email, u.address, u.role, s.name AS store_name')) {
    const result = fallbackData.users.map(u => {
      const store = fallbackData.stores.find(s => s.owner_id == u.id);
      let storeRating = null;
      if (store) {
        const storeRatings = fallbackData.ratings.filter(r => r.store_id == store.id);
        if (storeRatings.length > 0) {
          storeRating = storeRatings.reduce((sum, r) => sum + r.rating, 0) / storeRatings.length;
        }
      }
      return {
        id: u.id,
        name: u.name,
        email: u.email,
        address: u.address,
        role: u.role,
        store_name: store ? store.name : null,
        store_rating: storeRating
      };
    });
    return [result];
  }

  // 13. GET all stores for Admin
  if (normalizedSql.includes('SELECT s.id, s.name, s.email, s.address, s.owner_id, u.name AS owner_name, AVG(r.rating) AS avg_rating')) {
    const result = fallbackData.stores.map(s => {
      const owner = fallbackData.users.find(u => u.id == s.owner_id);
      const storeRatings = fallbackData.ratings.filter(r => r.store_id == s.id);
      const avgRating = storeRatings.length > 0 
        ? storeRatings.reduce((sum, r) => sum + r.rating, 0) / storeRatings.length 
        : null;
      return {
        id: s.id,
        name: s.name,
        email: s.email,
        address: s.address,
        owner_id: s.owner_id,
        owner_name: owner ? owner.name : null,
        avg_rating: avgRating
      };
    });
    return [result];
  }

  // 14. GET stores for normal user with user's rating
  if (normalizedSql.includes('(SELECT rating FROM ratings WHERE user_id = ? AND store_id = s.id) AS user_rating')) {
    const userId = params[0];
    const result = fallbackData.stores.map(s => {
      const storeRatings = fallbackData.ratings.filter(r => r.store_id == s.id);
      const avgRating = storeRatings.length > 0
        ? storeRatings.reduce((sum, r) => sum + r.rating, 0) / storeRatings.length
        : null;
      const userRatingObj = fallbackData.ratings.find(r => r.store_id == s.id && r.user_id == userId);
      return {
        id: s.id,
        name: s.name,
        address: s.address,
        avg_rating: avgRating,
        user_rating: userRatingObj ? userRatingObj.rating : null
      };
    });
    return [result];
  }

  // 15. Save rating (Insert or update)
  if (normalizedSql.includes('INSERT INTO ratings') && normalizedSql.includes('ON DUPLICATE KEY UPDATE')) {
    const [userId, storeId, ratingVal] = params;
    const existingIndex = fallbackData.ratings.findIndex(r => r.user_id == userId && r.store_id == storeId);
    
    if (existingIndex !== -1) {
      fallbackData.ratings[existingIndex].rating = ratingVal;
      fallbackData.ratings[existingIndex].updated_at = new Date().toISOString();
    } else {
      const newId = fallbackData.ratings.length > 0 ? Math.max(...fallbackData.ratings.map(r => r.id)) + 1 : 1;
      fallbackData.ratings.push({
        id: newId,
        user_id: parseInt(userId),
        store_id: parseInt(storeId),
        rating: parseInt(ratingVal),
        created_at: new Date().toISOString()
      });
    }
    saveFallbackData();
    return [{ affectedRows: 1 }];
  }

  // 16. Get owner store details
  if (normalizedSql.includes('FROM stores s LEFT JOIN ratings r ON s.id = r.store_id WHERE s.owner_id = ?')) {
    const ownerId = params[0];
    const store = fallbackData.stores.find(s => s.owner_id == ownerId);
    if (!store) return [[]];
    
    const storeRatings = fallbackData.ratings.filter(r => r.store_id == store.id);
    const avgRating = storeRatings.length > 0
      ? storeRatings.reduce((sum, r) => sum + r.rating, 0) / storeRatings.length
      : null;

    return [[{
      id: store.id,
      name: store.name,
      email: store.email,
      address: store.address,
      avg_rating: avgRating
    }]];
  }

  // 17. Get ratings submitted for owner store
  if (normalizedSql.includes('WHERE s.owner_id = ?') && normalizedSql.includes('JOIN users u ON r.user_id = u.id')) {
    const ownerId = params[0];
    const store = fallbackData.stores.find(s => s.owner_id == ownerId);
    if (!store) return [[]];

    const storeRatings = fallbackData.ratings.filter(r => r.store_id == store.id);
    const result = storeRatings.map(r => {
      const user = fallbackData.users.find(u => u.id == r.user_id);
      return {
        user_name: user ? user.name : 'Unknown User',
        user_email: user ? user.email : '',
        user_address: user ? user.address : '',
        rating: r.rating,
        created_at: r.created_at
      };
    });
    return [result];
  }

  console.warn('[FALLBACK] SQL query not specifically matched, executing raw fallback mock: ', sql);
  return [[]];
}

module.exports = {
  initializeDatabase,
  query: (sql, params) => {
    if (isFallbackMode) {
      return handleFallbackQuery(sql, params);
    }
    return pool.query(sql, params);
  },
  getPool: () => pool,
  get isFallbackMode() { return isFallbackMode; }
};
