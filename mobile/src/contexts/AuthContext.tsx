import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { useHistory } from 'react-router-dom';
import { getApiUrl } from '../servicesAPI';

interface User {
  id: string;
  email: string;
}

interface AuthContextType {
  user: User | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  login: (userData: User) => void;
  logout: () => void;
  checkAuth: (skipLocalStorage?: boolean) => Promise<boolean>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

interface AuthProviderProps {
  children: ReactNode;
}

export const AuthProvider: React.FC<AuthProviderProps> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const history = useHistory();

  const login = (userData: User) => {
    setUser(userData);
    localStorage.setItem('isAuthenticated', 'true');
    localStorage.setItem('user', JSON.stringify(userData));
  };

  const logout = () => {
    setUser(null);
    localStorage.removeItem('isAuthenticated');
    localStorage.removeItem('user');
  };

  const checkAuth = async (skipLocalStorage = false): Promise<boolean> => {
    setIsLoading(true);
    try {
      if (!skipLocalStorage) {
        const isAuth = localStorage.getItem('isAuthenticated');
        const savedUser = localStorage.getItem('user');
        if (!isAuth || !savedUser) {
          setIsLoading(false);
          return false;
        }
      }

      const apiUrl = getApiUrl();
      const response = await fetch(`${apiUrl}/auth/me`, {
        credentials: 'include',
      });
      if (response.ok) {
        const userData = await response.json();
        login(userData);
        setIsLoading(false);
        return true;
      } else {
        logout();
        setIsLoading(false);
        return false;
      }
    } catch (error) {
      logout();
      setIsLoading(false);
      return false;
    }
  };

  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const githubSuccess = urlParams.get('github_success');
    if (githubSuccess === '1') {
      window.history.replaceState({}, document.title, window.location.pathname);
      const handleGitHubAuth = async () => {
        try {
          const isAuth = await checkAuth(true);
          if (isAuth) {
            history.push('/home');
          } else {
            history.push('/login?error=github_auth_failed');
          }
        } catch (error) {
          history.push('/login?error=github_auth_failed');
        }
      };
      handleGitHubAuth();
    } else {
      checkAuth(false);
    }
  }, []);
  const value: AuthContextType = {
    user,
    isLoading,
    isAuthenticated: !!user,
    login,
    logout,
    checkAuth
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};