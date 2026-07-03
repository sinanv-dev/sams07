import { db, storage } from './config';
import { 
  collection, doc, getDoc, getDocs, setDoc, updateDoc, deleteDoc, 
  query, where, addDoc, onSnapshot
} from 'firebase/firestore';
import { ref as storageRef, uploadBytes, getDownloadURL } from 'firebase/storage';
import { 
  UserProfile, Apartment, Room, ApartmentRequest, Payment, 
  ElectricityBill, Complaint, VerificationDocument, Notification, SystemSettings, AuditLog
} from '../types';

// ==========================================
// DEFAULT SETTINGS
// ==========================================
const DEFAULT_SETTINGS: SystemSettings = {
  electricityRatePerKWh: 12.0,
  lateFeeRate: 50.00,
  lateFeeGraceDays: 5,
  contactPhone: "+91 98765 43210",
  contactEmail: "admin@sams.in",
  platformName: "SAMS Platform",
  currency: "INR"
};

// ==========================================
// SYSTEM CHECK FOR ADMIN
// ==========================================
export const checkAdminExists = async (): Promise<boolean> => {
  if (!db) return false;
  const q = query(collection(db, 'users'), where('role', '==', 'admin'));
  const snap = await getDocs(q);
  return !snap.empty;
};

// ==========================================
// SYSTEM SETTINGS OPERATIONS
// ==========================================
export const getSystemSettings = async (): Promise<SystemSettings> => {
  if (!db) return DEFAULT_SETTINGS;
  const docRef = doc(db, 'settings', 'system');
  const docSnap = await getDoc(docRef);
  if (docSnap.exists()) {
    const data = docSnap.data() as SystemSettings;
    return data;
  } else {
    await setDoc(docRef, DEFAULT_SETTINGS);
    return DEFAULT_SETTINGS;
  }
};

export const updateSystemSettings = async (settings: SystemSettings): Promise<void> => {
  if (!db) return;
  const docRef = doc(db, 'settings', 'system');
  await setDoc(docRef, settings, { merge: true });
};

export const subscribeToSystemSettings = (callback: (data: SystemSettings) => void): (() => void) => {
  if (!db) {
    callback(DEFAULT_SETTINGS);
    return () => {};
  }
  return onSnapshot(doc(db, 'settings', 'system'), (docSnap) => {
    if (docSnap.exists()) {
      callback(docSnap.data() as SystemSettings);
    } else {
      callback(DEFAULT_SETTINGS);
    }
  });
};

// ==========================================
// USER OPERATIONS
// ==========================================
export const getUsers = async (): Promise<UserProfile[]> => {
  if (!db) return [];
  const q = query(collection(db, 'users'));
  const querySnapshot = await getDocs(q);
  const users: UserProfile[] = [];
  querySnapshot.forEach((doc) => {
    users.push(doc.data() as UserProfile);
  });
  return users;
};

export const getUser = async (uid: string): Promise<UserProfile | null> => {
  if (!db) return null;
  const docRef = doc(db, 'users', uid);
  const docSnap = await getDoc(docRef);
  if (docSnap.exists()) {
    return docSnap.data() as UserProfile;
  }
  return null;
};

export const createUserProfile = async (uid: string, profile: Partial<UserProfile>): Promise<UserProfile> => {
  const fullProfile: UserProfile = {
    uid,
    email: profile.email || '',
    displayName: profile.displayName || 'New User',
    role: profile.role || 'customer',
    phoneNumber: profile.phoneNumber || '',
    createdAt: Date.now(),
    status: 'active',
    ...profile,
  } as UserProfile;

  if (db) {
    await setDoc(doc(db, 'users', uid), fullProfile);
  }
  return fullProfile;
};

