import React, { useEffect, useState } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { checkAdminExists } from '../../firebase/db';

export const SystemInitializerGuard: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [adminExists, setAdminExists] = useState<boolean | null>(null);
  const location = useLocation();

  useEffect(() => {
    const runCheck = async () => {
      // 1. Check if we already cached that an admin exists
      if (localStorage.getItem('sams_system_initialized') === 'true') {
        setAdminExists(true);
        return;
      }

      try {
        const exists = await checkAdminExists();
        if (exists) {
          localStorage.setItem('sams_system_initialized', 'true');
        }
        setAdminExists(exists);
      } catch (err) {
        // If we get an error (like "Missing or insufficient permissions" because we are not authenticated),
        // we log it as a warning rather than an error, and assume the system is initialized.
        console.warn("Verify admin exists check returned permission error or failed, assuming initialized:", err);
        setAdminExists(true); // Default to true on failure so we don't block access
      }
    };
    runCheck();
  }, [location.pathname]);

  if (adminExists === null) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-navy-50 dark:bg-slate-900 transition-colors">
        <div className="flex flex-col items-center space-y-4">
          <div className="w-12 h-12 border-4 border-brand-500 border-t-transparent rounded-full animate-spin"></div>
          <p className="text-muted-foreground font-medium animate-pulse text-xs tracking-wider uppercase">Verifying SAMS Gateway Status...</p>
        </div>
      </div>
    );
  }

  // If no admin exists, force redirect to /initialize-system
  if (!adminExists && location.pathname !== '/initialize-system') {
    return <Navigate to="/initialize-system" replace />;
  }

  // If admin exists and user tries to access /initialize-system, block it and redirect to login
  if (adminExists && location.pathname === '/initialize-system') {
    return <Navigate to="/login" replace />;
  }

  return <>{children}</>;
};
