import { ArrowUpLeft } from 'lucide-react';
import type { Entry } from '../../data/types';
import { categories } from '../../data/editorial';

function PageSketch({ slug }: { slug: string }) {
  const header = slug === 'header',
    footer = slug === 'footer';
  const article = ['blog-index', 'page-single', 'product-single', 'global-settings'].includes(slug);
  const columns = slug === 'brand-index' ? 5 : slug === 'cart' ? 2 : 3;
  const width = 286 / columns;
  return (
    <svg className="sketch" viewBox="0 0 440 248" aria-hidden="true">
      <rect x="56" y="24" width="328" height="200" fill="var(--paper)" stroke="var(--line)" />
      <rect x="56" y="24" width="328" height="30" fill={header ? 'currentColor' : 'var(--soft)'} />
      <g fill={header ? 'var(--paper)' : 'currentColor'}>
        <path d="M74 36h14v5H74zM96 36h7v5h-7zM305 36h60v5h-60z" />
      </g>
      {article ? (
        <g>
          <rect x="78" y="70" width="138" height="110" fill="var(--muted)" />
          <path d="M90 166l41-49 19 20 18-20 34 49z" fill="var(--silver)" />
          <path d="M246 78h117v8H246zM284 147h79v24h-79z" />
          <path stroke="var(--line)" strokeWidth="4" d="M229 103H363 M229 114H363 M266 125H363" />
          {slug === 'page-single' && <rect x="77" y="65" width="147" height="121" fill="var(--paper)" />}
        </g>
      ) : (
        Array.from({ length: columns }, (_, i) => (
          <g key={i} transform={'translate(' + (80 + i * width) + ' 70)'}>
            <rect
              width={width - 8}
              height="76"
              fill={slug === 'product-offers' && i === 2 ? 'currentColor' : 'var(--muted)'}
            />
            <rect y="85" width={width - 8} height="4" fill="var(--silver)" />
            <rect y="96" width={width * 0.6} height="4" />
          </g>
        ))
      )}
      <rect x="56" y="194" width="328" height="30" fill={footer ? 'currentColor' : 'var(--soft)'} />
      <path
        stroke={footer ? 'var(--paper)' : 'var(--silver)'}
        strokeWidth="4"
        d="M76 208h48m14 0h32m130 0h64"
      />
    </svg>
  );
}

export function Preview({ entry }: { entry: Entry }) {
  return (
    <div className="preview">
      {entry.image ? (
        <img src={entry.image} alt={'معاينة ' + entry.ar} loading="lazy" width="880" height="495" />
      ) : (
        <PageSketch slug={entry.slug} />
      )}
    </div>
  );
}

export default function ComponentCard({ entry, open }: { entry: Entry; open: () => void }) {
  return (
    <button className="guideCard" onClick={open}>
      <Preview entry={entry} />
      <span className="cardInfo">
        <span className="row tags">
          <span>{categories[entry.category]}</span>
          {entry.flags.map((flag) => (
            <span key={flag}>{flag}</span>
          ))}
        </span>
        <strong className="row">
          {entry.ar}
          <ArrowUpLeft />
        </strong>
        <bdi dir="ltr" className="small">
          {entry.en}
        </bdi>
        <span className="intro">{entry.intro}</span>
        <span className="row counts">
          {entry.count} حقل {entry.prompts.length > 0 && <span>· {entry.prompts.length} برومبت</span>}
        </span>
      </span>
    </button>
  );
}
