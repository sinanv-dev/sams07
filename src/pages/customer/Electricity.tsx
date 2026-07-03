import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { getElectricityBills, updateElectricityBill, getPayments, updatePayment, createNotification } from '../../firebase/db';
import { ElectricityBill } from '../../types';
import { Zap, CheckCircle, Calendar, CreditCard, Loader2 } from 'lucide-react';

export const CustomerElectricity: React.FC = () => {
  const { user } = useAuth();
  const [bills, setBills] = useState<ElectricityBill[]>([]);
  const [loading, setLoading] = useState(true);

  // Simulated Payment Modal states
  const [showModal, setShowModal] = useState(false);
  const [selectedBill, setSelectedBill] = useState<ElectricityBill | null>(null);
  const [processing, setProcessing] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');

  // Simulated card details
  const [cardName, setCardName] = useState('');
  const [cardNumber] = useState('4111 2222 3333 4444');
  const [cardExpiry, setCardExpiry] = useState('12/28');
  const [cardCvv, setCardCvv] = useState('123');

  useEffect(() => {
    loadElectricityData();
  }, [user]);

  const loadElectricityData = async () => {
    if (!user) return;
    setLoading(true);
    try {
      const data = await getElectricityBills();
      setBills(data.filter(b => b.customerId === user.uid));
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleOpenPayment = (bill: ElectricityBill) => {
    setSelectedBill(bill);
    setCardName(user?.displayName || '');
    setSuccessMsg('');
    setShowModal(true);
  };

  const handlePayBillSimulated = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedBill || !user) return;

    setProcessing(true);
    try {
      // Simulate network request delay
      await new Promise(resolve => setTimeout(resolve, 1500));

      // 1. Update Electricity Bill Status in DB
      await updateElectricityBill(selectedBill.id, {
        status: 'paid',
        paidAt: Date.now()
      });

      // 2. Find and update the matching Payment document
      const payments = await getPayments();
      const match = payments.find(p => p.customerId === user.uid && p.type === 'electricity' && p.billingMonth === selectedBill.billingMonth);
      if (match) {
        await updatePayment(match.id, {
          status: 'paid',
          paidAt: Date.now()
        });
      }

      // 3. Alert Admin
      await createNotification({
        recipientId: 'admin-id',
        title: 'Electricity Bill Paid',
        message: `${user.displayName} paid electricity bill of ₹${selectedBill.totalAmount.toFixed(2)} for ${selectedBill.billingMonth}.`,
        type: 'bill'
      });

      setSuccessMsg('Utility payment verified! Statement updated.');
      setTimeout(() => {
        setShowModal(false);
        setProcessing(false);
        setSuccessMsg('');
        loadElectricityData();
      }, 2000);

    } catch (err) {
      console.error(err);
      setProcessing(false);
    }
  };

  const unpaidBills = bills.filter(b => b.status === 'unpaid');
  const paidBills = bills.filter(b => b.status === 'paid');

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-black text-foreground tracking-tight">Utility Statements</h1>
        <p className="text-muted-foreground text-sm font-medium">Verify power meter readings, trace monthly consumption units, and settle utility bills.</p>
      </div>

      {loading ? (
        <div className="h-64 flex items-center justify-center">
          <div className="w-8 h-8 border-4 border-brand-500 border-t-transparent rounded-full animate-spin"></div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
          
          {/* UNPAID UTILITIES */}
          <div className="lg:col-span-2 space-y-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Due Statements</h3>
            {unpaidBills.length === 0 ? (
              <div className="bg-card border border-border rounded-2xl p-8 shadow-sm flex flex-col items-center justify-center text-center space-y-2">
                <CheckCircle className="text-emerald-500 w-10 h-10" />
                <h4 className="font-bold text-foreground text-sm">Meter Cleared</h4>
                <p className="text-xs text-muted-foreground">You do not have any pending utility bills due.</p>
              </div>
            ) : (
              <div className="space-y-3">
                {unpaidBills.map((bill) => (
                  <div key={bill.id} className="bg-card border border-border p-5 rounded-2xl shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="space-y-1">
                      <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider block">Statement Month: {bill.billingMonth}</span>
                      <h4 className="font-bold text-sm text-foreground">{bill.unitsConsumed} kWh Power Consumption</h4>
                      <p className="text-xs text-muted-foreground flex items-center">
                        <Calendar size={12} className="mr-1 text-muted-foreground" />
                        Meter readings: {bill.previousReading} &rarr; {bill.currentReading} kWh
                      </p>
                    </div>
                    <div className="flex items-center space-x-4">
                      <span className="text-lg font-black text-foreground">₹{bill.totalAmount.toFixed(2)}</span>
                      <button
                        onClick={() => handleOpenPayment(bill)}
                        className="px-4 py-2 bg-brand-600 hover:bg-brand-700 text-white font-bold text-xs rounded-xl transition-all shadow-md shadow-brand-500/10"
                      >
                        Settle Bill
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* STATEMENTS HISTORY */}
          <div className="space-y-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Payment History</h3>
            <div className="bg-card border border-border rounded-2xl shadow-sm overflow-hidden divide-y divide-navy-50 dark:divide-slate-700/50 max-h-96 overflow-y-auto">
              {paidBills.length === 0 ? (
                <div className="px-4 py-8 text-center text-xs text-muted-foreground">No payment history.</div>
              ) : (
                paidBills.map((b) => (
                  <div key={b.id} className="p-4 flex items-center justify-between text-xs font-semibold text-foreground hover:bg-table-row-hover dark:bg-transparent dark:bg-transparent transition-colors">
                    <div className="space-y-0.5">
                      <span className="font-bold text-foreground block">{b.billingMonth} • {b.unitsConsumed} kWh</span>
                      <span className="text-[10px] text-muted-foreground font-medium">Paid {new Date(b.paidAt || 0).toLocaleDateString()}</span>
                    </div>
                    <span className="text-emerald-600 dark:text-emerald-400 font-bold">₹{b.totalAmount.toFixed(2)}</span>
                  </div>
                ))
              )}
            </div>
          </div>

        </div>
      )}

      {/* SIMULATED CARD MODAL */}
      {showModal && selectedBill && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div className="fixed inset-0 bg-navy-950/40 backdrop-blur-sm" onClick={() => !processing && setShowModal(false)}></div>
          <div className="bg-card rounded-3xl w-full max-w-sm border border-border shadow-2xl p-6 relative z-10 animate-in zoom-in-95 duration-150">
            <h2 className="text-base font-bold text-foreground mb-1">Pay Utility Bill</h2>
            <p className="text-[11px] text-muted-foreground mb-4">Simulate card payment. Security keys are generated locally.</p>

            <form onSubmit={handlePayBillSimulated} className="space-y-4">
              <div className="bg-gradient-to-br from-brand-600 to-brand-800 text-white p-5 rounded-2xl shadow-md space-y-4">
                <div className="flex items-center justify-between">
                  <CreditCard size={24} />
                  <span className="text-[10px] uppercase font-bold tracking-widest">SAMS Card Network</span>
                </div>
                <div>
                  <span className="text-[10px] uppercase font-bold text-brand-200 block">Card Number</span>
                  <input
                    type="text"
                    disabled
                    value={cardNumber}
                    className="w-full bg-transparent border-0 font-bold text-sm text-white focus:outline-none p-0 mt-0.5"
                  />
                </div>
                <div className="flex justify-between items-center text-xs">
                  <div>
                    <span className="text-[9px] uppercase font-bold text-brand-200 block">Cardholder</span>
                    <span className="font-bold truncate max-w-[120px] block">{cardName || 'Customer'}</span>
                  </div>
                  <div className="text-right">
                    <span className="text-[9px] uppercase font-bold text-brand-200 block">Expiry</span>
                    <span className="font-bold">{cardExpiry}</span>
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-muted-foreground mb-1">Billing Amount (₹)</label>
                <input
                  type="text"
                  disabled
                  value={`₹${selectedBill.totalAmount.toFixed(2)}`}
                  className="w-full bg-navy-100 dark:bg-slate-700 border border-navy-200 dark:border-slate-700 rounded-xl py-2 px-3 text-sm text-foreground font-bold"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-muted-foreground mb-1">Expiry</label>
                  <input
                    type="text"
                    required
                    value={cardExpiry}
                    onChange={(e) => setCardExpiry(e.target.value)}
                    className="w-full bg-input/50 dark:bg-transparent border border-border rounded-xl py-2 px-3 text-xs font-semibold focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-muted-foreground mb-1">CVV</label>
                  <input
                    type="password"
                    required
                    value={cardCvv}
                    onChange={(e) => setCardCvv(e.target.value)}
                    className="w-full bg-input/50 dark:bg-transparent border border-border rounded-xl py-2 px-3 text-xs font-semibold focus:outline-none"
                  />
                </div>
              </div>

              {successMsg && (
                <div className="p-3 bg-emerald-50 dark:bg-emerald-950/20 border border-emerald-200 rounded-xl text-xs font-semibold text-emerald-800 flex items-center">
                  <CheckCircle size={16} className="mr-1.5" /> {successMsg}
                </div>
              )}

              <div className="flex items-center justify-end space-x-3 pt-2">
                <button
                  type="button"
                  disabled={processing}
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 border border-navy-200 dark:border-slate-700 text-foreground hover:text-foreground rounded-xl text-sm font-semibold hover:bg-table-row-hover dark:bg-slate-900 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={processing || !!successMsg}
                  className="px-4 py-2 bg-brand-600 hover:bg-brand-700 text-white rounded-xl text-sm font-semibold shadow-md shadow-brand-500/10 flex items-center justify-center space-x-1.5 transition-colors"
                >
                  {processing ? (
                    <>
                      <Loader2 size={14} className="animate-spin" />
                      <span>Verifying Card...</span>
                    </>
                  ) : (
                    <span>Submit Payment</span>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
