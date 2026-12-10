import { Link } from 'react-router';
import { ADMIN_NAV } from '../../routes';

export function AdminHomePage() {
  return (
    <section aria-labelledby="admin-inicio-titulo">
      <h2 id="admin-inicio-titulo" className="text-xl font-semibold">
        Início
      </h2>
      <p className="mt-2 max-w-2xl text-slate-600">
        Aqui a equipe da SMCELT gerencia os dados do Observatório. Use o menu acima para acessar
        cada área.
      </p>
      <p className="mt-3 max-w-3xl text-sm text-slate-600">
        Para alimentar os gráficos, cadastre setor, indicador e fonte; depois registre os valores e
        publique. Em Coletas, avalie os envios dos estabelecimentos antes de publicá-los. No PIT,
        controle a visibilidade e as revisões dos pontos turísticos.
      </p>
      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {ADMIN_NAV.filter((item) => item.path !== '/admin' && !item.roles).map((item) => (
          <Link
            key={item.path}
            to={item.path}
            className="rounded-xl border border-slate-200 bg-white p-5 font-semibold text-brand-purple shadow-sm hover:bg-slate-100"
          >
            {item.label} →
          </Link>
        ))}
      </div>
    </section>
  );
}
