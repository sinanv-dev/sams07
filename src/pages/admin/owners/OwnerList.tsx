import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { subscribeToUsers, updateUserProfile, getApartments, deleteUser, updateApartment } from '../../../firebase/db';
import { UserProfile, Apartment } from '../../../types';
import { Plus, Search, Mail, Phone, Building, UserCheck, ShieldAlert, ArrowRight } from 'lucide-react';

export const OwnerList: React.FC = () => {
  const navigate = useNavigate();
  const [owners, setOwners] = useState<UserProfile[]>([]);
  const [apartments, setApartments] = useState<Apartment[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  
  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 5;

  useEffect(() => {
    // Real-time Firestore subscription observer
    const unsubscribeUsers = subscribeToUsers((allUsers) => {
      setOwners(allUsers.filter(u => u.role === 'owner'));
      setLoading(false);
    });

    loadApartments();

    return () => {
      unsubscribeUsers();
    };
  }, []);

  const loadApartments = async () => {
    try {
      const data = await getApartments();
      setApartments(data);
    } catch (err) {
      console.error(err);
    }
  };

  const handleToggleStatus = async (uid: string, currentStatus: 'active' | 'suspended') => {
    const nextStatus = currentStatus === 'active' ? 'suspended' : 'active';
    if (!confirm(`Are you sure you want to change this Owner's status to ${nextStatus.toUpperCase()}?`)) return;

    try {
      await updateUserProfile(uid, { status: nextStatus });
    } catch (err) {
      console.error(err);
    }
  };

  const handleDeleteOwner = async (uid: string, displayName: string) => {
    const ownerApts = apartments.filter(a => a.ownerId === uid);
    let confirmMsg = `Are you sure you want to permanently delete owner "${displayName}"? This action cannot be undone.`;
    if (ownerApts.length > 0) {
      confirmMsg = `WARNING: This Owner has active assigned apartments. Deleting them will leave those apartments unassigned. Do you want to proceed?`;
    }
    if (!confirm(confirmMsg)) return;

    try {
      for (const apt of ownerApts) {
        await updateApartment(apt.id, { ownerId: '', ownerName: '' });
      }
      await deleteUser(uid, 'admin-id', 'System Admin', displayName);
      // Refetch apartments to sync status
      await loadApartments();
    } catch (err) {
      console.error("Failed to delete owner: ", err);
    }
  };

  // Helper to query apartments associated to this owner
  const getManagedApartmentsText = (ownerUid: string) => {
    const ownerApts = apartments.filter(a => a.ownerId === ownerUid);
    if (ownerApts.length > 0) {
      return ownerApts.map(a => a.name).join(', ');
    }
    return 'Unassigned';
  };

  const filteredOwners = owners.filter(o => 
    o.displayName.toLowerCase().includes(searchTerm.toLowerCase()) ||
    o.email.toLowerCase().includes(searchTerm.toLowerCase())
  );

  // Pagination Logic
  const totalPages = Math.ceil(filteredOwners.length / itemsPerPage);
  const indexOfLastItem = currentPage * itemsPerPage;
  const indexOfFirstItem = indexOfLastItem - itemsPerPage;
  const currentOwners = filteredOwners.slice(indexOfFirstItem, indexOfLastItem);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-foreground tracking-tight">Owner Registry</h1>
          <p className="text-muted-foreground text-sm font-medium">Add, configure, and audit registered property owners on SAMS.</p>
        </div>
        <Link
          to="/admin/owners/new"
          className="flex items-center justify-center space-x-2 px-4 py-2.5 bg-brand-600 hover:bg-brand-700 text-white font-semibold text-sm rounded-xl transition-all duration-200 shadow-md shadow-brand-500/10"
        >
          <Plus size={18} />
          <span>Register Owner</span>
        </Link>
      </div>

      {/* Filter bar */}
      <div className="bg-card border border-border p-4 rounded-xl shadow-sm">
        <div className="relative">
          <Search className="absolute left-3 top-2.5 text-muted-foreground w-5 h-5" />
          <input
            type="text"
            placeholder="Search owners by name or email..."
            value={searchTerm}
            onChange={(e) => {
              setSearchTerm(e.target.value);
              setCurrentPage(1); // Reset page
            }}
            className="w-full bg-input/50 dark:bg-transparent border border-border rounded-xl py-2 pl-10 pr-4 text-sm font-medium focus:outline-none focus:border-brand-500 focus:bg-white dark:focus:bg-slate-900 dark:bg-slate-800 transition-colors"
          />
        </div>
      </div>

      {/* Grid Table */}
      {loading ? (
        <div className="h-64 flex items-center justify-center">
          <div className="w-8 h-8 border-4 border-brand-500 border-t-transparent rounded-full animate-spin"></div>
        </div>
      ) : filteredOwners.length === 0 ? (
        <div className="bg-card border border-border rounded-2xl p-12 text-center shadow-sm">
          <Building className="mx-auto text-muted-foreground w-12 h-12 mb-3" />
          <h3 className="font-bold text-foreground">No Owners Registered</h3>
          <p className="text-muted-foreground text-xs mt-1">Submit an Owner account creation form to catalog assets.</p>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="bg-card border border-border rounded-2xl shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-input/50 dark:bg-transparent border-b border-border text-muted-foreground text-xs font-bold uppercase tracking-wider">
                    <th className="py-4 px-6">Owner Details</th>
                    <th className="py-4 px-6">Email Address</th>
                    <th className="py-4 px-6">Phone Number</th>
                    <th className="py-4 px-6">Managed Complexes</th>
                    <th className="py-4 px-6">Status</th>
                    <th className="py-4 px-6 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-navy-50 dark:divide-slate-700/50 text-sm font-medium text-foreground">
                  {currentOwners.map((owner) => (
                    <tr key={owner.uid} className="hover:bg-table-row-hover dark:bg-transparent transition-colors">
                      <td className="py-4 px-6 flex items-center space-x-3">
                        <div className="w-9 h-9 rounded-full bg-brand-50 dark:bg-brand-950/20 text-brand-600 dark:text-brand-400 font-bold text-sm flex items-center justify-center">
                          {owner.displayName.charAt(0).toUpperCase()}
                        </div>
                        <Link to={`/admin/owners/${owner.uid}`} className="font-bold text-foreground hover:text-brand-600 dark:text-brand-400 dark:hover:text-brand-400 transition-colors">
                          {owner.displayName}
                        </Link>
                      </td>
                      <td className="py-4 px-6">
                        <div className="flex items-center text-foreground">
                          <Mail size={14} className="mr-1.5 text-muted-foreground" />
                          {owner.email}
                        </div>
                      </td>
                      <td className="py-4 px-6">
                        <div className="flex items-center text-foreground">
                          <Phone size={14} className="mr-1.5 text-muted-foreground" />
                          {owner.phoneNumber || "Not provided"}
                        </div>
                      </td>
                      <td className="py-4 px-6 text-foreground">
                        <span className="bg-card dark:bg-slate-700 text-foreground text-xs px-2.5 py-1 rounded-lg">
                          {getManagedApartmentsText(owner.uid)}
                        </span>
                      </td>
                      <td className="py-4 px-6">
                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold uppercase tracking-wider ${
                          owner.status === 'active' 
                            ? 'bg-emerald-100 text-emerald-800' 
                            : 'bg-red-100 text-red-800'
                        }`}>
                          {owner.status}
                        </span>
                      </td>
                      <td className="py-4 px-6 text-right">
                        <div className="flex items-center justify-end space-x-2">
                          <Link 
                            to={`/admin/owners/${owner.uid}/edit`} 
                            className="text-xs font-bold text-foreground hover:text-brand-600 dark:text-brand-400 dark:hover:text-brand-400 bg-input hover:bg-brand-50 dark:bg-brand-950/20 dark:hover:bg-brand-950/20 px-2.5 py-1.5 rounded-lg border border-border transition-colors"
                          >
                            Edit
                          </Link>
                          <button
                            onClick={() => handleToggleStatus(owner.uid, owner.status)}
                            className={`text-xs font-bold px-2.5 py-1.5 rounded-lg border transition-colors ${
                              owner.status === 'active' 
                                ? 'bg-red-50 text-red-600 border-red-100 hover:bg-red-100' 
                                : 'bg-emerald-50 text-emerald-600 border-emerald-100 hover:bg-emerald-100'
                            }`}
                          >
                            {owner.status === 'active' ? 'Disable' : 'Enable'}
                          </button>
                          <button
                            onClick={() => handleDeleteOwner(owner.uid, owner.displayName)}
                            className="text-xs font-bold text-red-600 hover:text-white bg-red-600/10 hover:bg-red-600 px-2.5 py-1.5 rounded-lg border border-red-200 dark:border-red-950/20 transition-colors"
                          >
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Pagination Controls */}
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
