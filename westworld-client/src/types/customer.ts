export interface FavoriteItem {
  id: string;
  productId: string;
  productName: string;
  basePrice: number;
  imageUrl: string;
  categoryName: string;
  totalStock: number;
  isInStock: boolean;
}

export interface Address {
  id: string;
  street: string;
  city: string;
  postalCode: string;
  phoneNumber: string;
  isUsedInOrders: boolean;
}

export interface AddressInput {
  street: string;
  city: string;
  postalCode: string;
  phoneNumber: string;
}

export interface CartItem {
  id: string;
  productVariantId: string;
  productId: string;
  productName: string;
  imageUrl: string;
  sizeName: string;
  colorName: string;
  colorHexCode: string;
  sku: string;
  unitPrice: number;
  quantity: number;
  availableStock: number;
  lineTotal: number;
  isStockSufficient: boolean;
}

export interface Cart {
  items: CartItem[];
  totalItems: number;
  subtotal: number;
  hasStockIssues: boolean;
}

export interface OrderSummary {
  id: string;
  userId: string;
  customerName: string;
  customerEmail: string;
  orderDate: string;
  status: string;
  promoCode: string | null;
  totalAmount: number;
  itemCount: number;
}

export interface OrderItem {
  id: string;
  productVariantId: string;
  productId: string;
  productName: string;
  imageUrl: string;
  sizeName: string;
  colorName: string;
  sku: string;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
}

export interface OrderDetail {
  id: string;
  userId: string;
  customerName: string;
  customerEmail: string;
  orderDate: string;
  status: string;
  subtotal: number;
  promoCode: string | null;
  discountPercentage: number | null;
  totalAmount: number;
  shippingAddress: Address;
  items: OrderItem[];
}