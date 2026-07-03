import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { getApartments, getRooms, getPayments, getComplaints } from '../../firebase/db';
import { Apartment, Room, Payment, Complaint } from '../../types';
import {
  Building2, Users, DoorOpen, IndianRupee, Clock, AlertCircle,
  ArrowRight, CheckCircle2, XCircle, AlertTriangle, TrendingUp
} from 'lucide-react';

// ─── Types ────────────────────────────────────────────────────────────────────
interface AptStat {
  apt: Apartment;
  totalRooms: number;
  occupiedRooms: number;
  vacantRooms: number;
  monthlyRevenue: number;
}

interface CustomerPaymentRow {
  customerId: string;
  customerName: string;
  roomNumber: string;
  rentStatus: 'paid' | 'pending' | 'overdue';
  amount: number;
  roomId?: string;
}

// ─── Bar chart bar ────────────────────────────────────────────────────────────
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export const OwnerDashboard: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);

  const [stats, setStats] = useState({
    totalApartments: 0,
    occupiedRooms: 0,
    vacantRooms: 0,
    totalRooms: 0,
    monthlyRevenue: 0,
    pendingRent: 0,
    openComplaints: 0,
  });

  const [aptStats, setAptStats] = useState<AptStat[]>([]);
  const [customerRows, setCustomerRows] = useState<CustomerPaymentRow[]>([]);
  const [recentComplaints, setRecentComplaints] = useState<Complaint[]>([]);
  const [monthlyBarData, setMonthlyBarData] = useState<number[]>(Array(6).fill(0));

  useEffect(() => {
    loadData();
  }, [user]);

  const loadData = async () => {
    if (!user) return;
    setLoading(true);
    try {
      const [allApts, allRooms, allPayments, allComplaints] = await Promise.all([
        getApartments(),
        getRooms(),
        getPayments(),
        getComplaints(),
      ]);

      // Determine owner's apartments
      let ownerAptIds: string[] = [];
      if (user.uid === 'owner-john-id') {
        ownerAptIds = ['apt-1', 'apt-2'];
      } else if (user.uid === 'owner-jane-id') {
        ownerAptIds = ['apt-3'];
      } else {
        ownerAptIds = allApts.map(a => a.id);
      }

      const ownerApts = allApts.filter(a => ownerAptIds.includes(a.id));
      const ownerRooms = allRooms.filter(r => ownerAptIds.includes(r.apartmentId));
      const ownerPayments = allPayments.filter(p => ownerAptIds.includes(p.apartmentId));
      const ownerComplaints = allComplaints.filter(c => ownerAptIds.includes(c.apartmentId));

      // Core stats
      const occupiedRooms = ownerRooms.filter(r => r.status === 'occupied').length;
      const vacantRooms = ownerRooms.filter(r => r.status === 'vacant').length;

      // Current month revenue (paid rent this month)
      const now = new Date();
      const currentMonthKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
      const monthlyRevenue = ownerPayments
        .filter(p => p.status === 'paid' && p.billingMonth === currentMonthKey && p.type === 'rent')
        .reduce((sum, p) => sum + p.amount, 0);

      const pendingRent = ownerPayments
        .filter(p => (p.status === 'pending' || p.status === 'overdue') && p.type === 'rent')
        .reduce((sum, p) => sum + p.amount, 0);

      const openComplaints = ownerComplaints.filter(c => c.status !== 'resolved').length;

      // Per-apartment stats
      const computedAptStats: AptStat[] = ownerApts.map(apt => {
        const rooms = ownerRooms.filter(r => r.apartmentId === apt.id);
        const occupied = rooms.filter(r => r.status === 'occupied').length;
        const vacant = rooms.filter(r => r.status === 'vacant').length;
        const rev = ownerPayments
          .filter(p => p.apartmentId === apt.id && p.status === 'paid' && p.type === 'rent' && p.billingMonth === currentMonthKey)
          .reduce((sum, p) => sum + p.amount, 0);
        return { apt, totalRooms: rooms.length, occupiedRooms: occupied, vacantRooms: vacant, monthlyRevenue: rev };
      });

      // Customer payment rows (latest rent per occupied room)
      const paymentMap = new Map<string, Payment>();
      ownerPayments
        .filter(p => p.type === 'rent')
        .sort((a, b) => b.dueDate.localeCompare(a.dueDate))
        .forEach(p => { if (!paymentMap.has(p.customerId)) paymentMap.set(p.customerId, p); });

      const rows: CustomerPaymentRow[] = Array.from(paymentMap.values()).map(p => ({
        customerId: p.customerId,
        customerName: p.customerName || 'Unknown',
        roomNumber: p.roomNumber || '—',
        rentStatus: p.status as 'paid' | 'pending' | 'overdue',
        amount: p.amount,
        roomId: p.roomId
      }));

      // Monthly bar chart — last 6 months of paid rent
      const barData: number[] = [];
      for (let i = 5; i >= 0; i--) {
        const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
        const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
        const total = ownerPayments
          .filter(p => p.status === 'paid' && p.type === 'rent' && p.billingMonth === key)
          .reduce((sum, p) => sum + p.amount, 0);
        barData.push(total);
      }

      setStats({ totalApartments: ownerApts.length, occupiedRooms, vacantRooms, totalRooms: ownerRooms.length, monthlyRevenue, pendingRent, openComplaints });
      setAptStats(computedAptStats);
      setCustomerRows(rows.slice(0, 10));
      setRecentComplaints(ownerComplaints.filter(c => c.status !== 'resolved').sort((a, b) => b.createdAt - a.createdAt).slice(0, 5));
      setMonthlyBarData(barData);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="h-96 flex items-center justify-center">
        <div className="flex flex-col items-center space-y-3">
          <div className="w-10 h-10 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin" />
          <p className="text-sm text-muted-foreground font-medium">Loading your dashboard…</p>
        </div>
      </div>
    );
  }

  const maxBar = Math.max(...monthlyBarData, 1);
  const occupancyPct = stats.totalRooms > 0 ? Math.round((stats.occupiedRooms / stats.totalRooms) * 100) : 0;

  // Last 6 month labels
  const now = new Date();
  const last6Months = Array.from({ length: 6 }, (_, i) => {
    const d = new Date(now.getFullYear(), now.getMonth() - (5 - i), 1);
    return MONTHS[d.getMonth()];
  });

  return (
    <div className="space-y-8">

      {/* ── HEADER ─────────────────────────────────────────────────────────── */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-foreground tracking-tight">
            Business Overview
          </h1>
          <p className="text-muted-foreground text-sm font-medium mt-0.5">
            Everything you need to know about your apartments — at a glance.
          </p>
        </div>
        <span className="inline-flex items-center px-3 py-1.5 rounded-full bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/40 text-emerald-700 dark:text-emerald-400 text-xs font-bold">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 mr-1.5 animate-pulse" />
          Live Data
        </span>
      </div>

      {/* ── TOP SUMMARY CARDS (6) ──────────────────────────────────────────── */}
      <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        {/* Total Apartments */}
        <Link 
          to="/owner/apartments" 
          className="bg-card border border-border rounded-2xl p-5 shadow-sm hover:shadow-md hover:scale-[1.02] hover:border-blue-500/50 transition-all duration-200 col-span-1 cursor-pointer block"
        >
          <div className="w-10 h-10 rounded-xl bg-blue-50 dark:bg-blue-950/30 text-blue-600 dark:text-blue-400 flex items-center justify-center mb-3">
            <Building2 size={20} />
          </div>
          <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">Total Apartments</p>
          <h3 className="text-3xl font-black text-foreground mt-1">{stats.totalApartments}</h3>
          <p className="text-xs text-muted-foreground mt-1">Under management</p>
        </Link>

        {/* Occupied Rooms */}
        <Link 
          to="/owner/apartments/occupancy?filter=occupied" 
          className="bg-card border border-border rounded-2xl p-5 shadow-sm hover:shadow-md hover:scale-[1.02] hover:border-emerald-500/50 transition-all duration-200 cursor-pointer block"
        >
          <div className="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mb-3">
            <Users size={20} />
          </div>
          <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">Occupied Rooms</p>
          <h3 className="text-3xl font-black text-foreground mt-1">{stats.occupiedRooms}</h3>
          <p className="text-xs text-emerald-600 dark:text-emerald-400 mt-1 font-semibold">{occupancyPct}% occupancy rate</p>
        </Link>

        {/* Vacant Rooms */}
        <Link 
          to="/owner/apartments/occupancy?filter=vacant" 
          className="bg-card border border-border rounded-2xl p-5 shadow-sm hover:shadow-md hover:scale-[1.02] hover:border-amber-500/50 transition-all duration-200 cursor-pointer block"
        >
          <div className="w-10 h-10 rounded-xl bg-amber-50 dark:bg-amber-950/30 text-amber-600 dark:text-amber-400 flex items-center justify-center mb-3">
            <DoorOpen size={20} />
          </div>
          <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">Vacant Rooms</p>
          <h3 className="text-3xl font-black text-foreground mt-1">{stats.vacantRooms}</h3>
          <p className="text-xs text-amber-600 dark:text-amber-400 mt-1 font-semibold">Available to rent</p>
        </Link>

        {/* Monthly Revenue */}
        <Link 
          to="/owner/reports/revenue" 
          className="bg-gradient-to-br from-emerald-500 to-emerald-700 rounded-2xl p-5 shadow-md hover:shadow-lg hover:scale-[1.02] transition-all duration-200 cursor-pointer block"
        >
          <div className="w-10 h-10 rounded-xl bg-white/20 text-white flex items-center justify-center mb-3">
            <IndianRupee size={20} />
          </div>
          <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-100">Monthly Revenue</p>
          <h3 className="text-2xl font-black text-white mt-1">
            ₹{stats.monthlyRevenue > 0 ? stats.monthlyRevenue.toLocaleString('en-IN') : '—'}
          </h3>
          <p className="text-xs text-emerald-100 mt-1 font-semibold">This month (rent)</p>
        </Link>

        {/* Pending Rent */}
        <Link 
          to="/owner/rent?filter=pending" 
          className="bg-card border border-border rounded-2xl p-5 shadow-sm hover:shadow-md hover:scale-[1.02] hover:border-red-500/50 transition-all duration-200 cursor-pointer block"
        >
          <div className="w-10 h-10 rounded-xl bg-red-50 dark:bg-red-950/30 text-red-650 dark:text-red-400 flex items-center justify-center mb-3">
            <Clock size={20} />
          </div>
          <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">Pending Rent</p>
          <h3 className="text-2xl font-black text-foreground mt-1">
            ₹{stats.pendingRent > 0 ? stats.pendingRent.toLocaleString('en-IN') : '0'}
          </h3>
          <p className="text-xs text-red-500 dark:text-red-400 mt-1 font-semibold">Awaiting payment</p>
        </Link>

        {/* Open Complaints */}
        <Link 
          to="/owner/complaints?filter=open" 
          className="bg-card border border-border rounded-2xl p-5 shadow-sm hover:shadow-md hover:scale-[1.02] hover:border-orange-500/50 transition-all duration-200 cursor-pointer block"
        >
          <div className="w-10 h-10 rounded-xl bg-orange-50 dark:bg-orange-950/30 text-orange-600 dark:text-orange-400 flex items-center justify-center mb-3">
            <AlertCircle size={20} />
          </div>
          <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">Open Complaints</p>
          <h3 className="text-3xl font-black text-foreground mt-1">{stats.openComplaints}</h3>
          <p className="text-xs text-orange-600 dark:text-orange-400 mt-1 font-semibold">Needs attention</p>
        </Link>
      </div>

      {/* ── OCCUPANCY OVERVIEW + MONTHLY REVENUE BAR ──────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

        {/* Occupancy Visual */}
        <div 
          onClick={() => navigate('/owner/apartments/occupancy')}
          className="bg-card border border-border rounded-2xl p-6 shadow-sm hover:border-emerald-500/50 hover:shadow-md transition-all duration-200 cursor-pointer"
        >
          <div className="mb-5">
            <h3 className="text-base font-bold text-foreground">Occupancy Overview</h3>
            <p className="text-xs text-muted-foreground mt-0.5">How full your apartments are right now</p>
          </div>

          {/* Big donut-style ring */}
          <div className="flex items-center gap-6">
            <div className="relative flex-shrink-0 w-32 h-32">
              <svg viewBox="0 0 120 120" className="w-full h-full -rotate-90">
                <circle cx="60" cy="60" r="48" fill="none" stroke="currentColor" strokeWidth="12" className="text-slate-100 dark:text-slate-800" />
                <circle
                  cx="60" cy="60" r="48" fill="none"
                  stroke="#10b981" strokeWidth="12"
                  strokeDasharray={`${2 * Math.PI * 48}`}
                  strokeDashoffset={`${2 * Math.PI * 48 * (1 - occupancyPct / 100)}`}
                  strokeLinecap="round"
                  className="transition-all duration-700"
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-2xl font-black text-foreground">{occupancyPct}%</span>
                <span className="text-[10px] text-muted-foreground font-semibold">Occupied</span>
              </div>
            </div>

            <div className="flex-1 space-y-4">
              <div>
                <div className="flex justify-between text-xs font-semibold text-muted-foreground mb-1.5">
                  <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-emerald-500 inline-block" />Occupied Rooms</span>
                  <span className="font-bold text-foreground">{stats.occupiedRooms}</span>
                </div>
                <div className="h-2.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-emerald-500 rounded-full transition-all duration-700"
                    style={{ width: `${stats.totalRooms > 0 ? (stats.occupiedRooms / stats.totalRooms) * 100 : 0}%` }}
                  />
                </div>
              </div>
              <div>
                <div className="flex justify-between text-xs font-semibold text-muted-foreground mb-1.5">
                  <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-amber-400 inline-block" />Vacant Rooms</span>
                  <span className="font-bold text-foreground">{stats.vacantRooms}</span>
                </div>
                <div className="h-2.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-amber-400 rounded-full transition-all duration-700"
                    style={{ width: `${stats.totalRooms > 0 ? (stats.vacantRooms / stats.totalRooms) * 100 : 0}%` }}
                  />
                </div>
              </div>
              <p className="text-[11px] text-muted-foreground pt-1">{stats.totalRooms} total rooms across {stats.totalApartments} apartment{stats.totalApartments !== 1 ? 's' : ''}</p>
            </div>
          </div>
        </div>

        {/* Monthly Revenue Bar Chart */}
        <div 
          onClick={() => navigate('/owner/reports/revenue')}
          className="bg-card border border-border rounded-2xl p-6 shadow-sm hover:border-blue-500/50 hover:shadow-md transition-all duration-200 cursor-pointer"
        >
          <div className="flex items-center justify-between mb-5">
            <div>
              <h3 className="text-base font-bold text-foreground">Monthly Rent Collected</h3>
              <p className="text-xs text-muted-foreground mt-0.5">Last 6 months — rent payments received</p>
            </div>
            <div className="w-8 h-8 rounded-lg bg-blue-50 dark:bg-blue-950/30 text-blue-600 dark:text-blue-400 flex items-center justify-center">
              <TrendingUp size={16} />
            </div>
          </div>
          <div className="flex items-end gap-2 h-40">
            {monthlyBarData.map((val, i) => (
              <div key={i} className="flex-1 flex flex-col items-center gap-1">
                <span className="text-[9px] font-bold text-muted-foreground">
                  {val > 0 ? `₹${(val / 1000).toFixed(0)}k` : '—'}
                </span>
                <div className="w-full flex-1 bg-slate-100 dark:bg-slate-800 rounded-t-lg flex items-end overflow-hidden">
                  <div
                    className="w-full bg-gradient-to-t from-blue-600 to-blue-400 rounded-t-lg transition-all duration-700"
                    style={{ height: `${maxBar > 0 ? Math.max((val / maxBar) * 100, val > 0 ? 4 : 0) : 0}%` }}
                  />
                </div>
                <span className="text-[10px] font-bold text-muted-foreground">{last6Months[i]}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ── CUSTOMER PAYMENT STATUS TABLE ──────────────────────────────────── */}
      <div className="bg-card border border-border rounded-2xl shadow-sm overflow-hidden">
        <div className="p-6 border-b border-border flex items-center justify-between">
          <div>
            <h3 className="text-base font-bold text-foreground">Customer Payment Status</h3>
            <p className="text-xs text-muted-foreground mt-0.5">Latest rent status per customer</p>
          </div>
          <Link to="/owner/customers" className="text-xs font-bold text-blue-600 dark:text-blue-400 hover:underline flex items-center gap-1">
            View All <ArrowRight size={12} />
          </Link>
        </div>
        {customerRows.length === 0 ? (
          <div className="px-6 py-12 text-center text-sm text-muted-foreground">No payment records yet.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="bg-table-header border-b border-border">
                  <th className="text-left text-[11px] font-bold uppercase tracking-wider text-muted-foreground px-6 py-3">Customer Name</th>
                  <th className="text-left text-[11px] font-bold uppercase tracking-wider text-muted-foreground px-6 py-3">Room</th>
                  <th className="text-left text-[11px] font-bold uppercase tracking-wider text-muted-foreground px-6 py-3">Amount</th>
                  <th className="text-left text-[11px] font-bold uppercase tracking-wider text-muted-foreground px-6 py-3">Rent Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50 dark:divide-slate-800">
                {customerRows.map((row, i) => (
                  <tr 
                    key={row.customerId + i} 
                    onClick={() => navigate(`/owner/customers/${row.customerId}`)}
                    className="hover:bg-table-row-hover/40 cursor-pointer transition-colors"
                  >
                    <td className="px-6 py-3.5">
                      <div className="flex items-center gap-2.5">
                        <div className="w-7 h-7 rounded-full bg-blue-100 dark:bg-blue-950/40 text-blue-700 dark:text-blue-400 flex items-center justify-center text-xs font-black flex-shrink-0">
                          {row.customerName.charAt(0).toUpperCase()}
                        </div>
                        <span className="text-sm font-semibold text-foreground">{row.customerName}</span>
                      </div>
                    </td>
                    <td className="px-6 py-3.5 text-sm font-semibold text-blue-600 dark:text-blue-400 hover:underline">
                      {row.roomId ? (
                        <span 
                          onClick={(e) => {
                            e.stopPropagation();
                            navigate(`/owner/rooms/${row.roomId}`);
                          }}
                        >
                          Room {row.roomNumber}
                        </span>
                      ) : (
                        `Room ${row.roomNumber}`
                      )}
                    </td>
                    <td className="px-6 py-3.5 text-sm font-bold text-foreground">₹{row.amount.toLocaleString('en-IN')}</td>
                    <td className="px-6 py-3.5">
                      <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider ${
                        row.rentStatus === 'paid'
                          ? 'bg-emerald-50 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800/40'
                          : row.rentStatus === 'overdue'
                          ? 'bg-red-50 dark:bg-red-950/30 text-red-700 dark:text-red-400 border border-red-200 dark:border-red-800/40'
                          : 'bg-amber-50 dark:bg-amber-950/30 text-amber-700 dark:text-amber-400 border border-amber-200 dark:border-amber-800/40'
                      }`}>
                        {row.rentStatus === 'paid' ? <CheckCircle2 size={10} /> : row.rentStatus === 'overdue' ? <XCircle size={10} /> : <AlertTriangle size={10} />}
                        {row.rentStatus}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* ── APARTMENT OVERVIEW + QUICK ACTIONS ─────────────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

        {/* Apartment Overview Cards */}
        <div className="lg:col-span-2 space-y-4">
          <h3 className="text-base font-bold text-foreground">Apartment Overview</h3>
          {aptStats.length === 0 ? (
            <div className="bg-card border border-border rounded-2xl p-10 text-center text-sm text-muted-foreground">
              No apartments assigned to your account yet.
            </div>
          ) : (
            aptStats.map(({ apt, totalRooms, occupiedRooms, vacantRooms, monthlyRevenue }) => {
              const pct = totalRooms > 0 ? Math.round((occupiedRooms / totalRooms) * 100) : 0;
              return (
                <div 
                  key={apt.id} 
                  onClick={() => navigate(`/owner/apartments/${apt.id}`)}
                  className="bg-card border border-border rounded-2xl p-5 shadow-sm hover:shadow-md hover:scale-[1.01] hover:border-emerald-500/50 transition-all duration-200 cursor-pointer"
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex items-center gap-4">
                      {apt.imageUrl ? (
                        <img src={apt.imageUrl} alt={apt.name} className="w-14 h-14 rounded-xl object-cover flex-shrink-0 border border-border" />
                      ) : (
                        <div className="w-14 h-14 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center flex-shrink-0">
                          <Building2 size={24} className="text-muted-foreground" />
                        </div>
                      )}
                      <div>
                        <h4 className="font-bold text-foreground text-sm">{apt.name}</h4>
                        <p className="text-xs text-muted-foreground mt-0.5">{apt.address}</p>
                        <div className="flex items-center gap-3 mt-2">
                          <span className="text-[11px] font-semibold text-muted-foreground">{totalRooms} Total Rooms</span>
                          <span className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">{occupiedRooms} Occupied</span>
                          <span className="text-[11px] font-semibold text-amber-600 dark:text-amber-400">{vacantRooms} Vacant</span>
                        </div>
                      </div>
                    </div>
                    <div className="text-right flex-shrink-0">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Monthly Revenue</p>
                      <p className="text-lg font-black text-emerald-600 dark:text-emerald-400">
                        {monthlyRevenue > 0 ? `₹${monthlyRevenue.toLocaleString('en-IN')}` : '₹—'}
                      </p>
                    </div>
                  </div>

                  {/* Occupancy bar */}
                  <div className="mt-4">
                    <div className="flex justify-between text-[10px] font-semibold text-muted-foreground mb-1">
                      <span>Occupancy</span>
                      <span>{pct}%</span>
                    </div>
                    <div className="h-2 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-gradient-to-r from-emerald-500 to-emerald-400 rounded-full transition-all duration-700"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Right column: Quick Actions + Recent Complaints */}
        <div className="space-y-6">
          {/* Quick Actions */}
          <div className="bg-card border border-border rounded-2xl p-5 shadow-sm">
            <h3 className="text-sm font-bold text-foreground mb-4">Quick Actions</h3>
            <div className="space-y-2">
              {[
                { to: '/owner/apartments', label: 'View Apartments', icon: Building2, color: 'blue' },
                { to: '/owner/customers', label: 'View Customers', icon: Users, color: 'emerald' },
                { to: '/owner/complaints', label: 'View Complaints', icon: AlertCircle, color: 'orange' },
              ].map(({ to, label, icon: Icon, color }) => (
                <Link
                  key={to}
                  to={to}
                  className={`flex items-center justify-between w-full px-4 py-3 rounded-xl border transition-all duration-150 hover:shadow-sm group ${
                    color === 'blue' ? 'border-blue-100 dark:border-blue-900/40 bg-blue-50 dark:bg-blue-950/20 hover:bg-blue-100 dark:hover:bg-blue-950/40'
                    : color === 'emerald' ? 'border-emerald-100 dark:border-emerald-900/40 bg-emerald-50 dark:bg-emerald-950/20 hover:bg-emerald-100 dark:hover:bg-emerald-950/40'
                    : 'border-orange-100 dark:border-orange-900/40 bg-orange-50 dark:bg-orange-950/20 hover:bg-orange-100 dark:hover:bg-orange-950/40'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <Icon size={16} className={`${color === 'blue' ? 'text-blue-600 dark:text-blue-400' : color === 'emerald' ? 'text-emerald-600 dark:text-emerald-400' : 'text-orange-600 dark:text-orange-400'}`} />
                    <span className="text-sm font-semibold text-foreground">{label}</span>
                  </div>
                  <ArrowRight size={14} className="text-muted-foreground group-hover:translate-x-0.5 transition-transform" />
                </Link>
              ))}
            </div>
          </div>

          {/* Open Complaints */}
          <div className="bg-card border border-border rounded-2xl p-5 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm font-bold text-foreground">Open Complaints</h3>
              <Link to="/owner/complaints" className="text-[11px] font-bold text-blue-600 dark:text-blue-400 hover:underline">View All</Link>
            </div>
            {recentComplaints.length === 0 ? (
              <div className="flex flex-col items-center py-6 space-y-2">
                <CheckCircle2 size={28} className="text-emerald-500" />
                <p className="text-xs text-muted-foreground font-medium text-center">No open complaints. All clear!</p>
              </div>
            ) : (
              <div className="space-y-3">
                {recentComplaints.map(c => (
                  <div 
                    key={c.id} 
                    onClick={() => navigate(`/owner/complaints/${c.id}`)}
                    className="flex items-start gap-2.5 pb-3 border-b border-secondary last:border-b-0 last:pb-0 hover:bg-muted/50 p-1.5 rounded-lg cursor-pointer transition-all duration-150"
                  >
                    <div className={`mt-0.5 w-2 h-2 rounded-full flex-shrink-0 ${
                      c.priority === 'high' ? 'bg-red-500' : c.priority === 'medium' ? 'bg-amber-500' : 'bg-slate-400'
                    }`} />
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-bold text-foreground truncate">{c.title}</p>
                      <p className="text-[10px] text-muted-foreground mt-0.5">Room {c.roomNumber} · {c.priority} priority</p>
                    </div>
                    <span className={`text-[9px] px-1.5 py-0.5 rounded font-bold uppercase flex-shrink-0 ${
                      c.status === 'open' ? 'bg-red-100 dark:bg-red-950/30 text-red-700 dark:text-red-400' : 'bg-amber-100 dark:bg-amber-950/30 text-amber-700 dark:text-amber-400'
                    }`}>
                      {c.status}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
