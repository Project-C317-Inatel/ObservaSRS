import { Link, Navigate, useNavigate } from 'react-router';

import { LoginForm } from '../components/forms/LoginForm';
import { useAdminSession } from '../hooks/useAdminSession';

export function LoginPage() {
  const navigate = useNavigate();
  const session = useAdminSession();
  if (session.status === 'authenticated') return <Navigate to="/admin" replace />;

  return (
    <section
      aria-label="Login da SMCELT"
      className="flex min-h-[60vh] items-center justify-center bg-slate-50 px-4 py-12 sm:px-6"
    >
      <div className="w-full max-w-md">
        <LoginForm title="Área restrita SMCELT" onSuccess={() => navigate('/admin')} />
        <p className="mt-4 text-center text-sm text-slate-600">
          Integra a equipe e ainda não tem conta?{' '}
          <Link to="/solicitar-acesso" className="font-semibold text-brand-purple underline">
            Solicitar acesso
          </Link>
        </p>
      </div>
    </section>
  );
}
