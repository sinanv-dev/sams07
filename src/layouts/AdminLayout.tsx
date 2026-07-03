import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { 
  LayoutDashboard, Building, Users, CreditCard, 
  AlertCircle, Settings, LogOut, Bell, Menu, X, CheckSquare, Shield,
  DoorOpen, BarChart2, ScrollText, Send, FileText, Zap
} from 'lucide-react';
import { getNotifications, markNotificationRead } from '../firebase/db';
import { Notification } from '../types';
import { ThemeToggle } from '../components/common/ThemeToggle';
import { ThemeSettingsModal } from '../components/common/ThemeSettingsModal';

interface SidebarLinkProps {
  to: string;
  icon: React.ReactNode;
  label: string;
  active: boolean;
  onClick?: () => void;
}

const SidebarLink: React.FC<SidebarLinkProps> = ({ to, icon, label, active, onClick }) => (
  <Link
    to={to}
    onClick={onClick}
    className={`flex items-center space-x-3 px-4 py-3 rounded-xl transition-all duration-200 group ${
      active 
        ? 'bg-brand-600 text-white shadow-md shadow-brand-500/10' 
        : 'text-muted-foreground hover:bg-muted hover:text-foreground'
    }`}
  >
    <div className={`transition-transform duration-200 group-hover:scale-110 ${active ? 'text-white' : 'text-muted-foreground group-hover:text-foreground'}`}>
      {icon}
    </div>
    <span className="font-medium text-sm">{label}</span>
  </Link>
);

