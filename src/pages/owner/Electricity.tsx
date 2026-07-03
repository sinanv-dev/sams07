import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { getElectricityBills, getApartments, getSystemSettings } from '../../firebase/db';
import { ElectricityBill, Apartment } from '../../types';
import { Zap, CheckCircle, Clock, Search, Download, Activity, Loader2 } from 'lucide-react';
import { exportElectricityBillPDF, exportAllElectricityBillsPDF } from '../../utils/exportUtils';

export const OwnerElectricity: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [bills, setBills] = useState<ElectricityBill[]>([]);
  const [apartments, setApartments] = useState<Apartment[]>([]);
  const [loading, setLoading] = useState(true);
  const [downloading, setDownloading] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all'|'paid'|'unpaid'>('all');
  const [monthFilter, setMonthFilter] = useState('');
  const [ratePerUnit, setRatePerUnit] = useState(12);

  useEffect(() => { loadData(); }, [user]);

  const loadData = async () => {
    if (!user) return;
    setLoading(true);
    try {
      const [allApts, allBills, settings] = await Promise.all([getApartments(), getElectricityBills(), getSystemSettings()]);
      let ownerAptIds = user.uid === 'owner-john-id' ? ['apt-1','apt-2'] : user.uid === 'owner-jane-id' ? ['apt-3'] : allApts.map(a => a.id);
      setApartments(allApts.filter(a => ownerAptIds.includes(a.id)));
      setBills(allBills.filter(b => ownerAptIds.includes(b.apartmentId)).sort((a,b) => new Date(b.billingMonth).getTime() - new Date(a.billingMonth).getTime()));
      if (settings?.electricityRatePerKWh) setRatePerUnit(settings.electricityRatePerKWh);
    } catch(e) { console.error(e); } finally { setLoading(false); }
  };

  const handleDownloadBill = (bill: ElectricityBill) => {
    setDownloading(bill.id);
    const apt = apartments.find(a => a.id === bill.apartmentId);
    const apartmentName = apt ? apt.name : 'SAMS Apartment';
    setTimeout(() => {
      exportElectricityBillPDF(bill, apartmentName, user?.displayName || 'Owner');
      setDownloading(null);
    }, 600);
  };

  const handleDownloadAllBills = () => {
    setDownloading('all');
    setTimeout(() => {
      exportAllElectricityBillsPDF(filtered, monthFilter || 'All_Months', apartments);
      setDownloading(null);
    }, 1000);
  };

  const filtered = bills.filter(b => {
    const matchSearch = !search || (b.customerName||'').toLowerCase().includes(search.toLowerCase()) || (b.roomNumber||'').includes(search);
    const matchStatus = statusFilter === 'all' || b.status === statusFilter;
    const matchMonth = !monthFilter || b.billingMonth === monthFilter;
    return matchSearch && matchStatus && matchMonth;
  });

  const totalCollected = bills.filter(b=>b.status==='paid').reduce((s,b)=>s+b.totalAmount,0);
  const totalPending = bills.filter(b=>b.status==='unpaid').reduce((s,b)=>s+b.totalAmount,0);
  const months = [...new Set(bills.map(b=>b.billingMonth))].sort().reverse();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-black text-foreground tracking-tight">Electricity Bills</h1>
        <p className="text-muted-foreground text-sm font-medium mt-0.5">View meter readings, units consumed, and bill collection status.</p>
      </div>

      {/* Rate Info Banner */}
      <div className="bg-blue-50 dark:bg-blue-950/20 border border-blue-200 dark:border-blue-800/40 rounded-2xl px-5 py-4 flex items-center gap-3">
        <Activity size={18} className="text-blue-600 dark:text-blue-400 flex-shrink-0"/>
        <div>
          <p className="text-sm font-semibold text-blue-800 dark:text-blue-300">Current Electricity Rate: ₹{ratePerUnit} / Unit</p>
          <p className="text-xs text-blue-600 dark:text-blue-400 mt-0.5">Unit prices are set by the Admin. Contact admin to update the electricity rate.</p>
        </div>
      </div>

      {/* Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-card border border-border rounded-2xl p-5 shadow-sm">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-9 h-9 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 text-emerald-600 dark:text-emerald-400 flex items-center justify-center"><CheckCircle size={18}/></div>
            <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Collected</span>
          </div>
          <p className="text-2xl font-black text-foreground">₹{totalCollected.toLocaleString('en-IN')}</p>
          <p className="text-xs text-emerald-600 dark:text-emerald-400 font-semibold mt-1">{bills.filter(b=>b.status==='paid').length} bills paid</p>
        </div>
        <div className="bg-card border border-border rounded-2xl p-5 shadow-sm">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-9 h-9 rounded-xl bg-amber-50 dark:bg-amber-950/30 text-amber-600 dark:text-amber-400 flex items-center justify-center"><Clock size={18}/></div>
            <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Unpaid</span>
          </div>
          <p className="text-2xl font-black text-foreground">₹{totalPending.toLocaleString('en-IN')}</p>
          <p className="text-xs text-amber-600 dark:text-amber-400 font-semibold mt-1">{bills.filter(b=>b.status==='unpaid').length} bills pending</p>
        </div>
        <div className="bg-card border border-border rounded-2xl p-5 shadow-sm">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-9 h-9 rounded-xl bg-blue-50 dark:bg-blue-950/30 text-blue-600 dark:text-blue-400 flex items-center justify-center"><Zap size={18}/></div>
            <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Total Bills</span>
          </div>
          <p className="text-2xl font-black text-foreground">{bills.length}</p>
          <p className="text-xs text-blue-600 dark:text-blue-400 font-semibold mt-1">All time</p>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-card border border-border rounded-2xl p-4 shadow-sm flex flex-wrap gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search size={16} className="absolute left-3 top-2.5 text-slate-400"/>
          <input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search customer or room..." className="w-full pl-9 pr-4 py-2 text-sm bg-table-header border border-border rounded-xl focus:outline-none focus:border-emerald-500 text-foreground"/>
        </div>
        <select value={statusFilter} onChange={e=>setStatusFilter(e.target.value as any)} className="px-3 py-2 text-sm bg-table-header border border-border rounded-xl focus:outline-none text-foreground">
          <option value="all">All Status</option>
          <option value="paid">Paid</option>
          <option value="unpaid">Unpaid</option>
        </select>
        <select value={monthFilter} onChange={e=>setMonthFilter(e.target.value)} className="px-3 py-2 text-sm bg-table-header border border-border rounded-xl focus:outline-none text-foreground">
          <option value="">All Months</option>
          {months.map(m=><option key={m} value={m}>{m}</option>)}
        </select>
        <button
          onClick={handleDownloadAllBills}
          disabled={downloading !== null || filtered.length === 0}
          className="ml-auto inline-flex items-center gap-1.5 px-3 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl transition-all disabled:opacity-50 cursor-pointer"
        >
          {downloading === 'all' ? <Loader2 size={13} className="animate-spin" /> : <Download size={13} />}
          {downloading === 'all' ? 'Generating PDF...' : 'Download Monthly Report (PDF)'}
        </button>
      </div>

      {/* Bills Table */}
      <div className="bg-card border border-border rounded-2xl shadow-sm overflow-hidden">
        {loading ? (
          <div className="h-48 flex items-center justify-center"><div className="w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full animate-spin"/></div>
        ) : filtered.length === 0 ? (
          <div className="py-16 text-center"><Zap size={40} className="mx-auto text-slate-300 dark:text-slate-600 mb-3"/><p className="text-sm font-semibold text-muted-foreground">No electricity bills found</p></div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="bg-table-header border-b border-border">
                  {['Customer','Room','Month','Prev Reading','Curr Reading','Units','Rate','Total Bill','Status','Action'].map(h=>(
                    <th key={h} className="text-left text-[11px] font-bold uppercase tracking-wider text-muted-foreground px-4 py-3 whitespace-nowrap">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50 dark:divide-slate-800">
                {filtered.map(b => (
                  <tr 
                    key={b.id} 
                    onClick={() => navigate(`/owner/electricity/${b.id}`)}
                    className="hover:bg-table-row-hover/40 cursor-pointer transition-colors"
                  >
                    <td className="px-4 py-3.5">
                      <div 
                        onClick={(e) => {
                          e.stopPropagation();
                          navigate(`/owner/customers/${b.customerId}`);
                        }}
                        className="flex items-center gap-2 hover:underline w-fit"
                      >
                        <div className="w-7 h-7 rounded-full bg-blue-100 dark:bg-blue-950/40 text-blue-700 dark:text-blue-400 flex items-center justify-center text-xs font-black flex-shrink-0">{(b.customerName||'?').charAt(0).toUpperCase()}</div>
                        <span className="text-sm font-semibold text-blue-600 dark:text-blue-400 whitespace-nowrap">{b.customerName||'—'}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3.5 text-sm font-semibold text-blue-600 dark:text-blue-400 hover:underline">
                      <span
                        onClick={(e) => {
                          e.stopPropagation();
                          navigate(`/owner/rooms/${b.roomId}`);
                        }}
                      >
                        Room {b.roomNumber||'—'}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-sm font-semibold text-foreground">{b.billingMonth}</td>
                    <td className="px-4 py-3.5 text-sm text-muted-foreground">{b.previousReading} kWh</td>
                    <td className="px-4 py-3.5 text-sm text-muted-foreground">{b.currentReading} kWh</td>
                    <td className="px-4 py-3.5 text-sm font-bold text-foreground">{b.unitsConsumed} kWh</td>
                    <td className="px-4 py-3.5 text-sm text-slate-650 dark:text-slate-400">₹{b.ratePerUnit}/Unit</td>
                    <td className="px-4 py-3.5 text-sm font-bold text-foreground">₹{b.totalAmount.toLocaleString('en-IN')}</td>
                    <td className="px-4 py-3.5">
                      <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider ${b.status==='paid' ? 'bg-emerald-50 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800/40' : 'bg-amber-50 dark:bg-amber-950/30 text-amber-700 dark:text-amber-400 border border-amber-200 dark:border-amber-800/40'}`}>
                        {b.status==='paid' ? <CheckCircle size={10}/> : <Clock size={10}/>}
                        {b.status}
                      </span>
                    </td>
                    <td className="px-4 py-3.5" onClick={(e) => e.stopPropagation()}>
                      <button
                        onClick={() => handleDownloadBill(b)}
                        disabled={downloading !== null}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1.5 bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800/40 text-blue-700 dark:text-blue-400 font-bold text-xs rounded-xl hover:bg-blue-100 dark:hover:bg-blue-950/60 transition-all disabled:opacity-50 cursor-pointer"
                      >
                        {downloading === b.id ? <Loader2 size={11} className="animate-spin" /> : <Download size={11} />}
                        Bill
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
