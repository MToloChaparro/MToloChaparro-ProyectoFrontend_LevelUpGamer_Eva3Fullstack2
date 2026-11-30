import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { AuthProvider, useAuth } from '../context/AuthContext';
import { api, ApiError, tokenStore } from '../services/api';

const Probe = () => {
  const { user, loading, login, logout, hasRole } = useAuth();
  return (
    <div>
      <p data-testid="estado">{loading ? 'cargando' : (user ? user.nombre : 'anonimo')}</p>
      <p data-testid="admin">{hasRole('ADMINISTRADOR') ? 'si' : 'no'}</p>
      <button type="button" onClick={() => login('ana@duoc.cl', 'clave12')}>entrar</button>
      <button type="button" onClick={logout}>salir</button>
    </div>
  );
};

const renderProbe = () => render(<AuthProvider><Probe /></AuthProvider>);
const estado = () => screen.getByTestId('estado').textContent;

const esperarEstado = async (esperado) => {
  await waitFor(() => {
    if (estado() !== esperado) {
      throw new Error('Esperado "' + esperado + '", actual "' + estado() + '"');
    }
  }, { timeout: 2000 });
};

describe('AuthContext', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('sin token queda anonimo y no consulta al backend', () => {
    const me = spyOn(api, 'me');
    renderProbe();
    expect(estado()).toBe('anonimo');
    expect(me).not.toHaveBeenCalled();
  });

  it('con token valido restaura la sesion al recargar', async () => {
    tokenStore.set('tok', 'ref');
    spyOn(api, 'me').and.resolveTo({ id: 1, nombre: 'Ana', rol: 'ADMINISTRADOR' });
    renderProbe();
    expect(estado()).toBe('cargando');
    await esperarEstado('Ana');
    expect(screen.getByTestId('admin').textContent).toBe('si');
  });

  it('un 401 limpia los tokens y deja la sesion cerrada', async () => {
    tokenStore.set('tok', 'ref');
    spyOn(api, 'me').and.rejectWith(new ApiError(401, 'Token invalido'));
    renderProbe();
    await esperarEstado('anonimo');
    expect(tokenStore.get()).toBeNull();
    expect(tokenStore.getRefresh()).toBeNull();
  });

  it('un error 500 NO cierra la sesion ni borra el token', async () => {
    tokenStore.set('tok', 'ref');
    spyOn(api, 'me').and.rejectWith(new ApiError(500, 'Error interno'));
    renderProbe();
    await esperarEstado('anonimo');
    expect(tokenStore.get()).toBe('tok');
  });

  it('login guarda los tokens y el usuario', async () => {
    spyOn(api, 'login').and.resolveTo({
      accessToken: 'access-1',
      refreshToken: 'refresh-1',
      usuario: { id: 2, nombre: 'Luis', rol: 'CLIENTE' },
    });
    renderProbe();
    fireEvent.click(screen.getByRole('button', { name: 'entrar' }));
    await esperarEstado('Luis');
    expect(api.login).toHaveBeenCalledWith('ana@duoc.cl', 'clave12');
    expect(tokenStore.get()).toBe('access-1');
    expect(tokenStore.getRefresh()).toBe('refresh-1');
    expect(screen.getByTestId('admin').textContent).toBe('no');
  });

  it('logout borra tokens y usuario', async () => {
    tokenStore.set('tok', 'ref');
    spyOn(api, 'me').and.resolveTo({ id: 1, nombre: 'Ana', rol: 'CLIENTE' });
    renderProbe();
    await esperarEstado('Ana');
    fireEvent.click(screen.getByRole('button', { name: 'salir' }));
    expect(estado()).toBe('anonimo');
    expect(tokenStore.get()).toBeNull();
  });

  it('useAuth lanza error fuera de AuthProvider', () => {
    spyOn(console, 'error');
    expect(() => render(<Probe />)).toThrowError(/AuthProvider/);
  });
});