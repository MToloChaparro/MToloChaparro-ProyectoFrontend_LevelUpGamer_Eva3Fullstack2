import { lazy, Suspense } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';

import Navbar from './components/Navbar';
import ProtectedRoute from './components/ProtectedRoute';
import { AuthProvider } from './context/AuthContext';
import { CartProvider } from './context/CartContext';

// FIX: code-splitting con lazy(). El bundle inicial baja bastante.
// Las páginas menos usadas (AdminPage, CheckoutPage) solo se descargan al entrar.
const Home = lazy(() => import('./pages/Home'));
const CartPage = lazy(() => import('./pages/CartPage'));
const LoginPage = lazy(() => import('./pages/LoginPage'));
const RegisterPage = lazy(() => import('./pages/RegisterPage'));
const InfoPage = lazy(() => import('./pages/InfoPage'));
const ProfilePage = lazy(() => import('./pages/ProfilePage'));
const ProductPage = lazy(() => import('./pages/ProductPage'));
const BlogArticlePage = lazy(() => import('./pages/BlogArticlePage'));
const CheckoutPage = lazy(() => import('./pages/CheckoutPage'));
const PurchaseResultPage = lazy(() => import('./pages/PurchaseResultPage'));
const AdminPage = lazy(() => import('./pages/AdminPage'));

// FIX: fallback mientras se cargan los chunks lazy.
const Loading = () => (
  <main className="container py-5 text-center" role="status" aria-live="polite">
    Cargando…
  </main>
);

function App() {
  return (
    // FIX: AuthProvider agregado (faltaba) — sin él, useAuth() lanza error.
    // El orden es: Auth → Cart → Router. Ninguno depende del router.
    <AuthProvider>
      <CartProvider>
        <BrowserRouter>
          <Navbar />
          <Suspense fallback={<Loading />}>
            <Routes>
              {/* ---------- Públicas ---------- */}
              <Route path="/" element={<Home key="home" />} />
              <Route path="/categorias" element={<Home key="categories" view="categories" />} />
              <Route path="/ofertas" element={<Home key="offers" view="offers" />} />
              <Route path="/nosotros" element={<InfoPage page="nosotros" />} />
              <Route path="/blog" element={<InfoPage page="blog" />} />
              <Route path="/contacto" element={<InfoPage page="contacto" />} />
              <Route path="/blog/:articleId" element={<BlogArticlePage />} />
              <Route path="/productos/:productId" element={<ProductPage />} />
              <Route path="/carrito" element={<CartPage />} />

              {/* Auth */}
              <Route path="/iniciar-sesion" element={<LoginPage />} />
              <Route path="/crear-cuenta" element={<RegisterPage />} />

              {/* ---------- Protegidas (requieren login) ---------- */}
              <Route
                path="/perfil"
                element={
                  <ProtectedRoute>
                    <ProfilePage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/comprar"
                element={
                  <ProtectedRoute>
                    <CheckoutPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/compra/:result"
                element={
                  <ProtectedRoute>
                    <PurchaseResultPage />
                  </ProtectedRoute>
                }
              />

              {/* ---------- Solo ADMIN / VENDEDOR ---------- */}
              <Route
                path="/admin/*"
                element={
                  <ProtectedRoute roles={['ADMINISTRADOR', 'VENDEDOR']}>
                    <AdminPage />
                  </ProtectedRoute>
                }
              />

              {/* ---------- Redirects legacy (.html → ruta limpia) ---------- */}
              {/* FIX: mantiene compatibilidad con bookmarks viejos sin duplicar lógica. */}
              <Route path="/iniciar-sesion.html" element={<Navigate to="/iniciar-sesion" replace />} />
              <Route path="/crear-sesion.html" element={<Navigate to="/crear-cuenta" replace />} />
              <Route path="/productos/producto1.html" element={<Navigate to="/productos/1" replace />} />
              <Route path="/blog-items.html" element={<Navigate to="/blog" replace />} />
              <Route path="/comprar.html" element={<Navigate to="/comprar" replace />} />
              <Route path="/comprar-ok.html" element={<Navigate to="/compra/ok" replace />} />
              <Route path="/comprar-error.html" element={<Navigate to="/compra/error" replace />} />
              <Route path="/carrito.html" element={<Navigate to="/carrito" replace />} />
              <Route path="/categorias.html" element={<Navigate to="/categorias" replace />} />
              <Route path="/ofertas.html" element={<Navigate to="/ofertas" replace />} />
              <Route path="/nosotros.html" element={<Navigate to="/nosotros" replace />} />
              <Route path="/blog.html" element={<Navigate to="/blog" replace />} />
              <Route path="/contacto.html" element={<Navigate to="/contacto" replace />} />
              <Route path="/admin/perfil/*" element={<Navigate to="/perfil" replace />} />

              {/* ---------- 404 ---------- */}
              <Route path="*" element={<InfoPage page="no-encontrada" />} />
            </Routes>
          </Suspense>
        </BrowserRouter>
      </CartProvider>
    </AuthProvider>
  );
}

export default App;