export const updateUserProfile = async (uid: string, data: Partial<UserProfile>, callerRole?: string): Promise<void> => {
  if (!db) return;
  
  let effectiveRole = callerRole;
  if (!effectiveRole) {
    // Attempting to deduce role if session context is missing
    const existingUser = await getUser(uid);
    effectiveRole = existingUser?.role || 'customer';
  }

  const existing = await getUser(uid);
  if (!existing) {
    throw new Error("User not found.");
  }

  const emailChanged = data.email !== undefined && data.email !== existing.email;
  const phoneChanged = data.phoneNumber !== undefined && data.phoneNumber !== existing.phoneNumber;

  if (emailChanged || phoneChanged) {
    if (effectiveRole !== 'admin') {
      throw new Error("Security Violation: Only system administrators are authorized to update registered email address and phone number.");
    }

    const allUsers = await getUsers();
    if (emailChanged && data.email) {
      const emailExists = allUsers.some(u => u.uid !== uid && u.email.toLowerCase() === data.email!.toLowerCase());
      if (emailExists) {
        throw new Error("Validation Error: Email address is already in use by another account.");
      }
    }

    if (phoneChanged && data.phoneNumber) {
      const phoneExists = allUsers.some(u => u.uid !== uid && u.phoneNumber === data.phoneNumber);
      if (phoneExists) {
        throw new Error("Validation Error: Phone number is already in use by another account.");
      }
    }

    // Log update audit trail
    await createAuditLog({
      adminId: uid,
      adminName: 'System Administrator',
      action: `Updated security contact info for "${existing.displayName || existing.email}"`,
      entityType: 'user',
      entityId: uid,
      oldValue: `Email: ${existing.email} | Phone: ${existing.phoneNumber}`,
      newValue: `Email: ${data.email || existing.email} | Phone: ${data.phoneNumber || existing.phoneNumber}`
    });
  }

  const docRef = doc(db, 'users', uid);
  await updateDoc(docRef, data as any);
};

export const subscribeToUsers = (callback: (users: UserProfile[]) => void): (() => void) => {
  if (!db) return () => {};
  return onSnapshot(collection(db, 'users'), (snapshot) => {
    const users = snapshot.docs.map(doc => doc.data() as UserProfile);
    callback(users);
  });
};

// ==========================================
// APARTMENT OPERATIONS
// ==========================================
export const getApartments = async (): Promise<Apartment[]> => {
  if (!db) return [];
  const querySnapshot = await getDocs(collection(db, 'apartments'));
  const apartments: Apartment[] = [];
  querySnapshot.forEach((doc) => {
    apartments.push({ id: doc.id, ...doc.data() } as Apartment);
  });
  return apartments;
};

export const createApartment = async (apartment: Omit<Apartment, 'id' | 'createdAt'>): Promise<Apartment> => {
  const id = `apt-${Math.random().toString(36).substr(2, 9)}`;
  const newApartment: Apartment = {
    ...apartment,
    id,
    createdAt: Date.now()
  };

  if (db) {
    await setDoc(doc(db, 'apartments', id), newApartment);
  }
  return newApartment;
};

export const updateApartment = async (id: string, data: Partial<Apartment>): Promise<void> => {
  if (!db) return;
  await updateDoc(doc(db, 'apartments', id), data as any);

  // Propagate owner changes if any
  if (data.ownerId !== undefined) {
    try {
      const newOwnerId = data.ownerId || '';
      const roomsQuery = query(collection(db, 'rooms'), where('apartmentId', '==', id));
      const roomsSnap = await getDocs(roomsQuery);
      
      const customerIds: string[] = [];
      for (const d of roomsSnap.docs) {
        const r = d.data() as Room;
        await updateDoc(d.ref, { ownerId: newOwnerId });
        if (r.currentCustomerId) {
          customerIds.push(r.currentCustomerId);
        }
      }

      for (const customerId of customerIds) {
        await updateDoc(doc(db, 'users', customerId), { ownerId: newOwnerId });
      }
    } catch (err) {
      console.error("Failed to propagate ownerId updates: ", err);
    }
  }
};

export const deleteApartment = async (id: string): Promise<void> => {
  if (!db) return;
  
  const qSnap = await getDocs(query(collection(db, 'rooms'), where('apartmentId', '==', id)));
  const roomsToDelete = qSnap.docs.map(doc => ({ id: doc.id, ...doc.data() } as Room));

  for (const r of roomsToDelete) {
    await deleteRoom(r.id);
  }

  await deleteDoc(doc(db, 'apartments', id));
};

export const subscribeToApartments = (callback: (apts: Apartment[]) => void): (() => void) => {
  if (!db) return () => {};
  return onSnapshot(collection(db, 'apartments'), (snapshot) => {
    const apts = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Apartment));
    callback(apts);
  });
};

// ==========================================
// ROOM OPERATIONS
// ==========================================
export const getRooms = async (): Promise<Room[]> => {
  if (!db) return [];
  const snap = await getDocs(collection(db, 'rooms'));
  return snap.docs.map(d => ({ id: d.id, ...d.data() } as Room));
};

