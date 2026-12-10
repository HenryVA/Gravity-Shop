export default function CatalogStatus({ error }: { error: boolean }) {
  return <section className="section"><p className="empty" role="status">{error ? 'No pudimos cargar el catálogo. Revisa tu conexión y recarga la página.' : 'Cargando…'}</p></section>;
}
