import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';

const Navbar = () => {
  const { cart } = useCart();
  const { user, logout, hasRole } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const [query, setQuery] = useState('');
  const navigate = useNavigate();
  const totalItems = cart.reduce((total, item) => total + item.quantity, 0);

  const onSubmitSearch = (e) => {
    e.preventDefault();
    const q = query.trim();
    if (q) {
      navigate(`/?q=${encodeURIComponent(q)}`);
    } else {
      navigate('/');
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const closeMenu = () => setMenuOpen(false);

  return (
    <header className="site-header">
      {/* ---- Barra superior: logo, buscador, acciones ---- */}
      <nav className="navbar navbar-expand-lg navbar-light bg-white border-bottom shadow-sm">
        <div className="container py-2">
          <Link className="navbar-brand d-flex align-items-center gap-2 fw-bold fs-4 text-dark" to="/">
            <span className="brand-mark">🎮</span>
            <span>Level-Up Games</span>
          </Link>

          {/* Buscador (desktop) */}
          <div className="d-none d-lg-flex flex-grow-1 justify-content-center">
            <form className="search-wrap" onSubmit={onSubmitSearch} role="search">
              <i className="bi bi-search"></i>
              <input
                type="search"
                placeholder="Buscar videojuego"
                aria-label="Buscar videojuego"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            </form>
          </div>

          {/* Acciones (usuario + carrito) */}
          <div className="d-flex align-items-center gap-2 ms-auto">
            {user ? (
              <div className="dropdown">
                <button
                  className="btn btn-outline-primary btn-sm dropdown-toggle"
                  type="button"
                  id="userMenu"
                  data-bs-toggle="dropdown"
                  aria-expanded="false"
                >
                  {user.nombre || 'Mi perfil'}
                </button>
                <ul className="dropdown-menu dropdown-menu-end" aria-labelledby="userMenu">
                  <li>
                    <Link className="dropdown-item" to="/perfil" onClick={closeMenu}>
                      Mi perfil
                    </Link>
                  </li>
                  {hasRole('ADMINISTRADOR', 'VENDEDOR') && (
                    <li>
                      <Link className="dropdown-item" to="/admin" onClick={closeMenu}>
                        Administración
                      </Link>
                    </li>
                  )}
                  <li><hr className="dropdown-divider" /></li>
                  <li>
                    <button className="dropdown-item text-danger" onClick={handleLogout}>
                      Cerrar sesión
                    </button>
                  </li>
                </ul>
              </div>
            ) : (
              <>
                <Link
                  className="btn btn-outline-primary btn-sm d-none d-md-inline-flex"
                  to="/iniciar-sesion"
                  onClick={closeMenu}
                >
                  Iniciar sesión
                </Link>
                <Link className="btn btn-primary btn-sm" to="/crear-cuenta" onClick={closeMenu}>
                  Crear cuenta
                </Link>
              </>
            )}

            <Link className="btn btn-success btn-sm d-flex align-items-center gap-2" to="/carrito" onClick={closeMenu}>
              <i className="bi bi-cart3"></i>
              <span>Carrito</span>
              <span className="badge rounded-pill bg-light text-success ms-1">{totalItems}</span>
            </Link>
          </div>
        </div>
      </nav>

      {/* ---- Barra inferior: navegación principal ---- */}
      <nav className="navbar navbar-expand-lg bg-dark text-white">
        <div className="container">
          <button
            className="navbar-toggler navbar-dark d-lg-none"
            type="button"
            aria-controls="main-navigation"
            aria-expanded={menuOpen}
            aria-label={menuOpen ? 'Cerrar menú' : 'Abrir menú'}
            onClick={() => setMenuOpen((isOpen) => !isOpen)}
          >
            <span className="navbar-toggler-icon"></span>
          </button>

          <div
            id="main-navigation"
            className={`collapse navbar-collapse justify-content-center ${menuOpen ? 'show' : ''}`}
          >
            <ul className="navbar-nav align-items-center gap-lg-3">
              <li className="nav-item">
                <Link className="nav-link text-white" to="/" onClick={closeMenu}>Home</Link>
              </li>
              <li className="nav-item">
                <Link className="nav-link text-white" to="/categorias" onClick={closeMenu}>Categorías</Link>
              </li>
              <li className="nav-item">
                <Link className="nav-link text-white" to="/ofertas" onClick={closeMenu}>Ofertas</Link>
              </li>
              <li className="nav-item">
                <Link className="nav-link text-white" to="/nosotros" onClick={closeMenu}>Nosotros</Link>
              </li>
              <li className="nav-item">
                <Link className="nav-link text-white" to="/blog" onClick={closeMenu}>Blog</Link>
              </li>
              <li className="nav-item">
                <Link className="nav-link text-white" to="/contacto" onClick={closeMenu}>Contacto</Link>
              </li>
              {hasRole('ADMINISTRADOR', 'VENDEDOR') && (
                <li className="nav-item">
                  <Link className="nav-link text-warning fw-semibold" to="/admin" onClick={closeMenu}>
                    Administración
                  </Link>
                </li>
              )}
            </ul>
          </div>
        </div>
      </nav>
    </header>
  );
};

export default Navbar;