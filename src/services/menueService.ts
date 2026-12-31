import {
  collection,
  doc,
  getDoc,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import {
  buildAccountId,
  DEFAULT_CATEGORIES,
  DEFAULT_MENU_ITEMS,
  DEFAULT_SETTINGS,
  generateSalt,
  hashPinWithSalt,
  sanitizeImageUrl,
  slugifyId,
  verifyPinWithSalt,
} from '../data/seedData';
import { db, handleFirestoreError, OperationType } from '../firebase';
import {
  SCHEMA_LIMITS,
  type AccountDoc,
  type AccountSession,
  type MenuCategory,
  type MenuItem,
  type OrderLineItem,
  type OrderStatus,
  type RestaurantSettings,
  type UserRole,
} from '../types';

function clampText(value: string, max: number): string {
  return value.trim().slice(0, max);
}

export async function registerAccount(params: {
  firstName: string;
  lastName: string;
  pin: string;
  role: UserRole;
}): Promise<AccountSession> {
  const firstName = clampText(params.firstName, SCHEMA_LIMITS.FIRST_NAME_MAX);
  const lastName = clampText(params.lastName, SCHEMA_LIMITS.LAST_NAME_MAX);
  const pin = params.pin.trim();

  if (firstName.length < 1 || lastName.length < 1) {
    throw new Error('Informe seu primeiro e último nome.');
  }
  if (!/^\d{4}$/.test(pin)) {
    throw new Error('A senha deve conter exatamente 4 dígitos numéricos.');
  }

  const accountId = buildAccountId(firstName, lastName);
  const ref = doc(db, 'accounts', accountId);

  try {
    const existing = await getDoc(ref);
    if (existing.exists()) {
      throw new Error(
        'Já existe uma conta cadastrada com este primeiro e último nome. Utilize a aba Entrar.'
      );
    }

    const pinSalt = generateSalt();
    const pinHash = await hashPinWithSalt(pin, pinSalt);
    const fullName = clampText(`${firstName} ${lastName}`, SCHEMA_LIMITS.FULL_NAME_MAX);

    await setDoc(ref, {
      firstName,
      lastName,
      fullName,
      role: params.role,
      pinSalt,
      pinHash,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    return {
      id: accountId,
      firstName,
      lastName,
      fullName,
      role: params.role,
    };
  } catch (error) {
    if (
      error instanceof Error &&
      (error.message.includes('Já existe uma conta') ||
        error.message.includes('Informe seu primeiro') ||
        error.message.includes('4 dígitos'))
    ) {
      throw error;
    }
    handleFirestoreError(error, OperationType.CREATE, `accounts/${accountId}`);
  }
}

export async function loginAccount(params: {
  firstName: string;
  lastName: string;
  pin: string;
}): Promise<AccountSession> {
  const firstName = clampText(params.firstName, SCHEMA_LIMITS.FIRST_NAME_MAX);
  const lastName = clampText(params.lastName, SCHEMA_LIMITS.LAST_NAME_MAX);
  const pin = params.pin.trim();

  if (firstName.length < 1 || lastName.length < 1) {
    throw new Error('Informe seu primeiro e último nome.');
  }
  if (!/^\d{4}$/.test(pin)) {
    throw new Error('Digite sua senha de 4 dígitos.');
  }

  const accountId = buildAccountId(firstName, lastName);
  const ref = doc(db, 'accounts', accountId);

  try {
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      throw new Error('Conta não encontrada. Verifique seu nome ou clique em Cadastrar.');
    }

    const data = snap.data() as AccountDoc;
    const validPin = await verifyPinWithSalt(pin, data.pinSalt, data.pinHash);
    if (!validPin) {
      throw new Error('Senha de 4 dígitos incorreta. Tente novamente.');
    }

    // Atualiza carimbo de último acesso sem alterar role ou hash
    await updateDoc(ref, {
      updatedAt: serverTimestamp(),
    });

    return {
      id: accountId,
      firstName: data.firstName,
      lastName: data.lastName,
      fullName: data.fullName,
      role: data.role,
    };
  } catch (error) {
    if (
      error instanceof Error &&
      (error.message.includes('Conta não encontrada') ||
        error.message.includes('Senha de 4 dígitos') ||
        error.message.includes('Informe seu primeiro'))
    ) {
      throw error;
    }
    handleFirestoreError(error, OperationType.GET, `accounts/${accountId}`);
  }
}

export async function seedInitialCatalogIfNeeded(adminAccountId: string): Promise<boolean> {
  const settingsRef = doc(db, 'settings', 'restaurant');
  try {
    const snap = await getDoc(settingsRef);
    if (snap.exists() && snap.data()?.seeded === true) {
      return false;
    }

    const batch = writeBatch(db);
    batch.set(settingsRef, {
      ...DEFAULT_SETTINGS,
      seeded: true,
      updatedByAccountId: adminAccountId,
      updatedAt: serverTimestamp(),
    });

    for (const cat of DEFAULT_CATEGORIES) {
      const catRef = doc(db, 'menu_categories', cat.id);
      batch.set(catRef, {
        name: cat.name,
        description: cat.description,
        sortOrder: cat.sortOrder,
        active: cat.active,
        updatedByAccountId: adminAccountId,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    for (const item of DEFAULT_MENU_ITEMS) {
      const itemRef = doc(db, 'menu_items', item.id);
      batch.set(itemRef, {
        categoryId: item.categoryId,
        name: item.name,
        description: item.description,
        price: item.price,
        imageUrl: item.imageUrl,
        prepTime: item.prepTime,
        pairingNote: item.pairingNote,
        dietaryTag: item.dietaryTag,
        featured: item.featured,
        available: item.available,
        archived: false,
        sortOrder: item.sortOrder,
        updatedByAccountId: adminAccountId,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    await batch.commit();
    return true;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'settings/restaurant');
  }
}

export async function saveRestaurantSettings(
  settings: Omit<RestaurantSettings, 'updatedByAccountId' | 'updatedAt'>,
  adminAccountId: string
): Promise<void> {
  const ref = doc(db, 'settings', 'restaurant');
  try {
    await setDoc(ref, {
      brandName: clampText(settings.brandName || 'Menuê', SCHEMA_LIMITS.BRAND_NAME_MAX),
      tagline: clampText(settings.tagline || DEFAULT_SETTINGS.tagline, SCHEMA_LIMITS.TAGLINE_MAX),
      serviceChargePercent: Math.min(25, Math.max(0, Number(settings.serviceChargePercent) || 0)),
      tableCount: Math.min(100, Math.max(1, Math.round(Number(settings.tableCount) || 20))),
      openingHours: clampText(settings.openingHours, SCHEMA_LIMITS.OPENING_HOURS_MAX),
      wifiName: clampText(settings.wifiName, SCHEMA_LIMITS.WIFI_NAME_MAX),
      wifiNote: clampText(settings.wifiNote, SCHEMA_LIMITS.WIFI_NOTE_MAX),
      welcomeNote: clampText(settings.welcomeNote, SCHEMA_LIMITS.WELCOME_NOTE_MAX),
      seeded: true,
      updatedByAccountId: adminAccountId,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'settings/restaurant');
  }
}

export async function upsertCategory(
  category: {
    id?: string;
    name: string;
    description: string;
    sortOrder: number;
    active: boolean;
  },
  adminAccountId: string,
  isExistingInDb: boolean
): Promise<string> {
  const id = category.id && SCHEMA_LIMITS.ID_PATTERN.test(category.id)
    ? category.id
    : slugifyId(category.name);
  const ref = doc(db, 'menu_categories', id);
  const name = clampText(category.name, SCHEMA_LIMITS.CATEGORY_NAME_MAX);
  const description = clampText(category.description, SCHEMA_LIMITS.CATEGORY_DESC_MAX);
  const sortOrder = Math.min(100, Math.max(0, Math.round(Number(category.sortOrder) || 0)));

  try {
    if (isExistingInDb) {
      await updateDoc(ref, {
        name,
        description,
        sortOrder,
        active: Boolean(category.active),
        updatedByAccountId: adminAccountId,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        name,
        description,
        sortOrder,
        active: Boolean(category.active),
        updatedByAccountId: adminAccountId,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `menu_categories/${id}`);
  }
}

export async function deleteCategory(categoryId: string, adminAccountId: string): Promise<void> {
  try {
    await updateDoc(doc(db, 'menu_categories', categoryId), {
      active: false,
      updatedByAccountId: adminAccountId,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `menu_categories/${categoryId}`);
  }
}

export async function upsertMenuItem(
  item: {
    id?: string;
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
    sortOrder: number;
  },
  adminAccountId: string,
  isExistingInDb: boolean
): Promise<string> {
  const id = item.id && SCHEMA_LIMITS.ID_PATTERN.test(item.id)
    ? item.id
    : `${slugifyId(item.name)}_${Date.now().toString(36).slice(-4)}`;
  const ref = doc(db, 'menu_items', id);

  const payload = {
    categoryId: clampText(item.categoryId, 64),
    name: clampText(item.name, SCHEMA_LIMITS.ITEM_NAME_MAX),
    description: clampText(item.description, SCHEMA_LIMITS.ITEM_DESC_MAX),
    price: Math.min(100000, Math.max(0, Number(item.price) || 0)),
    imageUrl: sanitizeImageUrl(item.imageUrl).slice(0, SCHEMA_LIMITS.IMAGE_URL_MAX),
    prepTime: clampText(item.prepTime, SCHEMA_LIMITS.PREP_TIME_MAX),
    pairingNote: clampText(item.pairingNote, SCHEMA_LIMITS.PAIRING_NOTE_MAX),
    dietaryTag: clampText(item.dietaryTag, SCHEMA_LIMITS.DIETARY_TAG_MAX),
    featured: Boolean(item.featured),
    available: Boolean(item.available),
    archived: false,
    sortOrder: Math.min(200, Math.max(0, Math.round(Number(item.sortOrder) || 0))),
    updatedByAccountId: adminAccountId,
    updatedAt: serverTimestamp(),
  };

  try {
    if (isExistingInDb) {
      await updateDoc(ref, payload);
    } else {
      await setDoc(ref, {
        ...payload,
        createdAt: serverTimestamp(),
      });
    }
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `menu_items/${id}`);
  }
}

export async function toggleMenuItemAvailability(
  itemId: string,
  available: boolean,
  adminAccountId: string
): Promise<void> {
  try {
    await updateDoc(doc(db, 'menu_items', itemId), {
      available,
      updatedByAccountId: adminAccountId,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `menu_items/${itemId}`);
  }
}

export async function deleteMenuItem(itemId: string, adminAccountId: string): Promise<void> {
  try {
    await updateDoc(doc(db, 'menu_items', itemId), {
      archived: true,
      available: false,
      updatedByAccountId: adminAccountId,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `menu_items/${itemId}`);
  }
}

export async function createOrder(params: {
  session: AccountSession;
  tableNumber: string;
  items: OrderLineItem[];
  notes: string;
  serviceChargePercent: number;
}): Promise<string> {
  if (params.items.length === 0) {
    throw new Error('Adicione ao menos um item à sua comanda.');
  }

  const sanitizedItems = params.items.slice(0, SCHEMA_LIMITS.ORDER_ITEMS_MAX).map((entry) => ({
    itemId: clampText(entry.itemId, 64),
    name: clampText(entry.name, SCHEMA_LIMITS.ITEM_NAME_MAX),
    quantity: Math.min(50, Math.max(1, Math.round(entry.quantity))),
    unitPrice: Math.min(100000, Math.max(0, Number(entry.unitPrice) || 0)),
    notes: clampText(entry.notes || '', 120),
  }));

  const itemsCount = sanitizedItems.reduce((acc, cur) => acc + cur.quantity, 0);
  const subtotal = Number(
    sanitizedItems.reduce((acc, cur) => acc + cur.unitPrice * cur.quantity, 0).toFixed(2)
  );
  const serviceFee = Number(((subtotal * params.serviceChargePercent) / 100).toFixed(2));
  const total = Number((subtotal + serviceFee).toFixed(2));
  const shortCode = Math.floor(1000 + Math.random() * 9000);
  const orderNumber = `MN-${shortCode}`;
  const orderId = `ord_${Date.now().toString(36)}_${shortCode}`;

  try {
    await setDoc(doc(collection(db, 'orders'), orderId), {
      orderNumber,
      accountId: params.session.id,
      customerName: clampText(params.session.fullName, SCHEMA_LIMITS.FULL_NAME_MAX),
      tableNumber: clampText(params.tableNumber || 'Mesa 01', SCHEMA_LIMITS.TABLE_NUMBER_MAX),
      items: sanitizedItems,
      itemsCount,
      notes: clampText(params.notes, SCHEMA_LIMITS.ORDER_NOTES_MAX),
      subtotal,
      serviceFee,
      total,
      status: 'recebido' as OrderStatus,
      updatedByAccountId: params.session.id,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return orderNumber;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `orders/${orderId}`);
  }
}

export async function updateOrderStatus(
  orderId: string,
  status: OrderStatus,
  actorAccountId: string
): Promise<void> {
  try {
    await updateDoc(doc(db, 'orders', orderId), {
      status,
      updatedByAccountId: actorAccountId,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `orders/${orderId}`);
  }
}

export async function deleteOrder(orderId: string, adminAccountId: string): Promise<void> {
  try {
    await updateDoc(doc(db, 'orders', orderId), {
      status: 'cancelado',
      updatedByAccountId: adminAccountId,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `orders/${orderId}`);
  }
}

export async function createWaiterCall(params: {
  session: AccountSession;
  tableNumber: string;
  reason: string;
  details: string;
}): Promise<string> {
  const callId = `call_${Date.now().toString(36)}_${Math.floor(100 + Math.random() * 899)}`;
  try {
    await setDoc(doc(collection(db, 'waiter_calls'), callId), {
      accountId: params.session.id,
      customerName: clampText(params.session.fullName, SCHEMA_LIMITS.FULL_NAME_MAX),
      tableNumber: clampText(params.tableNumber || 'Mesa 01', SCHEMA_LIMITS.TABLE_NUMBER_MAX),
      reason: clampText(params.reason, SCHEMA_LIMITS.CALL_REASON_MAX),
      details: clampText(params.details, SCHEMA_LIMITS.CALL_DETAILS_MAX),
      status: 'pendente',
      handledByAccountId: '',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return callId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `waiter_calls/${callId}`);
  }
}

export async function resolveWaiterCall(
  callId: string,
  adminAccountId: string
): Promise<void> {
  try {
    await updateDoc(doc(db, 'waiter_calls', callId), {
      status: 'atendido',
      handledByAccountId: adminAccountId,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `waiter_calls/${callId}`);
  }
}

export async function deleteWaiterCall(callId: string, adminAccountId: string): Promise<void> {
  try {
    await updateDoc(doc(db, 'waiter_calls', callId), {
      status: 'arquivado',
      handledByAccountId: adminAccountId,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `waiter_calls/${callId}`);
  }
}

export function sortCategories(list: MenuCategory[]): MenuCategory[] {
  return [...list].sort((a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name, 'pt-BR'));
}

export function sortMenuItems(list: MenuItem[]): MenuItem[] {
  return [...list].sort((a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name, 'pt-BR'));
}
