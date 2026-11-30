import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';

const formatPrice = (valor) =>
  new Intl.NumberFormat('es-CL', { style: 'currency', currency: 'CLP' }).format(valor);

const ProfilePage = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [orders, setOrders] = useState([]);
  const [loadingOrders, setLoadingOrders] = useState(true);
  const [ordersError, setOrdersError] = useState('');

  useEffect(() => {
    if (!user) return;
    let isMounted = true;
    setLoadingOrders(true);
    api.misOrdenes()
      .then((data) => {
        if (isMounted) setOrders(data);
      })
      .catch((err) => {
        if (isMounted) setOrdersError(err.message || 'No se pudieron cargar tus compras');
      })
      .finally(() => {
        if (isMounted) setLoadingOrders(false);
      });
    return () => { isMounted = false; };
  }, [user]);

  if (!user) {
    return (
      <main className="container py-5">
        <div className="summary-box text-center">
          <h1>Tu perfil</h1>
          <p>Inicia sesión para ver tu cuenta y tus compras.</p>
          <Link className="btn btn-primary" to="/iniciar-sesion">Iniciar sesión</Link>
        </div>
      </main>
    );
  }

  const handleSignOut = () => {
    logout();
    navigate('/');
  };

  return (
    <main className="container py-5">
      <div className="row g-4">
        <section className="col-lg-5">
          <div className="summary-box">
            <div className="d-flex justify-content-between align-items-center mb-4">
              <h1 className="h3 mb-0">Mi perfil</h1>
              <button type="button" className="btn btn-outline-danger btn-sm" onClick={handleSignOut}>
                Cerrar sesión
              </button>
            </div>
            <dl className="mb-0">
              <dt className="text-muted small">Nombre completo</dt>
              <dd className="mb-3">{user.nombre} {user.apellidos}</dd>

              <dt className="text-muted small">Correo electrónico</dt>
              <dd className="mb-3">{user.correo}</dd>

              <dt className="text-muted small">Rol</dt>
              <dd className="mb-0">
                <span className="badge bg-secondary">{user.rol}</span>
              </dd>
            </dl>
          </div>
        </section>

        <section className="col-lg-7">
          <div className="summary-box">
            <h2 className="h4 mb-3">Mis compras</h2>
            {loadingOrders ? (
              <p className="text-muted mb-0">Cargando historial...</p>
            ) : ordersError ? (
              <div className="alert alert-danger mb-0">{ordersError}</div>
            ) : orders.length === 0 ? (
              <p className="text-muted mb-0">Aún no tienes compras registradas.</p>
            ) : (
              <ul className="list-group list-group-flush">
                {orders.map((order) => (
                  <li className="list-group-item px-0 py-3" key={order.id}>
                    <div className="d-flex justify-content-between align-items-center">
                      <strong>Orden #{order.id}</strong>
                      <span className="badge bg-primary">{order.estado}</span>
                    </div>
                    <small className="text-muted d-block">
                      {new Date(order.fecha).toLocaleString('es-CL')} · {order.direccion}
                    </small>
                    <ul className="small text-muted mt-2 mb-2">
                      {order.lineas?.map((l, idx) => (
                        <li key={idx}>
                          {l.producto} × {l.cantidad} ({formatPrice(l.precioUnitario)} c/u)
                        </li>
                      ))}
                    </ul>
                    <div className="fw-bold">Total: {formatPrice(order.total)}</div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>
      </div>
    </main>
  );
};

export default ProfilePage;