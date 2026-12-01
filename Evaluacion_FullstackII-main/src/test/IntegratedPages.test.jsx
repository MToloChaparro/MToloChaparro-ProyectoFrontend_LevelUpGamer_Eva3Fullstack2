import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import AdminPage from '../pages/AdminPage';
import CheckoutPage from '../pages/CheckoutPage';
import ProductPage from '../pages/ProductPage';
import { AuthProvider } from '../context/AuthContext';
import { CartProvider } from '../context/CartContext';
import { api, tokenStore } from '../services/api';
import { pickFiles } from './helpers';

const setAdminMocks = () => {
  tokenStore.set('jwt-admin', 'refresh-admin');
  spyOn(api, 'me').and.resolveTo({ id: 1, nombre: 'Admin', correo: 'admin@duoc.cl', rol: 'ADMINISTRADOR' });
};

const renderAdmin = (path) => render(
  <MemoryRouter initialEntries={[path]}>
    <AuthProvider>
      <CartProvider>
        <Routes>
          <Route path={path} element={<AdminPage />} />
        </Routes>
      </CartProvider>
    </AuthProvider>
  </MemoryRouter>
);

const renderProduct = (path) => render(
  <MemoryRouter initialEntries={[path]}>
    <AuthProvider>
      <CartProvider>
        <Routes>
          <Route path="/productos/:productId" element={<ProductPage />} />
        </Routes>
      </CartProvider>
    </AuthProvider>
  </MemoryRouter>
);

const llenarFormularioProducto = async (codigo, nombre) => {
  await screen.findByPlaceholderText('Nombre');
  fireEvent.change(document.querySelector('input[name="codigo"]'), { target: { value: codigo } });
  fireEvent.change(screen.getByPlaceholderText('Nombre'), { target: { value: nombre } });
  fireEvent.change(screen.getByPlaceholderText(/Precio normal/i), { target: { value: '2500' } });
  fireEvent.change(screen.getByPlaceholderText('Stock'), { target: { value: '4' } });
  fireEvent.change(document.querySelector('select[name="categoryId"]'), { target: { value: '1' } });
};

