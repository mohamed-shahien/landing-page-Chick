import { useState } from 'react';
import { ArrowUpLeft } from '../components/Icons';
import { flatten, type Field, type Prompt } from '../../data/types';
import { guidance } from '../../data/guidance';

const types: Record<string, string> = {
  switch: 'تشغيل وإيقاف',
  'dropdown-list': 'قائمة اختيار',
  'variable-list': 'وجهة الرابط',
  color: 'لون',
  image: 'صورة',
  collection: 'مجموعة متكررة',
  text: 'نص',
  textarea: 'نص طويل',
  icon: 'أيقونة',
  url: 'رابط',
};
const sources: Record<string, string> = {
  products: 'منتجات المتجر',
  categories: 'تصنيفات المتجر',
  blog_articles: 'مقالات المدونة',
};
const label = (f: Field) => f.label || (f.id === 'spacing_trim' ? 'ضبط المسافة' : f.id);
function display(value: unknown) {
  if (typeof value === 'boolean') return value ? 'مفعّل' : 'متوقف';
  if (typeof value === 'number' || typeof value === 'string') return String(value);
  return '';
}
function defaultValue(f: Field) {
  if (Array.isArray(f.selected)) return f.selected.map((o) => o.label ?? o.value).join('، ');
  if (f.type === 'collection' || f.format === 'image') return '';
  return display(f.value ?? f.selected);
}
function fieldGroups(fields: Field[]) {
  const list: { name: string; rows: Field[] }[] = [];
  for (const f of fields) {
    if (f.type === 'static') list.push({ name: String(f.value), rows: [] });
    else {
      if (!list.length) list.push({ name: 'خيارات القسم', rows: [] });
      list[list.length - 1].rows.push(f);
    }
  }
  return list;
}

type Context = { all: Field[]; prompts: Prompt[]; open: (slug: string, id: string) => void };
function Setting({ field: f, context }: { field: Field; context: Context }) {
  const initial = defaultValue(f);
  const options = f.options ?? f.sources;
  const shot = context.prompts.find((p) => p.fieldId === f.id);
  const requirements = f.conditions?.map((c) => {
    const ref = context.all.find((x) => x.id === c.id);
    const name = ref ? label(ref) : c.id;
    const selected = ref?.options?.find((o) => o.value === c.value)?.label ?? display(c.value);
    return (
      '«' +
      name +
      '» ' +
      (c.operation === '!=' ? 'لا يساوي ' : 'يساوي ') +
      '«' +
      selected +
      '»' +
      (c.collection_id ? ' في نفس العنصر' : '')
    );
  });
  const meta = [
    types[f.format ?? f.type],
    f.required ? 'مطلوب' : '',
    f.multilanguage ? 'متعدد اللغات' : '',
    f.multichoice ? 'اختيار متعدد' : '',
    sources[f.source ?? ''],
    f.minLength != null ? 'الحد الأدنى ' + f.minLength : '',
    f.maxLength != null ? 'الحد الأعلى ' + f.maxLength : '',
  ].filter(Boolean);
  return (
    <div className="setting" data-field={f.id}>
      <div className="settingMeta">
        <h4>{label(f)}</h4>
        <bdi dir="ltr">{f.id}</bdi>
        <div className="small">{meta.join(' · ')}</div>
      </div>
      <div className="explanation">
        {requirements?.length ? (
          <div className="when">يظهر عندما يكون {requirements.join('، و')}</div>
        ) : null}
        {f.description && <div>{f.description}</div>}
        {options?.length ? (
          <div>الخيارات · {options.map((x) => x.label ?? x.value).join('، ')}</div>
        ) : null}
        {initial && (
          <div className="small">
            الافتراضي ·{' '}
            {/^https:\/\//.test(initial) ? (
              <a href={initial} target="_blank" rel="noreferrer" className="underline">
                فتح الملف الأصلي
              </a>
            ) : (
              <bdi>{initial}</bdi>
            )}
          </div>
        )}
        <p>{guidance(f)}</p>
        {shot && (
          <>
            <div>{shot.original}</div>
            <button className="row underline" onClick={() => context.open(shot.component, shot.fieldId)}>
              برومبت الصورة <ArrowUpLeft />
            </button>
          </>
        )}
      </div>
      {f.fields && (
        <div className="children">
          {f.fields.map((child) => (
            <Setting key={child.id} field={child} context={context} />
          ))}
        </div>
      )}
    </div>
  );
}

type Props = Omit<Context, 'all'> & { fields: Field[] };
export default function SettingsExplorer({ fields, prompts, open }: Props) {
  const [query, search] = useState('');
  const context = { all: flatten(fields), prompts, open };
  const term = query.toLowerCase().trim();
  const groups = fieldGroups(fields)
    .map((g) => ({
      ...g,
      rows: g.rows.filter((f) =>
        [g.name, ...flatten([f]).flatMap((x) => [x.id, x.label, x.description])]
          .join(' ')
          .toLowerCase()
          .includes(term),
      ),
    }))
    .filter((g) => g.rows.length);
  return (
    <section className="settings">
      <input
        aria-label="البحث في الحقول"
        type="search"
        placeholder="ابحث في حقول هذا القسم"
        value={query}
        onChange={(e) => search(e.target.value)}
      />
      {!groups.length && <p>جرّب اسم الحقل أو المعرّف كما يظهر في لوحة التخصيص.</p>}
      {groups.map((g, i) => (
        <section key={i}>
          <h3>{g.name}</h3>
          {g.rows.map((f) => (
            <Setting field={f} context={context} key={f.id} />
          ))}
        </section>
      ))}
    </section>
  );
}
