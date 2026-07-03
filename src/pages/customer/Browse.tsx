import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { getApartments, createRequest, createNotification } from '../../firebase/db';
import { Apartment } from '../../types';
import { MapPin, Calendar, CheckSquare, Building, Heart, MessageSquare, AlertCircle } from 'lucide-react';

export const CustomerBrowse: React.FC = () => {
  const { user } = useAuth();
  const [apartments, setApartments] = useState<Apartment[]>([]);
  const [loading, setLoading] = useState(true);

  // Modal State
  const [showModal, setShowModal] = useState(false);
  const [selectedApt, setSelectedApt] = useState<Apartment | null>(null);
  const [visitDate, setVisitDate] = useState('');
  const [notes, setNotes] = useState('');
  
  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    try {
      const data = await getApartments();
      setApartments(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleOpenRequest = (apt: Apartment) => {
    setSelectedApt(apt);
    setVisitDate('');
    setNotes('');
    setSuccessMsg('');
    setErrorMsg('');
    setShowModal(true);
  };

  const handleSubmitRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

    if (!user || !selectedApt) return;
    if (!visitDate) {
      setErrorMsg('Please select a visit date.');
      return;
    }

    try {
      // 1. Create Request
      await createRequest({
        customerId: user.uid,
        customerName: user.displayName,
        customerEmail: user.email,
        customerPhone: user.phoneNumber,
        apartmentId: selectedApt.id,
        apartmentName: selectedApt.name,
        preferredVisitDate: visitDate,
        notes: notes
      });

      // 2. Alert Admins
      await createNotification({
        recipientId: 'admin-id',
        title: 'New Visit Request',
        message: `${user.displayName} has filed a request for ${selectedApt.name}.`,
        type: 'request'
      });

      setSuccessMsg('Visit request filed successfully! Admins will schedule and contact you.');
      setTimeout(() => {
        setShowModal(false);
        setSuccessMsg('');
      }, 2000);
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to submit request.');
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-black text-foreground tracking-tight">Browse Communities</h1>
        <p className="text-muted-foreground text-sm font-medium">Explore premium buildings, review locations, and request scheduling visits.</p>
      </div>

      {loading ? (
        <div className="h-64 flex items-center justify-center">
          <div className="w-8 h-8 border-4 border-brand-500 border-t-transparent rounded-full animate-spin"></div>
        </div>
      ) : apartments.length === 0 ? (
        <div className="bg-card border border-border rounded-2xl p-12 text-center shadow-sm">
          <Building className="mx-auto text-navy-300 w-12 h-12 mb-3" />
          <h3 className="font-bold text-foreground">No Complexes Available</h3>
          <p className="text-muted-foreground text-xs mt-1">Please check back later or contact property management.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {apartments.map((apt) => (
            <div key={apt.id} className="bg-card border border-border rounded-2xl overflow-hidden shadow-sm hover:shadow-md transition-all duration-300 flex flex-col justify-between">
              <div>
                <img 
                  src={apt.imageUrl} 
                  alt={apt.name} 
                  className="h-48 w-full object-cover border-b border-border"
                />
                <div className="p-5 space-y-3">
                  <h3 className="font-bold text-sm text-foreground">{apt.name}</h3>
                  <p className="text-xs text-muted-foreground font-medium leading-relaxed">{apt.description}</p>
                  
                  <div className="flex flex-wrap gap-1 pt-1">
                    {apt.amenities.map((a, i) => (
                      <span key={i} className="text-[9px] font-bold bg-input border border-border text-foreground px-2 py-0.5 rounded">
                        {a}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              <div className="p-5 border-t border-border/50 bg-input/20 flex items-center justify-between">
                <span className="text-[10px] text-muted-foreground font-bold flex items-center">
                  <MapPin size={12} className="mr-1 text-brand-600 dark:text-brand-400" />
                  {apt.address.split(',')[1] || 'Miami'}
                </span>
                <button
                  onClick={() => handleOpenRequest(apt)}
                  className="flex items-center space-x-1 px-3.5 py-2 bg-brand-600 hover:bg-brand-700 text-white font-bold text-xs rounded-xl transition-all shadow-md shadow-brand-500/5"
                >
                  <Calendar size={14} />
                  <span>Request Visit</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* REQUEST VISIT MODAL */}
      {showModal && selectedApt && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div className="fixed inset-0 bg-navy-950/40 backdrop-blur-sm" onClick={() => setShowModal(false)}></div>
          <div className="bg-card rounded-2xl w-full max-w-md border border-border shadow-2xl p-6 relative z-10 animate-in zoom-in-95 duration-150">
            <h2 className="text-lg font-bold text-foreground mb-1">Schedule visit for {selectedApt.name}</h2>
            <p className="text-xs text-muted-foreground mb-4">Introduce yourself and choose your preferred touring slot.</p>

            <form onSubmit={handleSubmitRequest} className="space-y-4">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-muted-foreground mb-1">Preferred Date</label>
                <input
                  type="date"
                  required
                  min={new Date().toISOString().split('T')[0]}
                  value={visitDate}
                  onChange={(e) => setVisitDate(e.target.value)}
                  className="w-full bg-input/50 dark:bg-transparent border border-border rounded-xl py-2 px-3.5 text-sm font-medium focus:outline-none focus:border-brand-500 focus:bg-white dark:focus:bg-slate-900 dark:bg-slate-800 transition-colors"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-muted-foreground mb-1">Add Notes (Move-in plans, questions)</label>
                <textarea
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  rows={3}
                  placeholder="e.g. I am looking for a 1-bedroom unit starting next month..."
                  className="w-full bg-input/50 dark:bg-transparent border border-border rounded-xl py-2 px-3.5 text-sm font-medium focus:outline-none focus:border-brand-500 focus:bg-white dark:focus:bg-slate-900 dark:bg-slate-800 transition-colors"
                />
              </div>

              {errorMsg && (
                <p className="text-xs font-semibold text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/20 p-2.5 rounded-lg border border-red-200">{errorMsg}</p>
              )}
              {successMsg && (
                <p className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/20 p-2.5 rounded-lg border border-emerald-200 flex items-center">
                  <CheckSquare size={16} className="mr-1.5" /> {successMsg}
                </p>
              )}

              <div className="flex items-center justify-end space-x-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 border border-navy-200 dark:border-slate-700 text-foreground hover:text-foreground rounded-xl text-sm font-semibold hover:bg-table-row-hover dark:bg-slate-900 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-brand-600 hover:bg-brand-700 text-white rounded-xl text-sm font-semibold shadow-md shadow-brand-500/10 transition-colors"
                >
                  File Request
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
