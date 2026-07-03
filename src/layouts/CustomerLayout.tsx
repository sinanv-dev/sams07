import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { getRooms } from '../firebase/db';
import { 
  LayoutDashboard, Search, FileText, CreditCard, Zap, 
  AlertCircle, LogOut, Bell, Menu, X, User, ShieldCheck, Building, Settings
} from 'lucide-react';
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

export const CustomerLayout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [hasRoom, setHasRoom] = useState(false);

  useEffect(() => {
    checkCustomerStatus();
  }, [user]);

  const checkCustomerStatus = async () => {
    if (!user) return;
    try {
      const rooms = await getRooms();
      const userRoom = rooms.find(r => r.currentCustomerId === user.uid);
      setHasRoom(!!userRoom);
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

  return (
    <div className="min-h-screen bg-background text-foreground flex transition-colors duration-300">
      {/* DESKTOP SIDEBAR */}
      <aside className="w-64 bg-sidebar text-foreground flex flex-col hidden lg:flex border-r border-border shadow-xl">
        <div className="p-6 border-b border-border flex items-center space-x-3">
          <div className="w-9 h-9 rounded-xl bg-brand-600 flex items-center justify-center shadow-lg shadow-brand-500/30">
            <Building size={18} className="text-white" />
          </div>
          <div>
            <h1 className="font-bold text-lg leading-tight tracking-tight">SAMS</h1>
            <p className="text-[10px] text-muted-foreground uppercase tracking-widest font-semibold flex items-center">
              <ShieldCheck size={10} className="mr-1 text-emerald-500" /> Customer Portal
            </p>
          </div>
        </div>

        <nav className="flex-1 px-4 py-6 space-y-1.5 overflow-y-auto">
          <SidebarLink 
            to="/customer/dashboard" 
            icon={<LayoutDashboard size={20} />} 
            label="Dashboard" 
            active={location.pathname === '/customer/dashboard'} 
          />
          <SidebarLink 
            to="/customer/browse" 
            icon={<Search size={20} />} 
            label="Browse Complexes" 
            active={location.pathname === '/customer/browse'} 
          />
          <SidebarLink 
            to="/customer/requests" 
            icon={<FileText size={20} />} 
            label="Visit Requests" 
            active={location.pathname === '/customer/requests'} 
          />
          <SidebarLink 
            to="/customer/settings" 
            icon={<Settings size={20} />} 
            label="Settings" 
            active={location.pathname === '/customer/settings'} 
          />
          
          {hasRoom && (
            <>
              <div className="px-4 pt-4 pb-2 text-[10px] font-bold text-muted-foreground uppercase tracking-wider">
                Room Services
              </div>
              <SidebarLink 
                to="/customer/rent" 
                icon={<CreditCard size={20} />} 
                label="Rent Payments" 
                active={location.pathname === '/customer/rent'} 
              />
              <SidebarLink 
                to="/customer/electricity" 
                icon={<Zap size={20} />} 
                label="Electricity Bills" 
                active={location.pathname === '/customer/electricity'} 
              />
              <SidebarLink 
                to="/customer/complaints" 
                icon={<AlertCircle size={20} />} 
                label="File Complaint" 
                active={location.pathname === '/customer/complaints'} 
              />
            </>
          )}
        </nav>

        <div className="p-4 border-t border-border bg-sidebar flex flex-col space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3 min-w-0 flex-1">
              <div className="w-10 h-10 rounded-full bg-brand-500/20 text-brand-400 flex items-center justify-center font-bold border border-brand-500/30 flex-shrink-0">
                {user?.displayName ? user.displayName.charAt(0).toUpperCase() : 'C'}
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
            className="flex items-center justify-center space-x-2 w-full py-2 px-4 rounded-xl text-sm font-semibold bg-red-600/10 hover:bg-red-600 text-red-400 hover:text-white transition-all duration-200"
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
              <span className="text-xs text-muted-foreground font-semibold uppercase tracking-wider transition-colors duration-300">Customer Space</span>
              <h2 className="text-lg font-bold text-foreground leading-tight transition-colors duration-300">SAMS Customer Hub</h2>
            </div>
          </div>

          <div className="flex items-center space-x-4 relative">
            <span className="hidden md:inline-flex items-center px-2.5 py-1 rounded-lg text-[10px] font-black uppercase tracking-widest bg-card text-muted-foreground border border-border">
              Customer Portal
            </span>
            <ThemeToggle />
            <div className="w-9 h-9 rounded-full bg-brand-500/10 text-brand-700 flex items-center justify-center font-bold text-sm border border-brand-500/20">
              {user?.displayName ? user.displayName.charAt(0).toUpperCase() : 'C'}
            </div>
          </div>
        </header>

        {/* MOBILE DRAWER */}
        {mobileMenuOpen && (
          <div className="fixed inset-0 z-40 lg:hidden">
            <div 
              className="fixed inset-0 bg-background/60 backdrop-blur-sm"
              onClick={() => setMobileMenuOpen(false)}
            ></div>
            <aside className="fixed top-0 left-0 bottom-0 w-64 bg-sidebar text-foreground flex flex-col z-50 animate-in slide-in-from-left duration-250">
              <div className="p-6 border-b border-border flex items-center justify-between">
                <div className="flex items-center space-x-3">
                  <div className="w-9 h-9 rounded-xl bg-brand-600 flex items-center justify-center">
                    <Building size={18} />
                  </div>
                  <div>
                    <h1 className="font-bold text-lg">SAMS</h1>
                    <p className="text-[10px] text-muted-foreground uppercase tracking-widest font-semibold">Customer Portal</p>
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
                <SidebarLink 
                  to="/customer/dashboard" 
                  icon={<LayoutDashboard size={20} />} 
                  label="Dashboard" 
                  active={location.pathname === '/customer/dashboard'} 
                  onClick={() => setMobileMenuOpen(false)}
                />
                <SidebarLink 
                  to="/customer/browse" 
                  icon={<Search size={20} />} 
                  label="Browse Complexes" 
                  active={location.pathname === '/customer/browse'} 
                  onClick={() => setMobileMenuOpen(false)}
                />
                <SidebarLink 
                  to="/customer/requests" 
                  icon={<FileText size={20} />} 
                  label="Visit Requests" 
                  active={location.pathname === '/customer/requests'} 
                  onClick={() => setMobileMenuOpen(false)}
                />
                <SidebarLink 
                  to="/customer/settings" 
                  icon={<Settings size={20} />} 
                  label="Settings" 
                  active={location.pathname === '/customer/settings'} 
                  onClick={() => setMobileMenuOpen(false)}
                />
                
                {hasRoom && (
                  <>
                    <div className="px-4 pt-4 pb-2 text-[10px] font-bold text-muted-foreground uppercase tracking-wider">
                      Room Services
                    </div>
                    <SidebarLink 
                      to="/customer/rent" 
                      icon={<CreditCard size={20} />} 
                      label="Rent Payments" 
                      active={location.pathname === '/customer/rent'} 
                      onClick={() => setMobileMenuOpen(false)}
                    />
                    <SidebarLink 
                      to="/customer/electricity" 
                      icon={<Zap size={20} />} 
                      label="Electricity Bills" 
                      active={location.pathname === '/customer/electricity'} 
                      onClick={() => setMobileMenuOpen(false)}
                    />
                    <SidebarLink 
                      to="/customer/complaints" 
                      icon={<AlertCircle size={20} />} 
                      label="File Complaint" 
                      active={location.pathname === '/customer/complaints'} 
                      onClick={() => setMobileMenuOpen(false)}
                    />
                  </>
                )}
              </nav>

               <div className="p-4 border-t border-border bg-sidebar flex flex-col space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-3 min-w-0 flex-1">
                    <div className="w-10 h-10 rounded-full bg-brand-500/20 text-brand-400 flex items-center justify-center font-bold border border-brand-500/30 flex-shrink-0">
                      {user?.displayName ? user.displayName.charAt(0).toUpperCase() : 'C'}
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

        <main className="flex-1 overflow-y-auto bg-background p-6 md:p-8">
          {children}
        </main>
      </div>

      <ThemeSettingsModal isOpen={settingsOpen} onClose={() => setSettingsOpen(false)} />
    </div>
  );
};
