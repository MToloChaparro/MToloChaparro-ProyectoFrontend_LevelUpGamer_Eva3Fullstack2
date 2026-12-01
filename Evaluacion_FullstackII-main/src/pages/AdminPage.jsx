import { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';

const ESTADOS_ORDEN = ['RECIBIDA', 'EN_PREPARACION', 'ENVIADA', 'ENTREGADA', 'CANCELADA'];

const formatPrice = (valor) =>
  new Intl.NumberFormat('es-CL', { style: 'currency', currency: 'CLP' }).format(valor ?? 0);

const readImage = (file) => new Promise((resolve, reject) => {
  const reader = new FileReader();
  reader.onload = () => resolve(reader.result);
  reader.onerror = () => reject(new Error('No se pudo leer el archivo de imagen.'));
  reader.readAsDataURL(file);
});

const AdminPage = () => {
  const { hasRole } = useAuth();
  const isAdmin = hasRole('ADMINISTRADOR');

  const location = useLocation();
  const requestedSection = location.pathname.split('/')[2] || 'resumen';
  const section = {
    'index.html': 'resumen',
    '_index.html': 'resumen',
    producto: 'productos',
    categoria: 'categorias',
    orden: 'ordenes',
    reporte: 'reportes',
  }[requestedSection] || requestedSection;

  const [items, setItems] = useState([]);
  const [categories, setCategories] = useState([]);
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);

  const [categoryName, setCategoryName] = useState('');
  const [notice, setNotice] = useState('');
  const [formError, setFormError] = useState('');
  const [imagePreviews, setImagePreviews] = useState([]);
  const [imageUrlInput, setImageUrlInput] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const productFormRef = useRef(null);

  const nav = [
    ['resumen', 'Resumen'],
    ['productos', 'Productos'],
    ['categorias', 'Categorías'],
    ['ordenes', 'Órdenes'],
    ['reportes', 'Reportes'],
  ];

  useEffect(() => {
    let active = true;
    Promise.all([
      api.getProductos(),
      api.getCategorias(),
      api.todasLasOrdenes(),
    ])
      .then(([prods, cats, ords]) => {
        if (!active) return;
        setItems(prods);
        setCategories(cats);
        setOrders(ords);
      })
      .catch((err) => {
        if (active) setFormError(err.message || 'Error al cargar los datos administrativos');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (editingProduct) {
      productFormRef.current?.scrollIntoView?.({ behavior: 'smooth', block: 'start' });
    }
  }, [editingProduct]);

  const handleImageChange = async (event) => {
    const files = Array.from(event.currentTarget.files || []);
    event.currentTarget.value = '';
    setFormError('');
    if (!files.length) return;
    if (imagePreviews.length + files.length > 8) {
      setFormError('Un producto puede tener como máximo 8 imágenes.');
      return;
    }
    if (files.some((file) => !file.type.startsWith('image/'))) {
      setFormError('Selecciona únicamente archivos de imagen válidos.');
      return;
    }
    if (files.some((file) => file.size > 1024 * 1024)) {
      setFormError('Cada imagen debe pesar 1 MB o menos.');
      return;
    }
    try {
      const previews = await Promise.all(files.map(readImage));
      setImagePreviews((current) => [...current, ...previews]);
    } catch {
      setFormError('No se pudieron abrir las imágenes seleccionadas.');
    }
  };

  const handleImageUrlChange = (event) => {
    const value = event.currentTarget.value.trim();
    setImageUrlInput(event.currentTarget.value);
    setImagePreviews((current) => {
      if (!value) return current.slice(1);
      return current.length ? [value, ...current.slice(1)] : [value];
    });
  };

  const handleRemoveImage = (index) => {
    const nextImages = imagePreviews.filter((_, imageIndex) => imageIndex !== index);
    setImagePreviews(nextImages);
    setImageUrlInput(nextImages[0]?.startsWith('data:') ? '' : nextImages[0] || '');
  };

  const handleSaveProduct = async (event) => {
    event.preventDefault();
    setFormError('');
    setNotice('');
    setSubmitting(true);

    const form = event.currentTarget;
    const formData = new FormData(form);
    if (imagePreviews.length > 8) {
      setFormError('Un producto puede tener como máximo 8 imágenes.');
      setSubmitting(false);
      return;
    }

    const precioOfertaRaw = String(formData.get('precioOferta') || '').trim();
    const stockCriticoRaw = String(formData.get('stockCritico') || '').trim();

    const payload = {
      codigo: String(formData.get('codigo')).trim(),
      nombre: String(formData.get('name')).trim(),
      descripcion: String(formData.get('descripcion') || '').trim(),
      precio: Number(formData.get('price')),
      precioOferta: precioOfertaRaw !== '' ? Number(precioOfertaRaw) : null,
      stock: Number(formData.get('stock')),
      stockCritico: stockCriticoRaw !== '' ? Number(stockCriticoRaw) : null,
      categoriaId: Number(formData.get('categoryId')),
      imagenUrl: imagePreviews[0] || null,
      imagenes: imagePreviews,
    };

    try {
      if (editingProduct) {
        const actualizado = await api.actualizarProducto(editingProduct.id, payload);
        setItems((prev) => prev.map((item) => (item.id === editingProduct.id ? actualizado : item)));
        setNotice(`Producto "${actualizado.nombre}" actualizado correctamente.`);
        setEditingProduct(null);
      } else {
        const creado = await api.crearProducto(payload);
        setItems((prev) => [creado, ...prev]);
        setNotice(`Producto "${creado.nombre}" creado correctamente.`);
      }
      form.reset();
      setImagePreviews([]);
      setImageUrlInput('');
    } catch (err) {
      const detalle = err.errors ? Object.values(err.errors).join(' · ') : '';
      const accion = editingProduct ? 'actualizar' : 'crear';
      setFormError(detalle ? `${err.message}: ${detalle}` : (err.message || `No se pudo ${accion} el producto`));
    } finally {
      setSubmitting(false);
    }
  };

  const handleEditProduct = (product) => {
    setFormError('');
    setNotice('');
    const imagenes = product.imagenes?.length
      ? product.imagenes
      : product.imagenUrl ? [product.imagenUrl] : [];
    setImagePreviews(imagenes);
    setImageUrlInput(imagenes[0]?.startsWith('data:') ? '' : imagenes[0] || '');
    setEditingProduct(product);
  };

  const handleCancelEdit = () => {
    setEditingProduct(null);
    setImagePreviews([]);
    setImageUrlInput('');
    setFormError('');
    setNotice('');
  };

  const handleUpdateProductImage = async (product, files) => {
    if (!files.length) return;
    const currentImages = product.imagenes?.length
      ? product.imagenes
      : product.imagenUrl ? [product.imagenUrl] : [];
    if (currentImages.length + files.length > 8) {
      setFormError('Un producto puede tener como máximo 8 imágenes.');
      return;
    }
    if (files.some((file) => !file.type.startsWith('image/'))) {
      setFormError('Selecciona únicamente archivos de imagen válidos.');
      return;
    }
    if (files.some((file) => file.size > 1024 * 1024)) {
      setFormError('Cada imagen debe pesar 1 MB o menos.');
      return;
    }

    setFormError('');
    setNotice('');
    try {
      const imagenes = [...currentImages, ...await Promise.all(files.map(readImage))];
      const payload = {
        codigo: product.codigo,
        nombre: product.nombre,
        descripcion: product.descripcion || '',
        precio: product.precio,
        precioOferta: product.precioOferta ?? null,
        stock: product.stock,
        stockCritico: product.stockCritico ?? null,
        categoriaId: product.categoria?.id,
        imagenUrl: imagenes[0] || null,
        imagenes,
      };
      const actualizado = await api.actualizarProducto(product.id, payload);
      setItems((prev) => prev.map((item) => (item.id === product.id ? actualizado : item)));
      setNotice(`Fotos de "${product.nombre}" actualizadas.`);
    } catch (err) {
      setFormError(err.message || 'No se pudo actualizar la imagen del producto.');
    }
  };

  const handleDeleteProduct = async (product) => {
    setFormError('');
    setNotice('');
    try {
      await api.eliminarProducto(product.id);
      setItems((prev) => prev.filter((item) => item.id !== product.id));
      setNotice(`Producto "${product.nombre}" eliminado.`);
    } catch (err) {
      setFormError(err.message || 'No se pudo eliminar el producto (puede tener órdenes asociadas).');
    }
  };

  const handleAddCategory = async (event) => {
    event.preventDefault();
    const nombre = categoryName.trim();
    if (!nombre) return;
    setFormError('');
    setNotice('');
    try {
      const creada = await api.crearCategoria(nombre);
      setCategories((prev) => [...prev, creada]);
      setCategoryName('');
      setNotice(`Categoría "${creada.nombre}" agregada.`);
    } catch (err) {
      setFormError(err.message || 'No se pudo crear la categoría.');
    }
  };

  const handleChangeOrderStatus = async (orderId, nuevoEstado) => {
    setFormError('');
    setNotice('');
    try {
      const actualizada = await api.cambiarEstadoOrden(orderId, nuevoEstado);
      setOrders((prev) => prev.map((o) => (o.id === orderId ? actualizada : o)));
      setNotice(`Orden #${orderId} actualizada a ${nuevoEstado}.`);
      if (nuevoEstado === 'CANCELADA') {
        // Recargar productos porque el backend repone el stock automáticamente al cancelar
        const prods = await api.getProductos();
        setItems(prods);
      }
    } catch (err) {
      setFormError(err.message || 'Transición de estado no permitida.');
    }
  };

  const ventasActivas = orders.filter((o) => o.estado !== 'CANCELADA');

  return (
    <main className="container py-5">
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-4">
        <div>
          <p className="eyebrow">Área administrativa</p>
          <h1 className="mb-0">Panel de administración</h1>
        </div>
        <Link className="btn btn-outline-dark" to="/">Volver a la tienda</Link>
      </div>

      {!isAdmin && (
        <div className="alert alert-info">
          Modo lectura (Vendedor): puedes consultar catálogo, órdenes y reportes. Solo un Administrador puede modificar datos.
        </div>
      )}

      <nav className="d-flex flex-wrap gap-2 mb-4" aria-label="Secciones de administración">
        {nav.map(([path, label]) => (
          <Link
            key={path}
            className={`btn ${section === path ? 'btn-dark' : 'btn-outline-dark'}`}
            to={`/admin${path === 'resumen' ? '' : `/${path}`}`}
          >
            {label}
          </Link>
        ))}
      </nav>

      {notice && <p className="alert alert-success" role="status">{notice}</p>}
      {formError && <p className="alert alert-danger" role="alert">{formError}</p>}

      {loading ? (
        <div className="summary-box text-center py-4">Cargando datos del servidor...</div>
      ) : (
        <>
          {section === 'resumen' && (
            <div className="row g-3">
              {[
                ['Productos', items.length, '/admin/productos'],
                ['Categorías', categories.length, '/admin/categorias'],
                ['Órdenes totales', orders.length, '/admin/ordenes'],
                ['Ingresos activos', formatPrice(ventasActivas.reduce((s, o) => s + Number(o.total || 0), 0)), '/admin/reportes'],
              ].map(([label, count, href]) => (
                <div className="col-sm-6 col-lg-3" key={label}>
                  <Link to={href} className="summary-box d-block text-decoration-none text-dark h-100">
                    <p className="text-muted mb-1">{label}</p>
                    <strong className="fs-2">{count}</strong>
                  </Link>
                </div>
              ))}
            </div>
          )}

          {section === 'productos' && (
            <section className="summary-box">
              {isAdmin && (
                <>
                  <h2 className="h4 mb-3" ref={productFormRef}>
                    {editingProduct ? `Editar producto: ${editingProduct.nombre}` : 'Agregar producto'}
                  </h2>
                  <form className="row g-2 mb-4" key={editingProduct?.id ?? 'new'} onSubmit={handleSaveProduct}>
                    <div className="col-md-2">
                      <input className="form-control" name="codigo" minLength={3} placeholder="Código (ej: JUE-01)" defaultValue={editingProduct?.codigo || ''} required />
                    </div>
                    <div className="col-md-4">
                      <input className="form-control" name="name" maxLength={100} placeholder="Nombre" defaultValue={editingProduct?.nombre || ''} required />
                    </div>
                    <div className="col-md-3">
                      <select className="form-select" name="categoryId" defaultValue={editingProduct?.categoria?.id || ''} required>
                        <option value="">Categoría...</option>
                        {categories.map((cat) => (
                          <option key={cat.id} value={cat.id}>{cat.nombre}</option>
                        ))}
                      </select>
                    </div>
                    <div className="col-md-3">
                      <input className="form-control" name="price" type="number" min="0" placeholder="Precio normal" defaultValue={editingProduct?.precio ?? ''} required />
                    </div>
                    <div className="col-md-3">
                      <input className="form-control" name="precioOferta" type="number" min="0" placeholder="Precio oferta (opcional)" defaultValue={editingProduct?.precioOferta ?? ''} />
                    </div>
                    <div className="col-md-2">
                      <input className="form-control" name="stock" type="number" min="0" placeholder="Stock" defaultValue={editingProduct?.stock ?? ''} required />
                    </div>
                    <div className="col-md-2">
                      <input className="form-control" name="stockCritico" type="number" min="0" placeholder="Stock crítico" defaultValue={editingProduct?.stockCritico ?? ''} />
                    </div>
                    <div className="col-md-5">
                      <input className="form-control" name="descripcion" maxLength={500} placeholder="Descripción breve" defaultValue={editingProduct?.descripcion || ''} />
                    </div>
                    <div className="col-md-5">
                      <input
                        className="form-control"
                        name="imagenUrl"
                        placeholder="URL de imagen principal (opcional)"
                        value={imageUrlInput}
                        onChange={handleImageUrlChange}
                      />
                    </div>
                    <div className="col-md-5">
                      <label className="form-label small mb-1" htmlFor="product-image">Imagen local y galería (máx. 8 fotos, 1 MB c/u)</label>
                      <input
                        id="product-image"
                        className="form-control"
                        name="image"
                        type="file"
                        accept="image/*"
                        multiple
                        onChange={handleImageChange}
                      />
                    </div>
                    <div className="col-md-2 d-flex align-items-end gap-2">
                      <button
                        className="btn btn-primary w-100"
                        type="submit"
                        disabled={submitting}
                        aria-label={editingProduct ? 'Guardar cambios' : 'Agregar producto'}
                      >
                        {submitting ? 'Guardando...' : editingProduct ? 'Guardar cambios' : 'Agregar'}
                      </button>
                      {editingProduct && (
                        <button className="btn btn-outline-secondary" type="button" onClick={handleCancelEdit}>
                          Cancelar
                        </button>
                      )}
                    </div>
                    {imagePreviews.length > 0 && (
                      <div className="col-12 mt-2 d-flex flex-wrap gap-3">
                        {imagePreviews.map((image, index) => (
                          <div className="text-center" key={`${index}-${image.slice(0, 24)}`}>
                            <img
                              src={image}
                              alt={index === 0 ? 'Vista previa del producto' : `Vista previa imagen ${index + 1}`}
                              style={{ width: '120px', height: '90px', objectFit: 'cover', borderRadius: '8px' }}
                            />
                            <small className="d-block text-muted">{index === 0 ? 'Portada' : `Imagen ${index + 1}`}</small>
                            <button
                              className="btn btn-sm btn-outline-danger mt-1"
                              type="button"
                              aria-label={`Quitar imagen ${index + 1}`}
                              onClick={() => handleRemoveImage(index)}
                            >
                              Quitar
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </form>
                </>
              )}

              <div className="table-responsive">
                <table className="table align-middle">
                  <thead>
                    <tr>
                      <th>Imagen</th>
                      <th>Código</th>
                      <th>Producto</th>
                      <th>Categoría</th>
                      <th>Precio</th>
                      <th>Stock</th>
                      {isAdmin && <th>Acciones</th>}
                    </tr>
                  </thead>
                  <tbody>
                    {items.map((item) => (
                      <tr key={item.id}>
                        <td>
                          <img
                            src={item.imagenUrl || 'https://via.placeholder.com/72x54'}
                            alt={`Imagen de ${item.nombre}`}
                            width="72"
                            height="54"
                            style={{ objectFit: 'cover' }}
                          />
                        </td>
                        <td><code>{item.codigo}</code></td>
                        <td>{item.nombre}</td>
                        <td>{item.categoria?.nombre || 'General'}</td>
                        <td>
                          {item.precioOferta != null ? (
                            <>
                              <del className="text-muted small d-block">{formatPrice(item.precio)}</del>
                              <strong>{formatPrice(item.precioOferta)}</strong>
                            </>
                          ) : (
                            formatPrice(item.precio)
                          )}
                        </td>
                        <td>
                          <span className={item.stockCritico != null && item.stock <= item.stockCritico ? 'text-danger fw-bold' : ''}>
                            {item.stock}
                          </span>
                        </td>
                        {isAdmin && (
                          <td>
                            <div className="d-flex flex-column gap-2">
                              <button
                                className="btn btn-sm btn-outline-secondary"
                                type="button"
                                aria-label={`Editar ${item.nombre}`}
                                onClick={() => handleEditProduct(item)}
                              >
                                Editar
                              </button>
                              <label className="btn btn-sm btn-outline-primary mb-0">
                                Añadir fotos
                                <input
                                  className="visually-hidden"
                                  type="file"
                                  accept="image/*"
                                  multiple
                                  aria-label={`Cambiar imagen de ${item.nombre}`}
                                  onChange={(e) => {
                                    const files = Array.from(e.currentTarget.files || []);
                                    e.currentTarget.value = '';
                                    handleUpdateProductImage(item, files);
                                  }}
                                />
                              </label>
                              <button
                                className="btn btn-sm btn-outline-danger"
                                type="button"
                                onClick={() => handleDeleteProduct(item)}
                              >
                                Eliminar
                              </button>
                            </div>
                          </td>
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {section === 'categorias' && (
            <section className="summary-box">
              <h2 className="h4 mb-3">Categorías del catálogo</h2>
              {isAdmin && (
                <form className="d-flex gap-2 mb-3" onSubmit={handleAddCategory}>
                  <input
                    className="form-control"
                    value={categoryName}
                    onChange={(e) => setCategoryName(e.target.value)}
                    placeholder="Nueva categoría"
                    required
                  />
                  <button className="btn btn-primary" type="submit">Agregar</button>
                </form>
              )}
              <ul className="list-group">
                {categories.map((cat) => (
                  <li className="list-group-item d-flex justify-content-between align-items-center" key={cat.id}>
                    <span>{cat.nombre}</span>
                    <span className="badge bg-light text-dark">ID: {cat.id}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {section === 'ordenes' && (
            <section className="summary-box">
              <h2 className="h4 mb-3">Órdenes registradas</h2>
              {orders.length ? (
                <div className="table-responsive">
                  <table className="table align-middle">
                    <thead>
                      <tr>
                        <th>#</th>
                        <th>Cliente</th>
                        <th>Fecha</th>
                        <th>Dirección</th>
                        <th>Total</th>
                        <th>Estado</th>
                      </tr>
                    </thead>
                    <tbody>
                      {orders.map((order) => {
                        const esTerminal = order.estado === 'ENTREGADA' || order.estado === 'CANCELADA';
                        return (
                          <tr key={order.id}>
                            <td>{order.id}</td>
                            <td>{order.cliente}</td>
                            <td>{new Date(order.fecha).toLocaleString('es-CL')}</td>
                            <td>{order.direccion}</td>
                            <td>{formatPrice(order.total)}</td>
                            <td>
                              {isAdmin && !esTerminal ? (
                                <select
                                  className="form-select form-select-sm"
                                  aria-label={`Estado de orden ${order.id}`}
                                  value={order.estado}
                                  onChange={(e) => handleChangeOrderStatus(order.id, e.target.value)}
                                >
                                  {ESTADOS_ORDEN.map((est) => (
                                    <option key={est} value={est}>{est}</option>
                                  ))}
                                </select>
                              ) : (
                                <span className={`badge ${order.estado === 'CANCELADA' ? 'bg-danger' : order.estado === 'ENTREGADA' ? 'bg-success' : 'bg-primary'}`}>
                                  {order.estado}
                                </span>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              ) : (
                <p className="text-muted mb-0">Aún no hay órdenes registradas en el sistema.</p>
              )}
            </section>
          )}

          {section === 'reportes' && (
            <section className="summary-box">
              <h2 className="h4 mb-3">Reporte de inventario y ventas</h2>
              <p>Productos registrados: <strong>{items.length}</strong></p>
              <p>Unidades disponibles: <strong>{items.reduce((sum, item) => sum + Number(item.stock || 0), 0)}</strong></p>
              <p>Órdenes activas (no canceladas): <strong>{ventasActivas.length}</strong></p>
              <p className="mb-0">
                Ventas acumuladas: <strong>{formatPrice(ventasActivas.reduce((sum, o) => sum + Number(o.total || 0), 0))}</strong>
              </p>
            </section>
          )}

          {!nav.some(([path]) => path === section) && (
            <section className="summary-box">
              <h2>Sección no encontrada</h2>
              <Link to="/admin">Volver al resumen</Link>
            </section>
          )}
        </>
      )}
    </main>
  );
};

export default AdminPage;