export const createRoom = async (room: Omit<Room, 'id' | 'createdAt'>): Promise<Room> => {
  const id = `rom-${Math.random().toString(36).substr(2, 9)}`;
  const newRoom: Room = {
    ...room,
    id,
    createdAt: Date.now()
  };

  if (db) {
    await setDoc(doc(db, 'rooms', id), newRoom);
  }
  return newRoom;
};

export const updateRoom = async (id: string, data: Partial<Room>): Promise<void> => {
  if (!db) return;
  await updateDoc(doc(db, 'rooms', id), data as any);
};

export const deleteRoom = async (id: string): Promise<void> => {
  if (!db) return;

  const roomSnap = await getDoc(doc(db, 'rooms', id));
  if (roomSnap.exists()) {
    const room = roomSnap.data() as Room;
    if (room.currentCustomerId) {
      // Clear lease information of associated customer
      await updateDoc(doc(db, 'users', room.currentCustomerId), {
        leaseStatus: 'terminated',
        roomId: null,
        apartmentId: null,
        ownerId: null
      });
    }
  }

  await deleteDoc(doc(db, 'rooms', id));
};

export const subscribeToRooms = (callback: (rooms: Room[]) => void): (() => void) => {
  if (!db) return () => {};
  return onSnapshot(collection(db, 'rooms'), (snapshot) => {
    const rooms = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Room));
    callback(rooms);
  });
};

// ==========================================
// APARTMENT REQUEST OPERATIONS
// ==========================================
export const getRequests = async (): Promise<ApartmentRequest[]> => {
  if (!db) return [];
  const querySnapshot = await getDocs(collection(db, 'apartmentRequests'));
  const requests: ApartmentRequest[] = [];
  querySnapshot.forEach((doc) => {
    requests.push({ id: doc.id, ...doc.data() } as ApartmentRequest);
  });
  return requests;
};

export const createRequest = async (request: Omit<ApartmentRequest, 'id' | 'createdAt' | 'status' | 'approvedAt'>): Promise<ApartmentRequest> => {
  const id = `req-${Math.random().toString(36).substr(2, 9)}`;
  const newRequest: ApartmentRequest = {
    ...request,
    id,
    status: 'pending',
    createdAt: Date.now(),
    approvedAt: null
  };

  if (db) {
    await setDoc(doc(db, 'apartmentRequests', id), newRequest);
  }
  return newRequest;
};

export const updateRequest = async (id: string, data: Partial<ApartmentRequest>): Promise<void> => {
  if (!db) return;
  await updateDoc(doc(db, 'apartmentRequests', id), data as any);
};

export const subscribeToRequests = (callback: (requests: ApartmentRequest[]) => void): (() => void) => {
  if (!db) return () => {};
  return onSnapshot(collection(db, 'apartmentRequests'), (snapshot) => {
    const reqs = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as ApartmentRequest));
    callback(reqs);
  });
};

// ==========================================
// PAYMENT OPERATIONS
// ==========================================
export const getPayments = async (): Promise<Payment[]> => {
  if (!db) return [];
  const querySnapshot = await getDocs(collection(db, 'payments'));
  const payments: Payment[] = [];
  querySnapshot.forEach((doc) => {
    payments.push({ id: doc.id, ...doc.data() } as Payment);
  });
  return payments;
};

export const createPayment = async (payment: Omit<Payment, 'id' | 'paidAt'> & { paidAt?: number | null }): Promise<Payment> => {
  const id = `pmt-${Math.random().toString(36).substr(2, 9)}`;
  const newPayment: Payment = {
    ...payment,
    id,
    paidAt: payment.paidAt || null
  };

  if (db) {
    await setDoc(doc(db, 'payments', id), newPayment);
  }
  return newPayment;
};

export const updatePayment = async (id: string, data: Partial<Payment>): Promise<void> => {
  if (!db) return;
  await updateDoc(doc(db, 'payments', id), data as any);
};

export const subscribeToPayments = (callback: (payments: Payment[]) => void): (() => void) => {
  if (!db) return () => {};
  return onSnapshot(collection(db, 'payments'), (snapshot) => {
    const pmts = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Payment));
    callback(pmts);
  });
};

