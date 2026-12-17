import type { UserRole } from './auth';

export interface ProductInput {
  name: string;
  description: string;
  basePrice: number;
  imageUrl: string;
  categoryId: string;
}

export interface VariantInput {
  sizeId: string;
  colorId: string;
  stockQuantity: number;
  sku: string;
}

export interface ManagedUser {
  id: string;
  firstName: string;
  lastName: string;
  fullName: string;
  email: string;
  phoneNumber: string;
  role: UserRole;
  isLockedOut: boolean;
}

export interface CreateUserInput {
  firstName: string;
  lastName: string;
  email: string;
  phoneNumber: string;
  password: string;
  role: UserRole;
}