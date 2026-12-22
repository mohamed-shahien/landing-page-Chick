import { ArrowUpLeft } from '../components/Icons';
import type { Entry } from '../../data/types';
import { categories } from '../../data/editorial';

export function Preview({ entry }: { entry: Entry }) {
  return (
    <div className="preview">
      <img src={entry.image} alt={'معاينة ' + entry.ar} loading="lazy" width="880" height="495" />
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
