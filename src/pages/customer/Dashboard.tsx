import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { 
  getRooms, getApartments, getPayments, getNotifications, 
  getElectricityBills, getComplaints, getRequests, getUsers 
} from '../../firebase/db';
import { Room, Apartment, Payment, Notification, ElectricityBill, Complaint, ApartmentRequest, UserProfile } from '../../types';
import { 
  Building, CreditCard, AlertCircle, Bell, ArrowRight, ShieldCheck, 
  Mail, Phone, Zap, FileText, Download, Printer, User as UserIcon, 
  Calendar, CheckCircle, Clock, ExternalLink, MessageSquare, Send,
  Eye
} from 'lucide-react';
import { exportRentReceiptPDF, exportElectricityBillPDF, exportAgreementPDF } from '../../utils/exportUtils';
import { DocumentViewer } from '../../components/common/DocumentViewer';

export const CustomerDashboard: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  
  const [loading, setLoading] = useState(true);
  const [assignedRoom, setAssignedRoom] = useState<Room | null>(null);
  const [assignedApt, setAssignedApt] = useState<Apartment | null>(null);
  const [ownerInfo, setOwnerInfo] = useState<UserProfile | null>(null);
  
  // State 1: New Customer Data
  const [requests, setRequests] = useState<ApartmentRequest[]>([]);
  
  // State 2: Approved Tenant Data
  const [payments, setPayments] = useState<Payment[]>([]);
  const [bills, setBills] = useState<ElectricityBill[]>([]);
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  
  // Document preview state
  const [previewDocName, setPreviewDocName] = useState<string | null>(null);

  useEffect(() => {
    loadDashboardData();
  }, [user]);

  const loadDashboardData = async () => {
    if (!user) return;
    setLoading(true);
    try {
      const [allRooms, allApts, allPayments, allNotifs, allBills, allComplaints, allRequests, allUsers] = await Promise.all([
        getRooms(),
        getApartments(),
        getPayments(),
        getNotifications(user.uid),
        getElectricityBills(),
        getComplaints(),
        getRequests(),
        getUsers()
      ]);

      // 1. Find assigned room
      const userRoom = allRooms.find(r => r.currentCustomerId === user.uid);
      setAssignedRoom(userRoom || null);

      if (userRoom) {
        // 2. Find assigned apartment
        const apt = allApts.find(a => a.id === userRoom.apartmentId);
        setAssignedApt(apt || null);

        // 3. Find assigned owner info
        const assignedOwnerId = apt?.id === 'apt-3' ? 'owner-jane-id' : 'owner-john-id';
        const ownerUser = allUsers.find(u => u.uid === assignedOwnerId);
        setOwnerInfo(ownerUser || {
          uid: assignedOwnerId,
          email: assignedOwnerId === 'owner-jane-id' ? 'jane.owner@sams.com' : 'john.owner@sams.com',
          displayName: assignedOwnerId === 'owner-jane-id' ? 'Jane Owner' : 'John Owner',
          role: 'owner',
          phoneNumber: assignedOwnerId === 'owner-jane-id' ? '+1 (555) 222-3333' : '+1 (555) 111-2222',
          createdAt: Date.now(),
          status: 'active'
        });

        // 4. Load tenant specific details
        const tenantPayments = allPayments.filter(p => p.customerId === user.uid);
        setPayments(tenantPayments.sort((a,b) => b.dueDate.localeCompare(a.dueDate)));

        const tenantBills = allBills.filter(b => b.customerId === user.uid);
        setBills(tenantBills.sort((a,b) => b.billingMonth.localeCompare(a.billingMonth)));

        const tenantComplaints = allComplaints.filter(c => c.customerId === user.uid);
        setComplaints(tenantComplaints.sort((a,b) => b.createdAt - a.createdAt));
      } else {
        // 5. Load booking requests for new customer
        const userRequests = allRequests.filter(r => r.customerId === user.uid);
        setRequests(userRequests.sort((a,b) => b.preferredVisitDate.localeCompare(a.preferredVisitDate)));
      }

      // Load general service alerts/announcements
      setNotifications(allNotifs.sort((a,b) => b.createdAt - a.createdAt).slice(0, 5));

    } catch (err) {
      console.error("Error loading customer dashboard:", err);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="h-96 flex items-center justify-center">
        <div className="w-10 h-10 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  const hasAssignment = !!(assignedRoom && assignedApt);

  return (
    <div className="space-y-8">
      {/* ── WELCOME BANNER ─────────────────────────────────────────────── */}
      <div className="bg-card border border-border p-6 rounded-3xl shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-6 transition-colors duration-300">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2">
            <h1 className="text-xl md:text-2xl font-black text-foreground tracking-tight">
              Welcome back, {user?.displayName}!
            </h1>
            <span className={`text-[9px] px-2 py-0.5 rounded font-black uppercase border tracking-wider ${
              hasAssignment 
                ? 'bg-emerald-950/30 text-emerald-400 border-emerald-800/40' 
                : 'bg-amber-950/30 text-amber-400 border-amber-800/40'
            }`}>
              {hasAssignment ? 'Lease Active' : 'New Customer'}
            </span>
          </div>
          <p className="text-xs text-muted-foreground font-semibold uppercase tracking-wider flex items-center">
            <ShieldCheck size={14} className="mr-1 text-emerald-500" /> SAMS Account Verified
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-4 text-xs font-bold text-foreground bg-slate-50/50 dark:bg-slate-900/30 p-3 rounded-2xl border border-border transition-all">
          <span className="flex items-center gap-1.5"><Mail size={13} className="text-muted-foreground" />{user?.email}</span>
          <span className="text-border hidden sm:inline">|</span>
          <span className="flex items-center gap-1.5"><Phone size={13} className="text-muted-foreground" />{user?.phoneNumber || 'No phone verified'}</span>
        </div>
      </div>

      {/* ── STATE 1: NEW CUSTOMER HUB ───────────────────────────────────── */}
      {!hasAssignment && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
          {/* Main Booking Panel */}
          <div className="lg:col-span-2 space-y-6">
            {/* Warning empty state */}
            <div className="bg-card border border-border rounded-3xl p-8 text-center space-y-4 shadow-sm transition-colors">
              <div className="w-16 h-16 mx-auto bg-slate-100 dark:bg-slate-800 text-slate-400 rounded-2xl flex items-center justify-center">
                <Building size={32} />
              </div>
              <div className="space-y-1">
                <h3 className="font-bold text-foreground text-base">No Apartment Unit Assigned</h3>
                <p className="text-xs text-muted-foreground max-w-md mx-auto leading-relaxed">
                  Your registration is complete, but you haven't been allocated a room unit yet. Browse our verified luxury complexes, schedule a tour visit request, and submit your application.
                </p>
              </div>
              <div className="flex justify-center gap-2">
                <Link 
                  to="/customer/browse" 
                  className="flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs px-4 py-2.5 rounded-xl transition-all shadow-sm"
                >
                  <span>Browse Complexes</span>
                  <ArrowRight size={13} />
                </Link>
                <Link 
                  to="/customer/requests" 
                  className="flex items-center gap-1.5 border border-border hover:bg-slate-50 dark:hover:bg-slate-900 text-foreground font-bold text-xs px-4 py-2.5 rounded-xl transition-all"
                >
                  View Booking Requests
                </Link>
              </div>
            </div>

            {/* Visit requests table */}
            <div className="bg-card border border-border rounded-3xl p-6 shadow-sm space-y-4">
              <div className="border-b border-border pb-3">
                <h3 className="text-sm font-bold text-foreground uppercase tracking-wider">My Visit Requests</h3>
                <p className="text-xs text-muted-foreground mt-0.5">Track approvals, coordinator schedules, and assigned rooms.</p>
              </div>

              {requests.length === 0 ? (
                <p className="text-center py-8 text-xs text-slate-400 font-bold">No active requests logged yet.</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="border-b border-border text-muted-foreground uppercase font-bold tracking-wider">
                        <th className="pb-3 pr-4">Complex</th>
                        <th className="pb-3 pr-4">Preferred Visit</th>
                        <th className="pb-3 pr-4">Status</th>
                        <th className="pb-3">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border text-foreground font-bold">
                      {requests.slice(0, 3).map(req => (
                        <tr key={req.id} className="hover:bg-table-row-hover/30">
                          <td className="py-3.5 pr-4 flex items-center gap-2">
                            <Building size={14} className="text-emerald-500" />
                            <span>{req.apartmentName}</span>
                          </td>
                          <td className="py-3.5 pr-4 text-muted-foreground">
                            {new Date(req.preferredVisitDate).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}
                          </td>
                          <td className="py-3.5 pr-4">
                            <span className={`inline-block px-2 py-0.5 rounded-[6px] text-[10px] uppercase font-black tracking-wider ${
                              req.status === 'approved' ? 'bg-emerald-950/30 text-emerald-400' :
                              req.status === 'pending' ? 'bg-amber-950/30 text-amber-400' :
                              'bg-rose-950/30 text-rose-400'
                            }`}>
                              {req.status}
                            </span>
                          </td>
                          <td className="py-3.5">
                            <Link to="/customer/requests" className="text-emerald-600 dark:text-emerald-400 hover:underline flex items-center gap-0.5">
                              Track <ExternalLink size={10} />
                            </Link>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>

          {/* Service Alerts feed */}
          <div className="bg-card border border-border p-6 rounded-3xl shadow-sm space-y-4">
            <div className="flex items-center gap-2 border-b border-border pb-3">
              <Bell size={16} className="text-emerald-600 dark:text-emerald-400" />
              <h3 className="text-sm font-bold text-foreground uppercase tracking-wider">Service Alerts</h3>
            </div>
            <div className="space-y-4 max-h-72 overflow-y-auto pr-1 scrollbar-none">
              {notifications.length === 0 ? (
                <p className="text-center py-8 text-xs text-slate-400 font-bold">No active service notices.</p>
              ) : (
                notifications.map(n => (
                  <div key={n.id} className="text-[11px] flex flex-col space-y-1 pb-3 border-b border-border last:border-0 last:pb-0">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-foreground">{n.title}</span>
                      <span className="text-[9px] text-muted-foreground">{new Date(n.createdAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' })}</span>
                    </div>
                    <p className="text-muted-foreground leading-normal font-semibold">{n.message}</p>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* ── STATE 2: APPROVED TENANT HUB ───────────────────────────────── */}
      {hasAssignment && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
          
          {/* Left Column - Core Metrics */}
          <div className="lg:col-span-2 space-y-6">
            
            {/* 1. My Apartment Unit details */}
            <div className="bg-card border border-border rounded-3xl overflow-hidden shadow-sm transition-colors duration-300">
              <div className="p-6 border-b border-border bg-emerald-500/5 dark:bg-emerald-950/20 flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-colors">
                <div className="space-y-1">
                  <span className="text-[9px] font-black bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 px-2.5 py-1 rounded-xl uppercase tracking-wider">
                    My Lease Unit
                  </span>
                  <h2 className="text-lg font-black text-foreground mt-1.5">{assignedApt.name}</h2>
                  <p className="text-xs text-muted-foreground font-semibold">{assignedApt.address}</p>
                </div>
                <div className="text-left sm:text-right">
                  <span className="text-[10px] text-muted-foreground block font-bold uppercase tracking-wider">Monthly Rent</span>
                  <span className="text-2xl font-black text-emerald-600 dark:text-emerald-400">
                    ₹{assignedRoom.rentAmount.toLocaleString('en-IN')}
                  </span>
                </div>
              </div>
              <div className="p-6 grid grid-cols-3 gap-4 text-center">
                <div className="border-r border-border">
                  <span className="text-[9px] font-black text-muted-foreground uppercase tracking-wider block">Assigned Unit</span>
                  <span className="text-base font-black text-foreground block mt-1">Room {assignedRoom.roomNumber}</span>
                </div>
                <div className="border-r border-border">
                  <span className="text-[9px] font-black text-muted-foreground uppercase tracking-wider block">Security Deposit</span>
                  <span className="text-base font-black text-foreground block mt-1">₹{(assignedRoom.rentAmount * 2).toLocaleString('en-IN')}</span>
                </div>
                <div>
                  <span className="text-[9px] font-black text-muted-foreground uppercase tracking-wider block">Grace Period</span>
                  <span className="text-base font-black text-foreground block mt-1">5 Days</span>
                </div>
              </div>
            </div>

            {/* 2. Rent Billing & Electricity Meter status */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Rent Payment Status */}
              <div className="bg-card border border-border p-6 rounded-3xl shadow-sm space-y-4 text-left">
                <div className="flex items-center justify-between border-b border-border pb-3">
                  <h4 className="text-xs font-black text-foreground uppercase tracking-wider flex items-center gap-1.5">
                    <CreditCard size={15} className="text-emerald-500" /> Rent Statement
                  </h4>
                  {payments[0] && (
                    <span className={`text-[9px] px-2 py-0.5 rounded font-black uppercase tracking-wider ${
                      payments[0].status === 'paid' ? 'bg-emerald-950/30 text-emerald-400' : 'bg-rose-950/30 text-rose-400'
                    }`}>
                      {payments[0].status}
                    </span>
                  )}
                </div>
                {payments[0] ? (
                  <div className="space-y-3">
                    <div className="flex justify-between items-center text-xs">
                      <span className="text-muted-foreground font-bold">Billing Cycle:</span>
                      <span className="text-foreground font-extrabold">{payments[0].billingMonth}</span>
                    </div>
                    <div className="flex justify-between items-center text-xs">
                      <span className="text-muted-foreground font-bold">Amount Due:</span>
                      <span className="text-foreground font-extrabold">₹{payments[0].amount.toLocaleString('en-IN')}</span>
                    </div>
                    <div className="flex justify-between items-center text-xs">
                      <span className="text-muted-foreground font-bold">Due Date:</span>
                      <span className="text-foreground font-extrabold">{new Date(payments[0].dueDate).toLocaleDateString('en-IN')}</span>
                    </div>
                  </div>
                ) : (
                  <p className="text-xs text-muted-foreground">No current rent invoices on record.</p>
                )}
                {payments[0]?.status !== 'paid' && (
                  <button 
                    onClick={() => navigate('/customer/rent')}
                    className="w-full mt-2 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl transition-all"
                  >
                    Pay Rent Amount
                  </button>
                )}
              </div>

              {/* Electricity Utilities Status */}
              <div className="bg-card border border-border p-6 rounded-3xl shadow-sm space-y-4 text-left">
                <div className="flex items-center justify-between border-b border-border pb-3">
                  <h4 className="text-xs font-black text-foreground uppercase tracking-wider flex items-center gap-1.5">
                    <Zap size={15} className="text-amber-500" /> Utility Bill
                  </h4>
                  {bills[0] && (
                    <span className={`text-[9px] px-2 py-0.5 rounded font-black uppercase tracking-wider ${
                      bills[0].status === 'paid' ? 'bg-emerald-950/30 text-emerald-400' : 'bg-rose-950/30 text-rose-400'
                    }`}>
                      {bills[0].status}
                    </span>
                  )}
                </div>
                {bills[0] ? (
                  <div className="space-y-2">
                    <div className="grid grid-cols-2 gap-2 text-[10px] text-muted-foreground font-semibold">
                      <div>
                        <span>Prev Reading:</span>
                        <span className="text-foreground font-bold block">{bills[0].previousReading} Unit</span>
                      </div>
                      <div>
                        <span>Curr Reading:</span>
                        <span className="text-foreground font-bold block">{bills[0].currentReading} Unit</span>
                      </div>
                    </div>
                    <div className="flex justify-between items-center text-xs border-t border-border/50 pt-2">
                      <span className="text-muted-foreground font-bold">Units Consumed:</span>
                      <span className="text-foreground font-extrabold">{bills[0].unitsConsumed} × ₹12</span>
                    </div>
                    <div className="flex justify-between items-center text-xs">
                      <span className="text-muted-foreground font-bold">Total Bill Amount:</span>
                      <span className="text-foreground font-extrabold">₹{bills[0].totalAmount.toLocaleString('en-IN')}</span>
                    </div>
                  </div>
                ) : (
                  <p className="text-xs text-muted-foreground">No electricity readings recorded.</p>
                )}
                {bills[0]?.status !== 'paid' && (
                  <button 
                    onClick={() => navigate('/customer/electricity')}
                    className="w-full mt-1.5 py-2 bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold rounded-xl transition-all"
                  >
                    Settle Utility Dues
                  </button>
                )}
              </div>
            </div>

            {/* 3. Payment history log */}
            <div className="bg-card border border-border rounded-3xl p-6 shadow-sm space-y-4">
              <div className="border-b border-border pb-3">
                <h3 className="text-sm font-bold text-foreground uppercase tracking-wider">Recent Transactions Log</h3>
                <p className="text-xs text-muted-foreground mt-0.5">Verification receipts for utilities and apartment rentals.</p>
              </div>

              {payments.length === 0 && bills.length === 0 ? (
                <p className="text-center py-8 text-xs text-slate-400 font-bold">No transactions recorded.</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="border-b border-border text-muted-foreground uppercase font-bold tracking-wider">
                        <th className="pb-3 pr-4">Billing Month</th>
                        <th className="pb-3 pr-4">Type</th>
                        <th className="pb-3 pr-4">Amount</th>
                        <th className="pb-3 pr-4">Status</th>
                        <th className="pb-3">Receipt</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border text-foreground font-bold">
                      {/* Interleave payments and bills */}
                      {[
                        ...payments.map(p => ({ ...p, docType: 'rent' as const })),
                        ...bills.map(b => ({ ...b, docType: 'electricity' as const, amount: b.totalAmount, billingMonth: b.billingMonth }))
                      ]
                        .sort((a,b) => b.billingMonth.localeCompare(a.billingMonth))
                        .slice(0, 4)
                        .map((item, idx) => (
                          <tr key={idx} className="hover:bg-table-row-hover/30">
                            <td className="py-3.5 pr-4">{item.billingMonth}</td>
                            <td className="py-3.5 pr-4 uppercase text-[10px] tracking-wide">
                              <span className={`inline-block px-2 py-0.5 rounded-[6px] font-black ${
                                item.docType === 'rent' ? 'bg-blue-500/10 text-blue-500' : 'bg-amber-500/10 text-amber-500'
                              }`}>
                                {item.docType}
                              </span>
                            </td>
                            <td className="py-3.5 pr-4">₹{item.amount.toLocaleString('en-IN')}</td>
                            <td className="py-3.5 pr-4">
                              <span className={`inline-block px-2 py-0.5 rounded-[6px] text-[10px] uppercase font-black tracking-wider ${
                                item.status === 'paid' ? 'bg-emerald-950/30 text-emerald-400' : 'bg-rose-950/30 text-rose-400'
                              }`}>
                                {item.status}
                              </span>
                            </td>
                            <td className="py-3.5">
                              {item.status === 'paid' ? (
                                <button 
                                  onClick={() => {
                                    if (item.docType === 'rent') {
                                      exportRentReceiptPDF(item as Payment, assignedApt.name);
                                    } else {
                                      exportElectricityBillPDF(item as ElectricityBill, assignedApt.name, ownerInfo?.displayName || 'John Owner');
                                    }
                                  }}
                                  className="p-1 hover:bg-slate-100 dark:hover:bg-slate-800 text-emerald-500 rounded-lg transition-colors"
                                  title="Download Receipt"
                                >
                                  <Download size={14} />
                                </button>
                              ) : (
                                <span className="text-[10px] text-muted-foreground font-semibold">Unsettled</span>
                              )}
                            </td>
                          </tr>
                        ))
                      }
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* 4. Document Vault & Rental Agreement */}
            <div className="bg-card border border-border p-6 rounded-3xl shadow-sm space-y-4">
              <div className="border-b border-border pb-3">
                <h3 className="text-sm font-bold text-foreground uppercase tracking-wider">Lease Documents & Vault</h3>
                <p className="text-xs text-muted-foreground mt-0.5">Rental agreements, credentials, and verification logs.</p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="border border-border p-4 rounded-2xl flex items-center justify-between bg-slate-50/40 dark:bg-slate-900/10">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-purple-50 dark:bg-purple-950/20 text-purple-650 flex items-center justify-center">
                      <FileText size={20} />
                    </div>
                    <div>
                      <h4 className="text-xs font-bold text-foreground">Lease Agreement Contract</h4>
                      <p className="text-[9px] text-muted-foreground font-semibold">Verification Stamped PDF</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button 
                      onClick={() => setPreviewDocName('Rental Lease Agreement')}
                      className="p-1.5 hover:bg-slate-100 dark:hover:bg-slate-800 text-muted-foreground rounded-lg transition-colors"
                      title="View"
                    >
                      <Eye size={13} />
                    </button>
                    <button 
                      onClick={() => exportAgreementPDF(user, assignedRoom, assignedApt, ownerInfo?.displayName || 'John Owner')}
                      className="p-1.5 hover:bg-slate-100 dark:hover:bg-slate-800 text-muted-foreground rounded-lg transition-colors"
                      title="Download"
                    >
                      <Download size={13} />
                    </button>
                  </div>
                </div>

                <div className="border border-border p-4 rounded-2xl flex items-center justify-between bg-slate-50/40 dark:bg-slate-900/10">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-blue-50 dark:bg-blue-950/20 text-blue-600 flex items-center justify-center">
                      <FileText size={20} />
                    </div>
                    <div>
                      <h4 className="text-xs font-bold text-foreground">Aadhaar Card Proof</h4>
                      <p className="text-[9px] text-muted-foreground font-semibold">Government UID Verified</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button 
                      onClick={() => setPreviewDocName('Aadhaar Card')}
                      className="p-1.5 hover:bg-slate-100 dark:hover:bg-slate-800 text-muted-foreground rounded-lg transition-colors"
                      title="View"
                    >
                      <Eye size={13} />
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* 5. Complaints and Support Log */}
            <div className="bg-card border border-border p-6 rounded-3xl shadow-sm space-y-4">
              <div className="flex justify-between items-center border-b border-border pb-3">
                <div>
                  <h3 className="text-sm font-bold text-foreground uppercase tracking-wider">Maintenance & Support</h3>
                  <p className="text-xs text-muted-foreground mt-0.5">Tickets registered for plumbing, utilities, or unit fixes.</p>
                </div>
                <Link 
                  to="/customer/complaints"
                  className="px-3.5 py-1.5 bg-red-650 hover:bg-red-700 text-white text-xs font-bold rounded-xl transition-all"
                >
                  Raise Ticket
                </Link>
              </div>

              {complaints.length === 0 ? (
                <p className="text-center py-6 text-xs text-slate-400 font-bold">No active complaints on record.</p>
              ) : (
                <div className="space-y-3">
                  {complaints.slice(0, 2).map(c => (
                    <div key={c.id} className="border border-border p-4 rounded-2xl flex items-center justify-between hover:bg-slate-50/20 dark:hover:bg-slate-900/10">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <h4 className="text-xs font-bold text-foreground">{c.title}</h4>
                          <span className={`text-[9px] px-2 py-0.5 rounded uppercase font-black ${
                            c.priority === 'high' ? 'bg-red-950/30 text-rose-450' : 'bg-slate-800 text-slate-400'
                          }`}>
                            {c.priority}
                          </span>
                        </div>
                        <p className="text-[10px] text-muted-foreground font-semibold">
                          Category: {c.category.toUpperCase()} • Logged: {new Date(c.createdAt).toLocaleDateString()}
                        </p>
                      </div>
                      <span className={`text-[9px] px-2.5 py-1 rounded-[6px] uppercase font-black ${
                        c.status === 'resolved' ? 'bg-emerald-950/30 text-emerald-400' :
                        c.status === 'in-progress' ? 'bg-amber-950/30 text-amber-400' :
                        'bg-slate-800 text-slate-450'
                      }`}>
                        {c.status}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

          </div>

          {/* Right Column - Owner Info & Actions */}
          <div className="space-y-6">
            
            {/* 1. Owner Details */}
            {ownerInfo && (
              <div className="bg-card border border-border p-6 rounded-3xl shadow-sm text-center space-y-4">
                <div className="w-16 h-16 mx-auto bg-emerald-50 dark:bg-emerald-950/20 text-emerald-600 dark:text-emerald-400 rounded-full flex items-center justify-center font-black text-xl shadow-inner border border-emerald-500/10">
                  {ownerInfo.displayName.split(' ').map(n=>n[0]).join('')}
                </div>
                <div className="space-y-1">
                  <h3 className="font-extrabold text-foreground text-sm tracking-tight">{ownerInfo.displayName}</h3>
                  <p className="text-[10px] text-muted-foreground font-bold uppercase tracking-wider">Property Manager / Owner</p>
                </div>
                
                <div className="space-y-2 border-t border-border pt-4 text-xs font-semibold text-foreground text-left">
                  <a href={`mailto:${ownerInfo.email}`} className="flex items-center gap-2 p-2 hover:bg-slate-50 dark:hover:bg-slate-900 rounded-xl transition-all">
                    <Mail size={14} className="text-muted-foreground" />
                    <span className="truncate">{ownerInfo.email}</span>
                  </a>
                  <a href={`tel:${ownerInfo.phoneNumber}`} className="flex items-center gap-2 p-2 hover:bg-slate-50 dark:hover:bg-slate-900 rounded-xl transition-all">
                    <Phone size={14} className="text-muted-foreground" />
                    <span>{ownerInfo.phoneNumber}</span>
                  </a>
                </div>
              </div>
            )}

            {/* 2. Quick Actions Panel */}
            <div className="bg-card border border-border p-6 rounded-3xl shadow-sm space-y-3">
              <h3 className="text-xs font-black text-foreground uppercase tracking-wider border-b border-border pb-2">Quick Actions</h3>
              <div className="grid grid-cols-2 gap-2">
                <Link 
                  to="/customer/rent"
                  className="p-3 bg-slate-50/50 hover:bg-slate-100 dark:bg-slate-900/30 dark:hover:bg-slate-900/60 border border-border rounded-xl text-center font-bold text-xs flex flex-col items-center gap-1.5 transition-all text-foreground"
                >
                  <CreditCard size={16} className="text-emerald-500" />
                  <span>Pay Rent</span>
                </Link>
                <Link 
                  to="/customer/complaints"
                  className="p-3 bg-slate-50/50 hover:bg-slate-100 dark:bg-slate-900/30 dark:hover:bg-slate-900/60 border border-border rounded-xl text-center font-bold text-xs flex flex-col items-center gap-1.5 transition-all text-foreground"
                >
                  <MessageSquare size={16} className="text-red-500" />
                  <span>Complaint</span>
                </Link>
                <button 
                    onClick={() => {
                      if (payments.filter(p=>p.status==='paid')[0]) {
                        exportRentReceiptPDF(payments.filter(p=>p.status==='paid')[0], assignedApt.name);
                      } else {
                        alert("No paid rent invoices on record to download receipt.");
                      }
                    }}
                  className="p-3 bg-slate-50/50 hover:bg-slate-100 dark:bg-slate-900/30 dark:hover:bg-slate-900/60 border border-border rounded-xl text-center font-bold text-xs flex flex-col items-center gap-1.5 transition-all text-foreground"
                >
                  <Download size={16} className="text-blue-500" />
                  <span>Receipt</span>
                </button>
                <a 
                  href={`mailto:${ownerInfo?.email || 'support@sams.com'}`}
                  className="p-3 bg-slate-50/50 hover:bg-slate-100 dark:bg-slate-900/30 dark:hover:bg-slate-900/60 border border-border rounded-xl text-center font-bold text-xs flex flex-col items-center gap-1.5 transition-all text-foreground"
                >
                  <Send size={16} className="text-indigo-500" />
                  <span>Email Owner</span>
                </a>
              </div>
            </div>

            {/* 3. Service Alerts Feed */}
            <div className="bg-card border border-border p-6 rounded-3xl shadow-sm space-y-4">
              <div className="flex items-center gap-2 border-b border-border pb-3">
                <Bell size={16} className="text-emerald-600 dark:text-emerald-400" />
                <h3 className="text-sm font-bold text-foreground uppercase tracking-wider">Service Alerts</h3>
              </div>
              <div className="space-y-4 max-h-72 overflow-y-auto pr-1 scrollbar-none">
                {notifications.length === 0 ? (
                  <p className="text-center py-8 text-xs text-slate-400 font-bold">No active service notices.</p>
                ) : (
                  notifications.map(n => (
                    <div key={n.id} className="text-[11px] flex flex-col space-y-1 pb-3 border-b border-border last:border-0 last:pb-0">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-foreground">{n.title}</span>
                        <span className="text-[9px] text-muted-foreground">{new Date(n.createdAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' })}</span>
                      </div>
                      <p className="text-muted-foreground leading-normal font-semibold">{n.message}</p>
                    </div>
                  ))
                )}
              </div>
            </div>

          </div>

        </div>
      )}

      {/* ── DOCUMENT PREVIEW VAULT MODAL ────────────────────────────────── */}
      {previewDocName && (
        <DocumentViewer
          isOpen={!!previewDocName}
          onClose={() => setPreviewDocName(null)}
          docName={previewDocName}
          docType={previewDocName === 'Rental Lease Agreement' ? 'lease' : 'id_proof'}
          fileUrl={null}
          status="Verified"
          customer={user}
          room={assignedRoom}
          apartment={assignedApt}
          ownerName={ownerInfo?.displayName || 'John Owner'}
        />
      )}

    </div>
  );
};
