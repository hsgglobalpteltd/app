import React, { createContext, useContext, useState, useEffect } from 'react';
import type { Employee } from '../types/auth';
import { fetchEmployees } from '../api/client';

const SESSION_DURATION_MS = 30 * 24 * 60 * 60 * 1000; // 30 Days

interface AuthContextType {
  currentUser: Employee | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  loginWithPin: (pin: string) => Promise<{ success: boolean; error?: string }>;
  logout: () => void;
  refreshAuth: () => Promise<void>;
  employees: Employee[];
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [currentUser, setCurrentUser] = useState<Employee | null>(null);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  // Load cached session & cached employees on mount
  useEffect(() => {
    try {
      const cachedEmployees = localStorage.getItem('ib_employees');
      if (cachedEmployees) {
        setEmployees(JSON.parse(cachedEmployees));
      }

      const sessionStr = localStorage.getItem('ib_auth_user');
      const expiryStr = localStorage.getItem('ib_session_expiry');

      if (sessionStr && expiryStr) {
        const expiry = Number(expiryStr);
        if (Date.now() < expiry) {
          const user = JSON.parse(sessionStr) as Employee;
          setCurrentUser(user);
        } else {
          // Expired
          localStorage.removeItem('ib_auth_user');
          localStorage.removeItem('ib_session_expiry');
        }
      }
    } catch (e) {
      console.warn("Failed to read auth from localStorage:", e);
    } finally {
      setIsLoading(false);
    }

    // Background fetch fresh employees list
    fetchEmployees().then(data => {
      if (data.length > 0) {
        setEmployees(data);
        localStorage.setItem('ib_employees', JSON.stringify(data));

        // Sync live role changes if logged in
        setCurrentUser(prevUser => {
          if (!prevUser) return null;
          const fresh = data.find(e => e.id === prevUser.id || String(e.pin) === String(prevUser.pin));
          if (fresh) {
            localStorage.setItem('ib_auth_user', JSON.stringify(fresh));
            return fresh;
          }
          return prevUser;
        });
      }
    });
  }, []);

  const loginWithPin = async (pin: string): Promise<{ success: boolean; error?: string }> => {
    // If employees cache is empty, fetch fresh
    let empList = employees;
    if (empList.length === 0) {
      empList = await fetchEmployees();
      if (empList.length > 0) {
        setEmployees(empList);
        localStorage.setItem('ib_employees', JSON.stringify(empList));
      }
    }

    const matched = empList.find(e => String(e.pin).trim() === pin.trim());

    if (!matched) {
      return { success: false, error: "Invalid PIN. Please try again." };
    }

    // Set 30-day session
    const expiry = Date.now() + SESSION_DURATION_MS;
    localStorage.setItem('ib_auth_user', JSON.stringify(matched));
    localStorage.setItem('ib_session_expiry', String(expiry));
    
    // Sub-apps driver/picker name cache compatibility
    localStorage.setItem('auth_picker_name', matched.name || 'picker');
    localStorage.setItem('auth_driver_name', matched.name || 'driver');
    localStorage.setItem('auth_timestamp', String(Date.now()));

    setCurrentUser(matched);
    return { success: true };
  };

  const logout = () => {
    localStorage.removeItem('ib_auth_user');
    localStorage.removeItem('ib_session_expiry');
    localStorage.removeItem('auth_picker_name');
    localStorage.removeItem('auth_driver_name');
    localStorage.removeItem('auth_timestamp');
    localStorage.removeItem('active_job_id');
    localStorage.removeItem('active_job_driver_logs');
    setCurrentUser(null);
  };

  const refreshAuth = async () => {
    try {
      const data = await fetchEmployees();
      if (data.length > 0) {
        setEmployees(data);
        localStorage.setItem('ib_employees', JSON.stringify(data));

        setCurrentUser((prevUser) => {
          if (!prevUser) return null;
          const fresh = data.find(
            (e) => e.id === prevUser.id || String(e.pin) === String(prevUser.pin)
          );
          if (fresh) {
            localStorage.setItem('ib_auth_user', JSON.stringify(fresh));
            return fresh;
          }
          return prevUser;
        });
      }
    } catch (err) {
      console.error('Failed to refresh auth / employees:', err);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        currentUser,
        isAuthenticated: !!currentUser,
        isLoading,
        loginWithPin,
        logout,
        refreshAuth,
        employees,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
};
