import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { getApartments, getRooms, getPayments, getComplaints, getUsers } from '../../firebase/db';
import { Apartment, Room, Payment, Complaint, UserProfile } from '../../types';
import { ArrowLeft, ChevronRight, Building2, MapPin, Users, DoorOpen, IndianRupee, AlertCircle, Info, Home } from 'lucide-react';

export const ApartmentDetails: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [apartment, setApartment] = useState<Apartment | null>(null);
  const [rooms, setRooms] = useState<Room[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [customers, setCustomers] = useState<UserProfile[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, [id, user]);

  const loadData = async () => {
    if (!user || !id) return;
    setLoading(true);
    try {
      const [allApts, allRooms, allPayments, allComplaints, allUsers] = await Promise.all([
        getApartments(),
        getRooms(),
        getPayments(),
        getComplaints(),
        getUsers()
      ]);

      const apt = allApts.find(a => a.id === id);
      if (!apt) {
        navigate('/owner/apartments');
        return;
      }

      setApartment(apt);
      setRooms(allRooms.filter(r => r.apartmentId === id));
      setPayments(allPayments.filter(p => p.apartmentId === id && p.type === 'rent'));
      setComplaints(allComplaints.filter(c => c.apartmentId === id));
      setCustomers(allUsers.filter(u => u.role === 'customer'));
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="h-96 flex items-center justify-center">
        <div className="w-10 h-10 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!apartment) return null;

  // Stats calculation
  const totalRooms = rooms.length;
  const occupiedRooms = rooms.filter(r => r.status === 'occupied').length;
  const vacantRooms = rooms.filter(r => r.status === 'vacant').length;
  const maintenanceRooms = rooms.filter(r => r.status === 'maintenance').length;
  const occupancyPct = totalRooms > 0 ? Math.round((occupiedRooms / totalRooms) * 100) : 0;

  // Revenue generated
  const revenueCollected = payments
    .filter(p => p.status === 'paid')
    .reduce((s, p) => s + p.amount, 0);

  const revenuePending = payments
    .filter(p => p.status === 'pending' || p.status === 'overdue')
    .reduce((s, p) => s + p.amount, 0);

  const getCustomerProfile = (customerId: string | null) => {
    if (!customerId) return null;
    return customers.find(c => c.uid === customerId) || null;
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
          <Link to="/owner/apartments" className="hover:underline">My Apartments</Link>
          <ChevronRight size={12} />
          <span className="text-foreground font-bold">{apartment.name}</span>
        </div>
      </div>

      {/* ── APARTMENT HERO BLOCK ─────────────────────────────────────────── */}
      <div className="bg-card border border-border rounded-3xl overflow-hidden shadow-sm">
        <div className="md:flex">
          {/* Banner Photo */}
          <div className="md:w-1/3 relative h-48 md:h-auto min-h-[220px] bg-slate-100 dark:bg-slate-900 flex items-center justify-center overflow-hidden">
            {apartment.imageUrl ? (
              <img 
                src={apartment.imageUrl} 
                alt={apartment.name} 
                className="w-full h-full object-cover" 
              />
            ) : (
              <Building2 size={64} className="text-slate-300 dark:text-slate-400" />
            )}
          </div>
          {/* Info Description */}
          <div className="p-6 md:w-2/3 flex flex-col justify-between space-y-4">
            <div className="space-y-2">
              <span className="px-2.5 py-1 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 text-emerald-650 dark:text-emerald-450 border border-emerald-100 dark:border-emerald-900/30 text-xs font-bold uppercase tracking-wider">
                Active Complex
              </span>
              <h2 className="text-2xl font-black text-foreground tracking-tight">{apartment.name}</h2>
              <p className="text-xs text-muted-foreground flex items-center">
                <MapPin size={13} className="mr-1 text-slate-400" />
                {apartment.address}
              </p>
              <p className="text-sm text-slate-650 dark:text-slate-300 leading-relaxed font-medium pt-1">
                {apartment.description || 'No description provided by administration.'}
              </p>
            </div>
            {/* Amenities tags */}
            {apartment.amenities && apartment.amenities.length > 0 && (
              <div className="flex flex-wrap gap-1.5 pt-2">
                {apartment.amenities.map(amenity => (
                  <span 
                    key={amenity}
                    className="text-[10px] font-bold px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-muted-foreground uppercase tracking-wider"
                  >
                    {amenity}
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ── METRIC BLOCK ────────────────────────────────────────────────── */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Rooms Summary */}
        <div className="bg-card border border-border rounded-2xl p-5 shadow-sm">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-muted-foreground mb-2">
            <Building2 size={15} /> Rooms Breakdown
          </div>
          <div className="flex items-center gap-3">
            <div>
              <p className="text-2xl font-black text-foreground">{totalRooms}</p>
              <p className="text-[10px] text-muted-foreground font-semibold">Total rooms</p>
            </div>
            <div className="border-l border-border h-8 px-1" />
            <div>
              <p className="text-sm font-bold text-emerald-600 dark:text-emerald-450">{occupiedRooms} Occ</p>
              <p className="text-sm font-bold text-amber-600 dark:text-amber-450">{vacantRooms} Vac</p>
            </div>
          </div>
        </div>

        {/* Occupancy Rate */}
        <div className="bg-card border border-border rounded-2xl p-5 shadow-sm flex flex-col justify-center">
          <div className="flex justify-between text-xs font-bold uppercase tracking-wider text-muted-foreground mb-1.5">
            <span>Occupancy</span>
            <span className="font-bold text-foreground">{occupancyPct}%</span>
          </div>
          <div className="h-2.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
            <div className="h-full bg-emerald-500 rounded-full" style={{ width: `${occupancyPct}%` }} />
          </div>
        </div>

        {/* Revenue Collected */}
        <div className="bg-card border border-border rounded-2xl p-5 shadow-sm">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-muted-foreground mb-2">
            <IndianRupee size={15} /> Rent Collected
          </div>
          <p className="text-2xl font-black text-emerald-600 dark:text-emerald-450">₹{revenueCollected.toLocaleString('en-IN')}</p>
          <p className="text-[10px] text-muted-foreground font-semibold mt-0.5">All time</p>
        </div>

        {/* Pending Revenue */}
        <div className="bg-card border border-border rounded-2xl p-5 shadow-sm">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-muted-foreground mb-2">
            <AlertCircle size={15} /> Pending Payments
          </div>
          <p className="text-2xl font-black text-red-500 dark:text-red-400">₹{revenuePending.toLocaleString('en-IN')}</p>
          <p className="text-[10px] text-muted-foreground font-semibold mt-0.5">Awaiting billing</p>
        </div>
      </div>

      {/* ── CUSTOMERS & ROOMS LIST ───────────────────────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Rooms & Active Customers */}
        <div className="lg:col-span-2 space-y-4">
          <h3 className="text-base font-bold text-foreground">Active Customers Registry</h3>
          <div className="bg-card border border-border rounded-2xl shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead>
                  <tr className="bg-table-header border-b border-border text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                    <th className="px-6 py-3">Room</th>
                    <th className="px-6 py-3">Rent / Mo</th>
                    <th className="px-6 py-3">Status</th>
                    <th className="px-6 py-3">Customer</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50 dark:divide-slate-800 text-sm font-medium text-foreground">
                    {rooms.map(room => {
                    const customer = getCustomerProfile(room.currentCustomerId);
                    return (
                      <tr 
                        key={room.id}
                        onClick={() => navigate(`/owner/rooms/${room.id}`)}
                        className="hover:bg-table-row-hover cursor-pointer transition-colors"
                      >
                        <td className="px-6 py-3.5 font-bold text-blue-600 dark:text-blue-400 hover:underline">Room {room.roomNumber}</td>
                        <td className="px-6 py-3.5 font-bold text-emerald-600 dark:text-emerald-400">₹{room.rentAmount.toLocaleString('en-IN')}</td>
                        <td className="px-6 py-3.5">
                          <span className={`text-[10px] px-2.5 py-1 rounded-lg border font-bold uppercase tracking-wider ${
                            room.status === 'occupied' ? 'bg-blue-950/30 text-blue-400 border-blue-800/40' :
                            room.status === 'vacant' ? 'bg-emerald-950/30 text-emerald-400 border-emerald-800/40' :
                            'bg-amber-950/30 text-amber-400 border-amber-800/40'
                          }`}>
                            {room.status}
                          </span>
                        </td>
                        <td className="px-6 py-3.5 text-foreground">
                          {customer ? (
                            <div 
                              onClick={(e) => {
                                e.stopPropagation();
                                navigate(`/owner/customers/${customer.uid}`);
                              }}
                              className="flex items-center gap-2 cursor-pointer w-fit"
                            >
                              <div className="w-6 h-6 rounded-full bg-blue-950/40 text-blue-400 font-black text-[10px] flex items-center justify-center">
                                {customer.displayName.charAt(0).toUpperCase()}
                              </div>
                              <span className="font-semibold text-blue-400 hover:underline">{customer.displayName}</span>
                            </div>
                          ) : (
                            <span className="text-muted-foreground font-medium">Vacant</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Complaints filed for this apartment */}
        <div className="space-y-4">
          <h3 className="text-base font-bold text-foreground">Apartment Complaints</h3>
          <div className="bg-card border border-border rounded-2xl p-5 shadow-sm space-y-4">
            {complaints.length === 0 ? (
              <div className="text-center py-6 text-muted-foreground font-semibold">
                No complaints recorded for this building.
              </div>
            ) : (
              <div className="space-y-3">
                {complaints.map(c => (
                  <div 
                    key={c.id} 
                    onClick={() => navigate(`/owner/complaints/${c.id}`)}
                    className="p-3 border border-border rounded-xl hover:border-orange-400 cursor-pointer transition-all duration-150"
                  >
                    <div className="flex justify-between items-start mb-1">
                      <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded uppercase tracking-wider ${
                        c.priority === 'high' ? 'bg-red-50 dark:bg-red-950/40 text-red-700 dark:text-red-400' : 'bg-slate-100 dark:bg-slate-800 text-muted-foreground'
                      }`}>
                        {c.priority} priority
                      </span>
                      <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded uppercase tracking-wider ${
                        c.status === 'open' ? 'bg-red-50 dark:bg-red-950/40 text-red-700 dark:text-red-400' :
                        c.status === 'in-progress' ? 'bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-400' :
                        'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400'
                      }`}>
                        {c.status}
                      </span>
                    </div>
                    <h4 className="font-bold text-xs text-foreground truncate">{c.title}</h4>
                    <p className="text-[10px] text-slate-550 dark:text-slate-400 font-semibold mt-1">Room {c.roomNumber} · {new Date(c.createdAt).toLocaleDateString()}</p>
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
