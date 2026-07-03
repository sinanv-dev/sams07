import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { getApartments, getRooms, getUsers } from '../../firebase/db';
import { Apartment, Room, UserProfile } from '../../types';
import { MapPin, Layers, Building } from 'lucide-react';

export const OwnerApartments: React.FC = () => {
  const { user } = useAuth();
  const [apartments, setApartments] = useState<Apartment[]>([]);
  const [rooms, setRooms] = useState<Room[]>([]);
  const [customers, setCustomers] = useState<UserProfile[]>([]);
  const [selectedAptId, setSelectedAptId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, [user]);

  const loadData = async () => {
    if (!user) return;
    setLoading(true);
    try {
      const [allApts, allRooms, allUsers] = await Promise.all([
        getApartments(),
        getRooms(),
        getUsers()
      ]);

      // Determine owner's apartments based on their role setup
      // John manages apt-1 and apt-2. Jane manages apt-3.
      let ownerAptIds: string[] = [];
      if (user.uid === 'owner-john-id') {
        ownerAptIds = ['apt-1', 'apt-2'];
      } else if (user.uid === 'owner-jane-id') {
        ownerAptIds = ['apt-3'];
      } else {
        ownerAptIds = allApts.map(a => a.id);
      }

      const filteredApts = allApts.filter(a => ownerAptIds.includes(a.id));
      setApartments(filteredApts);
      setRooms(allRooms.filter(r => ownerAptIds.includes(r.apartmentId)));
      setCustomers(allUsers.filter(u => u.role === 'customer'));

      if (filteredApts.length > 0) {
        setSelectedAptId(filteredApts[0].id);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const activeApartment = apartments.find(a => a.id === selectedAptId);
  const activeRooms = rooms.filter(r => r.apartmentId === selectedAptId);
  const getCustomerName = (customerId: string | null) => {
    if (!customerId) return 'N/A';
    const customer = customers.find(c => c.uid === customerId);
    return customer ? customer.displayName : 'Unknown';
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-black text-foreground tracking-tight">Assigned Properties</h1>
        <p className="text-muted-foreground text-sm font-medium">Detailed audit of rooms, occupancy status, and current customer records.</p>
      </div>

      {loading ? (
        <div className="h-64 flex items-center justify-center">
          <div className="w-8 h-8 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin"></div>
        </div>
      ) : apartments.length === 0 ? (
        <div className="bg-card border border-border rounded-2xl p-12 text-center shadow-sm">
          <Building className="mx-auto text-navy-300 w-12 h-12 mb-3" />
          <h3 className="font-bold text-foreground">No Assignments</h3>
          <p className="text-muted-foreground text-xs mt-1">Admin has not assigned any apartment complexes to your profile yet.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
          {/* LEFT: COMPLEX SELECTOR LIST */}
          <div className="space-y-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">My Buildings</h3>
            <div className="space-y-3">
              {apartments.map((apt) => (
                <div
                  key={apt.id}
                  onClick={() => setSelectedAptId(apt.id)}
                  className={`border p-4 rounded-2xl cursor-pointer transition-all duration-200 ${
                    selectedAptId === apt.id
                      ? 'bg-card border-emerald-500 shadow-md shadow-emerald-500/5 ring-1 ring-emerald-500'
                      : 'bg-card border-border hover:border-slate-300 dark:hover:border-slate-600 shadow-sm'
                  }`}
                >
                  <div className="space-y-1">
                    <h4 className="font-bold text-sm text-foreground">{apt.name}</h4>
                    <p className="text-xs text-muted-foreground flex items-center">
                      <MapPin size={12} className="mr-1 text-muted-foreground flex-shrink-0" />
                      <span className="truncate max-w-[180px]">{apt.address}</span>
                    </p>
                  </div>
                  <div className="mt-3 flex items-center justify-between text-[11px] text-muted-foreground font-semibold border-t border-navy-50 dark:border-slate-700/50 pt-2.5">
                    <span>Rooms: {apt.totalRooms || 0}</span>
                    <span className="text-emerald-600 dark:text-emerald-400">Select to View &rarr;</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* RIGHT: ROOMS REGISTRY FOR SELECTED COMPLEX */}
          <div className="lg:col-span-2 space-y-4">
            {activeApartment ? (
              <div className="bg-card border border-border rounded-2xl shadow-sm overflow-hidden">
                {/* Complex Banner Header */}
                <div className="p-6 border-b border-border bg-table-header flex justify-between items-center">
                  <div>
                    <h2 className="text-base font-bold text-foreground">{activeApartment.name}</h2>
                    <p className="text-xs text-muted-foreground flex items-center mt-1">
                      <MapPin size={12} className="mr-1 text-emerald-500" />
                      {activeApartment.address}
                    </p>
                  </div>
                  <Link
                    to={`/owner/apartments/${activeApartment.id}`}
                    className="text-xs font-bold text-blue-650 dark:text-blue-400 border border-blue-200 dark:border-blue-800/40 hover:bg-blue-50 dark:hover:bg-blue-950/20 px-3.5 py-2 rounded-xl transition-all shadow-sm cursor-pointer"
                  >
                    View Full Details &rarr;
                  </Link>
                </div>

                {/* Rooms Table */}
                <div className="p-4">
                  {activeRooms.length === 0 ? (
                    <div className="text-center py-12 text-muted-foreground text-xs font-semibold">
                      No rooms recorded in this building.
                    </div>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse">
                        <thead>
                          <tr className="border-b border-border text-muted-foreground text-[10px] font-bold uppercase tracking-wider">
                            <th className="pb-3 px-2">Room No</th>
                            <th className="pb-3 px-2">Rent / Mo</th>
                            <th className="pb-3 px-2">Customer Name</th>
                            <th className="pb-3 px-2">Occupancy Status</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-navy-50 dark:divide-slate-700/50 text-sm font-medium text-foreground">
                          {activeRooms.map((room) => (
                            <tr key={room.id} className="hover:bg-table-row-hover dark:bg-transparent transition-colors">
                              <td className="py-3 px-2 font-bold text-blue-600 dark:text-blue-400 hover:underline">
                                <Link to={`/owner/rooms/${room.id}`}>
                                  Room {room.roomNumber}
                                </Link>
                              </td>
                              <td className="py-3 px-2 text-emerald-600 dark:text-emerald-400 font-bold">₹{room.rentAmount.toLocaleString('en-IN')}</td>
                              <td className="py-3 px-2 text-foreground">
                                {room.currentCustomerId ? (
                                  <Link 
                                    to={`/owner/customers/${room.currentCustomerId}`}
                                    className="text-blue-600 dark:text-blue-400 hover:underline font-semibold"
                                  >
                                    {getCustomerName(room.currentCustomerId)}
                                  </Link>
                                ) : (
                                  <span className="text-slate-405 dark:text-slate-500 font-medium">None</span>
                                )}
                              </td>
                              <td className="py-3 px-2">
                                <span className={`text-[10px] px-2.5 py-1 rounded-lg border font-bold uppercase tracking-wider ${
                                  room.status === 'occupied' ? 'bg-blue-50 dark:bg-blue-950/30 text-blue-700 dark:text-blue-400 border-blue-200 dark:border-blue-800/40' :
                                  room.status === 'vacant' ? 'bg-emerald-50 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-400 border-emerald-200 dark:border-emerald-800/40' :
                                  'bg-amber-50 dark:bg-amber-950/30 text-amber-700 dark:text-amber-400 border-amber-200 dark:border-amber-800/40'
                                }`}>
                                  {room.status}
                                </span>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <div className="text-center py-12 text-muted-foreground">Select a complex from the left panel.</div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
