import { Check, Minus } from 'lucide-react';

type Linha = {
  plataforma: string;
  assistir: boolean;
  camera: boolean;
  tela: boolean | string;
  nota?: string;
  destaque?: boolean;
};

const LINHAS: Linha[] = [
  {
    plataforma: 'Windows',
    assistir: true,
    camera: true,
    tela: 'Full HD 60fps',
    nota: 'menos de 4 MB · som do jogo sem eco · cria sua sala',
    destaque: true,
  },
  {
    plataforma: 'Mac & Linux',
    assistir: true,
    camera: true,
    tela: 'Full HD 60fps',
    nota: 'app completo para computador · cria sua sala',
  },
  {
    plataforma: 'App Android',
    assistir: true,
    camera: true,
    tela: 'HD 30fps',
    nota: 'compartilha a tela do celular',
  },
  {
    plataforma: 'Navegador (PC)',
    assistir: true,
    camera: true,
    tela: 'Full HD',
    nota: 'sem instalar nada · som de uma aba',
  },
  {
    plataforma: 'Navegador (celular)',
    assistir: true,
    camera: true,
    tela: false,
  },
];

const COLUNAS = ['Plataforma', 'Assistir', 'Câmera & Mic', 'Transmitir tela'];

function Celula({ valor }: { valor: boolean | string }) {
  if (valor === false) {
    return (
      <span className="inline-flex items-center gap-1.5 text-[#64748B]">
        <Minus size={16} aria-hidden="true" />
        <span className="sr-only">não disponível</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-2 text-[#37FF94] text-sm font-semibold">
      <Check size={16} className="shrink-0" aria-hidden="true" />
      {typeof valor === 'string' ? (
        <span className="font-mono text-xs px-2 py-0.5 rounded-md bg-[#0D2B1F] border border-[#37FF94]/30 text-[#37FF94]">
          {valor}
        </span>
      ) : (
        <span className="sr-only">disponível</span>
      )}
    </span>
  );
}

export default function Compatibilidade() {
  return (
    <section
      className="py-20 sm:py-28 lg:py-32 relative overflow-x-clip bg-[#05070A]"
      aria-labelledby="compat-titulo"
    >
      <div className="mx-auto w-full max-w-7xl 2xl:max-w-[88rem] px-4 sm:px-6 lg:px-10 grid gap-10 lg:grid-cols-[minmax(0,21rem)_minmax(0,1fr)] lg:gap-16 lg:items-start">
        <div className="lg:sticky lg:top-28">
          <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.28em] text-[#53A8FF] mb-4 block">
            Onde funciona
          </span>
          <h2
            id="compat-titulo"
            className="font-display text-3xl sm:text-4xl md:text-5xl font-bold tracking-tight text-[#F4FFF8]"
          >
            O que roda{' '}
            <span className="text-gradient">onde</span>
          </h2>
          <p className="mt-5 text-sm lg:text-base text-[#94A3B8] leading-relaxed text-pretty">
            No computador e no app Android você compartilha sua tela normal. Pelo navegador do
            celular dá para assistir e entrar com câmera e microfone. Se quiser mostrar a tela do
            celular, baixe o app Android.
          </p>
        </div>

        {/* Mobile card layout (< md) — zero horizontal overflow */}
        <div className="grid grid-cols-1 gap-3 md:hidden">
          {LINHAS.map((linha) => (
            <article
              key={linha.plataforma}
              className={`rounded-2xl border backdrop-blur-xl p-4.5 ${
                linha.destaque
                  ? 'border-[#37FF94]/40 bg-[#0D2B1F]/35'
                  : 'border-white/[0.08] bg-[#0B0F17]/85'
              }`}
            >
              <div className="mb-3.5">
                <h3 className="font-display font-bold text-[#F4FFF8] text-base">
                  {linha.plataforma}
                </h3>
                {linha.nota && (
                  <p className="font-mono text-[11px] font-medium text-[#94A3B8] mt-1">
                    {linha.nota}
                  </p>
                )}
              </div>
              <dl className="grid grid-cols-3 gap-2 pt-3 border-t border-[#1E293B]">
                <div>
                  <dt className="font-mono text-[9px] font-semibold uppercase tracking-wider text-[#64748B] mb-1.5">
                    Assistir
                  </dt>
                  <dd>
                    <Celula valor={linha.assistir} />
                  </dd>
                </div>
                <div>
                  <dt className="font-mono text-[9px] font-semibold uppercase tracking-wider text-[#64748B] mb-1.5">
                    Câmera &amp; Mic
                  </dt>
                  <dd>
                    <Celula valor={linha.camera} />
                  </dd>
                </div>
                <div>
                  <dt className="font-mono text-[9px] font-semibold uppercase tracking-wider text-[#64748B] mb-1.5">
                    Tela
                  </dt>
                  <dd>
                    <Celula valor={linha.tela} />
                  </dd>
                </div>
              </dl>
            </article>
          ))}
        </div>

        {/* Desktop matrix table (>= md) */}
        <div className="hidden md:block overflow-x-auto rounded-3xl border border-white/[0.08] bg-[#0B0F17]/85 backdrop-blur-xl shadow-[0_24px_60px_-24px_rgba(0,0,0,0.85)]">
          <table className="w-full text-left">
            <thead>
              <tr className="border-b border-[#1E293B] bg-[#0B0F17]">
                {COLUNAS.map((coluna) => (
                  <th
                    key={coluna}
                    scope="col"
                    className="px-6 lg:px-7 py-4.5 font-mono text-[10px] font-semibold uppercase tracking-[0.2em] text-[#64748B]"
                  >
                    {coluna}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {LINHAS.map((linha) => (
                <tr
                  key={linha.plataforma}
                  className={`border-b border-[#1E293B] last:border-0 transition-colors hover:bg-[#161F2E]/50 ${
                    linha.destaque ? 'bg-[#0D2B1F]/35' : ''
                  }`}
                >
                  <th
                    scope="row"
                    className="px-6 lg:px-7 py-5 font-display font-bold text-[#F4FFF8] text-sm lg:text-base"
                  >
                    {linha.plataforma}
                    {linha.nota && (
                      <span className="block font-mono text-[11px] font-medium text-[#94A3B8] mt-1">
                        {linha.nota}
                      </span>
                    )}
                  </th>
                  <td className="px-6 lg:px-7 py-5">
                    <Celula valor={linha.assistir} />
                  </td>
                  <td className="px-6 lg:px-7 py-5">
                    <Celula valor={linha.camera} />
                  </td>
                  <td className="px-6 lg:px-7 py-5">
                    <Celula valor={linha.tela} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
