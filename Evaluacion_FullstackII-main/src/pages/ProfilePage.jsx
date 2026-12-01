import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';

const formatPrice = (valor) =>
  new Intl.NumberFormat('es-CL', { style: 'currency', currency: 'CLP' }).format(valor);

const readImage = (file) => new Promise((resolve, reject) => {
  const reader = new FileReader();
  reader.onload = () => resolve(reader.result);
  reader.onerror = () => reject(new Error('No se pudo leer la foto seleccionada.'));
  reader.readAsDataURL(file);
});

const ProfilePage = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [orders, setOrders] = useState([]);
  const [loadedForUserId, setLoadedForUserId] = useState(null);
  const [ordersError, setOrdersError] = useState('');
  const [photoError, setPhotoError] = useState('');
  const [savedPhoto, setSavedPhoto] = useState({ userId: null, dataUrl: '' });
  const [coverError, setCoverError] = useState('');
  const [savedCover, setSavedCover] = useState({ userId: null, dataUrl: '' });
  const [settingsOpen, setSettingsOpen] = useState(false);
  const loadingOrders = Boolean(user) && loadedForUserId !== user.id;

  useEffect(() => {
    if (!user) return;
    let isMounted = true;
    api.misOrdenes()
      .then((data) => {
        if (isMounted) {
          setOrders(data);
          setOrdersError('');
          setLoadedForUserId(user.id);
        }
      })
      .catch((err) => {
        if (isMounted) { setOrdersError(err.message || 'No se pudieron cargar tus compras'); setLoadedForUserId(user.id); }
      })
      .finally(() => {
        if (isMounted) setLoadedForUserId(user.id);
      });
    return () => { isMounted = false; };
  }, [user]);

  const photoStorageKey = user ? `levelup-profile-photo-${user.id}` : null;
  const profilePhoto = user
    ? savedPhoto.userId === user.id
      ? savedPhoto.dataUrl
      : localStorage.getItem(photoStorageKey) || ''
    : '';
  const coverStorageKey = user ? `levelup-profile-cover-${user.id}` : null;
  const coverPhoto = user
    ? savedCover.userId === user.id
      ? savedCover.dataUrl
      : localStorage.getItem(coverStorageKey) || ''
    : '';
  const initials = `${user?.nombre?.trim()?.[0] || ''}${user?.apellidos?.trim()?.[0] || ''}` || 'U';
  const activeOrders = orders.filter((order) => order.estado !== 'CANCELADA');
  const activeOrderTotal = activeOrders.reduce((total, order) => total + Number(order.total || 0), 0);
  const activeProductCount = activeOrders.reduce(
    (total, order) => total + (order.lineas || []).reduce((count, line) => count + Number(line.cantidad || 0), 0),
    0
  );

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

  const handlePhotoChange = async (event) => {
    const input = event.currentTarget;
    const file = input.files?.[0];
    if (!file) return;

    setPhotoError('');
    if (!file.type.startsWith('image/')) {
      setPhotoError('Selecciona un archivo de imagen válido.');
      input.value = '';
      return;
    }
    if (file.size > 1024 * 1024) {
      setPhotoError('La foto debe pesar 1 MB o menos.');
      input.value = '';
      return;
    }

    try {
      const dataUrl = await readImage(file);
      localStorage.setItem(photoStorageKey, dataUrl);
      setSavedPhoto({ userId: user.id, dataUrl });
    } catch (error) {
      setPhotoError(error.message || 'No se pudo guardar la foto de perfil.');
    } finally {
      input.value = '';
    }
  };

  const handleRemovePhoto = () => {
    setPhotoError('');
    try {
      localStorage.removeItem(photoStorageKey);
      setSavedPhoto({ userId: user.id, dataUrl: '' });
    } catch {
      setPhotoError('No se pudo quitar la foto de perfil. Inténtalo nuevamente.');
    }
  };

  const handleCoverChange = async (event) => {
    const input = event.currentTarget;
    const file = input.files?.[0];
    if (!file) return;

    setCoverError('');
    if (!file.type.startsWith('image/')) {
      setCoverError('Selecciona un archivo de imagen válido.');
      input.value = '';
      return;
    }
    if (file.size > 1024 * 1024) {
      setCoverError('La imagen de fondo debe pesar 1 MB o menos.');
      input.value = '';
      return;
    }

    try {
      const dataUrl = await readImage(file);
      localStorage.setItem(coverStorageKey, dataUrl);
      setSavedCover({ userId: user.id, dataUrl });
    } catch (error) {
      setCoverError(error.message || 'No se pudo guardar la imagen de fondo.');
    } finally {
      input.value = '';
    }
  };

  const handleResetCover = () => {
    setCoverError('');
    try {
      localStorage.removeItem(coverStorageKey);
      setSavedCover({ userId: user.id, dataUrl: '' });
    } catch {
      setCoverError('No se pudo restablecer el fondo. Inténtalo nuevamente.');
    }
  };

  return (
    <main className="container py-4 py-lg-5 profile-page">
      <section
        className="profile-hero p-4 p-md-5 mb-4"
        style={coverPhoto ? {
          backgroundImage: `linear-gradient(90deg, rgba(15, 23, 42, 0.9), rgba(15, 23, 42, 0.72) 58%, rgba(15, 23, 42, 0.58)), url("${coverPhoto}")`,
          backgroundPosition: 'center',
          backgroundSize: 'cover',
        } : undefined}
      >
        <div className="profile-hero-content">
          <div className="d-flex flex-wrap align-items-center gap-4">
            <div className="profile-avatar-frame">
              <div className="profile-avatar-inner d-flex align-items-center justify-content-center">
                {profilePhoto ? (
                  <img
                    src={profilePhoto}
                    alt={`Foto de perfil de ${user.nombre}`}
                    className="w-100 h-100"
                    style={{ objectFit: 'cover' }}
                  />
                ) : (
                  <span className="fs-2 fw-bold text-secondary" aria-label="Iniciales del perfil">
                    {initials}
                  </span>
                )}
              </div>
            </div>
            <div className="flex-grow-1">
              <p className="profile-kicker mb-2">LEVEL-UP PLAYER CARD</p>
              <h1 className="h2 fw-bold mb-1">Mi perfil</h1>
              <p className="h5 mb-2">{user.nombre} {user.apellidos}</p>
              <p className="text-white-50 mb-0">
                <i className="bi bi-envelope me-2" aria-hidden="true" />
                {user.correo}
              </p>
            </div>
            <div className="profile-settings">
              <button
                type="button"
                className="btn profile-settings-toggle"
                aria-label="Opciones del perfil"
                aria-expanded={settingsOpen}
                aria-controls="profile-settings-panel"
                title="Opciones del perfil"
                onClick={() => setSettingsOpen((open) => !open)}
              >
                <i className="bi bi-gear-fill" aria-hidden="true" />
              </button>
              {settingsOpen && (
                <div
                  className="profile-settings-panel"
                  id="profile-settings-panel"
                  role="region"
                  aria-label="Opciones del perfil"
                >
                  <p className="profile-settings-title fw-bold mb-3">Personaliza tu perfil</p>
                  <label className="btn btn-sm profile-settings-action w-100 mb-2" htmlFor="profile-photo">
                    <i className="bi bi-camera me-2" aria-hidden="true" />
                    {profilePhoto ? 'Cambiar foto de perfil' : 'Subir foto de perfil'}
                  </label>
                  <input
                    id="profile-photo"
                    className="visually-hidden"
                    type="file"
                    accept="image/*"
                    aria-label="Foto de perfil"
                    onChange={handlePhotoChange}
                  />
                  {profilePhoto && (
                    <button type="button" className="btn btn-sm profile-settings-link d-block mb-2" onClick={handleRemovePhoto}>
                      Quitar foto de perfil
                    </button>
                  )}
                  {photoError && <p className="text-danger small mb-3" role="alert">{photoError}</p>}

                  <label className="btn btn-sm profile-settings-action w-100 mb-2" htmlFor="profile-cover">
                    <i className="bi bi-image me-2" aria-hidden="true" />
                    Cambiar fondo
                  </label>
                  <input
                    id="profile-cover"
                    className="visually-hidden"
                    type="file"
                    accept="image/*"
                    aria-label="Foto de fondo del perfil"
                    onChange={handleCoverChange}
                  />
                  {coverPhoto && (
                    <button type="button" className="btn btn-sm profile-settings-link d-block mb-2" onClick={handleResetCover}>
                      Restablecer fondo azul
                    </button>
                  )}
                  {coverError && <p className="text-danger small mb-3" role="alert">{coverError}</p>}

                  <hr className="profile-settings-divider" />
                  <Link className="btn btn-sm profile-settings-navigation w-100 mb-2" to="/" onClick={() => setSettingsOpen(false)}>
                    <i className="bi bi-controller me-2" aria-hidden="true" />
                    Seguir explorando
                  </Link>
                  <button type="button" className="btn btn-sm profile-settings-signout w-100" onClick={handleSignOut}>
                    <i className="bi bi-box-arrow-right me-2" aria-hidden="true" />
                    Cerrar sesión
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      <section className="row g-3 mb-4" aria-label="Resumen de actividad">
        <div className="col-sm-6 col-xl-4">
          <div className="profile-stat-card d-flex align-items-center gap-3">
            <span className="profile-order-icon"><i className="bi bi-receipt" aria-hidden="true" /></span>
            <div>
              <small className="text-muted d-block">Órdenes registradas</small>
              <strong className="fs-4">{loadingOrders || ordersError ? '—' : orders.length}</strong>
            </div>
          </div>
        </div>
        <div className="col-sm-6 col-xl-4">
          <div className="profile-stat-card d-flex align-items-center gap-3">
            <span className="profile-order-icon"><i className="bi bi-controller" aria-hidden="true" /></span>
            <div>
              <small className="text-muted d-block">Artículos adquiridos</small>
              <strong className="fs-4">{loadingOrders || ordersError ? '—' : activeProductCount}</strong>
            </div>
          </div>
        </div>
        <div className="col-sm-6 col-xl-4">
          <div className="profile-stat-card d-flex align-items-center gap-3">
            <span className="profile-order-icon"><i className="bi bi-wallet2" aria-hidden="true" /></span>
            <div>
              <small className="text-muted d-block">Total en órdenes vigentes</small>
              <strong className="fs-5">{loadingOrders || ordersError ? '—' : formatPrice(activeOrderTotal)}</strong>
            </div>
          </div>
        </div>
      </section>

      <div className="row g-4">
        <section className="col-lg-4">
          <div className="summary-box h-100">
            <div className="d-flex align-items-center gap-2 mb-4">
              <i className="bi bi-person-vcard fs-4 text-primary" aria-hidden="true" />
              <h2 className="h5 mb-0">Datos de tu cuenta</h2>
            </div>
            <dl className="mb-0">
              <dt className="text-muted small">Nombre completo</dt>
              <dd className="mb-3 fw-semibold">{user.nombre} {user.apellidos}</dd>

              <dt className="text-muted small">Correo electrónico</dt>
              <dd className="mb-3 fw-semibold text-break">{user.correo}</dd>

              <dt className="text-muted small">Tipo de cuenta</dt>
              <dd className="mb-0">
                <span className="badge rounded-pill bg-primary-subtle text-primary">{user.rol}</span>
              </dd>
            </dl>
          </div>
        </section>

        <section className="col-lg-8">
          <div className="summary-box">
            <div className="d-flex justify-content-between align-items-center gap-2 mb-3">
              <div>
                <p className="eyebrow mb-1">Tu actividad</p>
                <h2 className="h4 mb-0">Mis compras</h2>
              </div>
              <i className="bi bi-bag-heart fs-3 text-primary" aria-hidden="true" />
            </div>
            {!loadingOrders && !ordersError && (
              <div className="d-flex flex-wrap gap-2 mb-3">
                <span className="badge rounded-pill bg-light text-dark border">
                  {orders.length} {orders.length === 1 ? 'orden' : 'órdenes'}
                </span>
                <span className="badge rounded-pill bg-success-subtle text-success">
                  {activeOrders.length} vigentes
                </span>
              </div>
            )}
            {loadingOrders ? (
              <p className="text-muted mb-0">Cargando historial...</p>
            ) : ordersError ? (
              <div className="alert alert-danger mb-0">{ordersError}</div>
            ) : orders.length === 0 ? (
              <div className="text-center rounded-4 bg-light px-3 py-5">
                <i className="bi bi-bag-x display-6 text-secondary" aria-hidden="true" />
                <p className="fw-semibold mt-3 mb-1">Tu próxima aventura empieza aquí</p>
                <p className="text-muted small mb-3">Cuando realices una compra, encontrarás el detalle en esta sección.</p>
                <Link className="btn btn-primary btn-sm" to="/">Explorar catálogo</Link>
              </div>
            ) : (
              <ul className="list-unstyled d-grid gap-3 mb-0">
                {[...orders].sort((a, b) => new Date(b.fecha) - new Date(a.fecha)).map((order) => (
                  <li className="profile-order-card" key={order.id}>
                    <div className="d-flex flex-wrap justify-content-between align-items-start gap-3">
                      <div className="d-flex align-items-center gap-3">
                        <span className="profile-order-icon"><i className="bi bi-box-seam" aria-hidden="true" /></span>
                        <div>
                          <strong className="d-block">Orden #{order.id}</strong>
                          <small className="text-muted d-block">
                            {new Date(order.fecha).toLocaleString('es-CL')}
                          </small>
                          <small className="text-muted d-block">{order.direccion}</small>
                        </div>
                      </div>
                      <span className={`profile-order-status profile-order-status--${order.estado?.toLowerCase() || 'default'}`}>
                        {order.estado}
                      </span>
                    </div>
                    <ul className="profile-order-lines small text-muted mt-3 mb-3">
                      {order.lineas?.map((line, index) => (
                        <li key={index}>
                          {line.producto} × {line.cantidad} ({formatPrice(line.precioUnitario)} c/u)
                        </li>
                      ))}
                    </ul>
                    <div className="d-flex justify-content-between align-items-center border-top pt-3">
                      <small className="text-muted">
                        {order.lineas?.reduce((count, line) => count + Number(line.cantidad || 0), 0) || 0} artículos
                      </small>
                      <strong>Total: {formatPrice(order.total)}</strong>
                    </div>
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