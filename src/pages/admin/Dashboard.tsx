import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { 
  Building, Users, CreditCard, AlertCircle, DoorOpen,
  ArrowUpRight, Clock, Plus, Settings as SettingsIcon, CheckSquare,
  TrendingUp, Zap, CheckCircle, XCircle, Wrench, Bell, UserPlus,
  BarChart2, Send, FileText
} from 'lucide-react';
import { 
  getApartments, getRooms, getRequests, getPayments, 
  getComplaints, getUsers, getElectricityBills, getVerificationDocuments
} from '../../firebase/db';
import { Apartment, Room, ApartmentRequest, Payment, Complaint, UserProfile, ElectricityBill, VerificationDocument } from '../../types';

// Simple sparkline/bar chart using SVG
const MiniBarChart: React.FC<{ values: number[]; color: string }> = ({ values, color }) => {
  const max = Math.max(...values, 1);
  return (
    <div className="flex items-end gap-0.5 h-8">
      {values.map((v, i) => (
        <div
          key={i}
          className={`flex-1 rounded-sm ${color} opacity-80`}
          style={{ height: `${Math.max((v / max) * 100, v > 0 ? 10 : 0)}%`, minWidth: '4px' }}
        />
      ))}
    </div>
  );
};

interface StatCard {
  title: string;
  value: string | number;
  sub?: string;
  icon: React.ReactNode;
  color: string;
  bgColor: string;
  link?: string;
  trend?: number;
  sparkline?: number[];
}

