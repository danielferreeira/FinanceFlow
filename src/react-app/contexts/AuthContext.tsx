import { createContext, useContext, useState, useEffect, ReactNode } from 'react';

interface User {
  id: string;
  email: string;
  name: string;
  created_at?: string;
}

interface AuthContextValue {
  user: User | null;
  isPending: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (email: string, password: string, name: string) => Promise<void>;
  loginWithGoogle: () => Promise<void>;
  logout: () => Promise<void>;
  redirectToLogin: () => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isPending, setIsPending] = useState(true);

  useEffect(() => {
    checkAuth();
    
    // Check auth again when window gains focus (e.g., after OAuth redirect)
    const handleFocus = () => {
      // Small delay to ensure cookies are set after redirect
      setTimeout(() => {
        checkAuth();
      }, 200);
    };
    
    window.addEventListener('focus', handleFocus);
    
    // Also check when page becomes visible (handles tab switching)
    const handleVisibilityChange = () => {
      if (!document.hidden) {
        setTimeout(() => {
          checkAuth();
        }, 200);
      }
    };
    
    document.addEventListener('visibilitychange', handleVisibilityChange);
    
    return () => {
      window.removeEventListener('focus', handleFocus);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, []);
  
  // Re-check auth when on dashboard page (especially after OAuth callback)
  useEffect(() => {
    const currentPath = window.location.pathname;
    if (currentPath === '/dashboard' && !user && !isPending) {
      // Multiple checks with increasing delays to handle OAuth callback
      const timers = [
        setTimeout(() => checkAuth(), 300),
        setTimeout(() => checkAuth(), 800),
        setTimeout(() => checkAuth(), 1500),
      ];
      return () => timers.forEach(timer => clearTimeout(timer));
    }
  }, []);
  
  // Also check when user state changes while on dashboard
  useEffect(() => {
    if (window.location.pathname === '/dashboard' && !user && !isPending) {
      const timer = setTimeout(() => checkAuth(), 500);
      return () => clearTimeout(timer);
    }
  }, [user, isPending]);

  const checkAuth = async () => {
    console.log('=== CHECK AUTH INICIADO ===');
    try {
      const response = await fetch('/api/users/me', {
        credentials: 'include', // Important: include cookies for session
      });
      console.log('Response status:', response.status);
      console.log('Response ok:', response.ok);
      
      if (response.ok) {
        const userData = await response.json();
        console.log('Usuário encontrado:', userData);
        setUser(userData);
      } else {
        const errorText = await response.text();
        console.log('Usuário não autenticado. Erro:', errorText);
        setUser(null);
      }
    } catch (error) {
      console.error('ERRO no checkAuth:', error);
      setUser(null);
    } finally {
      setIsPending(false);
      console.log('=== CHECK AUTH FINALIZADO ===');
    }
  };

  const login = async (email: string, password: string) => {
    const response = await fetch('/api/auth/login', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ email, password }),
      credentials: 'include',
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Erro ao fazer login');
    }

    const data = await response.json();
    setUser(data.user);
  };

  const register = async (email: string, password: string, name: string) => {
    const response = await fetch('/api/auth/register', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ email, password, name }),
      credentials: 'include',
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Erro ao registrar');
    }

    const data = await response.json();
    setUser(data.user);
  };

  const logout = async () => {
    try {
      await fetch('/api/auth/logout', {
        method: 'GET',
        credentials: 'include',
      });
    } catch (error) {
      console.error('Logout error:', error);
    } finally {
      setUser(null);
    }
  };

  const loginWithGoogle = async () => {
    try {
      const response = await fetch('/api/auth/google/redirect');
      if (!response.ok) {
        throw new Error('Erro ao obter URL de redirecionamento');
      }
      const data = await response.json();
      window.location.href = data.redirectUrl;
    } catch (error) {
      console.error('Google login error:', error);
      throw error;
    }
  };

  const redirectToLogin = () => {
    // This will be handled by the Home component
    window.location.href = '/';
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isPending,
        login,
        register,
        loginWithGoogle,
        logout,
        redirectToLogin,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}

