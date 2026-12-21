import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { strict as assert } from 'node:assert';
import { resolve } from 'node:path';
import ts from 'typescript';
import { editorial, pages } from '../data/editorial';
import { shots } from '../data/directions';
import {
  anchor,
  flatten,
  guideUrl,
  type Field,
  type Prompt,
  type Detail,
  type Entry,
} from '../data/types';
import { site } from '../data/site';

const root = process.env.CHIC_THEME || 'D:/my_work/Chic-React';
const mode = process.argv[2] || 'check';
const file = resolve(root, 'twilight.json');
const read = (p: string) => readFileSync(p, 'utf8').replace(/^\uFEFF/, '');
const raw = readFileSync(file, 'utf8');
type Manifest = {
  groups: { id: string; label: string }[];
  settings: Field[];
  components: { path: string; title: { ar: string; en: string }; image: string; fields: Field[] }[];
};
const m: Manifest = JSON.parse(read(file));
const preview: { settings: unknown; layout: { path: string; fields: unknown }[] } = JSON.parse(
  read(resolve(root, 'twilight.preview.json')),
);
const linkFile = 'data/twilight-prompt-links.json';
const previous: Prompt[] = existsSync(linkFile) ? JSON.parse(read(linkFile)) : [];
const links: Prompt[] = [];
const entries: Entry[] = [];
const slugOf = (path: string) => path.replace(/^home\./, '').replaceAll('.', '-');
const clean = (s: unknown) =>
  String(s)
    .replace(/<style>[\s\S]*?<\/style>|<[^>]+>/g, '')
    .trim();
const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a);
const allImages = (x: Manifest) =>
  [...flatten(x.settings), ...x.components.flatMap((c) => flatten(c.fields))].filter(
    (f) => f.format === 'image',
  );
const checkOutput = (path: string, value: unknown) => {
  const json = JSON.stringify(value, null, 2) + '\n';
  if (mode === 'generate') writeFileSync(path, json);
  else assert.ok(read(path).replaceAll('\r\n', '\n') === json, 'Stale guide file: ' + path);
};

function addPrompt(f: Field, componentPath: string) {
  const component = slugOf(componentPath);
  const fieldId = f.id;
  const media =
    component === 'global-settings'
      ? mediaOf(preview.settings)
      : preview.layout.filter((x) => x.path === component).flatMap((x) => mediaOf(x.fields));
  const exampleUrl = media.find((m) => m.key.replace(/\.\d+\./g, '.') === fieldId)?.url;
  const original =
    f.description ?? previous.find((x) => x.component === component && x.fieldId === fieldId)?.original;
  const shot = shots[component]?.[fieldId];
  assert(original && shot && f.label, component + ' ' + fieldId);
  const match = original.match(/(\d+)×(\d+)/);
  assert(match);
  const w = Number(match[1]),
    h = Number(match[2]),
    d = gcd(w, h);
  const declared = original.match(/(\d+(?:\.\d+)?):(\d+)/);
  const ratio =
    declared && Math.abs(Number(declared[1]) / Number(declared[2]) - w / h) < 0.00001
      ? declared[0]
      : w / d + ':' + h / d;
  const recommendedSize = match[0] + 'px';
  const transparent = /شفاف/.test(original) || fieldId === 'items.logo';
  const background = transparent
    ? original.includes('SVG')
      ? 'شفافة PNG/SVG'
      : original.includes('WebP')
        ? 'شفافة PNG/WebP'
        : 'شفافة PNG'
    : 'مشهد كامل';
  const note = fieldId.startsWith('garments.')
    ? 'ثبّت حجم القطعة وموضع الياقة والإضاءة في الجهات الثلاث، وصدّرها دون علاقة أو ظل أرضي.'
    : /mobile/.test(fieldId)
      ? 'نسخة الجوال. أعد توزيع العناصر داخل الإطار لتفادي قصّ التفاصيل.'
      : /poster|fallback/.test(fieldId)
        ? 'طابق زاوية اللقطة الأولى حتى يبقى الانتقال إلى الوسائط سلسًا.'
        : /jacket|gate_image/.test(fieldId)
          ? 'ضع خط السحّاب عند منتصف العرض بالضبط.'
          : /logo/.test(fieldId)
            ? 'ارفق الشعار الأصلي وحافظ على حروفه دون تغيير.'
            : /icon/.test(fieldId)
              ? 'وحّد سماكة الخط مع بقية أيقونات القسم.'
              : 'ارفق مرجعًا للمنتج وتحقق من القصّ على الجوال قبل النشر.';
  const deepLinkUrl = site.base + guideUrl(component, fieldId);
  const notes: Record<string, string> = {
    page_loader_logo: 'أو اتركه لشعار المتجر',
    logo_image: 'أو اتركه لشعار المتجر',
    header_mega_promo_image: 'أو صورة التصنيف تلقائيًا إن توفرت',
    page_loader_gate_mobile_image: 'للجوال، سحّاب في المنتصف',
    jacket_mobile_image: 'للجوال، سحّاب في المنتصف',
    'reels.poster': 'غلاف الفيديو',
    poster_image: 'غلاف الفيديو',
    logo_3d_poster: 'بديل الشعار أثناء التحميل',
    'slides.fallback_image': 'بديل المجسّم',
    slider_image: 'رأس السحّاب',
    page_loader_slider_image: 'رأس السحّاب',
    cutout_image: 'قصّ دقيق لمرور الحلقة',
    bg_image: 'أو اتركها لخلفية الاستوديو',
    image_left: 'حد أدنى',
    image_right: 'حد أدنى',
  };
  const hint =
    notes[fieldId] ??
    (fieldId.startsWith('garments.')
      ? 'وحّد محاذاة الجهات الثلاث'
      : /jacket|gate_image/.test(fieldId)
        ? 'سحّاب في المنتصف'
        : /mobile/.test(fieldId)
          ? 'للجوال'
          : fieldId === 'image' && component === 'chic-story-split'
            ? 'أو 1248×1280px (39:40)'
            : '');
  const detail = hint ? ' · ' + hint : '';
  const description =
    'المقاس الموصى به: ' + recommendedSize + ' (' + ratio + ') — ' + background + detail;
  const labelHTML =
    '<span style="display:inline-flex;flex-wrap:wrap;align-items:center;gap:6px;font-size:12px;color:#6B6B6B;line-height:1.6;"><span>' +
    description +
    '</span><a href="' +
    deepLinkUrl +
    '" target="_blank" rel="noopener noreferrer" style="color:#000000;font-weight:700;text-decoration:underline;text-underline-offset:3px;">دليل وبرومبت توليد الصورة ↗</a></span>';
  const flat = /icon|logo/.test(fieldId) && !fieldId.includes('3d');
  const prompt =
    shot +
    ' ' +
    (flat
      ? 'Use [YOUR_PRODUCT] as the exact reference artwork in [COLOR]. Crisp vector-like edges, no effects.'
      : 'Art-direct [YOUR_PRODUCT] in [COLOR] for a monochrome Saudi streetwear editorial. Preserve the reference material, cut, scale and color. Soft directional light, crisp microtexture, subtle contrast, no artificial gloss.') +
    ' ' +
    (transparent
      ? 'Deliver a clean transparent PNG with true alpha, no backdrop, floor, shadow, checkerboard or fringe.'
      : 'Full-bleed environment with no borders or artificial transparency.') +
    ' Output ' +
    w +
    ' × ' +
    h +
    ' pixels (' +
    ratio +
    '). No added typography, watermarks, labels or UI.';
  links.push({
    componentPath,
    component,
    fieldId,
    label: f.label,
    recommendedSize,
    ratio,
    background,
    deepLinkUrl,
    description,
    original,
    prompt,
    note,
    labelHTML,
    exampleUrl,
  });
}

