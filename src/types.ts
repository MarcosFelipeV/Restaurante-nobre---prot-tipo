import type { Timestamp } from 'firebase/firestore';

export type UserRole = 'cliente' | 'admin';

export type OrderStatus = 'recebido' | 'preparo' | 'pronto' | 'entregue' | 'cancelado';

export type WaiterCallStatus = 'pendente' | 'atendido' | 'arquivado';

export const SCHEMA_LIMITS = {
  ID_PATTERN: /^[a-zA-Z0-9_-]+$/,
  FIRST_NAME_MAX: 40,
  LAST_NAME_MAX: 40,
  FULL_NAME_MAX: 85,
  BRAND_NAME_MAX: 60,
  TAGLINE_MAX: 140,
  OPENING_HOURS_MAX: 80,
  WIFI_NAME_MAX: 60,
  WIFI_NOTE_MAX: 80,
  WELCOME_NOTE_MAX: 280,
  CATEGORY_NAME_MAX: 60,
  CATEGORY_DESC_MAX: 180,
  ITEM_NAME_MAX: 90,
  ITEM_DESC_MAX: 360,
  IMAGE_URL_MAX: 500,
  PREP_TIME_MAX: 30,
  PAIRING_NOTE_MAX: 140,
  DIETARY_TAG_MAX: 40,
  TABLE_NUMBER_MAX: 30,
  ORDER_NOTES_MAX: 240,
  ORDER_ITEMS_MAX: 25,
  CALL_REASON_MAX: 120,
  CALL_DETAILS_MAX: 200,
} as const;

export interface AccountSession {
  id: string;
  firstName: string;
  lastName: string;
  fullName: string;
  role: UserRole;
}

export interface AccountDoc {
  firstName: string;
  lastName: string;
  fullName: string;
  role: UserRole;
  pinSalt: string;
  pinHash: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface RestaurantSettings {
  brandName: string;
  tagline: string;
  serviceChargePercent: number;
  tableCount: number;
  openingHours: string;
  wifiName: string;
  wifiNote: string;
  welcomeNote: string;
  seeded: boolean;
  updatedByAccountId: string;
  updatedAt?: Timestamp;
}

export interface MenuCategory {
  id: string;
  name: string;
  description: string;
  sortOrder: number;
  active: boolean;
  updatedByAccountId: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface MenuItem {
  id: string;
  categoryId: string;
  name: string;
  description: string;
  price: number;
  imageUrl: string;
  prepTime: string;
  pairingNote: string;
  dietaryTag: string;
  featured: boolean;
  available: boolean;
  archived?: boolean;
  sortOrder: number;
  updatedByAccountId: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface OrderLineItem {
  itemId: string;
  name: string;
  quantity: number;
  unitPrice: number;
  notes: string;
}

export interface OrderRecord {
  id: string;
  orderNumber: string;
  accountId: string;
  customerName: string;
  tableNumber: string;
  items: OrderLineItem[];
  itemsCount: number;
  notes: string;
  subtotal: number;
  serviceFee: number;
  total: number;
  status: OrderStatus;
  updatedByAccountId: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface WaiterCallRecord {
  id: string;
  accountId: string;
  customerName: string;
  tableNumber: string;
  reason: string;
  details: string;
  status: WaiterCallStatus;
  handledByAccountId: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface CartEntry {
  item: MenuItem;
  quantity: number;
  notes: string;
}
