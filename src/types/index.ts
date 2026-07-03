export interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  role: 'admin' | 'owner' | 'customer';
  phoneNumber: string;
  createdAt: number;
  status: 'active' | 'suspended';
  themePreference?: 'light' | 'dark' | 'system';
  photoUrl?: string;
  dob?: string;
  emergencyContact?: string;
  address?: string;
  businessInfo?: string;
  
  // Custom SAMS customer management properties
  gender?: string;
  nationality?: string;
  bloodGroup?: string;
  parentDetails?: string; // parent/guardian details
  collegeCompany?: string; // college / company
  occupation?: string;
  lastLogin?: number;

  // Lease metadata
  leaseAgreementNumber?: string;
  leaseStartDate?: string;
  leaseEndDate?: string;
  leaseMonthlyRent?: number;
  leaseSecurityDeposit?: number;
  leaseElectricityRate?: number;
  leaseSpecialConditions?: string;
  leaseStatus?: 'active' | 'terminated' | 'expired' | 'pending';
  leaseFileUrl?: string;
  ownerId?: string;
  apartmentId?: string;
  roomId?: string;
  leaseId?: string;
}

export interface Apartment {
  id: string;
  name: string;
  address: string;
  description: string;
  imageUrl: string;
  amenities: string[];
  totalRooms: number;
  createdAt: number;
  ownerId?: string;
  ownerName?: string;
  floors?: number;
  rentMin?: number;
  rentMax?: number;
  securityDeposit?: number;
  status?: 'active' | 'archived';
  googleMapsLink?: string;
  rules?: string;
  additionalImages?: string[];
  coverImage?: string;
  galleryImages?: string[];
  electricityRatePerUnit?: number;
  defaultRentAmount?: number;
}

export interface Room {
  id: string;
  apartmentId: string;
  roomNumber: string;
  status: 'vacant' | 'occupied' | 'reserved' | 'maintenance' | 'cleaning';
  rentAmount: number;
  currentCustomerId: string | null;
  createdAt: number;
  floor?: number;
  size?: string;
  description?: string;
  electricityMeterId?: string;
  wing?: string;
  roomType?: string; // e.g. Single, Double, Suite
  securityDeposit?: number;
  maintenanceCharge?: number;
  electricityBillingType?: 'metered' | 'flat';
  features?: string[]; // e.g. ['AC', 'WiFi', 'Kitchen']
  coverPhoto?: string;
  ownerId?: string;
  rent?: number;
  assignedCustomerId?: string | null;
  electricityRate?: number;
  images?: string[];
  documents?: string[]; // document IDs or filenames
}

export interface ApartmentRequest {
  id: string;
  customerId: string;
  customerName?: string;
  customerEmail?: string;
  customerPhone?: string;
  apartmentId: string;
  apartmentName?: string;
  preferredVisitDate: string;
  status: 'pending' | 'approved' | 'rejected' | 'cancelled' | 'scheduled';
  notes: string;
  createdAt: number;
  approvedAt: number | null;
  assignedRoomId?: string | null;
  scheduledDate?: string;
  assignedOwnerId?: string;
  cancelledAt?: number | null;
  visitNotes?: string;
  rejectedAt?: number | null;
}

export interface Payment {
  id: string;
  customerId: string;
  customerName?: string;
  roomId: string;
  roomNumber?: string;
  apartmentId: string;
  apartmentName?: string;
  amount: number;
  type: 'rent' | 'electricity';
  status: 'pending' | 'paid' | 'overdue';
  dueDate: string;
  paidAt: number | null;
  billingMonth: string;
  lateFeeApplied?: number;
  notes?: string;
}

export interface ElectricityBill {
  id: string;
  customerId: string;
  customerName?: string;
  roomId: string;
  roomNumber?: string;
  apartmentId: string;
  apartmentName?: string;
  billingMonth: string;
  previousReading: number;
  currentReading: number;
  unitsConsumed: number;
  ratePerUnit: number;
  totalAmount: number;
  status: 'unpaid' | 'paid';
  dueDate: string;
  paidAt: number | null;
  notes?: string;
}

export interface Complaint {
  id: string;
  customerId: string;
  customerName?: string;
  roomId: string;
  roomNumber?: string;
  apartmentId: string;
  apartmentName?: string;
  title: string;
  description: string;
  category: 'plumbing' | 'electricity' | 'noise' | 'maintenance' | 'other';
  priority: 'low' | 'medium' | 'high' | 'emergency';
  status: 'open' | 'in-progress' | 'resolved' | 'rejected';
  createdAt: number;
  resolvedAt: number | null;
  ownerNotes: string;
  adminNotes: string;
  rejectedAt?: number | null;
  assignedOwnerId?: string;
  assignedOwnerName?: string;
  staffNotes?: string;
  emergencyFlag?: boolean;
}

export interface VerificationDocument {
  id: string;
  userId: string; // can represent customerId or ownerId, or empty if room document
  userName?: string;
  title: string;
  fileUrl: string;
  type: 'lease' | 'id_proof' | 'passport' | 'visa' | 'college_id' | 'admission_letter' | 'police_verification' | 'receipt' | 'pan' | 'gst' | 'bank_doc' | 'property_doc' | 'license' | 'insurance' | 'inspection' | 'inventory' | 'maintenance' | 'invoice' | 'other';
  status: 'pending' | 'approved' | 'rejected';
  createdAt: number;
  expiryDate?: string;
  apartmentId?: string;
  roomId?: string;
  notes?: string;
}

export interface Notification {
  id: string;
  recipientId: string;
  title: string;
  message: string;
  read: boolean;
  createdAt: number;
  type: 'request' | 'bill' | 'complaint' | 'system' | 'maintenance' | 'announcement' | 'emergency';
  targetRole?: 'all' | 'owner' | 'customer';
  apartmentId?: string;
  link?: string;
  sentByAdminId?: string;
}

export interface SystemSettings {
  electricityRatePerKWh: number;
  lateFeeRate: number;
  lateFeeGraceDays: number;
  contactPhone: string;
  contactEmail: string;
  platformName?: string;
  currency?: string;
  taxRate?: number;
  rentDueDay?: number;
  maintenanceMode?: boolean;
  defaultSecurityDeposit?: number;
  website?: string;
  address?: string;
  firebaseApiKey?: string;
  firebaseProjectId?: string;
  firebaseAuthDomain?: string;
  firebaseStorageBucket?: string;
  firebaseMessagingSenderId?: string;
  firebaseAppId?: string;
  welcomeEmailSubject?: string;
  welcomeEmailBody?: string;
  rentDueSubject?: string;
  rentDueBody?: string;
  complaintResolvedSubject?: string;
  complaintResolvedBody?: string;
}

export interface AuditLog {
  id: string;
  adminId: string;
  adminName: string;
  action: string;
  entityType: 'user' | 'apartment' | 'room' | 'payment' | 'complaint' | 'request' | 'notification' | 'system';
  entityId?: string;
  entityName?: string;
  oldValue?: string;
  newValue?: string;
  timestamp: number;
}