function mediaOf(obj: unknown, key = '', out: Detail['media'] = []) {
  if (
    typeof obj === 'string' &&
    (/^https:\/\/[^\s]+\.(?:webp|jpe?g|png|gif|avif|svg|mp4|mov|webm|glb)(?:\?|$)/i.test(obj) ||
      obj.startsWith('https://images.unsplash.com/'))
  )
    out.push({ key, url: obj });
  if (obj && typeof obj === 'object')
    for (const [k, v] of Object.entries(obj)) mediaOf(v, key ? key + '.' + k : k, out);
  return out;
}
function addEntry(path: string, ar: string, en: string, fields: Field[], original = '') {
  const slug = slugOf(path);
  const group = !path.startsWith('home.');
  const [category, intro, advice] = group ? [6, pages[path][1], pages[path][2]] : editorial[slug];
  const list = flatten(fields);
  const ids = list.map((f) => f.id);
  const images = list.filter((f) => f.format === 'image');
  const flags: string[] = [];
  if (
    ids.some((id) => id.includes('glb_url')) ||
    /3d-carousel|collection-surfer|warp-carousel/.test(slug)
  )
    flags.push('3D');
  if (ids.some((id) => id.includes('video_url'))) flags.push('فيديو');
  if (
    ids.includes('scroll_mode') ||
    /sticky-showcase|inside-world|brand-highlights|image-sequence/.test(slug)
  )
    flags.push('تمرير تفاعلي');
  if (slug === 'chic-opening-reveal' || slug === 'global-settings') flags.push('WebGL2');
  const image = group ? '' : '/chic/' + slug + '.webp';
  if (image) assert(existsSync('public' + image), image);
  const media = group
    ? mediaOf(preview.settings).filter((x) => ids.includes(x.key.split('.')[0]))
    : preview.layout.filter((x) => x.path === slug).flatMap((x) => mediaOf(x.fields));
  const doc: Detail = { original, fields: structuredClone(fields), media };
  for (const f of flatten(doc.fields)) {
    if (f.type === 'static') f.value = clean(f.value);
    if (f.format === 'image') {
      Reflect.deleteProperty(f, 'labelHTML');
      delete f.description;
    }
  }
  const search = flatten(doc.fields)
    .map((f) =>
      [
        f.id,
        f.label,
        f.type === 'static' ? f.value : '',
        f.description,
        ...(f.options ?? []).map((x) => x.label),
      ].join(' '),
    )
    .join(' ');
  const prompts =
    slug === 'global-settings'
      ? links.filter((l) => l.component === slug).map((l) => l.fieldId)
      : images.map((f) => f.id);
  entries.push({
    slug,
    path,
    ar,
    en,
    category,
    count: list.filter((f) => f.type !== 'static').length,
    flags,
    intro,
    advice,
    search,
    image,
    prompts,
  });
  checkOutput('public/guide-data/' + slug + '.json', doc);
}
assert.deepEqual([m.components.length, m.groups.length, m.settings.length], [37, 9, 275]);
for (const f of flatten(m.settings)) if (f.format === 'image') addPrompt(f, 'global-settings');
for (const c of m.components) {
  for (const f of flatten(c.fields)) if (f.format === 'image') addPrompt(f, c.path);
  addEntry(c.path, c.title.ar, c.title.en, c.fields, c.image);
}
addEntry(
  'global-settings',
  'الإعدادات العامة',
  pages['global-settings'][0],
  m.settings.filter((f) => !f.groups?.length),
);
for (const g of m.groups)
  addEntry(
    g.id,
    g.label,
    pages[g.id][0],
    m.settings.filter((f) => f.groups?.includes(g.id)),
  );
