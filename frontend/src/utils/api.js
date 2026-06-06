const BASE_URL = 'http://localhost:5000/api';

const api = {
  getToken: () => localStorage.getItem('token'),
  setToken: (token) => localStorage.setItem('token', token),
  clearToken: () => localStorage.removeItem('token'),

  request: async (endpoint, options = {}) => {
    const token = api.getToken();
    
    const headers = {
      'Content-Type': 'application/json',
      ...(token && { Authorization: `Bearer ${token}` }),
      ...options.headers
    };

    const config = {
      ...options,
      headers
    };

    try {
      const response = await fetch(`${BASE_URL}${endpoint}`, config);
      const data = await response.json();

      if (!response.ok) {
        // Handle validation errors or normal error message
        const errorMessage = data.errors 
          ? data.errors.join(' | ') 
          : (data.message || 'Something went wrong');
        throw new Error(errorMessage);
      }

      return data;
    } catch (error) {
      console.error(`API Error on ${endpoint}:`, error);
      throw error;
    }
  },

  // Auth Operations
  login: (email, password) => 
    api.request('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password })
    }),

  register: (name, email, password, address) =>
    api.request('/auth/register', {
      method: 'POST',
      body: JSON.stringify({ name, email, password, address })
    }),

  updatePassword: (currentPassword, newPassword) =>
    api.request('/auth/update-password', {
      method: 'POST',
      body: JSON.stringify({ currentPassword, newPassword })
    }),

  me: () => api.request('/auth/me'),

  // Admin Operations
  admin: {
    getStats: () => api.request('/admin/stats'),
    getStoreOwners: () => api.request('/admin/store-owners'),
    getUsers: () => api.request('/admin/users'),
    getStores: () => api.request('/admin/stores'),
    createUser: (userData) => 
      api.request('/admin/users', {
        method: 'POST',
        body: JSON.stringify(userData)
      }),
    createStore: (storeData) =>
      api.request('/admin/stores', {
        method: 'POST',
        body: JSON.stringify(storeData)
      })
  },

  // User Operations
  user: {
    getStores: () => api.request('/user/stores'),
    submitRating: (storeId, rating) =>
      api.request('/user/ratings', {
        method: 'POST',
        body: JSON.stringify({ storeId, rating })
      })
  },

  // Store Owner Operations
  owner: {
    getStoreDetails: () => api.request('/owner/store'),
    getRatings: () => api.request('/owner/ratings')
  }
};

export default api;
