import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { 
  LayoutDashboard, Building2, Users, AlertCircle, LogOut, Bell,
  Menu, X, ShieldAlert, Settings, CreditCard, Zap, FileText,
  BarChart2, HelpCircle, ChevronDown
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
    className={`flex items-center space-x-3 px-3 py-2.5 rounded-xl transition-all duration-150 group ${
      active 
        ? 'bg-emerald-600 text-white shadow-md shadow-emerald-500/20' 
        : 'text-muted-foreground hover:bg-muted hover:text-foreground'
    }`}
  >
    <div className={`transition-transform duration-150 group-hover:scale-105 flex-shrink-0 ${active ? 'text-white' : 'text-muted-foreground group-hover:text-foreground'}`}>
      {icon}
    </div>
    <span className="font-medium text-sm">{label}</span>
  </Link>
);

const SidebarSection: React.FC<{ label: string }> = ({ label }) => (
  <p className="text-[9px] font-black uppercase tracking-widest text-muted-foreground px-3 pt-4 pb-1">{label}</p>
);

export const OwnerLayout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);

  const handleLogout = async () => {
    try { await logout(); navigate('/login'); } catch (err) { console.error(err); }
  };

  const isActive = (path: string) => location.pathname === path || location.pathname.startsWith(path + '/');

  const navSections = [
    {
      label: 'Main',
      items: [
        { to: '/owner/dashboard', icon: <LayoutDashboard size={18}/>, label: 'Dashboard' },
        { to: '/owner/apartments', icon: <Building2 size={18}/>, label: 'My Apartments' },
        { to: '/owner/customers', icon: <Users size={18}/>, label: 'Customer Records' },
      ]
    },
    {
      label: 'Financials',
      items: [
        { to: '/owner/rent', icon: <CreditCard size={18}/>, label: 'Rent Management' },
        { to: '/owner/electricity', icon: <Zap size={18}/>, label: 'Electricity Bills' },
      ]
    },
    {
      label: 'Operations',
      items: [
        { to: '/owner/complaints', icon: <AlertCircle size={18}/>, label: 'Complaints' },
        { to: '/owner/reports', icon: <BarChart2 size={18}/>, label: 'Reports & Analytics' },
      ]
    },
    {
      label: 'Account',
      items: [
        { to: '/owner/notifications', icon: <Bell size={18}/>, label: 'Notifications' },
        { to: '/owner/settings', icon: <Settings size={18}/>, label: 'Profile & Settings' },
        { to: '/owner/help', icon: <HelpCircle size={18}/>, label: 'Help & Support' },
      ]
    },
  ];

  const pageTitle = (() => {
    const path = location.pathname;
    if (path.includes('dashboard')) return 'Business Overview';
    if (path.includes('apartments')) return 'My Apartments';
    if (path.includes('rooms')) return 'Room Details';
    if (path.includes('customers')) return 'Customer Records';
    if (path.includes('rent')) return 'Rent Management';
    if (path.includes('electricity')) return 'Electricity Bills';
    if (path.includes('complaints')) return 'Complaints';
    if (path.includes('documents')) return 'Customer Records';
    if (path.includes('reports')) return 'Reports & Analytics';
    if (path.includes('notifications')) return 'Notifications';
    if (path.includes('settings')) return 'Profile & Settings';
    if (path.includes('help')) return 'Help & Support';
    return 'Owner Portal';
  })();

  const Sidebar = ({ onLinkClick }: { onLinkClick?: () => void }) => (
    <>
      {navSections.map(section => (
        <div key={section.label}>
          <SidebarSection label={section.label}/>
          <div className="space-y-0.5">
            {section.items.map(item => (
              <SidebarLink
                key={item.to}
                to={item.to}
                icon={item.icon}
                label={item.label}
                active={isActive(item.to)}
                onClick={onLinkClick}
              />
            ))}
          </div>
        </div>
      ))}
    </>
  );

  return (
    <div className="min-h-screen bg-background text-foreground flex transition-colors duration-300">
      {/* DESKTOP SIDEBAR */}
      <aside className="w-60 bg-sidebar text-foreground flex flex-col hidden lg:flex border-r border-border shadow-xl flex-shrink-0">
        <div className="p-5 border-b border-border flex items-center space-x-3">
          <div className="w-9 h-9 rounded-xl bg-emerald-600 flex items-center justify-center shadow-lg shadow-emerald-500/30 flex-shrink-0">
            <Building2 size={18} className="text-white"/>
          </div>
          <div>
            <h1 className="font-bold text-base leading-tight tracking-tight">SAMS</h1>
            <p className="text-[9px] text-muted-foreground uppercase tracking-widest font-semibold flex items-center">
              <ShieldAlert size={9} className="mr-1 text-emerald-500"/> Owner Portal
            </p>
          </div>
        </div>

        <nav className="flex-1 px-3 py-3 overflow-y-auto">
          <Sidebar/>
        </nav>

        <div className="p-4 border-t border-border bg-sidebar flex flex-col space-y-3">
          <div className="flex items-center space-x-3 min-w-0">
            <div className="w-9 h-9 rounded-full bg-emerald-500/20 text-emerald-600 dark:text-emerald-450 flex items-center justify-center font-bold text-sm border border-emerald-500/30 flex-shrink-0">
              {user?.displayName ? user.displayName.charAt(0).toUpperCase() : 'O'}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold truncate">{user?.displayName}</p>
              <p className="text-xs text-muted-foreground truncate">{user?.email}</p>
            </div>
          </div>
          <button
            onClick={handleLogout}
            className="flex items-center justify-center space-x-2 w-full py-2.5 px-4 rounded-xl text-sm font-semibold bg-red-600/10 hover:bg-red-600 text-red-400 hover:text-white transition-all duration-200"
          >
            <LogOut size={15}/><span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* MAIN CONTENT */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* TOP HEADER */}
        <header className="bg-navbar border-b border-border h-14 flex items-center justify-between px-5 z-20 flex-shrink-0">
          <div className="flex items-center space-x-3">
            <button
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden text-muted-foreground hover:text-foreground p-1.5 rounded-lg hover:bg-muted transition-colors"
            >
              <Menu size={22}/>
            </button>
            <div>
              <span className="text-[10px] text-muted-foreground font-bold uppercase tracking-wider hidden sm:block">Property Management</span>
              <h2 className="text-base font-bold text-foreground leading-tight">{pageTitle}</h2>
            </div>
          </div>

          <div className="flex items-center space-x-3">
            <span className="hidden md:inline-flex items-center px-2.5 py-1 rounded-lg text-[10px] font-black uppercase tracking-widest bg-card text-muted-foreground border border-border">
              Owner Portal
            </span>
            <ThemeToggle/>
            <Link to="/owner/notifications">
              <div className="w-8 h-8 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-450 flex items-center justify-center font-bold text-sm border border-emerald-500/20 hover:bg-emerald-500/20 transition-colors">
                {user?.displayName ? user.displayName.charAt(0).toUpperCase() : 'O'}
              </div>
            </Link>
          </div>
        </header>

        {/* MOBILE DRAWER */}
        {mobileMenuOpen && (
          <div className="fixed inset-0 z-40 lg:hidden">
            <div className="fixed inset-0 bg-background/60 backdrop-blur-sm" onClick={() => setMobileMenuOpen(false)}/>
            <aside className="fixed top-0 left-0 bottom-0 w-64 bg-sidebar text-foreground flex flex-col z-50 animate-in slide-in-from-left duration-200">
              <div className="p-5 border-b border-border flex items-center justify-between">
                <div className="flex items-center space-x-3">
                  <div className="w-9 h-9 rounded-xl bg-emerald-600 flex items-center justify-center">
                    <Building2 size={18}/>
                  </div>
                  <div>
                    <h1 className="font-bold text-base">SAMS</h1>
                    <p className="text-[9px] text-muted-foreground uppercase tracking-widest font-semibold">Owner Portal</p>
                  </div>
                </div>
                <button onClick={() => setMobileMenuOpen(false)} className="text-muted-foreground hover:text-foreground">
                  <X size={20}/>
                </button>
              </div>

              <nav className="flex-1 px-3 py-3 overflow-y-auto">
                <Sidebar onLinkClick={() => setMobileMenuOpen(false)}/>
              </nav>

              <div className="p-4 border-t border-border space-y-3">
                <div className="flex items-center space-x-3">
                  <div className="w-9 h-9 rounded-full bg-emerald-500/20 text-emerald-650 flex items-center justify-center font-bold border border-emerald-500/30 flex-shrink-0">
                    {user?.displayName ? user.displayName.charAt(0).toUpperCase() : 'O'}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold truncate">{user?.displayName}</p>
                    <p className="text-xs text-muted-foreground truncate">{user?.email}</p>
                  </div>
                </div>
                <button onClick={handleLogout} className="flex items-center justify-center space-x-2 w-full py-2.5 px-4 rounded-xl text-sm font-semibold bg-red-600/10 hover:bg-red-600 text-red-400 hover:text-white transition-all duration-200">
                  <LogOut size={15}/><span>Sign Out</span>
                </button>
              </div>
            </aside>
          </div>
        )}

        <main className="flex-1 overflow-y-auto bg-background p-5 md:p-7">
          {children}
        </main>
      </div>

      <ThemeSettingsModal isOpen={settingsOpen} onClose={() => setSettingsOpen(false)}/>
    </div>
  );
};
