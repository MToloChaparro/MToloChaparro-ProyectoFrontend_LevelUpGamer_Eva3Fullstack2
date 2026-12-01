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
import { pickFiles } from './helpers';

describe('Flujos de cuenta, perfil y carrito', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('registra una cuenta y navega al perfil sin guardar la contrasena', async () => {
    spyOn(api, 'register').and.resolveTo({
      accessToken: 'jwt-test',
      refreshToken: 'refresh-test',
      usuario: { id: 1, nombre: 'Ana', apellidos: 'Demo', correo: 'ana@gmail.com', rol: 'CLIENTE' },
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

    fireEvent.change(screen.getByLabelText(/RUN/i), { target: { value: '19.011.022-2' } });
    fireEvent.change(screen.getByLabelText(/^Nombre$/i), { target: { value: 'Ana' } });
    fireEvent.change(screen.getByLabelText(/Apellidos/i), { target: { value: 'Demo' } });
    fireEvent.change(screen.getByLabelText(/Correo/i), { target: { value: 'ana@gmail.com' } });
    fireEvent.change(screen.getByLabelText(/Contrase/i), { target: { value: 'clave12' } });
    fireEvent.change(screen.getByLabelText(/Direcci/i), { target: { value: 'Calle Falsa 123' } });
    fireEvent.click(screen.getByRole('button', { name: /Registrarme/i }));

    await waitFor(() => expect(screen.getByRole('heading', { name: /Mi perfil/i })).toBeTruthy());
    expect(api.register).toHaveBeenCalledWith(jasmine.objectContaining({ run: '190110222' }));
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
      expect(screen.getAllByText(/Ana Actualizada/i).length).toBeGreaterThan(0);
    });
  });

  it('guarda una foto de perfil y muestra el historial y resumen de compras', async () => {
    const dataUrl = 'data:image/png;base64,dGVzdA==';
    const readerMock = {
      result: '',
      onload: null,
      onerror: null,
      readAsDataURL: jasmine.createSpy('readAsDataURL').and.callFake(() => {
        readerMock.result = dataUrl;
        if (readerMock.onload) readerMock.onload();
      }),
    };
    spyOn(window, 'FileReader').and.returnValue(readerMock);
    tokenStore.set('jwt-photo', 'refresh-photo');
    spyOn(api, 'me').and.resolveTo({
      id: 8, nombre: 'Ana', apellidos: 'Actualizada', correo: 'ana@example.com', rol: 'CLIENTE',
    });
    spyOn(api, 'misOrdenes').and.resolveTo([{
      id: 15,
      estado: 'ENTREGADA',
      fecha: '2026-11-20T12:00:00Z',
      direccion: 'Calle 123',
      total: 10000,
      lineas: [{ producto: 'Juego de prueba', cantidad: 2, precioUnitario: 5000 }],
    }]);

    render(
      <MemoryRouter>
        <AuthProvider>
          <CartProvider>
            <ProfilePage />
          </CartProvider>
        </AuthProvider>
      </MemoryRouter>
    );

    await screen.findByText('Orden #15');
    expect(screen.getByText('Órdenes registradas')).toBeTruthy();
    expect(screen.getByText(/Juego de prueba × 2/)).toBeTruthy();
    expect(screen.getByText(/Calle 123/)).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Opciones del perfil' }));
    expect(screen.getByRole('region', { name: 'Opciones del perfil' })).toBeTruthy();
    expect(screen.queryByText(/guardada en este navegador/i)).toBeNull();
    expect(screen.queryByText(/Fondo personalizado de hasta/i)).toBeNull();
    const photo = new File(['image'], 'perfil.png', { type: 'image/png' });
    pickFiles(screen.getByLabelText('Foto de perfil'), [photo]);
    await waitFor(() => expect(screen.getByAltText('Foto de perfil de Ana')).toBeTruthy());
    expect(localStorage.getItem('levelup-profile-photo-8')).toBe(dataUrl);

    const cover = new File(['cover'], 'fondo.png', { type: 'image/png' });
    pickFiles(screen.getByLabelText('Foto de fondo del perfil'), [cover]);
    await waitFor(() => expect(readerMock.readAsDataURL.calls.count()).toBe(2));
    await waitFor(() => expect(localStorage.getItem('levelup-profile-cover-8')).toBe(dataUrl));
    const profileHero = screen.getByRole('heading', { name: 'Mi perfil' }).closest('.profile-hero');
    expect(profileHero.style.backgroundImage).toContain(dataUrl);

    fireEvent.click(screen.getByRole('button', { name: 'Restablecer fondo azul' }));
    expect(localStorage.getItem('levelup-profile-cover-8')).toBeNull();
    expect(profileHero.style.backgroundImage).toBe('');

    fireEvent.click(screen.getByRole('button', { name: 'Quitar foto de perfil' }));
    expect(localStorage.getItem('levelup-profile-photo-8')).toBeNull();
    expect(screen.getByLabelText('Iniciales del perfil').textContent).toBe('AA');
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
    expect(screen.getByText('Inicia sesión para ver tu cuenta y tus compras.')).toBeTruthy();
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
        readerMock.result = dataUrl;
        if (readerMock.onload) readerMock.onload();
      }),
    };
    spyOn(window, 'FileReader').and.returnValue(readerMock);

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

    await screen.findByText('The Legend of Zelda');
    const file = new File(['mocked image'], 'mock.png', { type: 'image/png' });
    pickFiles(await screen.findByLabelText(/Cambiar imagen de The Legend of Zelda/i), [file]);

    await waitFor(() => {
      if (!readerMock.readAsDataURL.calls.count() || !api.actualizarProducto.calls.count()) {
        throw new Error('Esperando readAsDataURL y actualizarProducto');
      }
    }, { timeout: 2000 });
    expect(readerMock.readAsDataURL).toHaveBeenCalled();
    expect(api.actualizarProducto).toHaveBeenCalled();
  });
});
