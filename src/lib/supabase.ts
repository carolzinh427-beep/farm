import { createClient } from '@supabase/supabase-js';
import { Product } from '../types';
import { DEFAULT_SITE_SECTIONS, SiteSectionsData } from '../data/siteSections';

const supabaseUrl = (import.meta.env.VITE_SUPABASE_URL || '').trim();
const supabaseAnonKey = (import.meta.env.VITE_SUPABASE_ANON_KEY || '').trim();

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey);

export const supabase = createClient(
  supabaseUrl || 'https://placeholder.supabase.co',
  supabaseAnonKey || 'placeholder-key',
  {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: false
    }
  }
);

export interface ProductRow {
  id: string;
  name: string;
  category: Product['category'];
  brand: string;
  description: string | null;
  price: number;
  original_price: number | null;
  discount_percentage: number | null;
  dosage: string | null;
  rating: number;
  reviews_count: number;
  image: string;
  is_generic: boolean;
  requires_prescription: boolean;
  stock_count: number;
  tag: string | null;
  exclusive_brand: boolean;
  options_count: number | null;
  social_proof: string | null;
  vertical_badge: string | null;
  tiered_pricing: string | null;
}

export function rowToProduct(row: ProductRow): Product {
  return {
    id: row.id,
    name: row.name,
    category: row.category,
    brand: row.brand,
    description: row.description ?? undefined,
    price: Number(row.price),
    originalPrice: row.original_price != null ? Number(row.original_price) : undefined,
    discountPercentage: row.discount_percentage ?? undefined,
    dosage: row.dosage ?? undefined,
    rating: Number(row.rating ?? 4.9),
    reviewsCount: Number(row.reviews_count ?? 0),
    image: row.image,
    isGeneric: Boolean(row.is_generic),
    requiresPrescription: Boolean(row.requires_prescription),
    stockCount: Number(row.stock_count ?? 50),
    tag: row.tag ?? undefined,
    exclusiveBrand: Boolean(row.exclusive_brand),
    optionsCount: row.options_count ?? undefined,
    socialProof: row.social_proof ?? undefined,
    verticalBadge: row.vertical_badge ?? undefined,
    tieredPricing: row.tiered_pricing ?? undefined
  };
}

export function productToRow(product: Product): ProductRow {
  return {
    id: product.id,
    name: product.name.trim(),
    category: product.category,
    brand: product.brand.trim(),
    description: product.description?.trim() || null,
    price: Number(product.price),
    original_price: product.originalPrice ? Number(product.originalPrice) : null,
    discount_percentage: product.discountPercentage ?? null,
    dosage: product.dosage?.trim() || null,
    rating: Number(product.rating ?? 4.9),
    reviews_count: Number(product.reviewsCount ?? 0),
    image: product.image.trim(),
    is_generic: Boolean(product.isGeneric),
    requires_prescription: Boolean(product.requiresPrescription),
    stock_count: Number(product.stockCount ?? 50),
    tag: product.tag?.trim() || null,
    exclusive_brand: Boolean(product.exclusiveBrand),
    options_count: product.optionsCount ?? null,
    social_proof: product.socialProof ?? null,
    vertical_badge: product.verticalBadge?.trim() || null,
    tiered_pricing: product.tieredPricing?.trim() || null
  };
}

export async function verifyIsAdmin(): Promise<boolean> {
  if (!isSupabaseConfigured) return false;
  try {
    const { data: userData } = await supabase.auth.getUser();
    if (!userData.user) return false;
    const { data, error } = await supabase
      .from('admin_users')
      .select('user_id')
      .eq('user_id', userData.user.id)
      .maybeSingle();
    return !error && Boolean(data);
  } catch {
    return false;
  }
}

export async function fetchProductsFromSupabase(): Promise<Product[] | null> {
  if (!isSupabaseConfigured) return null;
  try {
    const { data, error } = await supabase
      .from('products')
      .select('*')
      .order('created_at', { ascending: true });

    if (error || !data || data.length === 0) {
      return null;
    }

    return (data as ProductRow[]).map(rowToProduct);
  } catch {
    return null;
  }
}

