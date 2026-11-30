import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import AdminPage from '../pages/AdminPage';
import CheckoutPage from '../pages/CheckoutPage';
import ProductPage from '../pages/ProductPage';
import { AuthProvider } from '../context/AuthContext';
import { CartProvider } from '../context/CartContext';
import { api, tokenStore } from '../services/api';

const setAdminMocks = () => {
  tokenStore.set('jwt-admin', 'refresh-admin');
  spyOn(api, 'me').and.resolveTo({ id: 1, nombre: 'Admin', correo: 'admin@duoc.cl', rol: 'ADMINISTRADOR' });
};

const setInputFiles = (el, files) => {
  Object.defineProperty(el, 'files', { value: files, configurable: true });
  fireEvent.change(el, { target: { files } });
};

function pickFiles(el, files) { if (!el) throw new Error("Input file no encontrado"); const dt = new DataTransfer(); for (const f of files) dt.items.add(f); el.files = dt.files; fireEvent.change(el, { target: { files: dt.files }, currentTarget: { files: dt.files } }); }

describe('Paginas integradas de la tienda', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('muestra la ficha de producto con una ruta dinamica', async () => {
    spyOn(api, 'getProducto').and.resolveTo({
      id: 1, nombre: 'The Legend of Zelda', categoria: { id: 1, nombre: 'Aventura' },
      descripcion: 'Aventura epica', precio: 59990, precioOferta: null, stock: 5, imagenUrl: '',
    });

    render(
      <MemoryRouter initialEntries={['/productos/1']}>
        <AuthProvider>
          <CartProvider>
            <Routes>
              <Route path="/productos/:productId" element={<ProductPage />} />
            </Routes>
          </CartProvider>
        </AuthProvider>
      </MemoryRouter>
    );

    await waitFor(() => expect(screen.getByRole('heading', { name: 'The Legend of Zelda' })).toBeTruthy());
  });

  it('agrega productos desde el panel admin via api.crearProducto', async () => {
    setAdminMocks();
    spyOn(api, 'getProductos').and.resolveTo([]);
    spyOn(api, 'getCategorias').and.resolveTo([{ id: 1, nombre: 'Aventura' }]);
    spyOn(api, 'todasLasOrdenes').and.resolveTo([]);
    spyOn(api, 'crearProducto').and.resolveTo({
      id: 99, codigo: 'JUE-99', nombre: 'Juego Admin', categoria: { id: 1, nombre: 'Aventura' },
      precio: 2500, precioOferta: null, stock: 4, imagenUrl: null,
    });

    render(
      <MemoryRouter initialEntries={['/admin/productos']}>
        <AuthProvider>
          <CartProvider>
            <Routes>
              <Route path="/admin/productos" element={<AdminPage />} />
            </Routes>
          </CartProvider>
        </AuthProvider>
      </MemoryRouter>
    );

    await waitFor(() => expect(screen.getByPlaceholderText('Nombre')).toBeTruthy());
    fireEvent.change(document.querySelector('input[name="codigo"]'), { target: { value: 'JUE-99' } });
    fireEvent.change(screen.getByPlaceholderText('Nombre'), { target: { value: 'Juego Admin' } });
    fireEvent.change(screen.getByPlaceholderText(/Precio normal/i), { target: { value: '2500' } });
    fireEvent.change(screen.getByPlaceholderText('Stock'), { target: { value: '4' } });
    fireEvent.change(document.querySelector('select[name="categoryId"]'), { target: { value: '1' } });
    fireEvent.click(screen.getByRole('button', { name: /Agregar producto/i }));

    await waitFor(() => {
      expect(api.crearProducto).toHaveBeenCalled();
      expect(screen.getByText('Juego Admin')).toBeTruthy();
    });
  });

  it('guarda y muestra la imagen seleccionada al agregar un producto', async () => {
    setAdminMocks();
    spyOn(api, 'getProductos').and.resolveTo([]);
    spyOn(api, 'getCategorias').and.resolveTo([{ id: 1, nombre: 'Aventura' }]);
    spyOn(api, 'todasLasOrdenes').and.resolveTo([]);
    spyOn(api, 'crearProducto').and.resolveTo({
      id: 100, codigo: 'JUE-100', nombre: 'Juego con portada', categoria: { id: 1, nombre: 'Aventura' },
      precio: 2500, precioOferta: null, stock: 4, imagenUrl: 'data:image/png;base64,iVBORw0KGgo=',
    });

    render(
      <MemoryRouter initialEntries={['/admin/productos']}>
        <AuthProvider>
          <CartProvider>
            <Routes>
              <Route path="/admin/productos" element={<AdminPage />} />
            </Routes>
          </CartProvider>
        </AuthProvider>
      </MemoryRouter>
    );

    await waitFor(() => expect(screen.getByPlaceholderText('Nombre')).toBeTruthy());
    fireEvent.change(document.querySelector('input[name="codigo"]'), { target: { value: 'JUE-100' } });
    fireEvent.change(screen.getByPlaceholderText('Nombre'), { target: { value: 'Juego con portada' } });
    fireEvent.change(screen.getByPlaceholderText(/Precio normal/i), { target: { value: '2500' } });
    fireEvent.change(screen.getByPlaceholderText('Stock'), { target: { value: '4' } });
    fireEvent.change(document.querySelector('select[name="categoryId"]'), { target: { value: '1' } });
    const image = new File(['image data'], 'portada.png', { type: 'image/png' });
    pickFiles(document.getElementById('product-image'), [image]);
    fireEvent.click(screen.getByRole('button', { name: /Agregar producto/i }));

    await waitFor(() => {
      expect(api.crearProducto).toHaveBeenCalled();
      expect(screen.getByText('Juego con portada')).toBeTruthy();
    });
  });

  it('permite reemplazar la imagen de un producto que ya existe', async () => {
    setAdminMocks();
    const existing = { id: 1, codigo: 'ZEL-01', nombre: 'The Legend of Zelda', categoria: { id: 1, nombre: 'Aventura' }, precio: 59990, precioOferta: null, stock: 4, imagenUrl: '' };
    spyOn(api, 'getProductos').and.resolveTo([existing]);
    spyOn(api, 'getCategorias').and.resolveTo([{ id: 1, nombre: 'Aventura' }]);
    spyOn(api, 'todasLasOrdenes').and.resolveTo([]);
    spyOn(api, 'actualizarProducto').and.resolveTo({ ...existing, imagenUrl: 'data:image/png;base64,iVBORw0KGgo=' });

    render(
      <MemoryRouter initialEntries={['/admin/productos']}>
        <AuthProvider>
          <CartProvider>
            <Routes>
              <Route path="/admin/productos" element={<AdminPage />} />
            </Routes>
          </CartProvider>
        </AuthProvider>
      </MemoryRouter>
    );

    await waitFor(() => expect(screen.getByText('The Legend of Zelda')).toBeTruthy());
    const image = new File(['img'], 'portada.png', { type: 'image/png' });
    pickFiles(screen.getByLabelText('Cambiar imagen de The Legend of Zelda'), [image]);

    await waitFor(() => expect(api.actualizarProducto).toHaveBeenCalled());
  });

  it('muestra un error cuando el archivo de imagen supera el limite permitido', async () => {
    setAdminMocks();
    spyOn(api, 'getProductos').and.resolveTo([]);
    spyOn(api, 'getCategorias').and.resolveTo([]);
    spyOn(api, 'todasLasOrdenes').and.resolveTo([]);

    render(
      <MemoryRouter initialEntries={['/admin/productos']}>
        <AuthProvider>
          <CartProvider>
            <Routes>
              <Route path="/admin/productos" element={<AdminPage />} />
            </Routes>
          </CartProvider>
        </AuthProvider>
      </MemoryRouter>
    );

    await waitFor(() => expect(document.getElementById('product-image')).toBeTruthy());
    const oversizedImage = new File([new Uint8Array(1024 * 1024 + 1)], 'grande.png', { type: 'image/png' });
    await waitFor(() => expect(document.getElementById('product-image')).toBeTruthy());
    pickFiles(document.getElementById('product-image'), [oversizedImage]);

    await waitFor(() => expect(screen.getByRole('alert').textContent).toContain('1 MB'));
  });

  it('permite agregar categorias en el panel', async () => {
    setAdminMocks();
    spyOn(api, 'getProductos').and.resolveTo([]);
    spyOn(api, 'getCategorias').and.resolveTo([]);
    spyOn(api, 'todasLasOrdenes').and.resolveTo([]);
    spyOn(api, 'crearCategoria').and.resolveTo({ id: 5, nombre: 'Ritmo' });

    render(
      <MemoryRouter initialEntries={['/admin/categorias']}>
        <AuthProvider>
          <CartProvider>
            <Routes>
              <Route path="/admin/categorias" element={<AdminPage />} />
            </Routes>
          </CartProvider>
        </AuthProvider>
      </MemoryRouter>
    );

    await waitFor(() => expect(screen.getByPlaceholderText(/Nueva categor/i)).toBeTruthy());
    fireEvent.change(screen.getByPlaceholderText(/Nueva categor/i), { target: { value: 'Ritmo' } });
    fireEvent.click(screen.getByRole('button', { name: /^Agregar$/i }));

    await waitFor(() => {
      expect(api.crearCategoria).toHaveBeenCalledWith('Ritmo');
      expect(screen.getByText('Ritmo')).toBeTruthy();
    });
  });

  it('informa cuando el producto solicitado no existe', async () => {
    spyOn(api, 'getProducto').and.rejectWith(new Error('Producto no encontrado'));

    render(
      <MemoryRouter initialEntries={['/productos/no-existe']}>
        <AuthProvider>
          <CartProvider>
            <Routes>
              <Route path="/productos/:productId" element={<ProductPage />} />
            </Routes>
          </CartProvider>
        </AuthProvider>
      </MemoryRouter>
    );

    await waitFor(() => expect(screen.getByRole('heading', { name: /Producto no encontrado/i })).toBeTruthy());
  });

  it('registra una compra via api.crearOrden y vacia el carrito', async () => {
    localStorage.setItem('cart', JSON.stringify([{
      id: 5, nombre: 'Juego de Prueba', categoria: 'Accion', precio: 1200, precioOferta: null, stock: 10, quantity: 2,
    }]));
    spyOn(api, 'crearOrden').and.resolveTo({ id: 50, total: 2400, estado: 'RECIBIDA', direccion: 'Calle 123' });

    render(
      <MemoryRouter initialEntries={['/comprar']}>
        <AuthProvider>
          <CartProvider>
            <Routes>
              <Route path="/comprar" element={<CheckoutPage />} />
              <Route path="/compra/ok" element={<div>Compra confirmada</div>} />
            </Routes>
          </CartProvider>
        </AuthProvider>
      </MemoryRouter>
    );

    fireEvent.change(screen.getByLabelText(/Direcci/i), { target: { value: 'Calle 123' } });
    fireEvent.click(screen.getByRole('button', { name: /Confirmar compra/i }));

    await waitFor(() => {
      expect(api.crearOrden).toHaveBeenCalledWith('Calle 123', [{ productoId: 5, cantidad: 2 }]);
      expect(screen.getByText('Compra confirmada')).toBeTruthy();
    });
    expect(JSON.parse(localStorage.getItem('cart'))).toEqual([]);
  });
});