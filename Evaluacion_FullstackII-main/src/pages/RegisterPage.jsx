import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { comunas, regiones } from '../data/zonas';

const RegisterPage = () => {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [regionId, setRegionId] = useState('');
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  const comunasFiltradas = regionId
    ? comunas.filter((c) => c.id_region === Number(regionId))
    : [];

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    setFieldErrors({});
    setSubmitting(true);

    const formData = new FormData(event.currentTarget);
    const regionObj = regiones.find((r) => r.id === Number(regionId));
    const fechaNacimiento = String(formData.get('fechaNacimiento') || '').trim();

    const payload = {
      run: String(formData.get('run')).trim().replace(/[.-]/g, '').toUpperCase(),
      nombre: String(formData.get('nombre')).trim(),
      apellidos: String(formData.get('apellidos')).trim(),
      correo: String(formData.get('correo')).trim().toLowerCase(),
      password: String(formData.get('password')),
      fechaNacimiento: fechaNacimiento || null,
      region: regionObj ? regionObj.nombre : '',
      comuna: String(formData.get('comuna') || ''),
      direccion: String(formData.get('direccion')).trim(),
    };

    try {
      await register(payload);
      navigate('/perfil', { replace: true });
    } catch (err) {
      setError(err.message || 'No se pudo completar el registro');
      if (err.errors) setFieldErrors(err.errors);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="container py-5">
      <div className="row justify-content-center">
        <div className="col-md-8 col-lg-6">
          <div className="summary-box">
            <h1 className="mb-4">Crear cuenta</h1>
            <form onSubmit={handleSubmit}>
              <div className="mb-3">
                <label className="form-label" htmlFor="register-run">RUN (con o sin puntos y guion)</label>
                <input id="register-run" name="run" type="text" className="form-control" placeholder="19.011.022-2" required />
                {fieldErrors.run && <small className="text-danger">{fieldErrors.run}</small>}
              </div>

              <div className="row g-3 mb-3">
                <div className="col-md-6">
                  <label className="form-label" htmlFor="register-nombre">Nombre</label>
                  <input id="register-nombre" name="nombre" type="text" className="form-control" maxLength={50} required />
                  {fieldErrors.nombre && <small className="text-danger">{fieldErrors.nombre}</small>}
                </div>
                <div className="col-md-6">
                  <label className="form-label" htmlFor="register-apellidos">Apellidos</label>
                  <input id="register-apellidos" name="apellidos" type="text" className="form-control" maxLength={100} required />
                  {fieldErrors.apellidos && <small className="text-danger">{fieldErrors.apellidos}</small>}
                </div>
              </div>

              <div className="mb-3">
                <label className="form-label" htmlFor="register-correo">Correo electrónico</label>
                <input
                  id="register-correo"
                  name="correo"
                  type="email"
                  className="form-control"
                  placeholder="usuario@duoc.cl"
                  required
                />
                <small className="text-muted d-block">Permitidos: @duoc.cl, @profesor.duoc.cl o @gmail.com</small>
                {fieldErrors.correo && <small className="text-danger">{fieldErrors.correo}</small>}
              </div>

              <div className="row g-3 mb-3">
                <div className="col-md-6">
                  <label className="form-label" htmlFor="register-password">Contraseña (4 a 10 caracteres)</label>
                  <input id="register-password" name="password" type="password" className="form-control" minLength={4} maxLength={10} required />
                  {fieldErrors.password && <small className="text-danger">{fieldErrors.password}</small>}
                </div>
                <div className="col-md-6">
                  <label className="form-label" htmlFor="register-fecha">Fecha de nacimiento</label>
                  <input id="register-fecha" name="fechaNacimiento" type="date" className="form-control" />
                </div>
              </div>

              <div className="row g-3 mb-3">
                <div className="col-md-6">
                  <label className="form-label" htmlFor="register-region">Región</label>
                  <select
                    id="register-region"
                    className="form-select"
                    value={regionId}
                    onChange={(e) => setRegionId(e.target.value)}
                  >
                    <option value="">Selecciona región</option>
                    {regiones.map((r) => (
                      <option key={r.id} value={r.id}>{r.nombre}</option>
                    ))}
                  </select>
                </div>
                <div className="col-md-6">
                  <label className="form-label" htmlFor="register-comuna">Comuna</label>
                  <select id="register-comuna" name="comuna" className="form-select" disabled={!regionId}>
                    <option value="">Selecciona comuna</option>
                    {comunasFiltradas.map((c) => (
                      <option key={c.id} value={c.nombre}>{c.nombre}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="mb-4">
                <label className="form-label" htmlFor="register-direccion">Dirección</label>
                <input id="register-direccion" name="direccion" type="text" className="form-control" maxLength={300} required />
                {fieldErrors.direccion && <small className="text-danger">{fieldErrors.direccion}</small>}
              </div>

              {error && <p className="text-danger" role="alert">{error}</p>}
              <button type="submit" className="btn btn-primary w-100" disabled={submitting}>
                {submitting ? 'Registrando...' : 'Registrarme'}
              </button>
            </form>
            <p className="mt-3 mb-0 text-center">
              ¿Ya tienes cuenta? <Link to="/iniciar-sesion">Iniciar sesión</Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default RegisterPage;