// ==========================================
// ELECTRICITY BILL OPERATIONS
// ==========================================
export const getElectricityBills = async (): Promise<ElectricityBill[]> => {
  if (!db) return [];
  const querySnapshot = await getDocs(collection(db, 'electricityBills'));
  const bills: ElectricityBill[] = [];
  querySnapshot.forEach((doc) => {
    bills.push({ id: doc.id, ...doc.data() } as ElectricityBill);
  });
  return bills;
};

export const createElectricityBill = async (bill: Omit<ElectricityBill, 'id' | 'paidAt'> & { paidAt?: number | null }): Promise<ElectricityBill> => {
  const id = `elc-${Math.random().toString(36).substr(2, 9)}`;
  const newBill: ElectricityBill = {
    ...bill,
    id,
    paidAt: bill.paidAt || null
  };

  if (db) {
    await setDoc(doc(db, 'electricityBills', id), newBill);
  }
  return newBill;
};

export const updateElectricityBill = async (id: string, data: Partial<ElectricityBill>): Promise<void> => {
  if (!db) return;
  await updateDoc(doc(db, 'electricityBills', id), data as any);
};

export const subscribeToElectricityBills = (callback: (bills: ElectricityBill[]) => void): (() => void) => {
  if (!db) return () => {};
  return onSnapshot(collection(db, 'electricityBills'), (snapshot) => {
    const bills = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as ElectricityBill));
    callback(bills);
  });
};

// ==========================================
// COMPLAINT OPERATIONS
// ==========================================
export const getComplaints = async (): Promise<Complaint[]> => {
  if (!db) return [];
  const querySnapshot = await getDocs(collection(db, 'complaints'));
  const complaints: Complaint[] = [];
  querySnapshot.forEach((doc) => {
    complaints.push({ id: doc.id, ...doc.data() } as Complaint);
  });
  return complaints;
};

export const createComplaint = async (complaint: Omit<Complaint, 'id' | 'createdAt' | 'resolvedAt' | 'status' | 'ownerNotes' | 'adminNotes'>): Promise<Complaint> => {
  const id = `cmp-${Math.random().toString(36).substr(2, 9)}`;
  const newComplaint: Complaint = {
    ...complaint,
    id,
    status: 'open',
    createdAt: Date.now(),
    resolvedAt: null,
    ownerNotes: '',
    adminNotes: ''
  };

  if (db) {
    await setDoc(doc(db, 'complaints', id), newComplaint);
  }
  return newComplaint;
};

export const updateComplaint = async (id: string, data: Partial<Complaint>): Promise<void> => {
  if (!db) return;
  await updateDoc(doc(db, 'complaints', id), data as any);
};

export const subscribeToComplaints = (callback: (complaints: Complaint[]) => void): (() => void) => {
  if (!db) return () => {};
  return onSnapshot(collection(db, 'complaints'), (snapshot) => {
    const complaints = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Complaint));
    callback(complaints);
  });
};

// ==========================================
// NOTIFICATION OPERATIONS
// ==========================================
export const getNotifications = async (userId: string): Promise<Notification[]> => {
  if (!db) return [];
  const q = query(collection(db, 'notifications'), where('recipientId', '==', userId));
  const querySnapshot = await getDocs(q);
  const notifications: Notification[] = [];
  querySnapshot.forEach((doc) => {
    notifications.push({ id: doc.id, ...doc.data() } as Notification);
  });
  return notifications;
};

export const createNotification = async (notification: Omit<Notification, 'id' | 'createdAt' | 'read'>): Promise<Notification> => {
  const id = `not-${Math.random().toString(36).substr(2, 9)}`;
  const newNotification: Notification = {
    ...notification,
    id,
    read: false,
    createdAt: Date.now()
  };

  if (db) {
    await setDoc(doc(db, 'notifications', id), newNotification);
  }
  return newNotification;
};

export const markNotificationRead = async (id: string): Promise<void> => {
  if (!db) return;
  await updateDoc(doc(db, 'notifications', id), { read: true });
};

export const subscribeToNotifications = (userId: string, callback: (notifications: Notification[]) => void): (() => void) => {
  if (!db) return () => {};
  const q = query(collection(db, 'notifications'), where('recipientId', '==', userId));
  return onSnapshot(q, (snapshot) => {
    const notifications = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Notification));
    callback(notifications);
  });
};