export const AdminDashboard: React.FC = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    totalApartments: 0,
    totalOwners: 0,
    totalCustomers: 0,
    totalRooms: 0,
    occupiedRooms: 0,
    vacantRooms: 0,
    maintenanceRooms: 0,
    totalRevenue: 0,
    pendingRent: 0,
    electricityRevenue: 0,
    pendingElecBills: 0,
    openComplaints: 0,
    pendingVisits: 0,
    approvedVisits: 0,
    newRegistrations: 0,
    occupancyRate: 0,
    docsAwaitingReview: 0,
  });
  const [recentRequests, setRecentRequests] = useState<ApartmentRequest[]>([]);
  const [recentComplaints, setRecentComplaints] = useState<Complaint[]>([]);
  const [recentPayments, setRecentPayments] = useState<Payment[]>([]);
  const [allUsers, setAllUsers] = useState<UserProfile[]>([]);

  useEffect(() => { loadDashboardData(); }, []);

  const loadDashboardData = async () => {
    setLoading(true);
    try {
      const [apts, rms, reqs, pyms, comps, usrs, bills, docs] = await Promise.all([
        getApartments(), getRooms(), getRequests(), getPayments(),
        getComplaints(), getUsers(), getElectricityBills(), getVerificationDocuments()
      ]) as [Apartment[], Room[], ApartmentRequest[], Payment[], Complaint[], UserProfile[], ElectricityBill[], VerificationDocument[]];

      const occupiedRooms = rms.filter(r => r.status === 'occupied').length;
      const vacantRooms = rms.filter(r => r.status === 'vacant').length;
      const maintenanceRooms = rms.filter(r => r.status === 'maintenance').length;
      const totalRevenue = pyms.filter(p => p.status === 'paid' && p.type === 'rent').reduce((s, p) => s + p.amount, 0);
      const pendingRent = pyms.filter(p => p.status === 'pending' && p.type === 'rent').reduce((s, p) => s + p.amount, 0);
      const electricityRevenue = bills.filter(b => b.status === 'paid').reduce((s, b) => s + b.totalAmount, 0);
      const pendingElecBills = bills.filter(b => b.status === 'unpaid').length;
      const thirtyDaysAgo = Date.now() - 30 * 24 * 60 * 60 * 1000;
      const newRegistrations = usrs.filter(u => u.createdAt > thirtyDaysAgo && u.role !== 'admin').length;
      const docsAwaitingReview = docs.filter(d => d.status === 'pending').length;

      setStats({
        totalApartments: apts.length,
        totalOwners: usrs.filter(u => u.role === 'owner').length,
        totalCustomers: usrs.filter(u => u.role === 'customer').length,
        totalRooms: rms.length,
        occupiedRooms,
        vacantRooms,
        maintenanceRooms,
        totalRevenue,
        pendingRent,
        electricityRevenue,
        pendingElecBills,
        openComplaints: comps.filter(c => c.status !== 'resolved').length,
        pendingVisits: reqs.filter(r => r.status === 'pending').length,
        approvedVisits: reqs.filter(r => r.status === 'approved').length,
        newRegistrations,
        occupancyRate: rms.length > 0 ? Math.round((occupiedRooms / rms.length) * 100) : 0,
        docsAwaitingReview,
      });

      setAllUsers(usrs);
      setRecentRequests(reqs.sort((a, b) => b.createdAt - a.createdAt).slice(0, 5));
      setRecentComplaints(comps.sort((a, b) => b.createdAt - a.createdAt).slice(0, 5));
      setRecentPayments(pyms.sort((a, b) => (b.paidAt || b.dueDate.localeCompare(a.dueDate)) - (a.paidAt || 0)).slice(0, 5));
    } catch (err) { console.error(err); }
    finally { setLoading(false); }
  };

  if (loading) return (
    <div className="h-96 flex items-center justify-center">
      <div className="w-10 h-10 border-4 border-brand-500 border-t-transparent rounded-full animate-spin" />
    </div>
  );

  const statCards: StatCard[] = [
    { title: 'Apartments', value: stats.totalApartments, icon: <Building size={20}/>, color: 'text-brand-400', bgColor: 'bg-brand-500/10', link: '/admin/apartments', sub: 'Total complexes' },
    { title: 'Owners', value: stats.totalOwners, icon: <Users size={20}/>, color: 'text-blue-400', bgColor: 'bg-blue-500/10', link: '/admin/owners', sub: 'Registered owners' },
    { title: 'Customers', value: stats.totalCustomers, icon: <UserPlus size={20}/>, color: 'text-purple-400', bgColor: 'bg-purple-500/10', link: '/admin/customers', sub: 'Total customers' },
    { title: 'Total Rooms', value: stats.totalRooms, icon: <DoorOpen size={20}/>, color: 'text-emerald-400', bgColor: 'bg-emerald-500/10', link: '/admin/rooms', sub: `${stats.occupancyRate}% occupancy` },
    { title: 'Occupied', value: stats.occupiedRooms, icon: <CheckCircle size={20}/>, color: 'text-emerald-400', bgColor: 'bg-emerald-500/10', link: '/admin/rooms' },
    { title: 'Vacant', value: stats.vacantRooms, icon: <XCircle size={20}/>, color: 'text-blue-400', bgColor: 'bg-blue-500/10', link: '/admin/rooms' },
    { title: 'Maintenance', value: stats.maintenanceRooms, icon: <Wrench size={20}/>, color: 'text-amber-400', bgColor: 'bg-amber-500/10', link: '/admin/rooms' },
    { title: 'Rent Revenue', value: `₹${stats.totalRevenue.toLocaleString()}`, icon: <CreditCard size={20}/>, color: 'text-emerald-400', bgColor: 'bg-emerald-500/10', link: '/admin/rent', sub: 'Total collected' },
    { title: 'Pending Rent', value: `₹${stats.pendingRent.toLocaleString()}`, icon: <Clock size={20}/>, color: 'text-amber-400', bgColor: 'bg-amber-500/10', link: '/admin/rent', sub: 'Outstanding' },
    { title: 'Elec Revenue', value: `₹${stats.electricityRevenue.toLocaleString()}`, icon: <Zap size={20}/>, color: 'text-yellow-400', bgColor: 'bg-yellow-500/10', link: '/admin/electricity', sub: 'Electricity collected' },
    { title: 'Pending Utilities', value: stats.pendingElecBills, icon: <Zap size={20}/>, color: 'text-orange-400', bgColor: 'bg-orange-500/10', link: '/admin/electricity', sub: 'Unpaid bills' },
    { title: 'Active Complaints', value: stats.openComplaints, icon: <AlertCircle size={20}/>, color: 'text-red-400', bgColor: 'bg-red-500/10', link: '/admin/complaints', sub: 'Needs attention' },
    { title: 'Pending Visits', value: stats.pendingVisits, icon: <CheckSquare size={20}/>, color: 'text-orange-400', bgColor: 'bg-orange-500/10', link: '/admin/requests', sub: 'Awaiting response' },
    { title: 'Awaiting Review', value: stats.docsAwaitingReview, icon: <FileText size={20}/>, color: 'text-pink-400', bgColor: 'bg-pink-500/10', link: '/admin/documents', sub: 'Pending documents' },
  ];

  const statusBadge = (s: string) => {
    const map: Record<string, string> = {
      pending: 'bg-amber-500/10 text-amber-400 border border-amber-500/20',
      approved: 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20',
      rejected: 'bg-red-500/10 text-red-400 border border-red-500/20',
      open: 'bg-red-500/10 text-red-400 border border-red-500/20',
      'in-progress': 'bg-amber-500/10 text-amber-400 border border-amber-500/20',
      resolved: 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20',
      paid: 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20',
    };
    return map[s] || 'bg-muted text-muted-foreground';
  };

  const quickActions = [
    { label: 'Register Owner', icon: <Users size={18}/>, to: '/admin/owners/new', color: 'bg-brand-600 hover:bg-brand-700 text-white' },
    { label: 'Add Apartment', icon: <Building size={18}/>, to: '/admin/apartments/new', color: 'bg-blue-600 hover:bg-blue-700 text-white' },
    { label: 'Add Room', icon: <DoorOpen size={18}/>, to: '/admin/rooms/new', color: 'bg-emerald-600 hover:bg-emerald-700 text-white' },
    { label: 'Generate Bill', icon: <CreditCard size={18}/>, to: '/admin/rent', color: 'bg-amber-600 hover:bg-amber-700 text-white' },
    { label: 'Send Notification', icon: <Send size={18}/>, to: '/admin/notifications', color: 'bg-purple-600 hover:bg-purple-700 text-white' },
    { label: 'View Reports', icon: <BarChart2 size={18}/>, to: '/admin/reports', color: 'bg-muted hover:bg-muted/80 text-foreground border border-border' },
  ];

  return (
    <div className="space-y-6 p-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Super Admin Dashboard</h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            Platform Overview · {new Date().toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
          </p>
        </div>
        <button
          onClick={loadDashboardData}
          className="flex items-center gap-2 px-4 py-2 bg-muted hover:bg-muted/80 border border-border rounded-xl text-sm text-foreground transition-colors"
        >
          <TrendingUp size={14} /> Refresh Stats
        </button>
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {quickActions.map(a => (
          <Link
            key={a.label}
            to={a.to}
            className={`flex flex-col items-center gap-2 py-3 px-2 rounded-xl font-medium text-xs text-center transition-colors ${a.color}`}
          >
            {a.icon}
            {a.label}
          </Link>
        ))}
      </div>

      {/* Stat Cards Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-7 gap-3">
        {statCards.map((card, i) => (
          <Link
            key={i}
            to={card.link || '#'}
            className="bg-card hover:bg-card/80 border border-border rounded-2xl p-4 transition-colors group"
          >
            <div className={`w-8 h-8 rounded-lg ${card.bgColor} flex items-center justify-center mb-2 ${card.color} group-hover:scale-110 transition-transform`}>
              {card.icon}
            </div>
            <div className={`text-2xl font-bold ${card.color}`}>{card.value}</div>
            <div className="text-xs font-medium text-foreground mt-0.5">{card.title}</div>
            {card.sub && <div className="text-[10px] text-muted-foreground mt-0.5">{card.sub}</div>}
          </Link>
        ))}
      </div>

      {/* Occupancy Bar */}
      <div className="bg-card border border-border rounded-2xl p-5">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-bold text-foreground">Overall Occupancy</h2>
          <span className="text-brand-400 font-bold text-lg">{stats.occupancyRate}%</span>
        </div>
        <div className="h-3 bg-muted rounded-full overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-brand-600 to-brand-400 rounded-full transition-all duration-1000"
            style={{ width: `${stats.occupancyRate}%` }}
          />
        </div>
        <div className="flex gap-6 mt-3 text-xs text-muted-foreground">
          <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-emerald-500" /> Occupied: {stats.occupiedRooms}</span>
          <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-blue-500" /> Vacant: {stats.vacantRooms}</span>
          <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-amber-500" /> Maintenance: {stats.maintenanceRooms}</span>
        </div>
      </div>

      {/* Recent Activity Section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Recent Requests */}
        <div className="bg-card border border-border rounded-2xl overflow-hidden">
          <div className="px-5 py-4 border-b border-border flex items-center justify-between">
            <h3 className="font-bold text-foreground text-sm flex items-center gap-2">
              <CheckSquare size={14} className="text-brand-400" /> Recent Visit Requests
            </h3>
            <Link to="/admin/requests" className="text-xs text-brand-400 hover:text-brand-300">View All</Link>
          </div>
          <div className="divide-y divide-border">
            {recentRequests.length === 0 ? (
              <div className="p-4 text-center text-muted-foreground text-xs">No requests yet</div>
            ) : recentRequests.map(r => (
              <Link key={r.id} to={`/admin/requests/${r.id}`} className="flex items-center justify-between px-4 py-3 hover:bg-muted/30 transition-colors">
                <div>
                  <div className="text-sm font-medium text-foreground">{r.customerName || 'Customer'}</div>
                  <div className="text-xs text-muted-foreground">{r.apartmentName}</div>
                </div>
                <span className={`px-2 py-0.5 rounded text-[10px] font-semibold capitalize ${statusBadge(r.status)}`}>{r.status}</span>
              </Link>
            ))}
          </div>
        </div>

        {/* Recent Complaints */}
        <div className="bg-card border border-border rounded-2xl overflow-hidden">
          <div className="px-5 py-4 border-b border-border flex items-center justify-between">
            <h3 className="font-bold text-foreground text-sm flex items-center gap-2">
              <AlertCircle size={14} className="text-red-400" /> Recent Complaints
            </h3>
            <Link to="/admin/complaints" className="text-xs text-brand-400 hover:text-brand-300">View All</Link>
          </div>
          <div className="divide-y divide-border">
            {recentComplaints.length === 0 ? (
              <div className="p-4 text-center text-muted-foreground text-xs">No complaints</div>
            ) : recentComplaints.map(c => (
              <Link key={c.id} to="/admin/complaints" className="flex items-center justify-between px-4 py-3 hover:bg-muted/30 transition-colors">
                <div>
                  <div className="text-sm font-medium text-foreground line-clamp-1">{c.title}</div>
                  <div className="text-xs text-muted-foreground">{c.customerName} · {c.apartmentName}</div>
                </div>
                <span className={`px-2 py-0.5 rounded text-[10px] font-semibold capitalize ${statusBadge(c.status)}`}>{c.status}</span>
              </Link>
            ))}
          </div>
        </div>

        {/* Recent Payments */}
        <div className="bg-card border border-border rounded-2xl overflow-hidden">
          <div className="px-5 py-4 border-b border-border flex items-center justify-between">
            <h3 className="font-bold text-foreground text-sm flex items-center gap-2">
              <CreditCard size={14} className="text-emerald-400" /> Recent Payments
            </h3>
            <Link to="/admin/rent" className="text-xs text-brand-400 hover:text-brand-300">View All</Link>
          </div>
          <div className="divide-y divide-border">
            {recentPayments.length === 0 ? (
              <div className="p-4 text-center text-muted-foreground text-xs">No payments</div>
            ) : recentPayments.map(p => (
              <div key={p.id} className="flex items-center justify-between px-4 py-3 hover:bg-muted/30 transition-colors">
                <div>
                  <div className="text-sm font-medium text-foreground">{p.customerName}</div>
                  <div className="text-xs text-muted-foreground capitalize">{p.type} · {p.billingMonth}</div>
                </div>
                <div className="text-right">
                  <div className="font-semibold text-foreground text-sm">₹{p.amount.toLocaleString()}</div>
                  <span className={`px-2 py-0.5 rounded text-[10px] font-semibold capitalize ${statusBadge(p.status)}`}>{p.status}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Recent Users */}
      <div className="bg-card border border-border rounded-2xl overflow-hidden">
        <div className="px-5 py-4 border-b border-border flex items-center justify-between">
          <h3 className="font-bold text-foreground flex items-center gap-2">
            <Users size={16} className="text-brand-400" /> Recent Registrations
          </h3>
          <span className="text-xs text-muted-foreground">{stats.newRegistrations} in last 30 days</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-muted/50 border-b border-border">
                <th className="px-4 py-3 text-left text-xs text-muted-foreground uppercase">Name</th>
                <th className="px-4 py-3 text-left text-xs text-muted-foreground uppercase">Role</th>
                <th className="px-4 py-3 text-left text-xs text-muted-foreground uppercase">Email</th>
                <th className="px-4 py-3 text-left text-xs text-muted-foreground uppercase">Status</th>
                <th className="px-4 py-3 text-left text-xs text-muted-foreground uppercase">Joined</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {allUsers.filter(u => u.role !== 'admin').sort((a, b) => b.createdAt - a.createdAt).slice(0, 6).map(u => (
                <tr key={u.uid} className="hover:bg-muted/30 transition-colors">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <div className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0 ${
                        u.role === 'owner' ? 'bg-blue-500/20 text-blue-400' : 'bg-purple-500/20 text-purple-400'
                      }`}>
                        {u.displayName.charAt(0)}
                      </div>
                      <span className="font-medium text-foreground">{u.displayName}</span>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <span className={`px-2 py-0.5 rounded text-xs font-semibold capitalize ${
                      u.role === 'owner' ? 'bg-blue-500/10 text-blue-400' : 'bg-purple-500/10 text-purple-400'
                    }`}>{u.role}</span>
                  </td>
                  <td className="px-4 py-3 text-muted-foreground text-xs">{u.email}</td>
                  <td className="px-4 py-3">
                    <span className={`px-2 py-0.5 rounded text-xs font-semibold ${
                      u.status === 'active' ? 'bg-emerald-500/10 text-emerald-400' : 'bg-red-500/10 text-red-400'
                    }`}>{u.status}</span>
                  </td>
                  <td className="px-4 py-3 text-xs text-muted-foreground">{new Date(u.createdAt).toLocaleDateString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