export const AdminLayout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [showNotifications, setShowNotifications] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);

  useEffect(() => {
    if (user) {
      loadNotifications();
    }
  }, [user]);

  const loadNotifications = async () => {
    if (!user) return;
    try {
      const data = await getNotifications(user.uid);
      setNotifications(data.filter(n => !n.read));
    } catch (err) {
      console.error("Error loading notifications:", err);
    }
  };

  const handleNotificationClick = async (notifId: string) => {
    try {
      await markNotificationRead(notifId);
      setNotifications(prev => prev.filter(n => n.id !== notifId));
    } catch (err) {
      console.error(err);
    }
  };

  const handleLogout = async () => {
    try {
      await logout();
      navigate('/login');
    } catch (err) {
      console.error("Logout failed:", err);
    }
  };

  const navItems = [
    { to: '/admin/dashboard', icon: <LayoutDashboard size={20} />, label: 'Dashboard' },
    { to: '/admin/owners', icon: <Users size={20} />, label: 'Owner Management' },
    { to: '/admin/customers', icon: <Users size={20} />, label: 'Customer Management' },
    { to: '/admin/apartments', icon: <Building size={20} />, label: 'Apartment Management' },
    { to: '/admin/rooms', icon: <DoorOpen size={20} />, label: 'Room Management' },
    { to: '/admin/requests', icon: <CheckSquare size={20} />, label: 'Visit Requests' },
    { to: '/admin/rent', icon: <CreditCard size={20} />, label: 'Rent Management' },
    { to: '/admin/electricity', icon: <Zap size={20} />, label: 'Electricity Management' },
    { to: '/admin/complaints', icon: <AlertCircle size={20} />, label: 'Complaint Management' },
    { to: '/admin/documents', icon: <FileText size={20} />, label: 'Document Center' },
    { to: '/admin/notifications', icon: <Send size={20} />, label: 'Notification Center' },
    { to: '/admin/reports', icon: <BarChart2 size={20} />, label: 'Reports & Analytics' },
    { to: '/admin/audit', icon: <ScrollText size={20} />, label: 'Audit Logs' },
    { to: '/admin/settings', icon: <Settings size={20} />, label: 'System Settings' },
  ];

  return (
    <div className="min-h-screen bg-background text-foreground flex transition-colors duration-300">
      {/* SIDEBAR FOR DESKTOP */}
      <aside className="w-64 bg-sidebar text-foreground flex-col hidden lg:flex border-r border-border shadow-xl">
        {/* Brand Logo */}
        <div className="p-6 border-b border-border flex items-center space-x-3">
          <div className="w-9 h-9 rounded-xl bg-brand-600 flex items-center justify-center shadow-lg shadow-brand-500/30">
            <Building size={18} className="text-white" />
          </div>
          <div>
            <h1 className="font-bold text-lg leading-tight tracking-tight">SAMS</h1>
            <p className="text-[10px] text-muted-foreground uppercase tracking-widest font-semibold flex items-center">
              <Shield size={10} className="mr-1 text-emerald-500" /> Admin Portal
            </p>
          </div>
        </div>

        {/* Navigation Items */}
        <nav className="flex-1 px-4 py-6 space-y-1.5 overflow-y-auto">
          {navItems.map((item) => (
            <SidebarLink
              key={item.to}
              to={item.to}
              icon={item.icon}
              label={item.label}
              active={location.pathname === item.to || location.pathname.startsWith(item.to + '/')}
            />
          ))}
        </nav>

        {/* User Info / Logout */}
        <div className="p-4 border-t border-border bg-sidebar flex flex-col space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3 min-w-0 flex-1">
              <div className="w-10 h-10 rounded-full bg-brand-500/20 text-brand-400 flex items-center justify-center font-bold text-base border border-brand-500/30 flex-shrink-0">
                {user?.displayName ? user.displayName.charAt(0).toUpperCase() : 'A'}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold truncate">{user?.displayName}</p>
                <p className="text-xs text-muted-foreground truncate">{user?.email}</p>
              </div>
            </div>
            <button
              onClick={() => setSettingsOpen(true)}
              className="p-1.5 text-muted-foreground hover:text-foreground rounded-lg hover:bg-muted transition-colors"
              title="User Settings"
              type="button"
            >
              <Settings size={16} />
            </button>
          </div>
          <button
            onClick={handleLogout}
            className="flex items-center justify-center space-x-2 w-full py-2.5 px-4 rounded-xl text-sm font-semibold bg-red-600/10 hover:bg-red-600 text-red-400 hover:text-white transition-all duration-200"
          >
            <LogOut size={16} />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* MOBILE HEADER & DRAWER */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <header className="bg-navbar border-b border-border h-16 flex items-center justify-between px-6 z-20 flex-shrink-0">
          <div className="flex items-center space-x-4">
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="lg:hidden text-muted-foreground hover:text-foreground p-1.5 rounded-lg hover:bg-muted transition-colors"
            >
              {mobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
            </button>
            <div className="hidden sm:block">
              <span className="text-xs text-muted-foreground font-semibold uppercase tracking-wider transition-colors duration-300">Enterprise Operations</span>
              <h2 className="text-lg font-bold text-foreground leading-tight transition-colors duration-300">Smart Apartment Management</h2>
            </div>
          </div>

          <div className="flex items-center space-x-4 relative">
            <span className="hidden md:inline-flex items-center px-2.5 py-1 rounded-lg text-[10px] font-black uppercase tracking-widest bg-card text-muted-foreground border border-border">
              Admin Portal
            </span>

            {/* Theme Toggle */}
            <ThemeToggle />

            {/* Notification Bell */}
            <button
              onClick={() => setShowNotifications(!showNotifications)}
              className="relative p-2 text-muted-foreground hover:text-foreground rounded-xl hover:bg-muted transition-colors"
            >
              <Bell size={20} />
              {notifications.length > 0 && (
                <span className="absolute top-1.5 right-1.5 w-4 h-4 bg-brand-600 text-white rounded-full text-[9px] font-bold flex items-center justify-center">
                  {notifications.length}
                </span>
              )}
            </button>

            {/* Notifications Dropdown */}
            {showNotifications && (
              <div className="absolute right-0 top-12 w-80 bg-card border border-border rounded-2xl shadow-xl py-3 z-50 animate-in fade-in slide-in-from-top-2 duration-200">
                <div className="px-4 pb-2 border-b border-border/50 flex items-center justify-between">
                  <h3 className="font-bold text-sm text-foreground">Notifications</h3>
                  <button 
                    onClick={loadNotifications}
                    className="text-xs text-brand-600 hover:text-brand-800 dark:text-brand-400 dark:hover:text-brand-300 font-semibold"
                  >
                    Refresh
                  </button>
                </div>
                <div className="max-h-60 overflow-y-auto mt-2">
                  {notifications.length === 0 ? (
                    <div className="px-4 py-6 text-center text-xs text-muted-foreground">
                      No unread alerts
                    </div>
                  ) : (
                    notifications.map((n) => (
                      <div 
                        key={n.id} 
                        onClick={() => handleNotificationClick(n.id)}
                        className="px-4 py-3 hover:bg-muted/50 cursor-pointer flex flex-col space-y-1 transition-colors border-b border-border/50 last:border-b-0"
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold text-foreground">{n.title}</span>
                          <span className="text-[10px] text-muted-foreground">
                            {new Date(n.createdAt).toLocaleDateString()}
                          </span>
                        </div>
                        <p className="text-xs text-muted-foreground">{n.message}</p>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}

            {/* Avatar */}
            <div className="w-9 h-9 rounded-full bg-brand-500/10 text-brand-700 flex items-center justify-center font-bold text-sm border border-brand-500/20">
              {user?.displayName ? user.displayName.charAt(0).toUpperCase() : 'A'}
            </div>
          </div>
        </header>

        {/* MOBILE DRAWER */}
        {mobileMenuOpen && (
          <div className="fixed inset-0 z-40 lg:hidden">
            {/* Backdrop */}
            <div 
              className="fixed inset-0 bg-background/60 backdrop-blur-sm"
              onClick={() => setMobileMenuOpen(false)}
            ></div>
            {/* Sidebar drawer content */}
            <aside className="fixed top-0 left-0 bottom-0 w-64 bg-sidebar text-foreground flex flex-col z-50 animate-in slide-in-from-left duration-250">
              <div className="p-6 border-b border-border flex items-center justify-between">
                <div className="flex items-center space-x-3">
                  <div className="w-9 h-9 rounded-xl bg-brand-600 flex items-center justify-center">
                    <Building size={18} />
                  </div>
                  <div>
                    <h1 className="font-bold text-lg">SAMS</h1>
                    <p className="text-[10px] text-muted-foreground uppercase tracking-widest font-semibold">Admin Portal</p>
                  </div>
                </div>
                <button
                  onClick={() => setMobileMenuOpen(false)}
                  className="text-muted-foreground hover:text-foreground p-1 rounded"
                >
                  <X size={20} />
                </button>
              </div>

              <nav className="flex-1 px-4 py-6 space-y-1.5 overflow-y-auto">
                {navItems.map((item) => (
                  <SidebarLink
                    key={item.to}
                    to={item.to}
                    icon={item.icon}
                    label={item.label}
                    active={location.pathname === item.to}
                    onClick={() => setMobileMenuOpen(false)}
                  />
                ))}
              </nav>

              <div className="p-4 border-t border-border bg-sidebar flex flex-col space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-3 min-w-0 flex-1">
                    <div className="w-10 h-10 rounded-full bg-brand-500/20 text-brand-400 flex items-center justify-center font-bold border border-brand-500/30 flex-shrink-0">
                      {user?.displayName ? user.displayName.charAt(0).toUpperCase() : 'A'}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold truncate">{user?.displayName}</p>
                      <p className="text-xs text-muted-foreground truncate">{user?.email}</p>
                    </div>
                  </div>
                  <button
                    onClick={() => {
                      setMobileMenuOpen(false);
                      setSettingsOpen(true);
                    }}
                    className="p-1.5 text-muted-foreground hover:text-foreground rounded-lg hover:bg-muted transition-colors"
                    title="User Settings"
                    type="button"
                  >
                    <Settings size={16} />
                  </button>
                </div>
                <button
                  onClick={handleLogout}
                  className="flex items-center justify-center space-x-2 w-full py-2 px-4 rounded-xl text-sm font-semibold bg-red-600/10 hover:bg-red-600 text-red-400 hover:text-white transition-all duration-200"
                >
                  <LogOut size={16} />
                  <span>Sign Out</span>
                </button>
              </div>
            </aside>
          </div>
        )}

        {/* MAIN SCROLLABLE CONTENT */}
        <main className="flex-1 overflow-y-auto bg-background p-6 md:p-8">
          {children}
        </main>
      </div>

      {/* User settings and theme modal */}
      <ThemeSettingsModal isOpen={settingsOpen} onClose={() => setSettingsOpen(false)} />
    </div>
  );
};