export async function upsertProductInSupabase(product: Product): Promise<{ error: string | null }> {
  if (!isSupabaseConfigured) return { error: 'Banco de dados não configurado nas variáveis de ambiente.' };
  const { error } = await supabase
    .from('products')
    .upsert(productToRow(product), { onConflict: 'id' });

  return { error: error ? error.message : null };
}

export async function deleteProductFromSupabase(id: string): Promise<{ error: string | null }> {
  if (!isSupabaseConfigured) return { error: 'Banco de dados não configurado nas variáveis de ambiente.' };
  const { error } = await supabase.from('products').delete().eq('id', id);
  return { error: error ? error.message : null };
}

export interface InsufficientStockItem {
  id: string;
  name: string;
  available: number;
  requested: number;
}

export async function decrementProductsStockInSupabase(
  items: Array<{ id: string; quantity: number }>
): Promise<{ ok: boolean; insufficient?: InsufficientStockItem[]; error?: string }> {
  if (!isSupabaseConfigured) return { ok: false, error: 'Banco não configurado' };
  try {
    const { data, error } = await supabase.rpc('decrement_products_stock', {
      p_items: items
    });

    if (error) {
      return { ok: false, error: error.message };
    }

    const result = data as { ok?: boolean; insufficient?: InsufficientStockItem[]; error?: string } | null;
    if (!result) {
      return { ok: false, error: 'Resposta inválida do servidor' };
    }

    return {
      ok: Boolean(result.ok),
      insufficient: result.insufficient,
      error: result.error
    };
  } catch {
    return { ok: false, error: 'Falha de conexão com o banco de dados' };
  }
}

export interface CustomerProfile {
  user_id: string;
  full_name: string;
  email: string;
  lgpd_consent: boolean;
  lgpd_consent_at: string | null;
}

/**
 * Formata o e-mail de forma otimizada e segura para exibição na tela (LGPD):
 * Ex: "joao.silva@gmail.com" -> "joa•••@gmail.com"
 */
export function formatEmailOptimized(email: string): string {
  const clean = (email || '').trim();
  const atIndex = clean.indexOf('@');
  if (atIndex <= 0) return clean;
  const local = clean.slice(0, atIndex);
  const domain = clean.slice(atIndex + 1);
  const visible = local.length <= 3 ? local.slice(0, 1) : local.slice(0, 3);
  return `${visible}•••@${domain}`;
}

export async function saveCustomerProfile(params: {
  userId: string;
  fullName: string;
  email: string;
}): Promise<{ error: string | null }> {
  if (!isSupabaseConfigured) return { error: 'Banco de dados não configurado.' };
  const { error } = await supabase.from('customers').upsert(
    {
      user_id: params.userId,
      full_name: params.fullName.trim(),
      email: params.email.trim().toLowerCase(),
      lgpd_consent: true,
      lgpd_consent_at: new Date().toISOString()
    },
    { onConflict: 'user_id' }
  );
  return { error: error ? error.message : null };
}

export async function fetchOwnCustomerProfile(userId: string): Promise<CustomerProfile | null> {
  if (!isSupabaseConfigured) return null;
  try {
    const { data, error } = await supabase
      .from('customers')
      .select('user_id, full_name, email, lgpd_consent, lgpd_consent_at')
      .eq('user_id', userId)
      .maybeSingle();
    if (error || !data) return null;
    return data as CustomerProfile;
  } catch {
    return null;
  }
}

export async function deleteOwnCustomerData(userId: string): Promise<{ error: string | null }> {
  if (!isSupabaseConfigured) return { error: 'Banco de dados não configurado.' };
  const { error } = await supabase.from('customers').delete().eq('user_id', userId);
  return { error: error ? error.message : null };
}

// ============================================================================
// SESSÕES VISUAIS DO SITE + UPLOAD DE IMAGENS (SUPABASE STORAGE)
// ============================================================================

