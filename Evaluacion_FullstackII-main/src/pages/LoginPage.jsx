import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const LoginPage = () => {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const from = location.state?.from || '/perfil';

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    setSubmitting(true);

    const formData = new FormData(event.currentTarget);
    const correo = String(formData.get('email')).trim();
    const password = String(formData.get('password'));

    try {
      await login(correo, password);
      navigate(from, { replace: true });
    } catch (err) {
      setError(err.message || 'Credenciales inválidas');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="container py-5">
      <div className="row justify-content-center">
        <div className="col-md-6">
          <div className="summary-box">
            <h1 className="mb-4">Iniciar sesión</h1>
            <form onSubmit={handleSubmit}>
              <div className="mb-3">
                <label className="form-label" htmlFor="login-email">Correo electrónico</label>
                <input id="login-email" name="email" type="email" className="form-control" placeholder="tu@duoc.cl" required />
              </div>
              <div className="mb-3">
                <label className="form-label" htmlFor="login-password">Contraseña</label>
                <input id="login-password" name="password" type="password" className="form-control" placeholder="********" required />
              </div>
              {error && <p className="text-danger" role="alert">{error}</p>}
              <button type="submit" className="btn btn-primary w-100" disabled={submitting}>
                {submitting ? 'Ingresando...' : 'Entrar'}
              </button>
            </form>
            <p className="mt-3 mb-0 text-center">
              ¿No tienes cuenta? <Link to="/crear-cuenta">Crear cuenta</Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default LoginPage;