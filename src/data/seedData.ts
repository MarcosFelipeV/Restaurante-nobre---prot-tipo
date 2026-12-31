import type { MenuCategory, MenuItem, RestaurantSettings } from '../types';

export const STUDIO_GALLERY = [
  {
    label: 'Salão Menuê (Capa)',
    url: '/src/assets/images/hero_gastronomy_atelier_1798661283953.jpg',
  },
  {
    label: 'Wagyu & Trufa Negra',
    url: '/src/assets/images/dish_wagyu_truffle_1798661282234.jpg',
  },
  {
    label: 'Vieiras & Caviar',
    url: '/src/assets/images/dish_scallops_burrata_1798661281422.jpg',
  },
  {
    label: 'Risoto de Lagosta',
    url: '/src/assets/images/dish_risotto_lobster_1798661283663.jpg',
  },
  {
    label: 'Esfera Valrhona 24k',
    url: '/src/assets/images/dessert_gold_chocolate_1798661281383.jpg',
  },
  {
    label: 'Negroni Defumado',
    url: '/src/assets/images/cocktail_smoked_negroni_1798661281510.jpg',
  },
] as const;

export const HERO_IMAGE_URL = '/src/assets/images/hero_gastronomy_atelier_1798661283953.jpg';

export const DEFAULT_SETTINGS: RestaurantSettings = {
  brandName: 'Menuê',
  tagline: 'Alta gastronomia contemporânea com atendimento instantâneo à mesa.',
  serviceChargePercent: 10,
  tableCount: 24,
  openingHours: 'Terça a Domingo · 19h às 23h30',
  wifiName: 'Menue_Salao_5G',
  wifiNote: 'Cortesia da casa · Sem senha',
  welcomeNote:
    'Explore a curadoria sazonal do chef, acompanhe seus pedidos em tempo real e acione nossa equipe com um toque.',
  seeded: false,
  updatedByAccountId: 'sistema',
};

export const DEFAULT_CATEGORIES: MenuCategory[] = [
  {
    id: 'entradas',
    name: 'Entradas',
    description: 'Pequenos pratos de precisão técnica para abrir o paladar.',
    sortOrder: 1,
    active: true,
    updatedByAccountId: 'sistema',
  },
  {
    id: 'principais',
    name: 'Pratos Principais',
    description: 'Cortes nobres, frutos do mar frescos e cocções lentas autorais.',
    sortOrder: 2,
    active: true,
    updatedByAccountId: 'sistema',
  },
  {
    id: 'sobremesas',
    name: 'Alta Confeitaria',
    description: 'Criações escultóricas com cacau de origem e ouro comestível.',
    sortOrder: 3,
    active: true,
    updatedByAccountId: 'sistema',
  },
  {
    id: 'mixologia',
    name: 'Mixologia & Adega',
    description: 'Coquetéis autorais maturados em barril e rótulos selecionados.',
    sortOrder: 4,
    active: true,
    updatedByAccountId: 'sistema',
  },
];

