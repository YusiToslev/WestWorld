export interface PagedResult<T> {
  items: T[];
  page: number;
  pageSize: number;
  totalCount: number;
  totalPages: number;
}

export interface Category {
  id: string;
  name: string;
  description: string;
  productCount: number;
}

export interface Size {
  id: string;
  name: string;
  variantCount: number;
}

export interface Color {
  id: string;
  name: string;
  hexCode: string;
  variantCount: number;
}

export interface ProductVariant {
  id: string;
  productId: string;
  sizeId: string;
  sizeName: string;
  colorId: string;
  colorName: string;
  colorHexCode: string;
  stockQuantity: number;
  sku: string;
  isInStock: boolean;
}

export interface ProductListItem {
  id: string;
  name: string;
  basePrice: number;
  imageUrl: string;
  categoryId: string;
  categoryName: string;
  totalStock: number;
  isInStock: boolean;
  isFavorite: boolean;
  availableSizes: string[];
  availableColors: string[];
}

export interface ProductDetail {
  id: string;
  name: string;
  description: string;
  basePrice: number;
  imageUrl: string;
  categoryId: string;
  categoryName: string;
  totalStock: number;
  isInStock: boolean;
  isFavorite: boolean;
  variants: ProductVariant[];
}