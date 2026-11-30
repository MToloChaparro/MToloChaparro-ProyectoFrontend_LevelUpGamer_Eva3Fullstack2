import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import CartPage from '../pages/CartPage';
import CheckoutPage from '../pages/CheckoutPage';
import LoginPage from '../pages/LoginPage';
import ProfilePage from '../pages/ProfilePage';
import RegisterPage from '../pages/RegisterPage';
import AdminPage from '../pages/AdminPage';
import { AuthProvider } from '../context/AuthContext';
import { CartProvider } from '../context/CartContext';
import { api, tokenStore } from '../services/api';

const setRowFiles = (el, files) => { Object.defineProperty(el, 'files', { value: files, configurable: true }); fireEvent.change(el, { target: { files } }); };

function pickFiles(el, files) { if (!el) throw new Error("Input file no encontrado"); const dt = new DataTransfer(); for (const f of files) dt.items.add(f); el.files = dt.files; fireEvent.change(el, { target: { files: dt.files }, currentTarget: { files: dt.files } }); }

describe('Flujos de cuenta, perfil y carrito', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('registra una cuenta y navega al perfil sin guardar la contrasena', async () => {
    spyOn(api, 'register').and.resolveTo({
      accessToken: 'jwt-test',
      refreshToken: 'refresh-test',
      usuario: { id: 1, nombre: 'Ana', apellidos: 'Demo', correo: 'ana@example.com', rol: 'CLIENTE' },
    });
    spyOn(api, 'misOrdenes').and.resolveTo([]);

    render(
      <MemoryRouter initialEntries={['/crear-cuenta']}>
        <AuthProvider>
          <CartProvider>
            <Routes>
              <Route path="/crear-cuenta" element={<RegisterPage />} />
              <Route path="/perfil" element={<ProfilePage />} />
            </Routes>
          </CartProvider>
        </AuthProvider>
      </MemoryRouter>
    );

    fireEvent.change(screen.getByLabelText(/RUN/i), { target: { value: '19011022K' } });
    fireEvent.change(screen.getByLabelText(/^Nombre$/i), { target: { value: 'Ana' } });
    fireEvent.change(screen.getByLabelText(/Apellidos/i), { target: { value: 'Demo' } });
    fireEvent.change(screen.getByLabelText(/Correo/i), { target: { value: 'ana@example.com' } });
    fireEvent.change(screen.getByLabelText(/Contrase/i), { target: { value: 'clave12' } });
    fireEvent.change(screen.getByLabelText(/Direcci/i), { target: { value: 'Calle Falsa 123' } });
    fireEvent.click(screen.getByRole('button', { name: /Registrarme/i }));

    await waitFor(() => expect(screen.getByRole('heading', { name: /Mi perfil/i })).toBeTruthy());
    expect(localStorage.getItem('password')).toBeNull();
  });

  it('inicia sesion usando el correo y no persiste la contrasena', async () => {
    spyOn(api, 'login').and.resolveTo({
      accessToken: 'jwt-login',
      refreshToken: 'refresh-login',
      usuario: { id: 2, nombre: 'Jugador', apellidos: 'Uno', correo: 'jugador@example.com', rol: 'CLIENTE' },
    });
    spyOn(api, 'misOrdenes').and.resolveTo([]);

    render(
      <MemoryRouter initialEntries={['/iniciar-sesion']}>
        <AuthProvider>
          <CartProvider>
            <Routes>
              <Route path="/iniciar-sesion" element={<LoginPage />} />
              <Route path="/perfil" element={<ProfilePage />} />
            </Routes>
          </CartProvider>
        </AuthProvider>
      </MemoryRouter>
    );

    fireEvent.change(screen.getByLabelText(/Correo/i), { target: { value: 'jugador@example.com' } });
    fireEvent.change(screen.getByLabelText(/Contrase/i), { target: { value: 'clave12' } });
    fireEvent.click(screen.getByRole('button', { name: /Entrar/i }));

    await waitFor(() => expect(screen.getByRole('heading', { name: /Mi perfil/i })).toBeTruthy());
    expect(localStorage.getItem('password')).toBeNull();
  });

  it('muestra los datos del usuario autenticado en el perfil', async () => {
    tokenStore.set('jwt-session', 'refresh-session');
    spyOn(api, 'me').and.resolveTo({ id: 3, nombre: 'Ana', apellidos: 'Actualizada', correo: 'ana@example.com', rol: 'CLIENTE' });
    spyOn(api, 'misOrdenes').and.resolveTo([]);

    render(
      <MemoryRouter>
        <AuthProvider>
          <CartProvider>
            <ProfilePage />
          </CartProvider>
        </AuthProvider>
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: /Mi perfil/i })).toBeTruthy();
      expect(screen.getByText(/Ana Actualizada/i)).toBeTruthy();
    });
  });

  it('muestra la invitacion a iniciar sesion cuando no existe perfil', () => {
    render(
      <MemoryRouter>
        <AuthProvider>
          <CartProvider>
            <ProfilePage />
          </CartProvider>
        </AuthProvider>
      </MemoryRouter>
    );

    expect(screen.getByRole('heading', { name: /Tu perfil/i })).toBeTruthy();
    expect(screen.getByRole('link', { name: /Iniciar sesi/i })).toBeTruthy();
  });

  it('no permite continuar la compra con el carrito vacio', () => {
    render(
      <MemoryRouter>
        <AuthProvider>
          <CartProvider>
            <CheckoutPage />
          </CartProvider>
        </AuthProvider>
      </MemoryRouter>
    );

    expect(screen.getByRole('heading', { name: /carrito est/i })).toBeTruthy();
  });

  it('permite cambiar cantidades, recalcula el total y elimina articulos', () => {
    localStorage.setItem('cart', JSON.stringify([{
      id: 8, nombre: 'Juego Carrito', categoria: 'Accion', precio: 1200, precioOferta: null, stock: 5, quantity: 1, imagenUrl: '',
    }]));

    render(
      <MemoryRouter>
        <AuthProvider>
          <CartProvider>
            <CartPage />
          </CartProvider>
        </AuthProvider>
      </MemoryRouter>
    );

    fireEvent.click(screen.getByRole('button', { name: '+' }));
    expect(screen.getAllByText(/2\.400/).length).toBeGreaterThan(0);

    fireEvent.click(screen.getByRole('button', { name: 'Eliminar' }));
    expect(screen.getByText(/carrito est/i)).toBeTruthy();
  });

  it('usa un mock de FileReader y actualiza la imagen del producto en admin', async () => {
    const dataUrl = 'data:image/png;base64,bW9ja2Vk';
    const readerMock = {
      result: '',
      onload: null,
      onerror: null,
      readAsDataURL: jasmine.createSpy('readAsDataURL').and.callFake(() => {
        setTimeout(() => {
          readerMock.result = dataUrl;
          if (readerMock.onload) readerMock.onload();
        }, 0);
      }),
    };
    spyOn(window, 'FileReader').and.callFake(() => readerMock);

    tokenStore.set('jwt-admin', 'refresh-admin');
    spyOn(api, 'me').and.resolveTo({ id: 1, nombre: 'Admin', correo: 'admin@duoc.cl', rol: 'ADMINISTRADOR' });
    const prod = { id: 1, codigo: 'ZEL-01', nombre: 'The Legend of Zelda', categoria: { id: 1, nombre: 'Aventura' }, precio: 59990, precioOferta: null, stock: 10, imagenUrl: '' };
    spyOn(api, 'getProductos').and.resolveTo([prod]);
    spyOn(api, 'getCategorias').and.resolveTo([{ id: 1, nombre: 'Aventura' }]);
    spyOn(api, 'todasLasOrdenes').and.resolveTo([]);
    spyOn(api, 'actualizarProducto').and.resolveTo({ ...prod, imagenUrl: dataUrl });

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
    const file = new File(['mocked image'], 'mock.png', { type: 'image/png' });
    pickFiles(screen.getByLabelText(/Cambiar imagen de The Legend of Zelda/i), [file]);

    await waitFor(() => {
      expect(readerMock.readAsDataURL).toHaveBeenCalled();
      expect(api.actualizarProducto).toHaveBeenCalled();
    });
  });
});