assert.equal(new Set(entries.map((e) => e.slug)).size, 47);
assert.equal(new Set(links.map((x) => anchor(x.component, x.fieldId))).size, 74);
assert.equal(links.length, 74);
assert.equal(
  entries.reduce((s, e) => s + e.count, 0),
  flatten([...m.settings, ...m.components.flatMap((c) => c.fields)]).filter((f) => f.type !== 'static')
    .length,
);
assert.deepEqual(
  m.settings
    .filter((f) => f.groups?.length)
    .map((f) => f.id)
    .sort(),
  m.groups.flatMap((g) => m.settings.filter((f) => f.groups?.includes(g.id)).map((f) => f.id)).sort(),
);
checkOutput('data/catalog.json', entries);
checkOutput(linkFile, links);
checkOutput('data/stats.json', {
  components: m.components.length,
  groups: m.groups.length,
  settings: m.settings.length,
  prompts: links.length,
});
for (const x of links) {
  const url = new URL(x.deepLinkUrl);
  assert(
    entries
      .find((e) => e.slug === url.searchParams.get('component'))
      ?.prompts.includes(url.searchParams.get('prompt')!),
  );
  assert.equal(url.pathname, '/guide');
}
function verify(updated: Manifest) {
  const fields = allImages(updated);
  assert.equal(fields.length, links.length);
  fields.forEach((f, i) => {
    assert.equal(f.id, links[i].fieldId);
    assert(!Object.hasOwn(f, 'description'));
    assert.equal(Reflect.get(f, 'labelHTML'), links[i].labelHTML);
  });
}
if (mode === 'apply') {
  const ast = ts.parseJsonText(file, raw);
  const edits: { start: number; end: number; replacement: string }[] = [];
  function visit(node: ts.Node) {
    if (ts.isObjectLiteralExpression(node)) {
      const prop = (name: string) =>
        node.properties.find(
          (x): x is ts.PropertyAssignment =>
            ts.isPropertyAssignment(x) && x.name.getText(ast) === JSON.stringify(name),
        );
      if (prop('format')?.initializer.getText(ast) === '"image"') {
        const item = links[edits.length];
        assert.equal(prop('id')?.initializer.getText(ast), JSON.stringify(item.fieldId));
        const old = prop('description') ?? prop('labelHTML');
        assert(old && !(prop('description') && prop('labelHTML')));
        const separator = raw.slice(old.name.end, old.initializer.getStart(ast));
        edits.push({
          start: old.getStart(ast),
          end: old.end,
          replacement: '"labelHTML"' + separator + JSON.stringify(item.labelHTML),
        });
      }
    }
    ts.forEachChild(node, visit);
  }
  visit(ast);
  assert.equal(edits.length, 74);
  let result = raw;
  for (const e of edits.reverse())
    result = result.slice(0, e.start) + e.replacement + result.slice(e.end);
  const next = JSON.parse(result.replace(/^\uFEFF/, ''));
  verify(next);
  const expected = structuredClone(m);
  allImages(expected).forEach((f, i) => {
    delete f.description;
    Reflect.set(f, 'labelHTML', links[i].labelHTML);
  });
  assert.deepEqual(next, expected);
  assert.equal(readFileSync(file, 'utf8'), raw);
  if (raw !== result) writeFileSync(file, result);
  verify(JSON.parse(read(file)));
}
if (mode === 'check') verify(m);
console.log(
  mode,
  entries.length,
  'entries,',
  entries.reduce((s, e) => s + e.count, 0),
  'controls,',
  links.length,
  'valid deep links',
);
