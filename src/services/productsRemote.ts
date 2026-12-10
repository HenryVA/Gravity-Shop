import { supabase, isSupabaseConfigured } from '../lib/supabase';
import type { Product, Variant } from '../types';

type DbProduct = { id:string; name:string; description:string; category:Product['category']; price:number|string; images:string[]; is_published:boolean; is_featured:boolean; created_at:string; product_variants: { id:string; size:string; color:string; stock:number }[] };

function fromDb(row: DbProduct): Product {
  return { id:row.id, name:row.name, description:row.description, category:row.category,
    price:Number(row.price), images:row.images ?? [], published:row.is_published, featured:row.is_featured,
    createdAt:new Date(row.created_at).getTime(), variants:(row.product_variants ?? []).map(v=>({id:v.id,size:v.size,color:v.color,stock:v.stock})) };
}

export async function fetchRemoteProducts(): Promise<Product[]> {
  if (!supabase || !isSupabaseConfigured) return [];
  const { data, error } = await supabase.from('products').select('id,name,description,category,price,images,is_published,is_featured,created_at,product_variants(id,size,color,stock)').order('created_at',{ascending:false});
  if (error) throw error;
  return (data ?? []).map(row=>fromDb(row as unknown as DbProduct));
}

export async function upsertRemoteProduct(p: Product): Promise<void> {
  if (!supabase) throw new Error('Supabase no está configurado.');
  const payload = { name:p.name, description:p.description, category:p.category, price:p.price, images:p.images,
    is_published:p.published, is_featured:p.featured };
  let id = p.id;
  const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);
  if (isUuid) {
    // UPDATE ... .select() permite detectar UUID nuevos: Supabase no considera
    // un UPDATE sin filas como error, lo que antes dejaba el producto sin crear.
    const { data: updated, error: updateError } = await supabase
      .from('products').update(payload).eq('id', id).select('id').maybeSingle();
    if (updateError) throw updateError;
    if (!updated) {
      const { data, error } = await supabase.from('products').insert({ ...payload, id }).select('id').single();
      if (error) throw error;
      id = data.id;
    }
  } else {
    const { data, error } = await supabase.from('products').insert(payload).select('id').single();
    if (error) throw error;
    id = data.id;
  }
  // Mantener los UUID de variantes existentes es esencial: los pedidos guardan
  // la referencia a la variante para poder reponer stock si se cancelan.
  const { data: previousVariants, error: previousError } = await supabase
    .from('product_variants').select('id,size,color').eq('product_id', id);
  if (previousError) throw previousError;
  const desiredKeys = new Set(p.variants.map(v => `${v.size}|${v.color}`));
  const obsoleteIds = (previousVariants ?? [])
    .filter(v => !desiredKeys.has(`${v.size}|${v.color}`)).map(v => v.id);
  if (p.variants.length) {
    const rows = p.variants.map((v:Variant)=>({...(v.id ? {id:v.id} : {}),product_id:id,size:v.size,color:v.color,stock:Math.max(0,Math.floor(v.stock))}));
    const { error } = await supabase.from('product_variants').upsert(rows,{onConflict:'product_id,size,color'});
    if (error) throw error;
  }
  if (obsoleteIds.length) {
    // No borrar variantes que ya estén referenciadas por pedidos históricos:
    // se conserva la referencia para que una cancelación pueda reponer stock.
    const { data: referenced, error: referenceError } = await supabase
      .from('order_items').select('product_variant_id').in('product_variant_id', obsoleteIds);
    if (referenceError) throw referenceError;
    const protectedIds = new Set((referenced ?? []).map(row => row.product_variant_id).filter(Boolean));
    const removableIds = obsoleteIds.filter(variantId => !protectedIds.has(variantId));
    const retainedIds = obsoleteIds.filter(variantId => protectedIds.has(variantId));
    if (removableIds.length) {
      const { error } = await supabase.from('product_variants').delete().in('id', removableIds);
      if (error) throw error;
    }
    if (retainedIds.length) {
      const { error } = await supabase.from('product_variants').update({stock:0}).in('id', retainedIds);
      if (error) throw error;
    }
  }
}

export async function deleteRemoteProduct(id:string): Promise<void> {
  if (!supabase) throw new Error('Supabase no está configurado.');
  const { error } = await supabase.from('products').delete().eq('id',id);
  if (error) throw error;
}

export async function updateRemotePublished(id:string,published:boolean):Promise<void> {
  if (!supabase) throw new Error('Supabase no está configurado.');
  const { error } = await supabase.from('products').update({is_published:published}).eq('id',id);
  if (error) throw error;
}

export async function updateRemoteStock(id:string,size:string,color:string,stock:number):Promise<void> {
  if (!supabase) throw new Error('Supabase no está configurado.');
  const { error } = await supabase.from('product_variants').update({stock:Math.max(0,Math.floor(stock))}).eq('product_id',id).eq('size',size).eq('color',color);
  if (error) throw error;
}


/** Importación explícita y única de los diez productos de demostración originales.
 * Solo se permite cuando el catálogo remoto está vacío; nunca sobrescribe productos reales.
 */
export async function importDemoProductsToSupabase(): Promise<number> {
  if (!supabase) throw new Error('Supabase no está configurado.');
  const { data: existing, error: countError } = await supabase.from('products').select('id').limit(1);
  if (countError) throw countError;
  if ((existing ?? []).length) throw new Error('El catálogo de Supabase ya contiene productos. La importación demo solo se permite cuando está vacío.');
  const { seedProducts } = await import('./seed');
  const demo = seedProducts();
  const insertedIds: string[] = [];
  try {
    for (const product of demo) {
      const payload = { name:product.name, description:product.description, category:product.category,
        price:product.price, images:product.images, is_published:product.published, is_featured:product.featured };
      const { data, error } = await supabase.from('products').insert(payload).select('id').single();
      if (error) throw error;
      insertedIds.push(data.id);
      const variants = product.variants.map(v => ({ product_id:data.id, size:v.size, color:v.color, stock:v.stock }));
      const { error: variantError } = await supabase.from('product_variants').insert(variants);
      if (variantError) throw variantError;
    }
  } catch (error) {
    if (insertedIds.length) await supabase.from('products').delete().in('id', insertedIds);
    throw error;
  }
  window.dispatchEvent(new Event('gs-change'));
  return demo.length;
}