// ==========================================
// ROOM ASSIGNMENT OPERATIONS
// ==========================================
export const assignRoomToCustomer = async (
  roomId: string,
  customerId: string,
  customerName: string,
  adminId: string,
  adminName: string
): Promise<void> => {
  if (!db) return;

  const rSnap = await getDoc(doc(db, 'rooms', roomId));
  if (!rSnap.exists()) throw new Error("Room not found.");

  const room = { id: rSnap.id, ...rSnap.data() } as Room;
  const aSnap = await getDoc(doc(db, 'apartments', room.apartmentId));
  if (!aSnap.exists()) throw new Error("Apartment not found.");

  const apartment = { id: aSnap.id, ...aSnap.data() } as Apartment;

  await updateDoc(doc(db, 'rooms', roomId), {
    currentCustomerId: customerId,
    assignedCustomerId: customerId,
    ownerId: apartment.ownerId || '',
    status: 'occupied'
  });

  const leaseAgreementNumber = 'LSE-' + Math.floor(100000 + Math.random() * 900000);
  const now = new Date();
  const leaseStartDate = now.toISOString().split('T')[0];
  const endLease = new Date();
  endLease.setMonth(endLease.getMonth() + 11);
  const leaseEndDate = endLease.toISOString().split('T')[0];
  const leaseMonthlyRent = room.rentAmount || 10000;
  const leaseSecurityDeposit = room.securityDeposit || room.rentAmount || 10000;
  const leaseElectricityRate = apartment.electricityRatePerUnit || 8;

  const leaseData = {
    leaseAgreementNumber,
    leaseStartDate,
    leaseEndDate,
    leaseMonthlyRent,
    leaseSecurityDeposit,
    leaseElectricityRate,
    leaseStatus: 'active' as const,
    ownerId: apartment.ownerId || '',
    apartmentId: room.apartmentId,
    roomId: room.id,
    leaseId: leaseAgreementNumber
  };

  await updateDoc(doc(db, 'users', customerId), leaseData);

  const billingMonth = now.toLocaleString('default', { month: 'long', year: 'numeric' });
  const rentPayload = {
    customerId,
    customerName,
    roomId: room.id,
    roomNumber: room.roomNumber,
    apartmentId: room.apartmentId,
    apartmentName: apartment.name,
    amount: leaseMonthlyRent,
    type: 'rent' as const,
    status: 'pending' as const,
    dueDate: `${now.toISOString().split('T')[0].substring(0, 7)}-05`,
    paidAt: null,
    billingMonth
  };

  await addDoc(collection(db, 'payments'), rentPayload);

  const elecBillPayload = {
    customerId,
    customerName,
    roomId: room.id,
    roomNumber: room.roomNumber,
    apartmentId: room.apartmentId,
    apartmentName: apartment.name,
    billingMonth,
    previousReading: 0,
    currentReading: 0,
    unitsConsumed: 0,
    ratePerUnit: leaseElectricityRate,
    totalAmount: 0,
    status: 'unpaid' as const,
    dueDate: `${now.toISOString().split('T')[0].substring(0, 7)}-15`,
    paidAt: null
  };

  await addDoc(collection(db, 'electricityBills'), elecBillPayload);

  await createAuditLog({
    adminId,
    adminName,
    action: `Assigned customer "${customerName}" to room ${room.roomNumber}`,
    entityType: 'room',
    entityId: roomId,
    newValue: customerId
  });
};

export const removeRoomFromCustomer = async (
  roomId: string,
  adminId: string,
  adminName: string
): Promise<void> => {
  if (!db) return;

  await updateDoc(doc(db, 'rooms', roomId), {
    currentCustomerId: null,
    status: 'vacant'
  });

  await createAuditLog({
    adminId,
    adminName,
    action: `Removed customer assignment from room ${roomId}`,
    entityType: 'room',
    entityId: roomId,
    oldValue: 'occupied',
    newValue: 'vacant'
  });
};

