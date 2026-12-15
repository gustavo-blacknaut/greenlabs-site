import { Check, Download, Github } from 'lucide-react';
import { cn } from '@/lib/utils';

export type Baixavel = {
  id: string;
  plataforma: string;
  badge?: string;
  titulo: string;
  resumo: string;
  detalhes: string[];
  href: string;
  repo: string;
  cta?: string;
  recomendado?: boolean;
};

export default function CartaoDeDownload({ item }: { item: Baixavel }) {
  return (
    <article
      id={item.id}
      className={cn(
        'relative h-full min-w-0 flex flex-col rounded-3xl border backdrop-blur-xl p-5 sm:p-7 transition-all duration-300 scroll-mt-28',
        item.recomendado
          ? 'border-[#37FF94]/40 bg-[#0D2B1F]/35 shadow-[0_0_44px_-16px_rgba(55,255,148,0.24)] hover:border-[#37FF94]/60'
          : 'border-white/[0.08] bg-[#0B0F17]/85 hover:border-white/[0.16] hover:bg-[#0F1520]/90'
      )}
    >
      {item.recomendado && (
        <span className="absolute -top-3 left-7 px-3 py-1 rounded-full bg-[#37FF94] text-[#05070A] font-mono text-[10px] font-bold uppercase tracking-widest">
          ★ Recomendado
        </span>
      )}

      <div className="flex items-center justify-between gap-3 mb-2 min-w-0">
        <div className="flex flex-wrap items-center gap-2 min-w-0">
          <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.18em] text-[#94A3B8]">
            {item.plataforma}
          </span>
          {item.badge && (
            <span
              className={cn(
                'font-mono text-[10px] font-semibold px-2 py-0.5 rounded-md border',
                item.recomendado
                  ? 'bg-[#0D2B1F] border-[#37FF94]/35 text-[#37FF94]'
                  : 'bg-[#0E223B] border-[#53A8FF]/30 text-[#53A8FF]'
              )}
            >
              {item.badge}
            </span>
          )}
        </div>
        <a
          href={item.repo}
          target="_blank"
          rel="noreferrer"
          className="grid place-items-center w-8 h-8 rounded-lg border border-[#1E293B] bg-[#0B0F17] text-[#94A3B8] hover:text-[#F4FFF8] hover:border-[#334155] transition-colors shrink-0"
          aria-label={`Código de ${item.titulo} no GitHub`}
        >
          <Github size={15} aria-hidden="true" />
        </a>
      </div>

      <h3 className="font-display text-xl font-bold text-[#F4FFF8] tracking-tight">
        {item.titulo}
      </h3>

      <p className="mt-2.5 text-sm text-[#94A3B8] leading-relaxed text-pretty">
        {item.resumo}
      </p>

      <ul className="mt-5 space-y-2.5">
        {item.detalhes.map((detalhe) => (
          <li key={detalhe} className="flex items-start gap-2.5 text-[13px] text-[#94A3B8]">
            <Check size={15} className="mt-0.5 shrink-0 text-[#37FF94]" aria-hidden="true" />
            <span>{detalhe}</span>
          </li>
        ))}
      </ul>

      <a
        href={item.href}
        target="_blank"
        rel="noreferrer"
        className="mt-auto pt-7 group inline-flex items-center justify-center"
      >
        <span
          className={cn(
            'w-full px-6 py-3.5 rounded-2xl font-display font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2.5 transition-all active:scale-95',
            item.recomendado
              ? 'bg-[#37FF94] text-[#05070A] hover:bg-[#5BFFAA] hover:shadow-[0_0_30px_rgba(55,255,148,0.3)]'
              : 'border border-[#1E293B] bg-[#161F2E] text-[#F4FFF8] hover:border-[#37FF94]/45 hover:bg-[#1E293B]'
          )}
        >
          <Download size={16} aria-hidden="true" />
          {item.cta ?? 'Baixar instalador'}
        </span>
      </a>
    </article>
  );
}
