import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { createUserWithEmailAndPassword } from 'firebase/auth';
import { auth } from '../../firebase/config';
import { createUserProfile } from '../../firebase/db';
import { Building, Shield, User, Mail, Phone, Lock, AlertCircle, CheckCircle } from 'lucide-react';
import { PublicLayout } from '../../layouts/PublicLayout';

export const InitializeSystem: React.FC = () => {
  const navigate = useNavigate();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');
    setLoading(true);

    if (!name.trim() || !email.trim() || !phone.trim() || !password || !confirmPassword) {
      setErrorMsg('All fields are required.');
      setLoading(false);
      return;
    }

    if (password !== confirmPassword) {
      setErrorMsg('Passwords do not match.');
      setLoading(false);
      return;
    }

    if (password.length < 6) {
      setErrorMsg('Password must be at least 6 characters long.');
      setLoading(false);
      return;
    }

    try {
      if (!auth) {
        throw new Error('Firebase Authentication is not configured or ready.');
      }

      // 1. Create the primary administrator account in Firebase Authentication
      const userCredential = await createUserWithEmailAndPassword(auth, email.trim(), password);
      const uid = userCredential.user.uid;

      // 2. Create the corresponding user profile in Firestore
      await createUserProfile(uid, {
        uid,
        email: email.trim().toLowerCase(),
        displayName: name.trim(),
        phoneNumber: phone.trim(),
        role: 'admin',
        status: 'active',
        createdAt: Date.now()
      });

      localStorage.setItem('sams_system_initialized', 'true');

      setSuccessMsg('System Initialized successfully! The SAMS primary Administrator has been created.');
      setTimeout(() => {
        navigate('/admin/dashboard');
      }, 2000);
    } catch (err: any) {
      console.error('Initialization error:', err);
      setErrorMsg(err.message || 'Failed to initialize the system. Please try again.');
      setLoading(false);
    }
  };

  return (
    <PublicLayout>
      <div className="flex-1 flex items-center justify-center p-4 md:p-6 my-12 animate-fadeIn">
        <div className="w-full max-w-lg bg-white dark:bg-slate-800 border-2 border-brand-500/20 dark:border-brand-500/10 shadow-2xl rounded-3xl overflow-hidden p-8 space-y-6 relative transition-colors">
          
          {/* Header */}
          <div className="flex flex-col items-center text-center space-y-2">
            <div className="w-12 h-12 bg-brand-600 dark:bg-brand-700 text-white rounded-2xl flex items-center justify-center shadow-lg shadow-brand-500/20">
              <Shield size={24} />
            </div>
            <h1 className="text-2xl font-black text-navy-900 dark:text-slate-50 tracking-tight transition-colors">SAMS Setup & Initialization</h1>
            <p className="text-xs text-navy-450 dark:text-slate-455 font-medium transition-colors">
              Deploy your secure smart accommodation portal. Create the primary System Administrator account.
            </p>
          </div>

          {/* Secure Notice Card */}
          <div className="p-4 bg-brand-50/50 dark:bg-brand-950/10 border border-brand-100 dark:border-brand-900/30 rounded-2xl space-y-1 text-brand-850 dark:text-brand-400">
            <h4 className="font-extrabold text-[11px] uppercase tracking-wider">Gateway Initialization Pending</h4>
            <p className="text-[10px] leading-relaxed">
              This process runs only once. Upon successful creation of this Administrator, this system setup page will be disabled forever.
            </p>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-[10px] font-bold uppercase tracking-wider text-navy-400 dark:text-slate-400 mb-1 transition-colors">Full Name</label>
              <div className="relative">
                <User className="absolute left-3 top-2.5 text-navy-400 dark:text-slate-500 w-5 h-5" />
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Administrator"
                  className="w-full bg-navy-50/50 dark:bg-transparent border border-navy-100 dark:border-slate-700 rounded-xl py-2 pl-10 pr-4 text-sm font-medium text-navy-850 dark:text-slate-100 focus:outline-none focus:border-brand-500 focus:bg-white dark:focus:bg-slate-900 transition-all duration-200"
                />
              </div>
            </div>

            <div>
              <label className="block text-[10px] font-bold uppercase tracking-wider text-navy-400 dark:text-slate-400 mb-1 transition-colors">Admin Email Address</label>
              <div className="relative">
                <Mail className="absolute left-3 top-2.5 text-navy-400 dark:text-slate-500 w-5 h-5" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@sams.in"
                  className="w-full bg-navy-50/50 dark:bg-transparent border border-navy-100 dark:border-slate-700 rounded-xl py-2 pl-10 pr-4 text-sm font-medium text-navy-850 dark:text-slate-100 focus:outline-none focus:border-brand-500 focus:bg-white dark:focus:bg-slate-900 transition-all duration-200"
                />
              </div>
            </div>

            <div>
              <label className="block text-[10px] font-bold uppercase tracking-wider text-navy-400 dark:text-slate-400 mb-1 transition-colors">Phone Number</label>
              <div className="relative">
                <Phone className="absolute left-3 top-2.5 text-navy-400 dark:text-slate-500 w-5 h-5" />
                <input
                  type="text"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+91 98765 43210"
                  className="w-full bg-navy-50/50 dark:bg-transparent border border-navy-100 dark:border-slate-700 rounded-xl py-2 pl-10 pr-4 text-sm font-medium text-navy-850 dark:text-slate-100 focus:outline-none focus:border-brand-500 focus:bg-white dark:focus:bg-slate-900 transition-all duration-200"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-navy-400 dark:text-slate-400 mb-1 transition-colors">Password</label>
                <div className="relative">
                  <Lock className="absolute left-3 top-2.5 text-navy-400 dark:text-slate-500 w-5 h-5" />
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full bg-navy-50/50 dark:bg-transparent border border-navy-100 dark:border-slate-700 rounded-xl py-2 pl-10 pr-4 text-sm font-medium text-navy-850 dark:text-slate-100 focus:outline-none focus:border-brand-500 focus:bg-white dark:focus:bg-slate-900 transition-all duration-200"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-navy-400 dark:text-slate-400 mb-1 transition-colors">Confirm Password</label>
                <div className="relative">
                  <Lock className="absolute left-3 top-2.5 text-navy-400 dark:text-slate-500 w-5 h-5" />
                  <input
                    type="password"
                    required
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full bg-navy-50/50 dark:bg-transparent border border-navy-100 dark:border-slate-700 rounded-xl py-2 pl-10 pr-4 text-sm font-medium text-navy-850 dark:text-slate-100 focus:outline-none focus:border-brand-500 focus:bg-white dark:focus:bg-slate-900 transition-all duration-200"
                  />
                </div>
              </div>
            </div>

            {errorMsg && (
              <div className="p-3 bg-red-50 dark:bg-red-950/20 border border-red-200 dark:border-red-800/30 rounded-xl text-xs font-semibold text-red-800 dark:text-red-400 flex items-start space-x-2 transition-colors">
                <AlertCircle size={16} className="mt-0.5 flex-shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}

            {successMsg && (
              <div className="p-3 bg-emerald-50 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-800/30 rounded-xl text-xs font-semibold text-emerald-800 dark:text-emerald-400 flex items-start space-x-2 transition-colors">
                <CheckCircle size={16} className="mt-0.5 flex-shrink-0" />
                <span>{successMsg}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={loading || !!successMsg}
              className="w-full py-3 bg-brand-600 hover:bg-brand-700 disabled:bg-navy-200 dark:disabled:bg-slate-700 disabled:text-navy-400 dark:disabled:text-slate-500 text-white rounded-xl text-sm font-bold shadow-lg shadow-brand-500/10 hover:shadow-brand-500/20 active:scale-95 transition-all duration-200"
            >
              {loading ? 'Initializing Core Gateway...' : 'Initialize System & Register Admin'}
            </button>
          </form>

        </div>
      </div>
    </PublicLayout>
  );
};
export default InitializeSystem;