export const transferCustomer = async (
  customerId: string,
  newRoomId: string,
  customerName: string,
  adminId: string,
  adminName: string
): Promise<void> => {
  if (!db) return;

  const q = query(collection(db, 'rooms'), where('currentCustomerId', '==', customerId));
  const snap = await getDocs(q);
  for (const d of snap.docs) {
    await updateDoc(d.ref, { currentCustomerId: null, status: 'vacant' });
  }

  const rSnap = await getDoc(doc(db, 'rooms', newRoomId));
  if (!rSnap.exists()) throw new Error("Target room not found.");

  const room = { id: rSnap.id, ...rSnap.data() } as Room;
  const aSnap = await getDoc(doc(db, 'apartments', room.apartmentId));
  if (!aSnap.exists()) throw new Error("Apartment not found.");

  const apartment = { id: aSnap.id, ...aSnap.data() } as Apartment;

  await updateDoc(doc(db, 'rooms', newRoomId), {
    currentCustomerId: customerId,
    status: 'occupied'
  });

  const leaseData = {
    leaseMonthlyRent: room.rentAmount || 10000,
    leaseSecurityDeposit: room.securityDeposit || room.rentAmount || 10000,
    leaseElectricityRate: apartment.electricityRatePerUnit || 8,
    roomId: newRoomId,
    apartmentId: room.apartmentId,
    ownerId: apartment.ownerId || ''
  };

  await updateDoc(doc(db, 'users', customerId), leaseData);

  await createAuditLog({
    adminId,
    adminName,
    action: `Transferred customer "${customerName}" to room ${room.roomNumber}`,
    entityType: 'room',
    entityId: newRoomId,
    newValue: customerId
  });
};

export const deleteUser = async (
  uid: string,
  adminId: string,
  adminName: string,
  userName: string
): Promise<void> => {
  if (!db) return;
  await deleteDoc(doc(db, 'users', uid));
  
  await createAuditLog({
    adminId,
    adminName,
    action: `Deleted user "${userName}" (uid: ${uid})`,
    entityType: 'user',
    entityId: uid,
    entityName: userName
  });
};

export const sendBroadcastNotification = async (
  targetRole: 'all' | 'owner' | 'customer',
  title: string,
  message: string,
  type: Notification['type'],
  sentByAdminId: string
): Promise<number> => {
  const allUsers = await getUsers();
  const targets = targetRole === 'all'
    ? allUsers.filter(u => u.role !== 'admin')
    : allUsers.filter(u => u.role === targetRole);

  for (const user of targets) {
    await createNotification({
      recipientId: user.uid,
      title,
      message,
      type,
      targetRole,
      sentByAdminId
    });
  }

  await createAuditLog({
    adminId: sentByAdminId,
    adminName: 'Admin',
    action: `Sent broadcast notification to ${targetRole} users: "${title}"`,
    entityType: 'notification',
    newValue: `${targets.length} recipients`
  });

  return targets.length;
};

// ==========================================
// AUDIT LOG OPERATIONS
// ==========================================
export const createAuditLog = async (log: Omit<AuditLog, 'id' | 'timestamp'>): Promise<void> => {
  if (!db) return;
  const entry: AuditLog = {
    ...log,
    id: `audit-${Date.now()}-${Math.random().toString(36).substr(2, 6)}`,
    timestamp: Date.now()
  };

  try {
    await addDoc(collection(db, 'audit_logs'), entry);
  } catch (e) {
    console.error('Failed to write audit log:', e);
  }
};

export const getAuditLogs = async (): Promise<AuditLog[]> => {
  if (!db) return [];
  const q = query(collection(db, 'audit_logs'));
  const snap = await getDocs(q);
  return snap.docs.map(d => ({ ...d.data(), id: d.id } as AuditLog))
    .sort((a, b) => b.timestamp - a.timestamp);
};

export const getAllNotifications = async (): Promise<Notification[]> => {
  if (!db) return [];
  const snap = await getDocs(collection(db, 'notifications'));
  return snap.docs.map(d => ({ id: d.id, ...d.data() } as Notification))
    .sort((a, b) => b.createdAt - a.createdAt);
};

// ==========================================
// DOCUMENT OPERATIONS
// ==========================================
export const getVerificationDocuments = async (): Promise<VerificationDocument[]> => {
  if (!db) return [];
  const snap = await getDocs(collection(db, 'verificationDocuments'));
  return snap.docs.map(d => ({ id: d.id, ...d.data() } as VerificationDocument))
    .sort((a, b) => b.createdAt - a.createdAt);
};

export const createVerificationDocument = async (
  docData: Omit<VerificationDocument, 'id' | 'createdAt'>
): Promise<VerificationDocument> => {
  const id = `doc-${Math.random().toString(36).substr(2, 9)}`;
  const newDoc: VerificationDocument = {
    ...docData,
    id,
    createdAt: Date.now()
  };

  if (db) {
    await setDoc(doc(db, 'verificationDocuments', id), newDoc);
  }
  return newDoc;
};

