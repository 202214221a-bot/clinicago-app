import { Timestamp } from 'firebase/firestore';

export type UserRole = 'patient' | 'staff' | 'admin';

export interface UserProfile {
  uid: string;
  fullName: string;
  email: string;
  role: UserRole;
  phone?: string;
  specialistId?: string;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export interface RegisterUserInput {
  fullName: string;
  email: string;
  password: string;
  role?: UserRole;
  phone?: string;
}

export interface LoginUserInput {
  email: string;
  password: string;
}