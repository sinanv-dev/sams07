import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { getUsers, getRooms, getApartments, getPayments, getElectricityBills, getComplaints } from '../../firebase/db';
import { UserProfile, Room, Apartment, Payment, ElectricityBill, Complaint } from '../../types';
import { 
  ArrowLeft, ChevronRight, Mail, Phone, Building2, CreditCard, Zap, 
  AlertCircle, FileText, User, Calendar, MapPin, FileUp, CheckCircle, 
  Trash2, Download, Eye, Clock, ShieldCheck, RefreshCw, Printer
} from 'lucide-react';
import { 
  exportCustomerReportPDF, 
  exportRentReceiptPDF, 
  exportElectricityBillPDF,
  exportAgreementPDF,
  exportCustomerDocumentExport,
  exportMonthlyRentReportPDF
} from '../../utils/exportUtils';

import { DocumentViewer } from '../../components/common/DocumentViewer';

interface MockDoc {
  name: string;
  type: string;
  status: 'Verified' | 'Pending' | 'Missing';
  uploadDate: string;
  optional?: boolean;
  fileSize?: string;
  fileUrl?: string | null;
}

export const CustomerProfile: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [customer, setCustomer] = useState<UserProfile | null>(null);
  const [room, setRoom] = useState<Room | null>(null);
  const [apartment, setApartment] = useState<Apartment | null>(null);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [bills, setBills] = useState<ElectricityBill[]>([]);
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'overview' | 'rent' | 'electricity' | 'documents' | 'complaints' | 'payments' | 'timeline'>('overview');
  
  // PDF download loading states
  const [downloadingReport, setDownloadingReport] = useState(false);
  const [downloadingAgreement, setDownloadingAgreement] = useState(false);
  const [downloadingReceiptId, setDownloadingReceiptId] = useState<string | null>(null);
  const [downloadingBillId, setDownloadingBillId] = useState<string | null>(null);

  // Simulation for document uploads
  const [customerDocs, setCustomerDocs] = useState<MockDoc[]>([]);

  useEffect(() => {
    loadData();
  }, [id, user]);

  const loadData = async () => {
    if (!user || !id) return;
    setLoading(true);
    try {
      const [allUsers, allRooms, allApts, allPayments, allBills, allComplaints] = await Promise.all([
        getUsers(),
        getRooms(),
        getApartments(),
        getPayments(),
        getElectricityBills(),
        getComplaints()
      ]);

      const cust = allUsers.find(u => u.uid === id);
      if (!cust) {
        navigate('/owner/customers');
        return;
      }

      setCustomer(cust);
      const rm = allRooms.find(r => r.currentCustomerId === id);
      setRoom(rm || null);

      if (rm) {
        setApartment(allApts.find(a => a.id === rm.apartmentId) || null);
      }

      // Load payments, bills, and complaints associated
      setPayments(allPayments.filter(p => p.customerId === id && p.type === 'rent').sort((a,b) => b.dueDate.localeCompare(a.dueDate)));
      setBills(allBills.filter(b => b.customerId === id).sort((a,b) => b.billingMonth.localeCompare(a.billingMonth)));
      setComplaints(allComplaints.filter(c => c.customerId === id).sort((a,b) => b.createdAt - a.createdAt));

      // Load simulated document status
      const savedDocs = localStorage.getItem(`sams_customer_docs_${id}`);
      if (savedDocs) {
        setCustomerDocs(JSON.parse(savedDocs));
      } else {
        const initialDocs: MockDoc[] = [
          { name: 'Rental Lease Agreement', type: 'Lease', status: 'Verified', uploadDate: '01 Jun 2026', fileSize: '1.2 MB' },
          { name: 'Aadhaar Card', type: 'ID Proof', status: 'Verified', uploadDate: '28 May 2026', fileSize: '850 KB' },
          { name: 'PAN Card', type: 'ID Proof', status: 'Verified', uploadDate: '28 May 2026', optional: true, fileSize: '620 KB' },
          { name: 'Passport', type: 'ID Proof', status: 'Missing', uploadDate: '—', optional: true },
          { name: 'Customer Photo', type: 'Photo', status: 'Verified', uploadDate: '28 May 2026', fileSize: '150 KB' },
          { name: 'Police Verification Form', type: 'Verification', status: 'Pending', uploadDate: '02 Jun 2026', optional: true, fileSize: '430 KB' },
          { name: 'Other Support Documents', type: 'Other', status: 'Missing', uploadDate: '—', optional: true }
        ];
        setCustomerDocs(initialDocs);
        localStorage.setItem(`sams_customer_docs_${id}`, JSON.stringify(initialDocs));
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleDocumentAction = (index: number, action: 'upload' | 'replace' | 'delete') => {
    const updated = [...customerDocs];
    if (action === 'delete') {
      updated[index].status = 'Missing';
      updated[index].uploadDate = '—';
      updated[index].fileSize = undefined;
      updated[index].fileUrl = null;
      setCustomerDocs(updated);
      localStorage.setItem(`sams_customer_docs_${id}`, JSON.stringify(updated));
    } else {
      const fileInput = document.createElement('input');
      fileInput.type = 'file';
      fileInput.accept = 'image/*,application/pdf';
      fileInput.onchange = (e) => {
        const file = (e.target as HTMLInputElement).files?.[0];
        if (file) {
          const reader = new FileReader();
          reader.onloadend = () => {
            const base64data = reader.result as string;
            updated[index].status = 'Verified';
            updated[index].uploadDate = new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
            updated[index].fileSize = `${Math.round(file.size / 1024)} KB`;
            updated[index].fileUrl = base64data;
            setCustomerDocs(updated);
            localStorage.setItem(`sams_customer_docs_${id}`, JSON.stringify(updated));
          };
          reader.readAsDataURL(file);
        }
      };
      fileInput.click();
    }
  };

  // Mock document preview popup
  const [previewDoc, setPreviewDoc] = useState<string | null>(null);

  // Customer Report PDF Download
  const handleDownloadReport = () => {
    if (!customer) return;
    setDownloadingReport(true);
    setTimeout(() => {
      exportCustomerReportPDF(
        customer, 
        room, 
        apartment, 
        payments, 
        bills, 
        complaints, 
        user?.displayName || 'SAMS Operator'
      );
      setDownloadingReport(false);
    }, 1000);
  };

  const handleDownloadAgreement = () => {
    if (!room || !apartment) return;
    setDownloadingAgreement(true);
    setTimeout(() => {
      exportAgreementPDF(customer, room, apartment, user?.displayName || 'John Owner');
      setDownloadingAgreement(false);
    }, 800);
  };

  const handleDownloadReceipt = async (payment: Payment) => {
    if (!apartment) return;
    setDownloadingReceiptId(payment.id);
    try {
      await exportRentReceiptPDF(payment, apartment.name, 0);
    } catch (e) {
      console.error(e);
    }
    setDownloadingReceiptId(null);
  };

  const handleDownloadBill = (bill: ElectricityBill) => {
    if (!apartment) return;
    setDownloadingBillId(bill.id);
    setTimeout(() => {
      exportElectricityBillPDF(bill, apartment.name, user?.displayName || 'SAMS Owner');
      setDownloadingBillId(null);
    }, 800);
  };

  if (loading) {
    return (
      <div className="h-96 flex items-center justify-center">
        <div className="w-10 h-10 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!customer) return null;

  // Derive static CRM fields
  const mockCRM = {
    customerID: `CUST-2026-${customer.uid.toUpperCase().slice(-4)}`,
    emergencyContact: customer.uid === 'customer-alex-id' ? 'Sarah Customer (+91 98765 43211 - Spouse)' : 'John Customer (+91 91234 56780 - Father)',
    dob: customer.uid === 'customer-alex-id' ? '15th August 1995' : '22nd November 1992',
    occupation: customer.uid === 'customer-alex-id' ? 'Software Engineer' : 'Data Analyst',
    permAddress: customer.uid === 'customer-alex-id' 
      ? 'Plot 45, Sector 4, HSR Layout, Bengaluru, Karnataka, 560102' 
      : 'House 12, Park Street, Kolkata, West Bengal, 700016',
    block: customer.uid === 'customer-alex-id' ? 'A' : 'B',
    floor: customer.uid === 'customer-alex-id' ? '1st Floor' : '2nd Floor',
    bookingDate: '20 May 2026',
    leaseStart: '01 Jun 2026',
    leaseEnd: '31 May 2027',
    securityDeposit: room ? room.rentAmount * 2 : 0,
    photoUrl: customer.uid === 'customer-alex-id' 
      ? 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&auto=format&fit=crop&q=80' 
      : 'https://images.unsplash.com/photo-1570295999919-56ceb5ecca61?w=150&auto=format&fit=crop&q=80'
  };

  return (
    <div className="space-y-6">
      {/* ── BREADCRUMBS & BACK BUTTON ────────────────────────────────────── */}
      <div className="flex flex-col gap-2">
        <button
          onClick={() => navigate(-1)}
          className="inline-flex items-center text-xs font-bold text-muted-foreground hover:text-slate-800 dark:hover:text-slate-200 transition-colors w-fit"
        >
          <ArrowLeft size={14} className="mr-1" /> Back
        </button>

        <div className="flex items-center gap-1.5 text-xs font-semibold text-muted-foreground">
          <span>Owner</span>
          <ChevronRight size={12} />
          <Link to="/owner/customers" className="hover:underline">Customer Records</Link>
          <ChevronRight size={12} />
          <span className="text-foreground font-bold">{customer.displayName}</span>
        </div>
      </div>

      {/* ── CRM PROFILE HEADER BLOCK ─────────────────────────────────────── */}
      <div className="bg-card border border-border rounded-3xl p-6 shadow-sm flex flex-col xl:flex-row xl:items-center justify-between gap-6">
        <div className="flex flex-col sm:flex-row items-center sm:items-start gap-5">
          <div className="relative">
            <img 
              src={mockCRM.photoUrl} 
              alt={customer.displayName} 
              className="w-20 h-20 rounded-2xl object-cover border-2 border-emerald-500 shadow-md"
            />
            <span className="absolute -bottom-1 -right-1 w-4 h-4 bg-emerald-500 border-2 border-white dark:border-slate-900 rounded-full" />
          </div>

          <div className="space-y-2 text-center sm:text-left">
            <div className="flex flex-col sm:flex-row sm:items-center gap-2">
              <h1 className="text-2xl font-black text-foreground tracking-tight">{customer.displayName}</h1>
              <div className="flex items-center justify-center gap-1.5">
                <span className="inline-flex items-center text-[10px] px-2 py-0.5 rounded-full font-bold uppercase bg-emerald-50 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-450 border border-emerald-250">
                  Active
                </span>
                <span className="text-xs font-semibold text-muted-foreground">({mockCRM.customerID})</span>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-y-1.5 gap-x-4 text-xs font-medium text-muted-foreground">
              <span className="flex items-center gap-1.5"><Mail size={13} className="text-slate-400" /> {customer.email}</span>
              <span className="flex items-center gap-1.5"><Phone size={13} className="text-slate-400" /> {customer.phoneNumber || 'No phone'}</span>
              {room && apartment ? (
                <span className="flex items-center gap-1.5">
                  <Building2 size={13} className="text-slate-400" />
                  <Link to={`/owner/rooms/${room.id}`} className="text-blue-600 dark:text-blue-400 font-bold hover:underline">
                    Room {room.roomNumber} ({apartment.name})
                  </Link>
                </span>
              ) : (
                <span className="flex items-center gap-1.5"><Building2 size={13} className="text-slate-400" /> Unassigned</span>
              )}
              <span className="flex items-center gap-1.5"><Calendar size={13} className="text-slate-400" /> Move-in: {mockCRM.leaseStart}</span>
              <span className="flex items-center gap-1.5"><ShieldCheck size={13} className="text-slate-400" /> Agreement: Active</span>
            </div>
          </div>
        </div>

        {/* Action buttons */}
        <div className="flex flex-wrap items-center gap-2 xl:self-center">
          <button 
            onClick={() => setPreviewDoc('Rental Lease Agreement')}
            className="flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-bold bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 rounded-xl transition-all"
          >
            <Eye size={14} /> View Agreement
          </button>
          <button 
            onClick={handleDownloadAgreement}
            disabled={downloadingAgreement}
            className="flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-bold bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 rounded-xl transition-all"
          >
            {downloadingAgreement ? <RefreshCw size={14} className="animate-spin" /> : <Download size={14} />} Download Agreement
          </button>
          <button
            onClick={handleDownloadReport}
            disabled={downloadingReport}
            className="flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-bold bg-emerald-500 hover:bg-emerald-600 dark:bg-emerald-600 dark:hover:bg-emerald-700 text-white rounded-xl shadow-sm transition-all"
          >
            {downloadingReport ? <RefreshCw size={14} className="animate-spin" /> : <Printer size={14} />} Download Report (PDF)
          </button>
        </div>
      </div>

      {/* ── TAB SELECTOR BAR ─────────────────────────────────────────────── */}
      <div className="flex overflow-x-auto gap-1.5 pb-1 border-b border-border scrollbar-none">
        {[
          { id: 'overview', label: 'Overview', icon: User },
          { id: 'rent', label: 'Rent', icon: CreditCard },
          { id: 'electricity', label: 'Electricity', icon: Zap },
          { id: 'documents', label: 'Documents', icon: FileText },
          { id: 'complaints', label: 'Complaints', icon: AlertCircle },
          { id: 'payments', label: 'Payments', icon: CreditCard },
          { id: 'timeline', label: 'Timeline', icon: Clock }
        ].map(tab => {
          const Icon = tab.icon;
          const isSelected = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`flex items-center gap-2 px-4 py-2.5 text-xs font-bold rounded-xl whitespace-nowrap transition-all ${
                isSelected 
                  ? 'bg-emerald-600 text-white shadow-sm'
                  : 'text-slate-400 dark:text-slate-400 hover:bg-card hover:text-slate-200'
              }`}
            >
              <Icon size={14} />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* ── TAB PANEL PANELS ─────────────────────────────────────────────── */}
      <div className="bg-card border border-border rounded-3xl p-6 shadow-sm">
        
        {/* 1. OVERVIEW TAB PANEL */}
        {activeTab === 'overview' && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              
              {/* Personal Details */}
              <div className="space-y-4">
                <h3 className="text-sm font-bold uppercase tracking-wider text-muted-foreground border-b border-border pb-1">Personal Details</h3>
                <div className="grid grid-cols-2 gap-y-3 text-xs">
                  <div>
                    <p className="text-muted-foreground font-semibold mb-0.5">Full Name</p>
                    <p className="font-bold text-foreground">{customer.displayName}</p>
                  </div>
                  <div>
                    <p className="text-muted-foreground font-semibold mb-0.5">Customer ID</p>
                    <p className="font-bold text-foreground">{mockCRM.customerID}</p>
                  </div>
                  <div>
                    <p className="text-muted-foreground font-semibold mb-0.5">Phone Number</p>
                    <p className="font-bold text-foreground">{customer.phoneNumber || 'N/A'}</p>
                  </div>
                  <div>
                    <p className="text-muted-foreground font-semibold mb-0.5">Email Address</p>
                    <p className="font-bold text-foreground">{customer.email}</p>
                  </div>
                  <div>
                    <p className="text-muted-foreground font-semibold mb-0.5">Date of Birth</p>
                    <p className="font-bold text-slate-850 dark:text-slate-200">{mockCRM.dob}</p>
                  </div>
                  <div>
                    <p className="text-muted-foreground font-semibold mb-0.5">Occupation</p>
                    <p className="font-bold text-slate-850 dark:text-slate-200">{mockCRM.occupation}</p>
                  </div>
                  <div className="col-span-2">
                    <p className="text-muted-foreground font-semibold mb-0.5">Emergency Contact</p>
                    <p className="font-bold text-slate-850 dark:text-slate-200">{mockCRM.emergencyContact}</p>
                  </div>
                </div>
              </div>

              {/* Lease & Room Details */}
              <div className="space-y-4">
                <h3 className="text-sm font-bold uppercase tracking-wider text-muted-foreground border-b border-border pb-1">Lease Details</h3>
                <div className="grid grid-cols-2 gap-y-3 text-xs">
                  <div>
                    <p className="text-muted-foreground font-semibold mb-0.5">Apartment</p>
                    <p className="font-bold text-slate-850 dark:text-slate-200">{apartment?.name || 'N/A'}</p>
                  </div>
                  <div>
                    <p className="text-muted-foreground font-semibold mb-0.5">Room & Location</p>
                    {room ? (
                      <p className="font-bold text-slate-850 dark:text-slate-200">{mockCRM.floor}, Block {mockCRM.block}, Room {room.roomNumber}</p>
                    ) : (
                      <p className="font-bold text-slate-500">Unassigned</p>
                    )}
                  </div>
                  <div>
                    <p className="text-muted-foreground font-semibold mb-0.5">Booking Date</p>
                    <p className="font-bold text-slate-850 dark:text-slate-200">{mockCRM.bookingDate}</p>
                  </div>
                  <div>
                    <p className="text-muted-foreground font-semibold mb-0.5">Move-in Date</p>
                    <p className="font-bold text-slate-850 dark:text-slate-200">{mockCRM.leaseStart}</p>
                  </div>
                  <div>
                    <p className="text-muted-foreground font-semibold mb-0.5">Agreement Period</p>
                    <p className="font-bold text-slate-850 dark:text-slate-200">{mockCRM.leaseStart} - {mockCRM.leaseEnd}</p>
                  </div>
                  <div>
                    <p className="text-muted-foreground font-semibold mb-0.5">Security Deposit</p>
                    <p className="font-bold text-emerald-650 dark:text-emerald-400">₹{mockCRM.securityDeposit.toLocaleString('en-IN')}</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Addresses */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4 border-t border-border">
              <div>
                <h4 className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground mb-1 flex items-center gap-1"><MapPin size={11}/> Permanent Address</h4>
                <p className="text-xs font-semibold text-foreground leading-relaxed">{mockCRM.permAddress}</p>
              </div>
              <div>
                <h4 className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground mb-1 flex items-center gap-1"><MapPin size={11}/> Current Address</h4>
                <p className="text-xs font-semibold text-foreground leading-relaxed">{room && apartment ? `${apartment.name}, Room ${room.roomNumber}, ${apartment.address}` : '—'}</p>
              </div>
            </div>
          </div>
        )}

        {/* 2. RENT DETAILS TAB PANEL */}
        {activeTab === 'rent' && (
          <div className="space-y-6">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="bg-card p-4 rounded-2xl border border-border">
                <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider mb-1">Monthly Rent</p>
                <p className="text-lg font-black text-foreground">₹{room ? room.rentAmount.toLocaleString('en-IN') : '0'}</p>
              </div>
              <div className="bg-card p-4 rounded-2xl border border-border">
                <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider mb-1">Security Deposit</p>
                <p className="text-lg font-black text-foreground">₹{mockCRM.securityDeposit.toLocaleString('en-IN')}</p>
              </div>
              <div className="bg-card p-4 rounded-2xl border border-border">
                <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider mb-1">Pending Amount</p>
                <p className="text-lg font-black text-red-500">
                  ₹{payments.filter(p => p.status !== 'paid').reduce((s,p) => s + p.amount, 0).toLocaleString('en-IN')}
                </p>
              </div>
              <div className="bg-card p-4 rounded-2xl border border-border">
                <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider mb-1">Late Fees</p>
                <p className="text-lg font-black text-foreground">
                  ₹{payments.filter(p => p.status === 'overdue').length * 100}
                </p>
              </div>
            </div>

            <div className="space-y-3">
              <div className="flex justify-between items-center">
                <h4 className="text-sm font-bold text-foreground">Rent Ledger</h4>
                <button
                  onClick={() => exportMonthlyRentReportPDF(payments, 'Customer_Ledger', apartment ? [apartment] : [])}
                  className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 dark:bg-slate-900 hover:bg-slate-200 dark:hover:bg-slate-800 text-xs font-bold text-foreground rounded-xl transition-all"
                >
                  <Printer size={12}/> Download Rent Report (PDF)
                </button>
              </div>

              {payments.length === 0 ? (
                <p className="text-center py-6 text-xs text-slate-400 font-semibold">No payment entries found.</p>
              ) : (
                <div className="overflow-x-auto border border-border rounded-xl">
                  <table className="w-full text-left">
                    <thead className="bg-input text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                      <tr>
                        <th className="py-2.5 px-4">Billing Month</th>
                        <th className="py-2.5 px-4">Amount</th>
                        <th className="py-2.5 px-4">Due Date</th>
                        <th className="py-2.5 px-4">Payment Status</th>
                        <th className="py-2.5 px-4 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-50 dark:divide-slate-800 text-xs font-semibold text-foreground">
                      {payments.map(p => (
                        <tr key={p.id}>
                          <td className="py-3 px-4">{p.billingMonth}</td>
                          <td className="py-3 px-4 font-bold">₹{p.amount.toLocaleString('en-IN')}</td>
                          <td className="py-3 px-4">{new Date(p.dueDate).toLocaleDateString('en-IN')}</td>
                          <td className="py-3 px-4">
                            <span className={`text-[9px] px-2 py-0.5 rounded font-black uppercase ${
                              p.status === 'paid' ? 'bg-emerald-950/30 text-emerald-400' :
                              p.status === 'overdue' ? 'bg-red-950/30 text-red-400' : 'bg-amber-950/30 text-amber-400'
                            }`}>
                              {p.status}
                            </span>
                          </td>
                          <td className="py-3 px-4 text-right">
                            {p.status === 'paid' && (
                              <button
                                onClick={() => handleDownloadReceipt(p)}
                                disabled={downloadingReceiptId === p.id}
                                className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-600 dark:text-emerald-450 hover:underline"
                              >
                                {downloadingReceiptId === p.id ? <RefreshCw size={10} className="animate-spin" /> : <Download size={10} />}
                                Download Receipt
                              </button>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}

        {/* 3. ELECTRICITY TAB PANEL */}
        {activeTab === 'electricity' && (
          <div className="space-y-6">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="bg-card p-4 rounded-2xl border border-border">
                <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider mb-1">Previous Meter Reading</p>
                <p className="text-lg font-black text-foreground">{bills[0]?.previousReading || 0}</p>
              </div>
              <div className="bg-card p-4 rounded-2xl border border-border">
                <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider mb-1">Current Meter Reading</p>
                <p className="text-lg font-black text-foreground">{bills[0]?.currentReading || 0}</p>
              </div>
              <div className="bg-card p-4 rounded-2xl border border-border">
                <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider mb-1">Units Consumed</p>
                <p className="text-lg font-black text-blue-600 dark:text-blue-400">{bills[0]?.unitsConsumed || 0}</p>
              </div>
              <div className="bg-card p-4 rounded-2xl border border-border">
                <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider mb-1">Rate Per Unit</p>
                <p className="text-lg font-black text-foreground">₹12 per Unit</p>
              </div>
            </div>

            <div className="space-y-3">
              <h4 className="text-sm font-bold text-foreground">Bill History</h4>
              {bills.length === 0 ? (
                <p className="text-center py-6 text-xs text-slate-400 font-semibold">No electricity entries recorded.</p>
              ) : (
                <div className="overflow-x-auto border border-border rounded-xl">
                  <table className="w-full text-left">
                    <thead className="bg-input text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                      <tr>
                        <th className="py-2.5 px-4">Billing Month</th>
                        <th className="py-2.5 px-4">Previous Reading</th>
                        <th className="py-2.5 px-4">Current Reading</th>
                        <th className="py-2.5 px-4">Units Consumed</th>
                        <th className="py-2.5 px-4">Rate Per Unit</th>
                        <th className="py-2.5 px-4">Total Electricity Bill</th>
                        <th className="py-2.5 px-4">Payment Status</th>
                        <th className="py-2.5 px-4 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-50 dark:divide-slate-800 text-xs font-semibold text-foreground">
                      {bills.map(b => (
                        <tr key={b.id}>
                          <td className="py-3 px-4">{b.billingMonth}</td>
                          <td className="py-3 px-4">{b.previousReading}</td>
                          <td className="py-3 px-4">{b.currentReading}</td>
                          <td className="py-3 px-4 font-bold">{b.unitsConsumed}</td>
                          <td className="py-3 px-4">₹{b.ratePerUnit || 12}/Unit</td>
                          <td className="py-3 px-4 font-bold text-foreground">₹{b.totalAmount.toLocaleString('en-IN')}</td>
                          <td className="py-3 px-4">
                            <span className={`text-[9px] px-2 py-0.5 rounded font-black uppercase ${
                              b.status === 'paid' ? 'bg-emerald-950/30 text-emerald-400' : 'bg-amber-950/30 text-amber-400'
                            }`}>
                              {b.status}
                            </span>
                          </td>
                          <td className="py-3 px-4 text-right space-x-2">
                            <Link 
                              to={`/owner/electricity/${b.id}`}
                              className="text-[10px] font-bold text-blue-600 dark:text-blue-400 hover:underline"
                            >
                              View Bill
                            </Link>
                            <button
                              onClick={() => handleDownloadBill(b)}
                              disabled={downloadingBillId === b.id}
                              className="inline-flex items-center gap-1 text-[10px] font-bold text-slate-655 dark:text-slate-400 hover:underline"
                            >
                              {downloadingBillId === b.id ? <RefreshCw size={10} className="animate-spin" /> : <Download size={10} />}
                              Download Bill (PDF)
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
        )}

        {/* 4. DOCUMENTS TAB PANEL */}
        {activeTab === 'documents' && (
          <div className="space-y-6">
            <div>
              <h3 className="text-sm font-bold text-foreground">Documents Vault</h3>
              <p className="text-xs text-muted-foreground mt-0.5">Rental Lease agreement, identification documents, and support records.</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {customerDocs.map((doc, idx) => (
                <div 
                  key={doc.name} 
                  className="flex items-center justify-between p-4 border border-border rounded-2xl bg-slate-50/40 dark:bg-slate-900/20 shadow-inner"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-purple-50 dark:bg-purple-950/40 text-purple-650 dark:text-purple-400 flex items-center justify-center">
                      <FileText size={22} />
                    </div>
                    <div>
                      <div className="flex items-center gap-1.5">
                        <h4 className="text-xs font-bold text-slate-850 dark:text-slate-200">{doc.name}</h4>
                        {doc.optional && (
                          <span className="text-[9px] text-slate-400 font-semibold">(Optional)</span>
                        )}
                      </div>
                      <p className="text-[10px] text-slate-400 font-semibold flex items-center gap-1">
                        <span>Upload Date: {doc.uploadDate}</span>
                        {doc.fileSize && <span>• Size: {doc.fileSize}</span>}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2.5">
                    <span className={`text-[9px] px-2 py-0.5 rounded font-black uppercase border ${
                      doc.status === 'Verified' ? 'bg-emerald-950/30 text-emerald-400 border-emerald-800/40' :
                      doc.status === 'Pending' ? 'bg-amber-950/30 text-amber-400 border-amber-800/40' :
                      'bg-slate-800 text-slate-400 border-slate-700'
                    }`}>
                      {doc.status}
                    </span>

                    {/* Actions */}
                    <div className="flex items-center gap-1">
                      {doc.status !== 'Missing' ? (
                        <>
                          <button 
                            onClick={() => setPreviewDoc(doc.name)}
                            title="View"
                            className="p-1.5 hover:bg-slate-100 dark:hover:bg-slate-800 text-muted-foreground rounded-lg"
                          >
                            <Eye size={13} />
                          </button>
                          <button 
                            onClick={() => exportCustomerDocumentExport(customer, room, apartment, user?.displayName || 'John Owner')}
                            title="Download"
                            className="p-1.5 hover:bg-slate-100 dark:hover:bg-slate-800 text-muted-foreground rounded-lg"
                          >
                            <Download size={13} />
                          </button>
                          <button 
                            onClick={() => handleDocumentAction(idx, 'replace')}
                            title="Replace"
                            className="p-1.5 hover:bg-slate-100 dark:hover:bg-slate-800 text-muted-foreground rounded-lg"
                          >
                            <RefreshCw size={13} />
                          </button>
                        </>
                      ) : (
                        <button 
                          onClick={() => handleDocumentAction(idx, 'upload')}
                          className="flex items-center gap-1 px-2.5 py-1 bg-purple-500 hover:bg-purple-650 text-[10px] font-black text-white rounded-lg transition-all"
                        >
                          <FileUp size={11} /> Upload
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 5. COMPLAINTS TAB PANEL */}
        {activeTab === 'complaints' && (
          <div className="space-y-4">
            <h3 className="text-sm font-bold text-foreground border-b border-border pb-1.5">Complaints</h3>
            {complaints.length === 0 ? (
              <p className="text-center py-6 text-xs text-slate-400 font-semibold">No complaints filed by this customer.</p>
            ) : (
              <div className="space-y-3">
                {complaints.map(c => (
                  <div 
                    key={c.id}
                    className="p-4 border border-border rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <h4 className="text-sm font-bold text-foreground">{c.title}</h4>
                        <span className={`text-[9px] px-2 py-0.5 rounded font-black uppercase ${
                          c.priority === 'high' ? 'bg-red-950/30 text-red-400' : 'bg-slate-800 text-slate-400'
                        }`}>
                          {c.priority}
                        </span>
                      </div>
                      <p className="text-xs text-slate-505 dark:text-slate-400 font-semibold">{c.description}</p>
                      <div className="flex flex-wrap gap-x-4 text-[10px] text-slate-400 font-semibold mt-1">
                        <span>Category: {c.category.toUpperCase()}</span>
                        <span>Created Date: {new Date(c.createdAt).toLocaleDateString()}</span>
                        {c.resolvedAt && <span>Resolved Date: {new Date(c.resolvedAt).toLocaleDateString()}</span>}
                        <span>Assigned Staff: Operations Team</span>
                      </div>
                      {c.ownerNotes && (
                        <p className="text-[10px] text-emerald-700 bg-emerald-50/40 p-2 rounded-lg mt-2 font-bold">
                          Owner Notes: {c.ownerNotes}
                        </p>
                      )}
                    </div>

                    <div className="flex items-center gap-3">
                      <span className={`text-[10px] px-2.5 py-1 rounded-full font-black uppercase tracking-wider ${
                        c.status === 'open' ? 'bg-red-950/30 text-red-400 border border-red-800/40' :
                        c.status === 'in-progress' ? 'bg-amber-950/30 text-amber-400 border border-amber-800/40' :
                        'bg-emerald-950/30 text-emerald-400 border border-emerald-800/40'
                      }`}>
                        {c.status}
                      </span>
                      <Link 
                        to={`/owner/complaints/${c.id}`}
                        className="text-xs font-bold text-blue-600 dark:text-blue-400 hover:underline"
                      >
                        View Details
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* 6. PAYMENTS TAB PANEL */}
        {activeTab === 'payments' && (
          <div className="space-y-4">
            <h3 className="text-sm font-bold text-foreground border-b border-border pb-1.5">Payments</h3>
            
            {payments.length === 0 && bills.length === 0 ? (
              <p className="text-center py-6 text-xs text-slate-400 font-semibold">No payments record found.</p>
            ) : (
              <div className="overflow-x-auto border border-border rounded-2xl">
                <table className="w-full text-left">
                  <thead className="bg-input text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                    <tr>
                      <th className="py-3 px-4">Month</th>
                      <th className="py-3 px-4">Rent</th>
                      <th className="py-3 px-4">Electricity</th>
                      <th className="py-3 px-4">Late Fee</th>
                      <th className="py-3 px-4">Total</th>
                      <th className="py-3 px-4">Payment Method</th>
                      <th className="py-3 px-4">Transaction ID</th>
                      <th className="py-3 px-4">Status</th>
                      <th className="py-3 px-4 text-right">Receipt</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-50 dark:divide-slate-800 text-xs font-semibold text-foreground">
                    {/* Combine rent and electricity logs */}
                    {[
                      ...payments.map(p => ({
                        month: p.billingMonth,
                        rent: p.amount,
                        elec: 0,
                        fee: p.status === 'overdue' ? 100 : 0,
                        total: p.amount + (p.status === 'overdue' ? 100 : 0),
                        method: p.status === 'paid' ? 'NetBanking' : '—',
                        txn: p.status === 'paid' ? `TXN-R-${p.id.slice(-6).toUpperCase()}` : '—',
                        status: p.status,
                        raw: p,
                        isRent: true
                      })),
                      ...bills.map(b => ({
                        month: b.billingMonth,
                        rent: 0,
                        elec: b.totalAmount,
                        fee: 0,
                        total: b.totalAmount,
                        method: b.status === 'paid' ? 'UPI' : '—',
                        txn: b.status === 'paid' ? `TXN-E-${b.id.slice(-6).toUpperCase()}` : '—',
                        status: b.status === 'paid' ? 'paid' : 'pending',
                        raw: b,
                        isRent: false
                      }))
                    ].sort((a,b) => b.month.localeCompare(a.month)).map((row, idx) => (
                      <tr key={idx}>
                        <td className="py-3.5 px-4">{row.month}</td>
                        <td className="py-3.5 px-4 font-bold">₹{row.rent.toLocaleString('en-IN')}</td>
                        <td className="py-3.5 px-4 font-bold">₹{row.elec.toLocaleString('en-IN')}</td>
                        <td className="py-3.5 px-4 text-slate-550">₹{row.fee}</td>
                        <td className="py-3.5 px-4 font-bold text-foreground">₹{row.total.toLocaleString('en-IN')}</td>
                        <td className="py-3.5 px-4 text-slate-550">{row.method}</td>
                        <td className="py-3.5 px-4 text-slate-550">{row.txn}</td>
                        <td className="py-3.5 px-4">
                          <span className={`text-[9px] px-2 py-0.5 rounded font-black uppercase ${
                            row.status === 'paid' ? 'bg-emerald-950/30 text-emerald-400' :
                            row.status === 'overdue' ? 'bg-red-950/30 text-red-400' : 'bg-amber-950/30 text-amber-400'
                          }`}>
                            {row.status}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-right">
                          {row.status === 'paid' && (
                            <button
                              onClick={() => {
                                if (row.isRent) {
                                  handleDownloadReceipt(row.raw as Payment);
                                } else {
                                  handleDownloadBill(row.raw as ElectricityBill);
                                }
                              }}
                              className="text-[10px] font-bold text-emerald-600 dark:text-emerald-450 hover:underline flex items-center gap-1 ml-auto"
                            >
                              <Download size={10} /> Download Receipt
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* 7. ACTIVITY TIMELINE TAB PANEL */}
        {activeTab === 'timeline' && (
          <div className="space-y-6">
            <h3 className="text-sm font-bold text-foreground border-b border-border pb-1.5">Timeline</h3>
            
            <div className="relative pl-6 space-y-6 border-l-2 border-border ml-3">
              {[
                { title: 'Customer Registered', date: '15 May 2026', icon: User, desc: 'Created access profile on SAMS portal.', done: true },
                { title: 'Visit Requested', date: '20 May 2026', icon: Building2, desc: `Requested leasing schedule at Room ${room?.roomNumber || '101'}.`, done: true },
                { title: 'Visit Approved', date: '21 May 2026', icon: CheckCircle, desc: 'Apartment owner confirmed leasing conditions.', done: true },
                { title: 'Room Assigned', date: '25 May 2026', icon: Building2, desc: `Allocated Room ${room?.roomNumber || '101'} at ${apartment?.name || 'Emerald Heights'}.`, done: true },
                { title: 'Agreement Uploaded', date: '01 Jun 2026', icon: FileText, desc: 'Verification lease status marked as active.', done: true },
                { title: 'Moved In', date: '01 Jun 2026', icon: Calendar, desc: 'Checked in with key handover.', done: true },
                { title: 'First Rent Paid', date: '03 Jun 2026', icon: CreditCard, desc: `Paid ₹${room?.rentAmount.toLocaleString('en-IN')} Rent via SAMS Portal.`, done: true },
                { title: 'Electricity Bill Generated', date: '15 Jun 2026', icon: Zap, desc: `Meter read: ${bills[0]?.unitsConsumed || 0} Units consumed.`, done: bills.length > 0 },
                { title: 'Current Status', date: 'Today', icon: ShieldCheck, desc: 'Active customer residing with zero dues.', done: payments.every(p => p.status === 'paid') }
              ].map((step, idx) => {
                const TimelineIcon = step.icon;
                return (
                  <div key={idx} className="relative">
                    <span className={`absolute -left-[35px] top-0.5 w-6 h-6 rounded-full flex items-center justify-center border-2 ${
                      step.done 
                        ? 'bg-emerald-500 border-emerald-500 text-white' 
                        : 'bg-card border-border text-slate-500'
                    }`}>
                      <TimelineIcon size={12} />
                    </span>
                    <div>
                      <div className="flex items-center gap-2">
                        <h4 className="text-xs font-bold text-slate-855 dark:text-slate-200">{step.title}</h4>
                        <span className="text-[10px] text-slate-405 font-semibold">{step.date}</span>
                      </div>
                      <p className="text-[11px] text-muted-foreground font-semibold mt-0.5">{step.desc}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

      </div>

      {/* ── DOCUMENT PREVIEW DIALOG POPUP (SIMULATOR) ──────────────────── */}
      {previewDoc && (
        (() => {
          const activeDoc = customerDocs.find(d => d.name === previewDoc);
          if (!activeDoc) return null;
          return (
            <DocumentViewer
              isOpen={!!previewDoc}
              onClose={() => setPreviewDoc(null)}
              docName={activeDoc.name}
              docType={activeDoc.type.toLowerCase().replace(' ', '_') as any}
              fileUrl={activeDoc.fileUrl || null}
              status={activeDoc.status}
              customer={customer}
              room={room}
              apartment={apartment}
              ownerName={user?.displayName || 'John Owner'}
            />
          );
        })()
      )}
    </div>
  );
};
