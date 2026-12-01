import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import ProductCard from '../components/ProductCard';
import { api } from '../services/api';

const Home = ({ view = 'home' }) => {
  const [searchParams] = useSearchParams();
  const query = (searchParams.get('q') || '').trim().toLowerCase();

  const [productos, setProductos] = useState([]);
  const [categoriasApi, setCategoriasApi] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [selectedMacro, setSelectedMacro] = useState('Todas');
  const [selectedSub, setSelectedSub] = useState('Todas');
  const [sortBy, setSortBy] = useState('recommended');
  const [offersOverride, setOffersOverride] = useState(null);
  const showOffersOnly = offersOverride?.forView === view ? offersOverride.value : view === 'offers';
  const setShowOffersOnly = (val) => setOffersOverride({ forView: view, value: val });

  useEffect(() => {
    let isMounted = true;

    Promise.all([
      api.getProductos(),
      api.getCategorias ? api.getCategorias().catch(() => []) : Promise.resolve([])
    ])
      .then(([prodsData, catsData]) => {
        if (isMounted) {
          setProductos(prodsData || []);
          setCategoriasApi(catsData || []);
        }
      })
      .catch((err) => {
        if (isMounted) setError(err.message || 'Error al cargar los productos');
      })
      .finally(() => {
        if (isMounted) setLoading(false);
      });

    return () => { isMounted = false; };
  }, []);

  // Combina las categorías registradas en el backend con las de los productos
  const allCategoryNames = [
    ...new Set([
      ...categoriasApi.map((c) => c.nombre || c),
      ...productos.map((p) => p.categoria?.nombre || p.categoria),
    ]),
  ].filter(Boolean);

  // Nivel 1: Macro-categorías únicas (texto antes de " - ")
  const macroList = [
    'Todas',
    ...new Set(
      allCategoryNames.map((name) =>
        name.includes(' - ') ? name.split(' - ')[0].trim() : name.trim()
      )
    ),
  ];

  // Nivel 2: Subcategorías pertenecientes a la macro seleccionada
  const subCategoryList =
    selectedMacro === 'Todas'
      ? []
      : allCategoryNames
          .filter((name) => name.startsWith(`${selectedMacro} - `))
          .map((name) => ({
            fullName: name,
            shortName: name.split(' - ')[1].trim(),
          }));

  const handleScrollToCatalog = () => {
    document.getElementById('catalogo')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleSelectMacro = (macro) => {
    setSelectedMacro(macro);
    setSelectedSub('Todas');
    setShowOffersOnly(false);
    handleScrollToCatalog();
  };

  const handleOffers = () => {
    setSelectedMacro('Todas');
    setSelectedSub('Todas');
    setShowOffersOnly(true);
    handleScrollToCatalog();
  };

  const handleCatalog = () => {
    setSelectedMacro('Todas');
    setSelectedSub('Todas');
    setShowOffersOnly(false);
    handleScrollToCatalog();
  };

  // 1. Filtrar por Macro-categoría y Subcategoría
  const filteredByCategory = productos.filter((prod) => {
    const catName = prod.categoria?.nombre || prod.categoria || '';
    if (selectedMacro === 'Todas') return true;
    if (selectedSub === 'Todas') {
      return catName === selectedMacro || catName.startsWith(`${selectedMacro} - `);
    }
    return catName === selectedSub;
  });

  // 2. Filtrar por ofertas y buscador (query)
  const filteredProducts = filteredByCategory.filter((prod) => {
    const tieneOferta = prod.precioOferta != null && prod.precioOferta > 0 && prod.precioOferta < prod.precio;

    if (showOffersOnly && !tieneOferta) return false;

    if (query) {
      const nombre = (prod.nombre || '').toLowerCase();
      const categoria = (prod.categoria?.nombre || prod.categoria || '').toLowerCase();
      const desc = (prod.descripcion || '').toLowerCase();
      if (!nombre.includes(query) && !categoria.includes(query) && !desc.includes(query)) {
        return false;
      }
    }

    return true;
  });

  const getCurrentPrice = (product) => {
    const offer = Number(product.precioOferta);
    const price = Number(product.precio || 0);
    return offer > 0 && offer < price ? offer : price;
  };
  const productsToShow = [...filteredProducts].sort((a, b) => {
    switch (sortBy) {
      case 'name-asc':
        return (a.nombre || '').localeCompare(b.nombre || '', 'es', { sensitivity: 'base' });
      case 'name-desc':
        return (b.nombre || '').localeCompare(a.nombre || '', 'es', { sensitivity: 'base' });
      case 'price-asc':
        return getCurrentPrice(a) - getCurrentPrice(b);
      case 'price-desc':
        return getCurrentPrice(b) - getCurrentPrice(a);
      default:
        return 0;
    }
  });

  const catalogHeading = query
    ? `Resultados para: "${query}"`
    : showOffersOnly
    ? 'Ofertas destacadas'
    : selectedSub !== 'Todas'
    ? selectedSub
    : selectedMacro !== 'Todas'
    ? selectedMacro
    : view === 'categories'
    ? 'Explora las categorías'
    : 'Nuestros videojuegos';

  return (
    <main className="page-shell">
      <section className="hero-banner">
        <div className="container py-5">
          <div className="row align-items-center g-4">
            <div className="col-lg-6">
              <p className="eyebrow">Novedades</p>
              <h1>Descubre los mejores juegos del momento</h1>
              <p className="lead text-muted mt-3">
                Encuentra aventuras épicas, shooters competitivos y clásicos para todas las plataformas.
              </p>
              <div className="d-flex gap-3 flex-wrap mt-4">
                <button type="button" className="btn btn-primary btn-lg" onClick={handleOffers}>Ver ofertas</button>
                <button type="button" className="btn btn-outline-dark btn-lg" onClick={handleCatalog}>Ver catálogo</button>
              </div>
            </div>
            <div className="col-lg-6">
              <div className="hero-card">
                <span className="promo-badge">Oferta del día</span>
                <div className="game-spotlight">
                  <div>
                    <small>Juego destacado</small>
                    <h3>Cyberpunk 2077</h3>
                  </div>
                  <h2>$59.999</h2>
                </div>
                <div className="hero-visual">
                  <div className="mini-console" />
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="container py-4">
        {/* Nivel 1: Macro-categorías */}
        <div className="d-flex flex-wrap gap-2 justify-content-center mb-3">
          {macroList.map((macro) => (
            <button
              type="button"
              key={macro}
              className={`category-pill ${selectedMacro === macro ? 'active' : ''}`}
              onClick={() => handleSelectMacro(macro)}
            >
              {macro}
            </button>
          ))}
        </div>

        {/* Nivel 2: Subcategorías (se despliega al seleccionar Videojuegos, Consolas, Figuras, etc.) */}
        {subCategoryList.length > 0 && (
          <div className="d-flex flex-wrap gap-2 justify-content-center mb-3">
            <button
              type="button"
              className={`category-pill btn-sm ${selectedSub === 'Todas' ? 'active' : ''}`}
              style={{ fontSize: '0.85rem', padding: '0.35rem 0.9rem' }}
              onClick={() => {
                setSelectedSub('Todas');
                setShowOffersOnly(false);
              }}
            >
              Todo {selectedMacro}
            </button>
            {subCategoryList.map((sub) => (
              <button
                type="button"
                key={sub.fullName}
                className={`category-pill btn-sm ${selectedSub === sub.fullName ? 'active' : ''}`}
                style={{ fontSize: '0.85rem', padding: '0.35rem 0.9rem' }}
                onClick={() => {
                  setSelectedSub(sub.fullName);
                  setShowOffersOnly(false);
                }}
              >
                {sub.shortName}
              </button>
            ))}
          </div>
        )}
      </section>

      <section id="catalogo" className="container pb-5">
        <div className="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-4">
          <h2 className="section-title">{catalogHeading}</h2>
          {!loading && (
            <div className="d-flex flex-wrap align-items-center gap-3 ms-auto">
              <span className="text-muted">{productsToShow.length} productos</span>
              <div className="d-flex align-items-center gap-2">
                <label className="form-label small text-muted mb-0" htmlFor="catalog-sort">Ordenar:</label>
                <select
                  id="catalog-sort"
                  className="form-select form-select-sm"
                  aria-label="Ordenar productos"
                  value={sortBy}
                  onChange={(event) => setSortBy(event.target.value)}
                >
                  <option value="recommended">Recomendados</option>
                  <option value="name-asc">Nombre: A a Z</option>
                  <option value="name-desc">Nombre: Z a A</option>
                  <option value="price-asc">Precio: menor a mayor</option>
                  <option value="price-desc">Precio: mayor a menor</option>
                </select>
              </div>
            </div>
          )}
        </div>

        {loading ? (
          <div className="text-center py-5">Cargando catálogo...</div>
        ) : error ? (
          <div className="alert alert-danger">{error}</div>
        ) : productsToShow.length === 0 ? (
          <div className="alert alert-info">No se encontraron productos que coincidan con la búsqueda.</div>
        ) : (
          <div className="row row-cols-1 row-cols-md-2 row-cols-lg-4 g-4">
            {productsToShow.map((prod) => (
              <ProductCard key={prod.id} product={prod} />
            ))}
          </div>
        )}
      </section>
    </main>
  );
};

export default Home;