export const DEFAULT_MENU_ITEMS: MenuItem[] = [
  {
    id: 'vieiras-hokkaido',
    categoryId: 'entradas',
    name: 'Vieiras de Hokkaido & Caviar',
    description:
      'Vieiras douradas na manteiga noisette sobre emulsão aveludada de açafrão com champanhe, finalizadas com pérolas de caviar e azeite de ervas frescas.',
    price: 148,
    imageUrl: '/src/assets/images/dish_scallops_burrata_1798661281422.jpg',
    prepTime: '14 min',
    pairingNote: 'Chablis Premier Cru ou Espumante Brut Nature',
    dietaryTag: 'Sugestão do Chef',
    featured: true,
    available: true,
    sortOrder: 1,
    updatedByAccountId: 'sistema',
  },
  {
    id: 'wagyu-trufa-negra',
    categoryId: 'principais',
    name: 'Medalhão Wagyu A5 & Trufa Negra',
    description:
      'Filé mignon Wagyu selado em alta temperatura, demi-glace brilhante de trufas negras de Périgord, mousseline de aipo-rábano e echalotes glaceadas.',
    price: 295,
    imageUrl: '/src/assets/images/dish_wagyu_truffle_1798661282234.jpg',
    prepTime: '22 min',
    pairingNote: 'Barolo DOCG ou Bordeaux Saint-Émilion Grand Cru',
    dietaryTag: 'Sem Glúten',
    featured: true,
    available: true,
    sortOrder: 2,
    updatedByAccountId: 'sistema',
  },
  {
    id: 'risoto-lagosta-acafrao',
    categoryId: 'principais',
    name: 'Risoto Acquerello de Lagosta',
    description:
      'Arroz italiano envelhecido mantecado ao champanhe e pistilos de açafrão espanhol, coroado com cauda de lagosta pochê na manteiga e tuile crocante.',
    price: 238,
    imageUrl: '/src/assets/images/dish_risotto_lobster_1798661283663.jpg',
    prepTime: '20 min',
    pairingNote: 'Chardonnay Meursault ou Pinot Grigio Reserva',
    dietaryTag: 'Sugestão do Chef',
    featured: true,
    available: true,
    sortOrder: 3,
    updatedByAccountId: 'sistema',
  },
  {
    id: 'esfera-valrhona-ouro',
    categoryId: 'sobremesas',
    name: 'Esfera Valrhona 70% & Ouro 24k',
    description:
      'Cúpula espelhada de chocolate amargo Valrhona com folha de ouro 24k comestível, praliné crocante de avelãs do Piemonte e quenelle de caramelo flor de sal.',
    price: 86,
    imageUrl: '/src/assets/images/dessert_gold_chocolate_1798661281383.jpg',
    prepTime: '10 min',
    pairingNote: 'Vinho do Porto Tawny 20 Anos ou Espresso Origem',
    dietaryTag: 'Vegetariano',
    featured: true,
    available: true,
    sortOrder: 4,
    updatedByAccountId: 'sistema',
  },
  {
    id: 'negroni-carvalho',
    categoryId: 'mixologia',
    name: 'Negroni Maturado em Carvalho',
    description:
      'Gin botânico artesanal, vermute tinto envelhecido e bitter italiano descansados por 45 dias em barril de carvalho francês, defumado à mesa com casca de laranja.',
    price: 68,
    imageUrl: '/src/assets/images/cocktail_smoked_negroni_1798661281510.jpg',
    prepTime: '6 min',
    pairingNote: 'Ideal como aperitivo ou acompanhamento de entradas',
    dietaryTag: 'Autoral',
    featured: true,
    available: true,
    sortOrder: 5,
    updatedByAccountId: 'sistema',
  },
  {
    id: 'reserva-sommelier-brunello',
    categoryId: 'mixologia',
    name: 'Taça Reserva do Sommelier · Brunello',
    description:
      'Serviço em cristal lapidado de Brunello di Montalcino safra selecionada, decantado na temperatura ideal com notas de cereja negra, tabaco doce e especiarias.',
    price: 124,
    imageUrl: '',
    prepTime: '4 min',
    pairingNote: 'Harmonização sublime com Wagyu e cortes nobres',
    dietaryTag: 'Adega Exclusiva',
    featured: false,
    available: true,
    sortOrder: 6,
    updatedByAccountId: 'sistema',
  },
];

export const WAITER_REASONS = [
  'Atendimento na mesa',
  'Solicitar a conta',
  'Chamar o Sommelier',
  'Água, gelo ou taças',
  'Talheres ou guardanapos',
  'Dúvida sobre alergênicos',
] as const;

export function formatBRL(value: number): string {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(value);
}

export function slugifyId(raw: string): string {
  const normalized = raw
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 56);
  return normalized || `id_${Date.now().toString(36)}`;
}

export function buildAccountId(firstName: string, lastName: string): string {
  return slugifyId(`${firstName.trim()}_${lastName.trim()}`);
}

export function generateSalt(): string {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

async function legacySha256Pin(pin: string, salt: string): Promise<string> {
  const encoder = new TextEncoder();
  const data = encoder.encode(`menue-v1:${salt}:${pin}`);
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(hashBuffer), (b) => b.toString(16).padStart(2, '0')).join('');
}

export async function hashPinWithSalt(pin: string, salt: string): Promise<string> {
  const encoder = new TextEncoder();
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    encoder.encode(`menue-v2:${pin}`),
    { name: 'PBKDF2' },
    false,
    ['deriveBits']
  );
  const derivedBits = await crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt: encoder.encode(salt),
      iterations: 100000,
      hash: 'SHA-256',
    },
    keyMaterial,
    256
  );
  const hex = Array.from(new Uint8Array(derivedBits), (b) => b.toString(16).padStart(2, '0')).join('');
  return `pbkdf2$${hex}`;
}

export async function verifyPinWithSalt(
  pin: string,
  salt: string,
  storedHash: string
): Promise<boolean> {
  if (storedHash.startsWith('pbkdf2$')) {
    const computed = await hashPinWithSalt(pin, salt);
    return computed === storedHash;
  }
  const legacy = await legacySha256Pin(pin, salt);
  return legacy === storedHash;
}

export function sanitizeImageUrl(url: string): string {
  const trimmed = url.trim();
  if (!trimmed) return '';
  if (/^\/src\/assets\/images\/[a-zA-Z0-9_-]+\.(jpg|jpeg|png|webp)$/.test(trimmed)) {
    return trimmed;
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:') {
      return parsed.toString();
    }
  } catch {
    return '';
  }
  return '';
}

export function playWaiterBellChime(): void {
  try {
    const AudioCtx =
      window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;

    const freqs = [1046.5, 1567.98, 2093.0];
    freqs.forEach((freq, index) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.exponentialRampToValueAtTime(index === 0 ? 0.16 : 0.06, now + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.35);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 1.4);
    });
  } catch {
    // Audio playback optional if blocked by browser policy
  }
}
