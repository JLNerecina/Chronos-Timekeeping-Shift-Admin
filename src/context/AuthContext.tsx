import React, { createContext, useContext, useEffect, useState } from 'react';
import { User, onAuthStateChanged } from 'firebase/auth';
import { auth, signInWithGoogle, logOut } from '../firebase';

interface AuthContextType {
  currentUser: User | null;
  loading: boolean;
  isAdmin: boolean;
  login: () => Promise<void>;
  logout: () => Promise<void>;
  userRole: 'admin' | 'scheduler' | 'payroll_auditor' | 'employee';
  setUserRole: (role: 'admin' | 'scheduler' | 'payroll_auditor' | 'employee') => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const ADMIN_EMAILS = [
  'johnlian.nerecina@neu.edu.ph',
];

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [userRole, setUserRole] = useState<'admin' | 'scheduler' | 'payroll_auditor' | 'employee'>('admin');

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setCurrentUser(user);
      setLoading(false);
      if (user && user.email) {
        if (ADMIN_EMAILS.includes(user.email.toLowerCase())) {
          setUserRole('admin');
        }
      }
    });

    return () => unsubscribe();
  }, []);

  const login = async () => {
    try {
      await signInWithGoogle();
    } catch (err) {
      console.error('Failed to log in:', err);
    }
  };

  const logout = async () => {
    try {
      await logOut();
    } catch (err) {
      console.error('Failed to log out:', err);
    }
  };

  const isAdmin = userRole === 'admin' || (currentUser?.email ? ADMIN_EMAILS.includes(currentUser.email.toLowerCase()) : true);

  return (
    <AuthContext.Provider
      value={{
        currentUser,
        loading,
        isAdmin,
        login,
        logout,
        userRole,
        setUserRole,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
