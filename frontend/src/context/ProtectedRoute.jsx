import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from './AuthContext';
export function ProtectedRoute({ roles }) { const { user, loading } = useAuth(); const location = useLocation(); if (loading) return <div className="grid min-h-screen place-items-center"><div className="h-9 w-9 animate-spin rounded-full border-4 border-indigo-100 border-t-indigo-600" /></div>; if (!user) return <Navigate to="/login" state={{ from: location }} replace />; if (roles && !roles.includes(user.role)) return <Navigate to="/dashboard" replace />; return <Outlet />; }
