import React, { useState, useEffect } from 'react';
import Login from './components/Login';
import Register from './components/Register';
import DashboardAdmin from './components/DashboardAdmin';
import DashboardUser from './components/DashboardUser';
import DashboardOwner from './components/DashboardOwner';
import api from './utils/api';

function App() {
  const [user, setUser] = useState(null);
  const [activeView, setActiveView] = useState('login'); // 'login' or 'register'
  const [loading, setLoading] = useState(true);

  // Restore session from localStorage on startup and refresh the latest profile from the backend
  useEffect(() => {
    const restoreSession = async () => {
      const savedUser = localStorage.getItem('user');
      const token = api.getToken();

      if (!savedUser || !token) {
        setLoading(false);
        return;
      }

      try {
        const parsedUser = JSON.parse(savedUser);
        const freshProfile = await api.me();
        const latestUser = freshProfile.user || parsedUser;

        setUser(latestUser);
        localStorage.setItem('user', JSON.stringify(latestUser));
      } catch (e) {
        console.error('Failed to restore session:', e);
        try {
          const parsedUser = JSON.parse(savedUser);
          setUser(parsedUser);
        } catch (parseError) {
          api.clearToken();
          localStorage.removeItem('user');
          setUser(null);
        }
      } finally {
        setLoading(false);
      }
    };

    restoreSession();
  }, []);

  const handleLoginSuccess = (userData) => {
    setUser(userData);
    localStorage.setItem('user', JSON.stringify(userData));
  };

  const handleLogout = () => {
    api.clearToken();
    localStorage.removeItem('user');
    setUser(null);
    setActiveView('login');
  };

  if (loading) {
    return (
      <div style={{ display: 'flex', minHeight: '100vh', alignItems: 'center', justifyContent: 'center' }}>
        <h2>Loading Session...</h2>
      </div>
    );
  }

  // If user is not logged in, show Login or Register view
  if (!user) {
    if (activeView === 'register') {
      return (
        <Register 
          onNavigateToLogin={() => setActiveView('login')} 
        />
      );
    }
    return (
      <Login 
        onLoginSuccess={handleLoginSuccess} 
        onNavigateToRegister={() => setActiveView('register')} 
      />
    );
  }

  // Render Dashboard based on user role
  switch (user.role) {
    case 'Admin':
      return (
        <DashboardAdmin 
          user={user} 
          onLogout={handleLogout} 
        />
      );
    case 'User':
      return (
        <DashboardUser 
          user={user} 
          onLogout={handleLogout} 
        />
      );
    case 'StoreOwner':
      return (
        <DashboardOwner 
          user={user} 
          onLogout={handleLogout} 
        />
      );
    default:
      return (
        <div style={{ display: 'flex', minHeight: '100vh', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '16px' }}>
          <h2>Invalid User Role</h2>
          <button onClick={handleLogout} className="btn btn-primary">Log Out</button>
        </div>
      );
  }
}

export default App;
