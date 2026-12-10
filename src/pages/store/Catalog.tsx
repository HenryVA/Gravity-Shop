import CatalogStatus from '../../components/CatalogStatus';
import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search } from 'lucide-react';
import { useCatalog } from '../../hooks/useStore';
import { CATEGORIES } from '../../types';
import ProductCard from '../../components/ProductCard';

export default function Catalog() {
  const { products: all, loading, error } = useCatalog();
  const [params, setParams] = useSearchParams();
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState<'none' | 'asc' | 'desc'>('none');
  const category = params.get('categoria') ?? '';

  const list = useMemo(() => {
    const q = query.trim().toLowerCase();
    const out = all.filter((p) => p.published && (!category || p.category === category) && (!q || p.name.toLowerCase().includes(q)));
    if (sort === 'asc') out.sort((a, b) => a.price - b.price);
    if (sort === 'desc') out.sort((a, b) => b.price - a.price);
    return out;
  }, [all, category, query, sort]);

  const pick = (c: string) => (c ? setParams({ categoria: c }) : setParams({}));

  if (loading || error) return <CatalogStatus error={error} />;
  return (
    <section className="section">
      <h1 className="page-title">Catálogo</h1>
      <div className="filters">
        <label className="search">
          <Search size={18} />
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Buscar por nombre" aria-label="Buscar por nombre" />
        </label>
        <select value={sort} onChange={(e) => setSort(e.target.value as typeof sort)} aria-label="Ordenar por precio">
          <option value="none">Ordenar por precio</option>
          <option value="asc">Menor a mayor</option>
          <option value="desc">Mayor a menor</option>
        </select>
      </div>
      <div className="chips">
        <button className={!category ? 'on' : ''} onClick={() => pick('')}>Todas</button>
        {CATEGORIES.map((c) => (
          <button key={c} className={category === c ? 'on' : ''} onClick={() => pick(c)}>{c}</button>
        ))}
      </div>
      {list.length === 0 ? (
        <p className="empty">No encontramos prendas con esos filtros. Prueba con otra categoría o borra la búsqueda.</p>
      ) : (
        <div className="grid">{list.map((p) => <ProductCard key={p.id} product={p} />)}</div>
      )}
    </section>
  );
}
