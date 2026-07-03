import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { getUsers, getRooms, getApartments } from '../../firebase/db';
import { UserProfile, Room, Apartment } from '../../types';
import { Mail, Phone, Home, Search, Users } from 'lucide-react';

export const OwnerCustomers: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [customers, setCustomers] = useState<UserProfile[]>([]);
  const [rooms, setRooms] = useState<Room[]>([]);
  const [apartments, setApartments] = useState<Apartment[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    loadData();
  }, [user]);

  const loadData = async () => {
    if (!user) return;
    setLoading(true);
    try {
      const [allUsers, allRooms, allApts] = await Promise.all([
        getUsers(),
        getRooms(),
        getApartments()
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

      setApartments(allApts);
      const ownerRooms = allRooms.filter(r => ownerAptIds.includes(r.apartmentId));
      setRooms(ownerRooms);

      // Find users renting these rooms
      const activeCustomerIds = ownerRooms.map(r => r.currentCustomerId).filter(Boolean) as string[];
      const customersList = allUsers.filter(u => u.role === 'customer' && activeCustomerIds.includes(u.uid));
      setCustomers(customersList);

    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const filteredCustomers = customers.filter(c => {
    const room = rooms.find(r => r.currentCustomerId === c.uid);
    const apt = room ? apartments.find(a => a.id === room.apartmentId) : null;
    const aptName = apt ? apt.name : '';
    const roomNum = room ? room.roomNumber : '';
    const searchLower = searchTerm.toLowerCase();

    return (
      c.displayName.toLowerCase().includes(searchLower) ||
      c.email.toLowerCase().includes(searchLower) ||
      (c.phoneNumber && c.phoneNumber.includes(searchLower)) ||
      c.uid.toLowerCase().includes(searchLower) ||
      `cust-2026-${c.uid.toUpperCase().slice(-4)}`.toLowerCase().includes(searchLower) ||
      aptName.toLowerCase().includes(searchLower) ||
      roomNum.includes(searchLower)
    );
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-black text-foreground tracking-tight">Customer Records</h1>
        <p className="text-muted-foreground text-sm font-medium">Complete CRM repository tracking customer profiles, lease agreements, bills, and payments.</p>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-card border border-border p-4 rounded-xl shadow-sm">
        <div className="relative">
          <Search className="absolute left-3 top-2.5 text-muted-foreground w-5 h-5" />
          <input
            type="text"
            placeholder="Search by customer name, phone, email, apartment or room number..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full bg-input/50 border border-border rounded-xl py-2 pl-10 pr-4 text-sm font-medium focus:outline-none focus:border-brand-500 focus:bg-white dark:focus:bg-slate-900 transition-colors text-foreground"
          />
        </div>
      </div>

      {/* Customers Table Grid */}
      {loading ? (
        <div className="h-64 flex items-center justify-center">
          <div className="w-8 h-8 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin"></div>
        </div>
      ) : filteredCustomers.length === 0 ? (
        <div className="bg-card border border-border rounded-2xl p-12 text-center shadow-sm">
          <Users className="mx-auto text-navy-300 w-12 h-12 mb-3" />
          <h3 className="font-bold text-foreground">No Customer Records Found</h3>
          <p className="text-muted-foreground text-xs mt-1">Try refining your search keyword.</p>
        </div>
      ) : (
        <div className="bg-card border border-border rounded-2xl shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-input/50 border-b border-border text-muted-foreground text-xs font-bold uppercase tracking-wider">
                  <th className="py-4 px-6">Customer Details</th>
                  <th className="py-4 px-6">Contact Info</th>
                  <th className="py-4 px-6">Assigned Location</th>
                  <th className="py-4 px-6">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-navy-50 dark:divide-slate-700/50 text-sm font-medium text-foreground">
                {filteredCustomers.map((customer) => (
                  <tr 
                    key={customer.uid} 
                    onClick={() => navigate(`/owner/customers/${customer.uid}`)}
                    className="hover:bg-table-row-hover dark:bg-transparent cursor-pointer transition-colors"
                  >
                    <td className="py-4 px-6 flex items-center space-x-3">
                      <div className="w-9 h-9 rounded-full bg-emerald-50 dark:bg-emerald-950/20 text-emerald-600 dark:text-emerald-450 font-bold text-sm flex items-center justify-center">
                        {customer.displayName.charAt(0).toUpperCase()}
                      </div>
                      <div>
                        <p className="font-bold text-foreground">{customer.displayName}</p>
                        <p className="text-[10px] text-slate-450 dark:text-slate-500 font-bold uppercase">CUST-2026-{customer.uid.toUpperCase().slice(-4)}</p>
                      </div>
                    </td>
                    <td className="py-4 px-6">
                      <div className="flex flex-col space-y-1 text-xs text-foreground">
                        <span className="flex items-center">
                          <Mail size={12} className="mr-1 text-muted-foreground" />
                          {customer.email}
                        </span>
                        <span className="flex items-center">
                          <Phone size={12} className="mr-1 text-muted-foreground" />
                          {customer.phoneNumber || 'No phone'}
                        </span>
                      </div>
                    </td>
                    <td className="py-4 px-6 text-foreground">
                      {(() => {
                        const room = rooms.find(r => r.currentCustomerId === customer.uid);
                        if (!room) return <span className="text-slate-400 font-medium">Unassigned</span>;
                        const apt = apartments.find(a => a.id === room.apartmentId);
                        return (
                          <div 
                            onClick={(e) => {
                              e.stopPropagation();
                              navigate(`/owner/rooms/${room.id}`);
                            }}
                            className="flex items-center text-xs font-bold text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
                          >
                            <Home size={14} className="mr-1.5 text-muted-foreground" />
                            {apt ? apt.name : 'Building'} · Room {room.roomNumber}
                          </div>
                        );
                      })()}
                    </td>
                    <td className="py-4 px-6">
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-100 dark:bg-emerald-950/30 text-emerald-800 dark:text-emerald-450 uppercase tracking-wider">
                        {customer.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
