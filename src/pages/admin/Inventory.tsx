import { useState } from 'react';
import { useProducts } from '../../hooks/useStore';
import { setVariantStock } from '../../services/db';
import { LOW_STOCK } from '../../utils/format';

export default function Inventory() {
  const products = useProducts();
  const [onlyLow, setOnlyLow] = useState(false);
  const [notice, setNotice] = useState('');
  const rows = products.flatMap((p) => p.variants.map((v) => ({ p, v }))).filter(({ v }) => !onlyLow || v.stock <= LOW_STOCK);
  return (
    <>
      <div className="a-head">
        <h1 className="a-title">Inventario</h1>
        <label className="check"><input type="checkbox" checked={onlyLow} onChange={(e) => setOnlyLow(e.target.checked)} /> Solo bajo stock (3 o menos)</label>
      </div>
      {notice && <p className="err-msg" role="alert">{notice}</p>}
      <div className="panel table-wrap">
        <table className="table">
          <thead><tr><th>Prenda</th><th>Talla</th><th>Color</th><th>Tienda</th><th className="r">Existencias</th><th /></tr></thead>
          <tbody>
            {rows.map(({ p, v }) => (
              <tr key={`${p.id}|${v.size}|${v.color}`}>
                <td><b>{p.name}</b></td><td>{v.size}</td><td>{v.color}</td>
                <td>{p.published ? 'Publicado' : 'Oculto'}</td>
                <td className="r">
                  <input
                    key={v.stock} className="stock-input" type="number" min={0} defaultValue={v.stock}
                    aria-label={`Existencias de ${p.name} ${v.size} ${v.color}`}
                    onBlur={async (e) => { const n = Number(e.target.value); if (n !== v.stock) { try { await setVariantStock(p.id, v.size, v.color, n); } catch (err) { setNotice(err instanceof Error ? err.message : 'No se pudo actualizar el stock.'); e.currentTarget.value = String(v.stock); } } }}
                    onKeyDown={(e) => { if (e.key === 'Enter') (e.target as HTMLInputElement).blur(); }}
                  />
                </td>
                <td>{v.stock === 0 ? <span className="badge st-cancelado">Agotado</span> : v.stock <= LOW_STOCK ? <span className="badge st-pendiente">Bajo stock</span> : null}</td>
              </tr>
            ))}
            {rows.length === 0 && <tr><td colSpan={6} className="muted">No hay variantes que coincidan.</td></tr>}
          </tbody>
        </table>
      </div>
      <p className="muted small">Los cambios se guardan al salir del campo o al presionar Enter y se reflejan de inmediato en la tienda.</p>
    </>
  );
}
