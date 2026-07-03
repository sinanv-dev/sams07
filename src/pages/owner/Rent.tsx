import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { getPayments, getApartments, getRooms } from '../../firebase/db';
import { Payment, Apartment, Room } from '../../types';
import { CreditCard, CheckCircle, Clock, AlertTriangle, Search, Filter, IndianRupee, TrendingUp, Download, Loader2 } from 'lucide-react';
import { exportRentReceiptPDF, exportMonthlyRentReportPDF } from '../../utils/exportUtils';

type StatusFilter = 'all' | 'paid' | 'pending' | 'overdue';

export const OwnerRent: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const filterParam = searchParams.get('filter');

  const [payments, setPayments] = useState<Payment[]>([]);
  const [apartments, setApartments] = useState<Apartment[]>([]);
  const [rooms, setRooms] = useState<Room[]>([]);
  const [loading, setLoading] = useState(true);
  const [downloading, setDownloading] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>(
    (filterParam === 'pending' || filterParam === 'overdue' || filterParam === 'paid') ? filterParam : 'all'
  );
  const [monthFilter, setMonthFilter] = useState('');

  useEffect(() => {
    const filter = searchParams.get('filter');
    if (filter === 'pending' || filter === 'overdue' || filter === 'paid') {
      setStatusFilter(filter);
    } else {
      setStatusFilter('all');
    }
  }, [searchParams]);

  useEffect(() => { loadData(); }, [user]);

  const loadData = async () => {
    if (!user) return;
    setLoading(true);
    try {
      const [allApts, allRooms, allPayments] = await Promise.all([getApartments(), getRooms(), getPayments()]);
      let ownerAptIds = user.uid === 'owner-john-id' ? ['apt-1','apt-2'] : user.uid === 'owner-jane-id' ? ['apt-3'] : allApts.map(a => a.id);
      setApartments(allApts.filter(a => ownerAptIds.includes(a.id)));
      setRooms(allRooms.filter(r => ownerAptIds.includes(r.apartmentId)));
      setPayments(allPayments.filter(p => ownerAptIds.includes(p.apartmentId) && p.type === 'rent').sort((a,b) => new Date(b.billingMonth).getTime() - new Date(a.billingMonth).getTime()));
    } catch(e) { console.error(e); } finally { setLoading(false); }
  };

  const handleDownloadReceipt = async (payment: Payment) => {
    setDownloading(payment.id);
    const apt = apartments.find(a => a.id === payment.apartmentId);
    const apartmentName = apt ? apt.name : 'SAMS Apartment';
    try {
      await exportRentReceiptPDF(payment, apartmentName, 0);
    } catch (e) {
      console.error(e);
    }
    setDownloading(null);
  };

  const handleDownloadMonthlyReport = async () => {
    setDownloading('all');
    try {
      await exportMonthlyRentReportPDF(filtered, monthFilter || 'All_Months', apartments);
    } catch (e) {
      console.error(e);
    }
    setDownloading(null);
  };

  const filtered = payments.filter(p => {
    const matchSearch = !search || (p.customerName || '').toLowerCase().includes(search.toLowerCase()) || (p.roomNumber || '').includes(search);
    const matchStatus = statusFilter === 'all' || p.status === statusFilter;
    const matchMonth = !monthFilter || p.billingMonth === monthFilter;
    return matchSearch && matchStatus && matchMonth;
  });

  const totalCollected = payments.filter(p => p.status === 'paid').reduce((s,p) => s + p.amount, 0);
  const totalPending = payments.filter(p => p.status === 'pending').reduce((s,p) => s + p.amount, 0);
  const totalOverdue = payments.filter(p => p.status === 'overdue').reduce((s,p) => s + p.amount, 0);

  const months = [...new Set(payments.map(p => p.billingMonth))].sort().reverse();

  const statusBadge = (status: string) => {
    if (status === 'paid') return 'bg-emerald-50 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800/40';
    if (status === 'overdue') return 'bg-red-50 dark:bg-red-950/30 text-red-700 dark:text-red-400 border border-red-200 dark:border-red-800/40';
    return 'bg-amber-50 dark:bg-amber-950/30 text-amber-700 dark:text-amber-400 border border-amber-200 dark:border-amber-800/40';
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-black text-foreground tracking-tight">Rent Management</h1>
        <p className="text-muted-foreground text-sm font-medium mt-0.5">Monthly rent records, payment status, and collection summary.</p>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-card border border-border rounded-2xl p-5 shadow-sm">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-9 h-9 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 text-emerald-600 dark:text-emerald-400 flex items-center justify-center"><CheckCircle size={18}/></div>
            <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Collected</span>
          </div>
          <p className="text-2xl font-black text-foreground">₹{totalCollected.toLocaleString('en-IN')}</p>
          <p className="text-xs text-emerald-600 dark:text-emerald-400 font-semibold mt-1">{payments.filter(p=>p.status==='paid').length} payments</p>
        </div>
        <div className="bg-card border border-border rounded-2xl p-5 shadow-sm">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-9 h-9 rounded-xl bg-amber-50 dark:bg-amber-950/30 text-amber-600 dark:text-amber-400 flex items-center justify-center"><Clock size={18}/></div>
            <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Pending</span>
          </div>
          <p className="text-2xl font-black text-foreground">₹{totalPending.toLocaleString('en-IN')}</p>
          <p className="text-xs text-amber-600 dark:text-amber-400 font-semibold mt-1">{payments.filter(p=>p.status==='pending').length} payments</p>
        </div>
        <div className="bg-card border border-border rounded-2xl p-5 shadow-sm">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-9 h-9 rounded-xl bg-red-50 dark:bg-red-950/30 text-red-600 dark:text-red-400 flex items-center justify-center"><AlertTriangle size={18}/></div>
            <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Overdue</span>
          </div>
          <p className="text-2xl font-black text-foreground">₹{totalOverdue.toLocaleString('en-IN')}</p>
          <p className="text-xs text-red-600 dark:text-red-400 font-semibold mt-1">{payments.filter(p=>p.status==='overdue').length} payments</p>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-card border border-border rounded-2xl p-4 shadow-sm flex flex-wrap gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search size={16} className="absolute left-3 top-2.5 text-slate-400"/>
          <input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search customer or room..." className="w-full pl-9 pr-4 py-2 text-sm bg-table-header border border-border rounded-xl focus:outline-none focus:border-emerald-500 text-foreground"/>
        </div>
        <select value={statusFilter} onChange={e=>setStatusFilter(e.target.value as StatusFilter)} className="px-3 py-2 text-sm bg-table-header border border-border rounded-xl focus:outline-none text-foreground">
          <option value="all">All Status</option>
          <option value="paid">Paid</option>
          <option value="pending">Pending</option>
          <option value="overdue">Overdue</option>
        </select>
        <select value={monthFilter} onChange={e=>setMonthFilter(e.target.value)} className="px-3 py-2 text-sm bg-table-header border border-border rounded-xl focus:outline-none text-foreground">
          <option value="">All Months</option>
          {months.map(m => <option key={m} value={m}>{m}</option>)}
        </select>
        <button
          onClick={handleDownloadMonthlyReport}
          disabled={downloading !== null || filtered.length === 0}
          className="ml-auto inline-flex items-center gap-1.5 px-3 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl transition-all disabled:opacity-50 cursor-pointer"
        >
          {downloading === 'all' ? <Loader2 size={13} className="animate-spin" /> : <Download size={13} />}
          {downloading === 'all' ? 'Generating PDF...' : 'Download Monthly Report (PDF)'}
        </button>
      </div>

      {/* Table */}
      <div className="bg-card border border-border rounded-2xl shadow-sm overflow-hidden">
        {loading ? (
          <div className="h-48 flex items-center justify-center"><div className="w-8 h-8 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin"/></div>
        ) : filtered.length === 0 ? (
          <div className="py-16 text-center"><CreditCard size={40} className="mx-auto text-slate-300 dark:text-slate-600 mb-3"/><p className="text-sm font-semibold text-muted-foreground">No rent records found</p></div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="bg-table-header border-b border-border">
                  {['Customer','Room','Billing Month','Due Date','Amount','Status','Paid On','Action'].map(h => (
                    <th key={h} className="text-left text-[11px] font-bold uppercase tracking-wider text-muted-foreground px-5 py-3">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50 dark:divide-slate-800">
                {filtered.map(p => (
                  <tr 
                    key={p.id} 
                    onClick={() => navigate(`/owner/customers/${p.customerId}`)}
                    className="hover:bg-table-row-hover/40 cursor-pointer transition-colors"
                  >
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-2.5">
                        <div className="w-7 h-7 rounded-full bg-emerald-100 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 flex items-center justify-center text-xs font-black flex-shrink-0">{(p.customerName||'?').charAt(0).toUpperCase()}</div>
                        <span className="text-sm font-semibold text-slate-850 dark:text-slate-200 hover:underline">{p.customerName || '—'}</span>
                      </div>
                    </td>
                    <td className="px-5 py-3.5 text-sm font-semibold text-blue-600 dark:text-blue-400 hover:underline">
                      <span 
                        onClick={(e) => {
                          e.stopPropagation();
                          navigate(`/owner/rooms/${p.roomId}`);
                        }}
                      >
                        Room {p.roomNumber || '—'}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-sm font-semibold text-foreground">{p.billingMonth}</td>
                    <td className="px-5 py-3.5 text-sm text-muted-foreground">{new Date(p.dueDate).toLocaleDateString('en-IN')}</td>
                    <td className="px-5 py-3.5 text-sm font-bold text-foreground">₹{p.amount.toLocaleString('en-IN')}</td>
                    <td className="px-5 py-3.5">
                      <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider ${statusBadge(p.status)}`}>
                        {p.status === 'paid' ? <CheckCircle size={10}/> : p.status === 'overdue' ? <AlertTriangle size={10}/> : <Clock size={10}/>}
                        {p.status}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-sm text-muted-foreground">{p.paidAt ? new Date(p.paidAt).toLocaleDateString('en-IN') : '—'}</td>
                    <td className="px-5 py-3.5" onClick={(e) => e.stopPropagation()}>
                      <button
                        onClick={() => handleDownloadReceipt(p)}
                        disabled={downloading !== null}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1.5 bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800/40 text-blue-700 dark:text-blue-400 font-bold text-xs rounded-xl hover:bg-blue-100 dark:hover:bg-blue-950/60 transition-all disabled:opacity-50 cursor-pointer"
                      >
                        {downloading === p.id ? <Loader2 size={11} className="animate-spin" /> : <Download size={11} />}
                        Receipt
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
