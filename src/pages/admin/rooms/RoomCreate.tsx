import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { ArrowLeft, Save, AlertCircle, Plus, Trash2, Image } from 'lucide-react';
import { createRoom, getApartments } from '../../../firebase/db';
import { Apartment } from '../../../types';

const FEATURE_OPTIONS = [
  'AC', 'Attached Bathroom', 'Balcony', 'WiFi', 'Wardrobe', 
  'Refrigerator', 'Washing Machine', 'Kitchen', 'Parking'
];

export const RoomCreate: React.FC = () => {
  const navigate = useNavigate();
  const [apartments, setApartments] = useState<Apartment[]>([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  // Form states
  const [form, setForm] = useState({
    apartmentId: '',
    roomNumber: '',
    roomName: '',
    floor: '',
    wing: '',
    roomType: 'Single',
    rentAmount: '',
    securityDeposit: '',
    maintenanceCharge: '',
    electricityBillingType: 'metered' as 'metered' | 'flat',
    status: 'vacant' as 'vacant' | 'occupied' | 'reserved' | 'maintenance' | 'cleaning',
    description: '',
    electricityMeterId: '',
    coverPhoto: '',
  });

  const [features, setFeatures] = useState<string[]>([]);
  const [galleryImages, setGalleryImages] = useState<string[]>([]);
  const [newImage, setNewImage] = useState('');

  useEffect(() => {
    getApartments().then(setApartments);
  }, []);

  const handleFeatureToggle = (feat: string) => {
    setFeatures(prev => 
      prev.includes(feat) ? prev.filter(f => f !== feat) : [...prev, feat]
    );
  };

  const addGalleryImage = () => {
    if (newImage.trim()) {
      setGalleryImages(prev => [...prev, newImage.trim()]);
      setNewImage('');
    }
  };

  const removeGalleryImage = (index: number) => {
    setGalleryImages(prev => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    
    if (!form.apartmentId || !form.roomNumber || !form.rentAmount) {
      setError('Apartment, Room Number, and Rent Amount are required.');
      return;
    }

    setSaving(true);
    try {
      await createRoom({
        apartmentId: form.apartmentId,
        roomNumber: form.roomNumber,
        floor: form.floor ? parseInt(form.floor) : undefined,
        rentAmount: parseFloat(form.rentAmount),
        status: form.status,
        currentCustomerId: null,
        wing: form.wing || undefined,
        roomType: form.roomType,
        securityDeposit: form.securityDeposit ? parseFloat(form.securityDeposit) : undefined,
        maintenanceCharge: form.maintenanceCharge ? parseFloat(form.maintenanceCharge) : undefined,
        electricityBillingType: form.electricityBillingType,
        features,
        coverPhoto: form.coverPhoto || undefined,
        images: galleryImages,
        description: form.description || undefined,
        electricityMeterId: form.electricityMeterId || undefined,
        documents: [],
      });
      navigate('/admin/rooms');
    } catch (err: any) {
      setError(err.message || 'Failed to create room');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto p-6 space-y-6">
      <div className="flex items-center gap-3">
        <Link to="/admin/rooms" className="p-2 hover:bg-muted rounded-lg text-muted-foreground hover:text-foreground transition-colors">
          <ArrowLeft size={20} />
        </Link>
        <div>
          <h1 className="text-2xl font-bold text-foreground">Add Room</h1>
          <p className="text-sm text-muted-foreground">Create a new room listing in SAMS Asset Portfolio</p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {error && (
          <div className="bg-red-500/10 border border-red-500/30 text-red-400 px-4 py-3 rounded-xl text-sm flex gap-2"><AlertCircle size={16} />{error}</div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Main Info */}
          <div className="lg:col-span-2 space-y-6">
            <div className="bg-card border border-border rounded-2xl p-6 space-y-4">
              <h2 className="text-base font-bold text-foreground">Basic Information</h2>
              
              <div>
                <label className="block text-sm font-medium text-foreground mb-1.5">Apartment *</label>
                <select
                  value={form.apartmentId}
                  onChange={e => setForm(f => ({ ...f, apartmentId: e.target.value }))}
                  className="w-full px-3 py-2.5 bg-input border border-border rounded-xl text-foreground text-sm focus:outline-none focus:border-brand-500"
                >
                  <option value="">Select Apartment</option>
                  {apartments.map(a => <option key={a.id} value={a.id}>{a.name}</option>)}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-foreground mb-1.5">Room Number *</label>
                  <input
                    value={form.roomNumber}
                    onChange={e => setForm(f => ({ ...f, roomNumber: e.target.value }))}
                    placeholder="e.g. 101"
                    className="w-full px-3 py-2.5 bg-input border border-border rounded-xl text-foreground text-sm focus:outline-none focus:border-brand-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-foreground mb-1.5">Room Name (Optional)</label>
                  <input
                    value={form.roomName}
                    onChange={e => setForm(f => ({ ...f, roomName: e.target.value }))}
                    placeholder="e.g. Premium Single A"
                    className="w-full px-3 py-2.5 bg-input border border-border rounded-xl text-foreground text-sm focus:outline-none focus:border-brand-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm font-medium text-foreground mb-1.5">Floor</label>
                  <input
                    type="number"
                    value={form.floor}
                    onChange={e => setForm(f => ({ ...f, floor: e.target.value }))}
                    placeholder="e.g. 1"
                    className="w-full px-3 py-2.5 bg-input border border-border rounded-xl text-foreground text-sm focus:outline-none focus:border-brand-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-foreground mb-1.5">Wing / Block</label>
                  <input
                    value={form.wing}
                    onChange={e => setForm(f => ({ ...f, wing: e.target.value }))}
                    placeholder="e.g. Block A"
                    className="w-full px-3 py-2.5 bg-input border border-border rounded-xl text-foreground text-sm focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-foreground mb-1.5">Room Type</label>
                  <select
                    value={form.roomType}
                    onChange={e => setForm(f => ({ ...f, roomType: e.target.value }))}
                    className="w-full px-3 py-2.5 bg-input border border-border rounded-xl text-foreground text-sm focus:outline-none"
                  >
                    <option value="Single">Single Room</option>
                    <option value="Double">Double Share</option>
                    <option value="Suite">Executive Suite</option>
                    <option value="Studio">Studio Apartment</option>
                  </select>
                </div>
              </div>
            </div>

            {/* Pricing Details */}
            <div className="bg-card border border-border rounded-2xl p-6 space-y-4">
              <h2 className="text-base font-bold text-foreground">Pricing & Utilities</h2>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-foreground mb-1.5">Monthly Rent *</label>
                  <input
                    type="number"
                    value={form.rentAmount}
                    onChange={e => setForm(f => ({ ...f, rentAmount: e.target.value }))}
                    placeholder="₹ 12,000"
                    className="w-full px-3 py-2.5 bg-input border border-border rounded-xl text-foreground text-sm focus:outline-none focus:border-brand-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-foreground mb-1.5">Security Deposit</label>
                  <input
                    type="number"
                    value={form.securityDeposit}
                    onChange={e => setForm(f => ({ ...f, securityDeposit: e.target.value }))}
                    placeholder="₹ 20,000"
                    className="w-full px-3 py-2.5 bg-input border border-border rounded-xl text-foreground text-sm focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-foreground mb-1.5">Maintenance Charge</label>
                  <input
                    type="number"
                    value={form.maintenanceCharge}
                    onChange={e => setForm(f => ({ ...f, maintenanceCharge: e.target.value }))}
                    placeholder="₹ 1,500"
                    className="w-full px-3 py-2.5 bg-input border border-border rounded-xl text-foreground text-sm focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-foreground mb-1.5">Electricity Billing Type</label>
                  <select
                    value={form.electricityBillingType}
                    onChange={e => setForm(f => ({ ...f, electricityBillingType: e.target.value as any }))}
                    className="w-full px-3 py-2.5 bg-input border border-border rounded-xl text-foreground text-sm focus:outline-none"
                  >
                    <option value="metered">Metered Consumption</option>
                    <option value="flat">Flat Monthly Rate</option>
                  </select>
                </div>
              </div>
              
              <div>
                <label className="block text-sm font-medium text-foreground mb-1.5">Electricity Meter ID (Optional)</label>
                <input
                  value={form.electricityMeterId}
                  onChange={e => setForm(f => ({ ...f, electricityMeterId: e.target.value }))}
                  placeholder="e.g. MET-RM101"
                  className="w-full px-3 py-2.5 bg-input border border-border rounded-xl text-foreground text-sm focus:outline-none"
                />
              </div>
            </div>

            {/* Features Checklist */}
            <div className="bg-card border border-border rounded-2xl p-6 space-y-4">
              <h2 className="text-base font-bold text-foreground">Room Features & Amenities</h2>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {FEATURE_OPTIONS.map(feat => {
                  const active = features.includes(feat);
                  return (
                    <button
                      key={feat}
                      type="button"
                      onClick={() => handleFeatureToggle(feat)}
                      className={`flex items-center gap-2 px-3 py-2.5 rounded-xl border text-sm font-medium transition-colors text-left ${
                        active 
                          ? 'bg-brand-600/10 border-brand-500/50 text-brand-400' 
                          : 'bg-muted border-border text-muted-foreground hover:text-foreground'
                      }`}
                    >
                      <input 
                        type="checkbox" 
                        checked={active} 
                        readOnly 
                        className="rounded text-brand-600 border-border focus:ring-0 focus:ring-offset-0 pointer-events-none"
                      />
                      <span>{feat}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Right Panel: Status, Description, & Images */}
          <div className="space-y-6">
            <div className="bg-card border border-border rounded-2xl p-5 space-y-4">
              <h2 className="text-sm font-bold uppercase tracking-wider text-muted-foreground">Status & Settings</h2>
              
              <div>
                <label className="block text-sm font-medium text-foreground mb-1.5">Occupancy Status</label>
                <select
                  value={form.status}
                  onChange={e => setForm(f => ({ ...f, status: e.target.value as any }))}
                  className="w-full px-3 py-2 bg-input border border-border rounded-xl text-foreground text-sm focus:outline-none"
                >
                  <option value="vacant">Vacant</option>
                  <option value="reserved">Reserved</option>
                  <option value="maintenance">Maintenance</option>
                  <option value="cleaning">Cleaning</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-foreground mb-1.5">Description Notes</label>
                <textarea
                  value={form.description}
                  onChange={e => setForm(f => ({ ...f, description: e.target.value }))}
                  rows={4}
                  placeholder="Special instructions, condition records..."
                  className="w-full px-3 py-2 bg-input border border-border rounded-xl text-foreground text-sm focus:outline-none resize-none"
                />
              </div>
            </div>

            {/* Room Images */}
            <div className="bg-card border border-border rounded-2xl p-5 space-y-4">
              <h2 className="text-sm font-bold uppercase tracking-wider text-muted-foreground">Room Media & Gallery</h2>
              
              <div>
                <label className="block text-sm font-medium text-foreground mb-1.5">Cover Image URL</label>
                <input
                  value={form.coverPhoto}
                  onChange={e => setForm(f => ({ ...f, coverPhoto: e.target.value }))}
                  placeholder="https://example.com/cover.jpg"
                  className="w-full px-3 py-2 bg-input border border-border rounded-xl text-foreground text-sm focus:outline-none focus:border-brand-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-foreground mb-1.5">Gallery Image URLs</label>
                <div className="flex gap-2">
                  <input
                    value={newImage}
                    onChange={e => setNewImage(e.target.value)}
                    placeholder="https://example.com/image.jpg"
                    className="flex-1 px-3 py-2 bg-input border border-border rounded-xl text-foreground text-sm focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={addGalleryImage}
                    className="p-2 bg-muted hover:bg-muted/80 border border-border rounded-xl text-foreground transition-all"
                  >
                    <Plus size={16} />
                  </button>
                </div>
              </div>

              {galleryImages.length > 0 && (
                <div className="grid grid-cols-3 gap-2 border-t border-border pt-3">
                  {galleryImages.map((img, idx) => (
                    <div key={idx} className="relative group rounded-xl overflow-hidden border border-border h-16 bg-muted">
                      <img src={img} alt="" className="w-full h-full object-cover" />
                      <button
                        type="button"
                        onClick={() => removeGalleryImage(idx)}
                        className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 flex items-center justify-center text-red-400 transition-opacity"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Actions */}
            <div className="flex gap-3">
              <Link to="/admin/rooms" className="flex-1 py-2.5 border border-border rounded-xl text-center text-foreground hover:bg-muted text-sm font-semibold transition-colors">
                Cancel
              </Link>
              <button
                type="submit"
                disabled={saving}
                className="flex-1 py-2.5 bg-brand-600 hover:bg-brand-700 text-white rounded-xl font-bold text-sm transition-colors flex items-center justify-center gap-2 disabled:opacity-50"
              >
                <Save size={16} /> {saving ? 'Saving...' : 'Add Room'}
              </button>
            </div>
          </div>
        </div>
      </form>
    </div>
  );
};
