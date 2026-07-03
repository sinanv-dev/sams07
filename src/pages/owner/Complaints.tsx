import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { getComplaints, updateComplaint, getApartments } from '../../firebase/db';
import { Complaint, Apartment } from '../../types';
import { CheckCircle, Clock, AlertCircle, Search } from 'lucide-react';

export const OwnerComplaints: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const filterParam = searchParams.get('filter') || 'all'; // 'all' | 'open'

  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');

  // Update action state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [ownerNotes, setOwnerNotes] = useState('');
  const [statusVal, setStatusVal] = useState<'open' | 'in-progress' | 'resolved' | 'rejected'>('open');

  useEffect(() => {
    loadData();
  }, [user]);

  const loadData = async () => {
    if (!user) return;
    setLoading(true);
    try {
      const [allComplaints, allApts] = await Promise.all([
        getComplaints(),
        getApartments()
      ]);

      // Determine owner's apartments
      // John manages apt-1 and apt-2. Jane manages apt-3.
      let ownerAptIds: string[] = [];
      if (user.uid === 'owner-john-id') {
        ownerAptIds = ['apt-1', 'apt-2'];
      } else if (user.uid === 'owner-jane-id') {
        ownerAptIds = ['apt-3'];
      } else {
        ownerAptIds = allApts.map(a => a.id);
      }

      setComplaints(allComplaints.filter(c => ownerAptIds.includes(c.apartmentId)));
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleStartEdit = (comp: Complaint) => {
    setEditingId(comp.id);
    setOwnerNotes(comp.ownerNotes || '');
    setStatusVal(comp.status);
  };

  const handleSaveNotes = async (id: string) => {
    try {
      await updateComplaint(id, {
        ownerNotes: ownerNotes,
        status: statusVal,
        ...(statusVal === 'resolved' ? { resolvedAt: Date.now() } : {})
      });
      setEditingId(null);
      loadData();
    } catch (err) {
      console.error(err);
    }
  };

  const filteredComplaints = complaints.filter(c => {
    const matchesSearch = c.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (c.customerName && c.customerName.toLowerCase().includes(searchTerm.toLowerCase()));
    const matchesStatus = filterParam === 'all' || (filterParam === 'open' && c.status !== 'resolved');
    return matchesSearch && matchesStatus;
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-black text-foreground tracking-tight">Customer Complaints</h1>
        <p className="text-muted-foreground text-sm font-medium mt-0.5">Trace maintenance complaints, register vendor schedules, and document progress notes.</p>
      </div>

      {/* Filters and search */}
      <div className="bg-card border border-border p-4 rounded-2xl shadow-sm">
        <div className="relative">
          <Search className="absolute left-3 top-2.5 text-muted-foreground w-5 h-5" />
          <input
            type="text"
            placeholder="Search by ticket title or customer..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full bg-input border border-border rounded-xl py-2 pl-10 pr-4 text-sm font-medium text-foreground placeholder-[#64748b] focus:outline-none focus:border-[#2563EB]"
          />
        </div>
      </div>

      {/* Complaints List Grid */}
      {loading ? (
        <div className="h-64 flex items-center justify-center">
          <div className="w-8 h-8 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin"></div>
        </div>
      ) : filteredComplaints.length === 0 ? (
        <div className="bg-card border border-border rounded-2xl p-12 text-center shadow-sm">
          <CheckCircle className="mx-auto text-emerald-500 w-12 h-12 mb-3" />
          <h3 className="font-bold text-foreground">All Clear</h3>
          <p className="text-muted-foreground text-xs mt-1">No outstanding customer complaints registered under your properties.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4">
          {filteredComplaints.map((c) => (
            <div 
              key={c.id} 
              onClick={() => navigate(`/owner/complaints/${c.id}`)}
              className={`bg-card border rounded-2xl p-6 shadow-sm hover:shadow-md hover:border-[#475569] cursor-pointer transition-all duration-200 ${
                c.status === 'open' ? 'border-l-4 border-l-red-500 border-border' :
                c.status === 'in-progress' ? 'border-l-4 border-l-amber-500 border-border' :
                'border-l-4 border-l-emerald-500 border-border opacity-85'
              }`}
            >
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="space-y-1.5 flex-1">
                  <div className="flex items-center space-x-2.5">
                    <span className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded ${
                      c.priority === 'high' ? 'bg-red-950/30 text-red-400' :
                      c.priority === 'medium' ? 'bg-amber-950/30 text-amber-400' :
                      'bg-muted text-muted-foreground'
                    }`}>
                      {c.priority} Priority
                    </span>
                    <span className="text-xs text-muted-foreground font-semibold">{c.category.toUpperCase()}</span>
                  </div>
                  <h3 className="text-base font-bold text-foreground">{c.title}</h3>
                  <p className="text-xs text-foreground font-medium leading-relaxed">{c.description}</p>
                  
                  <div className="flex items-center space-x-4 text-[11px] text-muted-foreground font-semibold pt-1 border-t border-border/50 mt-3" onClick={(e) => e.stopPropagation()}>
                    <span>
                      Logged by:{' '}
                      <Link 
                        to={`/owner/customers/${c.customerId}`} 
                        className="text-blue-400 hover:underline font-bold"
                      >
                        {c.customerName}
                      </Link>
                      {' '}
                      (
                      <Link 
                        to={`/owner/rooms/${c.roomId}`} 
                        className="text-blue-400 hover:underline font-bold"
                      >
                        Room {c.roomNumber}
                      </Link>
                      )
                    </span>
                    <span>•</span>
                    <span>Date: {new Date(c.createdAt).toLocaleDateString()}</span>
                  </div>
                </div>

                <div className="flex flex-col items-end justify-between min-h-[80px] gap-3">
                  <span className={`text-xs px-2.5 py-1 rounded-full font-bold uppercase tracking-wider ${
                    c.status === 'open' ? 'bg-red-950/30 text-red-400 border border-red-800/40' :
                    c.status === 'in-progress' ? 'bg-amber-950/30 text-amber-400 border border-amber-800/40' :
                    'bg-emerald-950/30 text-emerald-400 border border-emerald-800/40'
                  }`}>
                    {c.status}
                  </span>

                  {editingId !== c.id ? (
                    <button
                      onClick={(e) => { e.stopPropagation(); handleStartEdit(c); }}
                      className="px-3.5 py-2 bg-[#2563EB] hover:bg-[#1D4ED8] text-white font-bold text-xs rounded-xl transition-all duration-200"
                    >
                      Update Progress
                    </button>
                  ) : (
                    <div className="flex items-center space-x-2" onClick={(e) => e.stopPropagation()}>
                      <button
                        onClick={() => handleSaveNotes(c.id)}
                        className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl transition-all"
                      >
                        Save
                      </button>
                      <button
                        onClick={() => setEditingId(null)}
                        className="px-3.5 py-2 border border-border text-foreground rounded-xl text-xs font-semibold hover:bg-table-row-hover bg-card"
                      >
                        Cancel
                      </button>
                    </div>
                  )}
                </div>
              </div>

              {/* Edit notes drawer */}
              {editingId === c.id ? (
                <div onClick={(e) => e.stopPropagation()} className="mt-4 pt-4 border-t border-border space-y-3 animate-in fade-in duration-200">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-[10px] font-bold uppercase tracking-wider text-muted-foreground mb-1">Set Status</label>
                      <select
                        value={statusVal}
                        onChange={(e) => setStatusVal(e.target.value as any)}
                        className="w-full bg-input border border-border rounded-xl py-2 px-3 text-xs font-semibold text-foreground focus:outline-none focus:border-[#2563EB]"
                      >
                        <option value="open">Open</option>
                        <option value="in-progress">In Progress</option>
                        <option value="resolved">Resolved</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold uppercase tracking-wider text-muted-foreground mb-1">Admin Action Taken (View Only)</label>
                      <input
                        type="text"
                        disabled
                        value={c.adminNotes || 'No actions noted by Admin.'}
                        className="w-full bg-background border border-border rounded-xl py-2 px-3 text-xs text-muted-foreground opacity-60"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold uppercase tracking-wider text-muted-foreground mb-1">My Troubleshooting Notes</label>
                    <input
                      type="text"
                      value={ownerNotes}
                      onChange={(e) => setOwnerNotes(e.target.value)}
                      placeholder="e.g. plumber scheduled for Wed morning..."
                      className="w-full bg-input border border-border rounded-xl py-2 px-3.5 text-xs font-medium text-foreground placeholder-[#64748b] focus:outline-none focus:border-[#2563EB]"
                    />
                  </div>
                </div>
              ) : (
                (c.adminNotes || c.ownerNotes) && (
                  <div className="mt-4 pt-4 border-t border-border grid grid-cols-1 md:grid-cols-2 gap-4 text-xs font-semibold text-foreground bg-input/60 p-3 rounded-xl">
                    {c.ownerNotes && (
                      <div>
                        <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground block">My Action Taken:</span>
                        <p className="text-foreground font-medium">{c.ownerNotes}</p>
                      </div>
                    )}
                    {c.adminNotes && (
                      <div>
                        <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground block">Admin Notes:</span>
                        <p className="text-foreground font-medium">{c.adminNotes}</p>
                      </div>
                    )}
                  </div>
                )
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
