import { useState } from 'react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { useProducts } from '../../hooks/useStore';
import { deleteProduct, newProductId, saveProduct, setPublished } from '../../services/db';
import { CATEGORIES, type Category, type Product, type Variant } from '../../types';
import { money, totalStock } from '../../utils/format';
import ProductImage from '../../components/ProductImage';
import { importDemoProductsToSupabase } from '../../services/productsRemote';
import { isSupabaseConfigured } from '../../lib/supabase';

const list = (s: string) => [...new Set(s.split(',').map((x) => x.trim()).filter(Boolean))];

function ProductForm({ initial, onClose }: { initial: Product | null; onClose: () => void }) {
  const [name, setName] = useState(initial?.name ?? '');
  const [description, setDescription] = useState(initial?.description ?? '');
  const [category, setCategory] = useState<Category>(initial?.category ?? CATEGORIES[0]);
  const [price, setPrice] = useState(initial ? String(initial.price) : '');
  const [images, setImages] = useState(initial?.images.join('\n') ?? '');
  const [sizesText, setSizesText] = useState(initial ? [...new Set(initial.variants.map((v) => v.size))].join(', ') : 'S, M, L');
  const [colorsText, setColorsText] = useState(initial ? [...new Set(initial.variants.map((v) => v.color))].join(', ') : 'Negro, Blanco');
  const [stock, setStock] = useState<Record<string, string>>(() =>
    Object.fromEntries((initial?.variants ?? []).map((v) => [`${v.size}|${v.color}`, String(v.stock)])));
  const [published, setPub] = useState(initial?.published ?? true);
  const [featured, setFeatured] = useState(initial?.featured ?? false);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const sizes = list(sizesText);
  const colors = list(colorsText);

  const submit = async (e: { preventDefault: () => void }) => {
    e.preventDefault();
    const p = Number(price);
    if (name.trim().length < 2) return setError('Escribe el nombre de la prenda.');
    if (!(p > 0)) return setError('El precio debe ser mayor que 0.');
    if (sizes.length === 0 || colors.length === 0) return setError('Indica al menos una talla y un color.');
    const variants: Variant[] = sizes.flatMap((size) =>
      colors.map((color) => {
        const previous = initial?.variants.find((v) => v.size === size && v.color === color);
        return { ...(previous?.id ? { id: previous.id } : {}), size, color,
          stock: Math.max(0, Math.floor(Number(stock[`${size}|${color}`]) || 0)) };
      }));
    setSaving(true);
    try { await saveProduct({
      id: initial?.id ?? newProductId(),
      name: name.trim(), description: description.trim(), category, price: Math.round(p * 100) / 100,
      images: images.split('\n').map((x) => x.trim()).filter(Boolean),
      published, featured, createdAt: initial?.createdAt ?? Date.now(), variants,
    }); onClose(); } catch (err) { setError(err instanceof Error ? err.message : 'No se pudo guardar el producto.'); } finally { setSaving(false); }
  };

  return (
    <div className="modal" role="dialog" aria-modal="true" aria-label={initial ? 'Editar producto' : 'Nuevo producto'}>
      <form className="form modal-card" onSubmit={submit} noValidate>
        <h2>{initial ? 'Editar producto' : 'Nuevo producto'}</h2>
        <label>Nombre<input value={name} onChange={(e) => setName(e.target.value)} /></label>
        <label>Descripción<textarea rows={3} value={description} onChange={(e) => setDescription(e.target.value)} /></label>
        <div className="two">
          <label>Categoría
            <select value={category} onChange={(e) => setCategory(e.target.value as Category)}>{CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select>
          </label>
          <label>Precio (S/)<input value={price} onChange={(e) => setPrice(e.target.value)} inputMode="decimal" /></label>
        </div>
        <label>Fotografías (una URL por línea; si no hay, se muestra una silueta)
          <textarea rows={2} value={images} onChange={(e) => setImages(e.target.value)} placeholder="https://..." />
        </label>
        <div className="two">
          <label>Tallas (separadas por coma)<input value={sizesText} onChange={(e) => setSizesText(e.target.value)} /></label>
          <label>Colores (separados por coma)<input value={colorsText} onChange={(e) => setColorsText(e.target.value)} /></label>
        </div>
        {sizes.length > 0 && colors.length > 0 && (
          <div>
            <span className="muted small">Stock por talla y color</span>
            <div className="stock-grid" style={{ gridTemplateColumns: `auto repeat(${colors.length}, minmax(64px, 1fr))` }}>
              <span />
              {colors.map((c) => <b key={c} className="small">{c}</b>)}
              {sizes.map((s) => (
                <div className="contents" key={s}>
                  <b className="small">{s}</b>
                  {colors.map((c) => (
                    <input key={c} type="number" min={0} aria-label={`Stock ${s} ${c}`} value={stock[`${s}|${c}`] ?? ''} placeholder="0"
                      onChange={(e) => setStock({ ...stock, [`${s}|${c}`]: e.target.value })} />
                  ))}
                </div>
              ))}
            </div>
          </div>
        )}
        <div className="checks">
          <label className="check"><input type="checkbox" checked={published} onChange={(e) => setPub(e.target.checked)} /> Publicado en la tienda</label>
          <label className="check"><input type="checkbox" checked={featured} onChange={(e) => setFeatured(e.target.checked)} /> Destacado en el inicio</label>
        </div>
        {error && <p className="err-msg" role="alert">{error}</p>}
        <div className="hero-cta">
          <button className="btn primary" type="submit" disabled={saving}>{saving ? 'Guardando…' : 'Guardar producto'}</button>
          <button className="btn" type="button" onClick={onClose}>Cancelar</button>
        </div>
      </form>
    </div>
  );
}

export default function Products() {
  const products = useProducts();
  const [editing, setEditing] = useState<Product | null | undefined>(undefined); // undefined = cerrado, null = nuevo
  const [confirm, setConfirm] = useState<string | null>(null);
  const [notice, setNotice] = useState('');
  const [importing, setImporting] = useState(false);
  return (
    <>
      <div className="a-head">
        <h1 className="a-title">Productos</h1>
        <div className="hero-cta">
          {isSupabaseConfigured && products.length === 0 && <button className="btn" disabled={importing} onClick={async () => {
            setNotice(''); setImporting(true);
            try { const count = await importDemoProductsToSupabase(); setNotice(`Se importaron ${count} productos de demostración. Actualiza el catálogo si no aparecen inmediatamente.`); }
            catch (err) { setNotice(err instanceof Error ? err.message : 'No se pudieron importar los productos.'); }
            finally { setImporting(false); }
          }}>{importing ? 'Importando…' : 'Importar 10 productos demo'}</button>}
          <button className="btn primary" onClick={() => setEditing(null)}><Plus size={18} /> Nuevo producto</button>
        </div>
      </div>
      {notice && <p className="err-msg" role="alert">{notice}</p>}
      <div className="panel table-wrap">
        <table className="table">
          <thead><tr><th>Prenda</th><th>Categoría</th><th className="r">Precio</th><th className="r">Stock</th><th>Tienda</th><th /></tr></thead>
          <tbody>
            {products.map((p) => (
              <tr key={p.id}>
                <td><div className="cell-prod"><div className="thumb"><ProductImage product={p} /></div><b>{p.name}</b></div></td>
                <td>{p.category}</td>
                <td className="r">{money(p.price)}</td>
                <td className="r">{totalStock(p)}</td>
                <td>
                  <label className="check"><input type="checkbox" checked={p.published} onChange={async (e) => { try { await setPublished(p.id, e.target.checked); } catch (err) { setNotice(err instanceof Error ? err.message : 'No se pudo actualizar.'); } }} /> {p.published ? 'Publicado' : 'Oculto'}</label>
                </td>
                <td className="actions">
                  <button className="icon-btn" onClick={() => setEditing(p)} aria-label={`Editar ${p.name}`}><Pencil size={18} /></button>
                  {confirm === p.id ? (
                    <>
                      <button className="btn danger sm" onClick={async () => { try { await deleteProduct(p.id); setConfirm(null); } catch (err) { setNotice(err instanceof Error ? err.message : 'No se pudo eliminar.'); } }}>Eliminar</button>
                      <button className="btn sm" onClick={() => setConfirm(null)}>No</button>
                    </>
                  ) : (
                    <button className="icon-btn" onClick={() => setConfirm(p.id)} aria-label={`Eliminar ${p.name}`}><Trash2 size={18} /></button>
                  )}
                </td>
              </tr>
            ))}
            {products.length === 0 && <tr><td colSpan={6} className="muted">No hay productos. Registra el primero con “Nuevo producto”.</td></tr>}
          </tbody>
        </table>
      </div>
      {editing !== undefined && <ProductForm key={editing?.id ?? 'new'} initial={editing} onClose={() => setEditing(undefined)} />}
    </>
  );
}
