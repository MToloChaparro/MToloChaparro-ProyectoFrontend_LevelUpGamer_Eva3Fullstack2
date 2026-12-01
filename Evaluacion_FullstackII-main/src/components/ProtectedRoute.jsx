import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const ProtectedRoute = ({ roles, children }) => {
  const { user, loading, sessionError, retrySession } = useAuth();
  const location = useLocation();

  if (loading) return <main className="container py-5 text-center" role="status">Cargando sesión…</main>;
  if (sessionError) {
    return (
      <main className="container py-5">
        <div className="alert alert-warning" role="alert">{sessionError}</div>
        <button type="button" className="btn btn-primary" onClick={retrySession}>
          Reintentar
        </button>
      </main>
    );
  }
  if (!user) return <Navigate to="/iniciar-sesion" replace state={{ from: location.pathname }} />;
  
  if (roles?.length && !roles.includes(user.rol)) {
    return <Navigate to="/" replace />;
  }

  return children;
};

export default ProtectedRoute;