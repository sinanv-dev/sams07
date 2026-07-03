import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { registerCustomer } from '../../firebase/auth';
import { Building, User, Mail, Phone, Lock, AlertCircle } from 'lucide-react';
import { PublicLayout } from '../../layouts/PublicLayout';

export const Register: React.FC = () => {
  const navigate = useNavigate();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (password.length < 5) {
      setErrorMsg('Password must be at least 5 characters.');
      return;
    }

    setLoading(true);
    try {
      await registerCustomer(email, password, name, phone);
      navigate('/customer/dashboard');
    } catch (err: any) {
      setErrorMsg(err.message || 'Registration failed. Try again.');
      setLoading(false);
    }
  };

  return (
    <PublicLayout>
      <div className="flex-1 flex items-center justify-center p-4 md:p-6 my-12">
        <div className="w-full max-w-md bg-white dark:bg-slate-800 border border-navy-100/10 dark:border-slate-700 shadow-2xl rounded-3xl overflow-hidden p-8 space-y-6 transition-colors">
        
        {/* Header */}
        <div className="flex flex-col items-center text-center space-y-2">
          <div className="w-12 h-12 bg-brand-600 dark:bg-brand-700 text-white rounded-2xl flex items-center justify-center shadow-lg shadow-brand-500/20">
            <Building size={24} />
          </div>
          <h1 className="text-xl font-black text-navy-900 dark:text-slate-50 tracking-tight transition-colors">Create SAMS Account</h1>
          <p className="text-xs text-navy-400 dark:text-slate-400 font-semibold uppercase tracking-wider transition-colors">Start browsing premium rooms</p>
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
                placeholder="John Doe"
                className="w-full bg-navy-50/50 dark:bg-transparent border border-navy-100 dark:border-slate-700 rounded-xl py-2 pl-10 pr-4 text-sm font-medium text-navy-800 dark:text-slate-100 focus:outline-none focus:border-brand-500 focus:bg-white dark:focus:bg-slate-900 transition-all duration-205"
              />
            </div>
          </div>

          <div>
            <label className="block text-[10px] font-bold uppercase tracking-wider text-navy-400 dark:text-slate-400 mb-1 transition-colors">Email Address</label>
            <div className="relative">
              <Mail className="absolute left-3 top-2.5 text-navy-400 dark:text-slate-500 w-5 h-5" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@sams.com"
                className="w-full bg-navy-50/50 dark:bg-transparent border border-navy-100 dark:border-slate-700 rounded-xl py-2 pl-10 pr-4 text-sm font-medium text-navy-800 dark:text-slate-100 focus:outline-none focus:border-brand-500 focus:bg-white dark:focus:bg-slate-900 transition-all duration-205"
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
                placeholder="+1 (555) 123-4567"
                className="w-full bg-navy-50/50 dark:bg-transparent border border-navy-100 dark:border-slate-700 rounded-xl py-2 pl-10 pr-4 text-sm font-medium text-navy-800 dark:text-slate-100 focus:outline-none focus:border-brand-500 focus:bg-white dark:focus:bg-slate-900 transition-all duration-205"
              />
            </div>
          </div>

          <div>
            <label className="block text-[10px] font-bold uppercase tracking-wider text-navy-400 dark:text-slate-400 mb-1 transition-colors">Password</label>
            <div className="relative">
              <Lock className="absolute left-3 top-2.5 text-navy-400 dark:text-slate-500 w-5 h-5" />
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Min 5 characters"
                className="w-full bg-navy-50/50 dark:bg-transparent border border-navy-100 dark:border-slate-700 rounded-xl py-2 pl-10 pr-4 text-sm font-medium text-navy-800 dark:text-slate-100 focus:outline-none focus:border-brand-500 focus:bg-white dark:focus:bg-slate-900 transition-all duration-205"
              />
            </div>
          </div>

          {errorMsg && (
            <div className="p-3 bg-red-50 dark:bg-red-950/20 border border-red-200 dark:border-red-800/30 rounded-xl text-xs font-semibold text-red-800 dark:text-red-400 flex items-start space-x-2 transition-colors">
              <AlertCircle size={16} className="mt-0.5 flex-shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 bg-brand-600 hover:bg-brand-700 disabled:bg-navy-200 dark:disabled:bg-slate-700 disabled:text-navy-400 dark:disabled:text-slate-500 text-white rounded-xl text-sm font-bold shadow-lg shadow-brand-500/10 hover:shadow-brand-500/20 active:scale-95 transition-all duration-200"
          >
            {loading ? 'Creating account...' : 'Create Account'}
          </button>
        </form>

        <div className="text-center text-xs font-semibold text-navy-500 dark:text-slate-400 border-t border-navy-50 dark:border-slate-700/50 pt-4 transition-colors">
          <span>Already registered? </span>
          <Link to="/login" className="text-brand-600 dark:text-brand-400 hover:text-brand-800 dark:hover:text-brand-300 hover:underline">
            Sign In
          </Link>
        </div>

        </div>
      </div>
    </PublicLayout>
  );
};
