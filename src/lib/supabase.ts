import { createClient } from '@supabase/supabase-js';
import { Product } from '../types';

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
