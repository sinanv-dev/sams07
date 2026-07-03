import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { subscribeToUsers, updateUserProfile, getRooms, getApartments } from '../../../firebase/db';
import { UserProfile, Room, Apartment } from '../../../types';
import { Search, Home, Mail, Phone, Eye, UserMinus, UserCheck } from 'lucide-react';

export const CustomerList: React.FC = () => {
  const [customers, setCustomers] = useState<UserProfile[]>([]);
  const [rooms, setRooms] = useState<Room[]>([]);
  const [apartments, setApartments] = useState<Apartment[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  
  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 5;

  useEffect(() => {
    // Real-time Firestore user subscription
    const unsubscribeUsers = subscribeToUsers((allUsers) => {
      setCustomers(allUsers.filter(u => u.role === 'customer'));
      setLoading(false);
    });

    loadAssets();

    return () => unsubscribeUsers();
  }, []);

  const loadAssets = async () => {
    try {
      const [allRooms, allApts] = await Promise.all([getRooms(), getApartments()]);
      setRooms(allRooms);
      setApartments(allApts);
    } catch (err) {
      console.error(err);
    }
  };

  const handleToggleStatus = async (uid: string, currentStatus: 'active' | 'suspended') => {
    const nextStatus = currentStatus === 'active' ? 'suspended' : 'active';
    if (!confirm(`Are you sure you want to change this Customer's status to ${nextStatus.toUpperCase()}?`)) return;

    try {
      await updateUserProfile(uid, { status: nextStatus });
    } catch (err) {
      console.error(err);
    }
  };

  const getLeaseRoomText = (customerId: string) => {
    const room = rooms.find(r => r.currentCustomerId === customerId);
    if (!room) return 'Not Assigned';
    
    const apt = apartments.find(a => a.id === room.apartmentId);
    const aptName = apt ? apt.name : 'Unknown';
    return `${aptName} • Rm ${room.roomNumber}`;
  };

  const filteredCustomers = customers.filter(c =>
    c.displayName.toLowerCase().includes(searchTerm.toLowerCase()) ||
    c.email.toLowerCase().includes(searchTerm.toLowerCase())
  );

  // Pagination Logic
  const totalPages = Math.ceil(filteredCustomers.length / itemsPerPage);
  const indexOfLastItem = currentPage * itemsPerPage;
  const indexOfFirstItem = indexOfLastItem - itemsPerPage;
  const currentCustomers = filteredCustomers.slice(indexOfFirstItem, indexOfLastItem);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-black text-foreground tracking-tight">Customer Registry</h1>
        <p className="text-muted-foreground text-sm font-medium">Verify profiles, audit tenancy records, and manage account access states.</p>
      </div>

      {/* Filter and Search */}
      <div className="bg-card border border-border p-4 rounded-xl shadow-sm">
        <div className="relative">
          <Search className="absolute left-3 top-2.5 text-muted-foreground w-5 h-5" />
          <input
            type="text"
            placeholder="Search customers by name or email..."
            value={searchTerm}
            onChange={(e) => {
              setSearchTerm(e.target.value);
              setCurrentPage(1);
            }}
            className="w-full bg-input/50 dark:bg-transparent border border-border rounded-xl py-2 pl-10 pr-4 text-sm font-medium focus:outline-none focus:border-brand-500 focus:bg-white dark:focus:bg-slate-900 dark:bg-slate-800 transition-colors"
          />
        </div>
      </div>

      {/* Table grid */}
      {loading ? (
        <div className="h-64 flex items-center justify-center">
          <div className="w-8 h-8 border-4 border-brand-500 border-t-transparent rounded-full animate-spin"></div>
        </div>
      ) : filteredCustomers.length === 0 ? (
        <div className="bg-card border border-border rounded-2xl p-12 text-center shadow-sm">
          <Search className="mx-auto text-muted-foreground w-12 h-12 mb-3" />
          <h3 className="font-bold text-foreground">No Customers Found</h3>
          <p className="text-muted-foreground text-xs mt-1">Customers register profiles automatically on signup.</p>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="bg-card border border-border rounded-2xl shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-input/50 dark:bg-transparent border-b border-border text-muted-foreground text-xs font-bold uppercase tracking-wider">
                    <th className="py-4 px-6">Customer Name</th>
                    <th className="py-4 px-6">Contact Info</th>
                    <th className="py-4 px-6">Leased Room</th>
                    <th className="py-4 px-6">Account Status</th>
                    <th className="py-4 px-6 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-navy-50 dark:divide-slate-700/50 text-sm font-medium text-foreground">
                  {currentCustomers.map((customer) => (
                    <tr key={customer.uid} className="hover:bg-table-row-hover dark:bg-transparent transition-colors">
                      <td className="py-4 px-6 flex items-center space-x-3">
                        <div className="w-9 h-9 rounded-full bg-brand-50 dark:bg-brand-950/20 text-brand-600 dark:text-brand-400 font-bold text-sm flex items-center justify-center">
                          {customer.displayName.charAt(0).toUpperCase()}
                        </div>
                        <Link to={`/admin/customers/${customer.uid}`} className="font-bold text-foreground hover:text-brand-600 dark:text-brand-400 dark:hover:text-brand-400 transition-colors">
                          {customer.displayName}
                        </Link>
                      </td>
                      <td className="py-4 px-6">
                        <div className="flex flex-col space-y-1 text-xs text-foreground">
                          <span className="flex items-center"><Mail size={12} className="mr-1.5 text-muted-foreground" /> {customer.email}</span>
                          <span className="flex items-center"><Phone size={12} className="mr-1.5 text-muted-foreground" /> {customer.phoneNumber || 'No phone'}</span>
                        </div>
                      </td>
                      <td className="py-4 px-6 text-foreground">
                        <div className="flex items-center">
                          <Home size={14} className="mr-1.5 text-muted-foreground" />
                          <span className="text-xs font-semibold">{getLeaseRoomText(customer.uid)}</span>
                        </div>
                      </td>
                      <td className="py-4 px-6">
                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold uppercase tracking-wider ${
                          customer.status === 'active' 
                            ? 'bg-emerald-100 text-emerald-800' 
                            : 'bg-red-100 text-red-800'
                        }`}>
                          {customer.status}
                        </span>
                      </td>
                      <td className="py-4 px-6 text-right">
                        <div className="flex items-center justify-end space-x-2">
                          <Link
                            to={`/admin/customers/${customer.uid}`}
                            className="p-1.5 text-foreground hover:text-brand-600 dark:text-brand-400 dark:hover:text-brand-400 bg-input rounded-lg hover:shadow-sm transition-all"
                            title="View Customer Profile"
                          >
                            <Eye size={14} />
                          </Link>
                          <Link 
                            to={`/admin/customers/${customer.uid}/edit`} 
                            className="text-xs font-bold text-foreground hover:text-brand-600 dark:text-brand-400 dark:hover:text-brand-400 bg-input hover:bg-brand-50 dark:bg-brand-950/20 dark:hover:bg-brand-950/20 px-2 py-1.5 rounded-lg border border-border transition-all"
                          >
                            Edit
                          </Link>
                          <button
                            onClick={() => handleToggleStatus(customer.uid, customer.status)}
                            className={`text-xs font-bold px-2.5 py-1.5 rounded-lg border transition-colors ${
                              customer.status === 'active' 
                                ? 'bg-red-50 text-red-600 border-red-100 hover:bg-red-100' 
                                : 'bg-emerald-50 text-emerald-600 border-emerald-100 hover:bg-emerald-100'
                            }`}
                          >
                            {customer.status === 'active' ? 'Suspend' : 'Activate'}
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between border-t border-border pt-4">
              <span className="text-xs text-muted-foreground font-semibold">
                Showing page {currentPage} of {totalPages}
              </span>
              <div className="flex items-center space-x-2">
                <button
                  disabled={currentPage === 1}
                  onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                  className="px-3 py-1.5 border border-border dark:border-slate-700 text-foreground hover:text-foreground disabled:opacity-50 text-xs font-bold rounded-lg hover:bg-white dark:hover:bg-slate-700 dark:bg-slate-800 transition-all"
                >
                  Previous
                </button>
                <button
                  disabled={currentPage === totalPages}
                  onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
                  className="px-3 py-1.5 border border-border dark:border-slate-700 text-foreground hover:text-foreground disabled:opacity-50 text-xs font-bold rounded-lg hover:bg-white dark:hover:bg-slate-700 dark:bg-slate-800 transition-all"
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