describe('Paginas integradas de la tienda', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('muestra la ficha de producto con una ruta dinamica', async () => {
    spyOn(api, 'getProducto').and.resolveTo({
      id: 1, nombre: 'The Legend of Zelda', categoria: { id: 1, nombre: 'Aventura' },
      descripcion: 'Aventura epica', precio: 59990, precioOferta: null, stock: 5, imagenUrl: '',
    });

    renderProduct('/productos/1');

    await waitFor(() => expect(screen.getByRole('heading', { name: 'The Legend of Zelda' })).toBeTruthy());
  });

  it('permite cambiar la foto principal desde la galeria del producto', async () => {
    spyOn(api, 'getProducto').and.resolveTo({
      id: 1, nombre: 'The Legend of Zelda', categoria: { id: 1, nombre: 'Aventura' },
      descripcion: 'Aventura epica', precio: 59990, precioOferta: null, stock: 5,
      imagenUrl: 'https://example.com/portada.jpg',
      imagenes: ['https://example.com/portada.jpg', 'https://example.com/detalle.jpg'],
    });

    renderProduct('/productos/1');

    const mainImage = await screen.findByAltText('The Legend of Zelda - imagen 1');
    expect(mainImage.src).toContain('portada.jpg');
    fireEvent.click(screen.getByRole('button', { name: 'Imagen siguiente' }));
    expect(screen.getByAltText('The Legend of Zelda - imagen 2').src).toContain('detalle.jpg');
    expect(screen.getByText('2 / 2')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Imagen siguiente' }));
    expect(screen.getByAltText('The Legend of Zelda - imagen 1').src).toContain('portada.jpg');
    fireEvent.click(screen.getByRole('button', { name: 'Imagen anterior' }));
    expect(screen.getByAltText('The Legend of Zelda - imagen 2').src).toContain('detalle.jpg');

    fireEvent.click(screen.getByRole('button', { name: 'Ver imagen 1 de The Legend of Zelda' }));
    expect(screen.getByAltText('The Legend of Zelda - imagen 1').src).toContain('portada.jpg');
  });

  it('informa cuando el producto solicitado no existe', async () => {
    spyOn(api, 'getProducto').and.rejectWith(new Error('Producto no encontrado'));

    renderProduct('/productos/no-existe');

    await waitFor(() => expect(screen.getByRole('heading', { name: /Producto no encontrado/i })).toBeTruthy());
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

    renderAdmin('/admin/productos');
    expect(await screen.findByPlaceholderText('Código (ej: JUE-01)')).toBeTruthy();
    expect(screen.getByRole('option', { name: 'Categoría...' })).toBeTruthy();
    expect(screen.getByPlaceholderText('Stock crítico')).toBeTruthy();
    expect(screen.getByPlaceholderText('Descripción breve')).toBeTruthy();
    await llenarFormularioProducto('JUE-99', 'Juego Admin');
    fireEvent.click(screen.getByRole('button', { name: /Agregar producto/i }));

    await waitFor(() => {
      expect(api.crearProducto).toHaveBeenCalled();
      expect(screen.getByText('Juego Admin')).toBeTruthy();
    });
  });

  it('permite editar los detalles de un producto existente', async () => {
    setAdminMocks();
    const existing = {
      id: 1, codigo: 'ZEL-01', nombre: 'The Legend of Zelda', categoria: { id: 1, nombre: 'Aventura' },
      descripcion: 'Aventura epica', precio: 59990, precioOferta: null, stock: 4, stockCritico: 2, imagenUrl: '',
    };
    spyOn(api, 'getProductos').and.resolveTo([existing]);
    spyOn(api, 'getCategorias').and.resolveTo([{ id: 1, nombre: 'Aventura' }]);
    spyOn(api, 'todasLasOrdenes').and.resolveTo([]);
    spyOn(api, 'actualizarProducto').and.callFake(async (id, payload) => ({
      ...existing,
      ...payload,
      categoria: { id: payload.categoriaId, nombre: 'Aventura' },
    }));

    renderAdmin('/admin/productos');

    await screen.findByText('The Legend of Zelda');
    fireEvent.click(screen.getByRole('button', { name: 'Editar The Legend of Zelda' }));
    expect(screen.getByDisplayValue('ZEL-01')).toBeTruthy();
    expect(screen.getByDisplayValue('Aventura epica')).toBeTruthy();
    fireEvent.change(screen.getByPlaceholderText('Nombre'), { target: { value: 'Zelda: Tears of the Kingdom' } });
    fireEvent.change(screen.getByPlaceholderText('Precio normal'), { target: { value: '64990' } });
    fireEvent.click(screen.getByRole('button', { name: 'Guardar cambios' }));

    await waitFor(() => {
      expect(api.actualizarProducto).toHaveBeenCalledWith(1, jasmine.objectContaining({
        codigo: 'ZEL-01',
        nombre: 'Zelda: Tears of the Kingdom',
        descripcion: 'Aventura epica',
        precio: 64990,
        precioOferta: null,
        stock: 4,
        stockCritico: 2,
        categoriaId: 1,
        imagenUrl: null,
      }));
      expect(screen.getByText('Zelda: Tears of the Kingdom')).toBeTruthy();
    });
  });

  it('conserva y permite quitar imágenes existentes al editar un producto', async () => {
    setAdminMocks();
    const existing = {
      id: 1, codigo: 'ZEL-01', nombre: 'The Legend of Zelda', categoria: { id: 1, nombre: 'Aventura' },
      descripcion: 'Aventura epica', precio: 59990, precioOferta: null, stock: 4, stockCritico: 2,
      imagenUrl: 'https://example.com/portada.jpg',
      imagenes: ['https://example.com/portada.jpg', 'https://example.com/detalle.jpg'],
    };
    spyOn(api, 'getProductos').and.resolveTo([existing]);
    spyOn(api, 'getCategorias').and.resolveTo([{ id: 1, nombre: 'Aventura' }]);
    spyOn(api, 'todasLasOrdenes').and.resolveTo([]);
    spyOn(api, 'actualizarProducto').and.resolveTo({ ...existing, imagenes: [existing.imagenUrl] });

    renderAdmin('/admin/productos');

    await screen.findByText('The Legend of Zelda');
    fireEvent.click(screen.getByRole('button', { name: 'Editar The Legend of Zelda' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Quitar imagen 2' }));
    fireEvent.click(screen.getByRole('button', { name: 'Guardar cambios' }));

    await waitFor(() => {
      expect(api.actualizarProducto).toHaveBeenCalledWith(1, jasmine.objectContaining({
        imagenUrl: existing.imagenUrl,
        imagenes: [existing.imagenUrl],
      }));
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

    renderAdmin('/admin/productos');
    await llenarFormularioProducto('JUE-100', 'Juego con portada');

    const image = new File(['image data'], 'portada.png', { type: 'image/png' });
    pickFiles(await screen.findByLabelText(/Imagen local/i), [image]);
    await waitFor(() => {
      if (!screen.queryByAltText(/vista previa/i)) throw new Error('Esperando vista previa');
    }, { timeout: 2000 });
    fireEvent.click(screen.getByRole('button', { name: /Agregar producto/i }));

    await waitFor(() => {
      if (!api.crearProducto.calls.count()) throw new Error('Esperando crearProducto');
      expect(screen.getByText('Juego con portada')).toBeTruthy();
    }, { timeout: 2000 });
  });

  it('guarda varias imágenes en el orden seleccionado al agregar un producto', async () => {
    setAdminMocks();
    spyOn(api, 'getProductos').and.resolveTo([]);
    spyOn(api, 'getCategorias').and.resolveTo([{ id: 1, nombre: 'Aventura' }]);
    spyOn(api, 'todasLasOrdenes').and.resolveTo([]);
    spyOn(api, 'crearProducto').and.resolveTo({
      id: 101, codigo: 'JUE-101', nombre: 'Juego con galeria', categoria: { id: 1, nombre: 'Aventura' },
      precio: 2500, precioOferta: null, stock: 4, imagenUrl: 'data:image/png;base64,primera',
      imagenes: ['data:image/png;base64,primera', 'data:image/jpeg;base64,segunda'],
    });

    renderAdmin('/admin/productos');
    await llenarFormularioProducto('JUE-101', 'Juego con galeria');
    pickFiles(await screen.findByLabelText(/Imagen local/i), [
      new File(['first'], 'primera.png', { type: 'image/png' }),
      new File(['second'], 'segunda.jpg', { type: 'image/jpeg' }),
    ]);

    await screen.findByAltText('Vista previa imagen 2');
    fireEvent.click(screen.getByRole('button', { name: /Agregar producto/i }));

    await waitFor(() => {
      const payload = api.crearProducto.calls.mostRecent().args[0];
      expect(payload.imagenes.length).toBe(2);
      expect(payload.imagenUrl).toBe(payload.imagenes[0]);
    });
  });

  it('permite reemplazar la imagen de un producto que ya existe', async () => {
    setAdminMocks();
    const existing = {
      id: 1, codigo: 'ZEL-01', nombre: 'The Legend of Zelda', categoria: { id: 1, nombre: 'Aventura' },
      precio: 59990, precioOferta: null, stock: 4, imagenUrl: '',
    };
    spyOn(api, 'getProductos').and.resolveTo([existing]);
    spyOn(api, 'getCategorias').and.resolveTo([{ id: 1, nombre: 'Aventura' }]);
    spyOn(api, 'todasLasOrdenes').and.resolveTo([]);
    spyOn(api, 'actualizarProducto').and.resolveTo({ ...existing, imagenUrl: 'data:image/png;base64,iVBORw0KGgo=' });

    renderAdmin('/admin/productos');

    await screen.findByText('The Legend of Zelda');
    const image = new File(['img'], 'portada.png', { type: 'image/png' });
    pickFiles(await screen.findByLabelText('Cambiar imagen de The Legend of Zelda'), [image]);

    await waitFor(() => {
      if (!api.actualizarProducto.calls.count()) throw new Error('Esperando actualizarProducto');
    }, { timeout: 2000 });
  });

  it('muestra un error cuando el archivo de imagen supera el limite permitido', async () => {
    setAdminMocks();
    spyOn(api, 'getProductos').and.resolveTo([]);
    spyOn(api, 'getCategorias').and.resolveTo([]);
    spyOn(api, 'todasLasOrdenes').and.resolveTo([]);

    renderAdmin('/admin/productos');

    const input = await screen.findByLabelText(/Imagen local/i);
    const oversizedImage = new File([new Uint8Array(1024 * 1024 + 1)], 'grande.png', { type: 'image/png' });
    await pickFiles(input, [oversizedImage]);

    await waitFor(() => expect(screen.getByRole('alert').textContent).toContain('1 MB'));
  });

  it('permite agregar categorias en el panel', async () => {
    setAdminMocks();
    spyOn(api, 'getProductos').and.resolveTo([]);
    spyOn(api, 'getCategorias').and.resolveTo([]);
    spyOn(api, 'todasLasOrdenes').and.resolveTo([]);
    spyOn(api, 'crearCategoria').and.resolveTo({ id: 5, nombre: 'Ritmo' });

    renderAdmin('/admin/categorias');

    fireEvent.change(await screen.findByPlaceholderText(/Nueva categor/i), { target: { value: 'Ritmo' } });
    fireEvent.click(screen.getByRole('button', { name: /^Agregar$/i }));

    await waitFor(() => {
      expect(api.crearCategoria).toHaveBeenCalledWith('Ritmo');
      expect(screen.getByText('Ritmo')).toBeTruthy();
    });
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