export async function fetchSiteSectionsFromSupabase(): Promise<SiteSectionsData | null> {
  if (!isSupabaseConfigured) return null;
  try {
    const { data, error } = await supabase.from('site_sections').select('section_key, items');
    if (error || !data || data.length === 0) return null;

    const merged: SiteSectionsData = { ...DEFAULT_SITE_SECTIONS };
    for (const row of data as Array<{ section_key: keyof SiteSectionsData; items: any }>) {
      if (row.section_key in merged && Array.isArray(row.items) && row.items.length > 0) {
        (merged as any)[row.section_key] = row.items;
      }
    }
    return merged;
  } catch {
    return null;
  }
}

export async function upsertSiteSectionInSupabase<K extends keyof SiteSectionsData>(
  sectionKey: K,
  items: SiteSectionsData[K]
): Promise<{ error: string | null }> {
  if (!isSupabaseConfigured) return { error: 'Banco de dados não configurado.' };
  const { error } = await supabase
    .from('site_sections')
    .upsert({ section_key: sectionKey, items }, { onConflict: 'section_key' });
  return { error: error ? error.message : null };
}

/**
 * Redimensiona/comprime a imagem no cliente (máx 1280px, JPEG 85%) para upload rápido no mobile
 */
async function compressImageFile(file: File, maxDimension = 1280): Promise<Blob> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Falha ao ler arquivo'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Imagem inválida'));
      img.onload = () => {
        let { width, height } = img;
        if (width > maxDimension || height > maxDimension) {
          if (width >= height) {
            height = Math.round((height * maxDimension) / width);
            width = maxDimension;
          } else {
            width = Math.round((width * maxDimension) / height);
            height = maxDimension;
          }
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(file);
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        canvas.toBlob(
          (blob) => {
            if (blob) resolve(blob);
            else resolve(file);
          },
          'image/jpeg',
          0.85
        );
      };
      img.src = reader.result as string;
    };
    reader.readAsDataURL(file);
  });
}

export async function uploadSiteImage(
  file: File,
  folder: string
): Promise<{ url: string | null; error: string | null }> {
  if (!isSupabaseConfigured) {
    return { url: null, error: 'Banco de dados não configurado.' };
  }

  try {
    const compressed = await compressImageFile(file);
    const safeFolder = folder.replace(/[^a-z0-9_-]/gi, '');
    const fileName = `${safeFolder}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.jpg`;

    const { error: uploadError } = await supabase.storage
      .from('site-media')
      .upload(fileName, compressed, {
        contentType: 'image/jpeg',
        upsert: true,
        cacheControl: '31536000'
      });

    if (uploadError) {
      return { url: null, error: uploadError.message };
    }

    const { data } = supabase.storage.from('site-media').getPublicUrl(fileName);
    return { url: data.publicUrl, error: null };
  } catch (err: any) {
    return { url: null, error: err?.message || 'Erro ao enviar imagem.' };
  }
}

// ============================================================================
// ÚLTIMAS 2 COMPRAS DO CLIENTE
// ============================================================================

export interface CustomerOrderItem {
  id: string;
  name: string;
  quantity: number;
  price: number;
  image?: string;
}

export interface CustomerOrder {
  id: string;
  user_id: string;
  items: CustomerOrderItem[];
  total: number;
  city: string;
  created_at: string;
}

export async function recordCustomerOrder(params: {
  userId: string;
  items: CustomerOrderItem[];
  total: number;
  city: string;
}): Promise<{ error: string | null }> {
  if (!isSupabaseConfigured) return { error: 'Banco não configurado' };
  const { error } = await supabase.from('customer_orders').insert({
    user_id: params.userId,
    items: params.items,
    total: Number(params.total),
    city: params.city
  });
  return { error: error ? error.message : null };
}

export async function fetchLastTwoOrders(userId: string): Promise<CustomerOrder[]> {
  if (!isSupabaseConfigured) return [];
  try {
    const { data, error } = await supabase
      .from('customer_orders')
      .select('id, user_id, items, total, city, created_at')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(2);
    if (error || !data) return [];
    return data as CustomerOrder[];
  } catch {
    return [];
  }
}