export const deleteVerificationDocument = async (id: string): Promise<void> => {
  if (!db) return;
  await deleteDoc(doc(db, 'verificationDocuments', id));
};

export const updateVerificationDocumentStatus = async (
  id: string,
  status: 'pending' | 'approved' | 'rejected',
  notes?: string
): Promise<void> => {
  if (!db) return;
  await updateDoc(doc(db, 'verificationDocuments', id), { status, ...(notes !== undefined ? { notes } : {}) });
};

// ==========================================
// VISIT REQUEST RESCHEDULING & STAFF ASSIGNMENT
// ==========================================
export const rescheduleVisitRequest = async (
  requestId: string,
  scheduledDate: string,
  assignedOwnerId: string,
  visitNotes: string,
  adminId: string,
  adminName: string
): Promise<void> => {
  if (!db) return;

  await updateDoc(doc(db, 'apartmentRequests', requestId), {
    status: 'scheduled',
    scheduledDate,
    assignedOwnerId,
    visitNotes
  });

  await createAuditLog({
    adminId,
    adminName,
    action: `Rescheduled visit request "${requestId}" to ${scheduledDate}`,
    entityType: 'request',
    entityId: requestId,
    newValue: `Scheduled: ${scheduledDate} | Owner: ${assignedOwnerId}`
  });
};

// ==========================================
// LEASE AGREEMENT LIFECYCLE HELPERS
// ==========================================
export const renewLeaseAgreement = async (
  customerId: string,
  data: {
    leaseAgreementNumber: string;
    leaseStartDate: string;
    leaseEndDate: string;
    leaseMonthlyRent: number;
    leaseSecurityDeposit: number;
    leaseElectricityRate: number;
    leaseSpecialConditions: string;
  },
  adminId: string,
  adminName: string
): Promise<void> => {
  if (!db) return;

  await updateDoc(doc(db, 'users', customerId), {
    ...data,
    leaseStatus: 'active'
  });

  await createAuditLog({
    adminId,
    adminName,
    action: `Renewed lease agreement "${data.leaseAgreementNumber}" for customer "${customerId}"`,
    entityType: 'user',
    entityId: customerId,
    newValue: `Number: ${data.leaseAgreementNumber} | Period: ${data.leaseStartDate} to ${data.leaseEndDate}`
  });
};

export const terminateLeaseAgreement = async (
  customerId: string,
  roomId: string | undefined,
  adminId: string,
  adminName: string
): Promise<void> => {
  if (!db) return;

  await updateDoc(doc(db, 'users', customerId), {
    leaseStatus: 'terminated'
  });

  if (roomId) {
    await removeRoomFromCustomer(roomId, adminId, adminName);
  }

  await createAuditLog({
    adminId,
    adminName,
    action: `Terminated lease agreement for customer "${customerId}"`,
    entityType: 'user',
    entityId: customerId,
    newValue: 'terminated'
  });
};

export const getCustomerAuditTimeline = async (
  customerId: string
): Promise<AuditLog[]> => {
  const allLogs = await getAuditLogs();
  return allLogs.filter(log => 
    log.entityId === customerId || 
    log.action.toLowerCase().includes(customerId.toLowerCase())
  ).sort((a, b) => b.timestamp - a.timestamp);
};

export const subscribeToVerificationDocuments = (callback: (docs: VerificationDocument[]) => void): (() => void) => {
  if (!db) return () => {};
  return onSnapshot(collection(db, 'verificationDocuments'), (snap) => {
    const docs = snap.docs.map(d => ({ id: d.id, ...d.data() } as VerificationDocument))
      .sort((a, b) => b.createdAt - a.createdAt);
    callback(docs);
  });
};

export const subscribeToAuditLogs = (callback: (logs: AuditLog[]) => void): (() => void) => {
  if (!db) return () => {};
  return onSnapshot(collection(db, 'audit_logs'), (snap) => {
    const logs = snap.docs.map(d => ({ id: d.id, ...d.data() } as AuditLog))
      .sort((a, b) => b.timestamp - a.timestamp);
    callback(logs);
  });
};

export const uploadFile = async (file: File, path: string): Promise<string> => {
  if (storage) {
    const fileRef = storageRef(storage, path);
    await uploadBytes(fileRef, file);
    return await getDownloadURL(fileRef);
  }
  return '';
};
