import BrandMotion from './components/BrandMotion';
import { Showcase, Rack } from './components/Showcase';
import Link from 'next/link';
import { ArrowLeft, ArrowUpLeft, Plus, MessageCircle, UploadCloud, Images } from './components/Icons';
import { site } from '../data/site';
import { guideUrl } from '../data/types';
import stats from '../data/stats.json';
import catalog from '../data/catalog.json';
import Hero from './components/Hero';
import ContactForm from './sections/ContactForm';

const metrics = [
  [stats.components, 'مكوّنًا تفاعليًا'],
  [stats.settings + '+', 'بند تخصيص'],
  [stats.groups, 'مجموعات للصفحات'],
  [stats.prompts, 'دليلًا لتوليد الصور'],
  ['3D', 'مجسّمات وWebGL2'],
  ['RTL / LTR', 'عربي وإنجليزي'],
  ...site.commercialStats.map((item) => [item.value, item.label]),
];
const identity = [
  [
    'ألوان متجرك',
    'اختر لون الزر الرئيسي والخلفية ليشتق شيك درجات متناسقة ونصوصًا متباينة. اترك ألوان الهوية مفعّلة في الأقسام، وعطّلها في بانر حملة إذا احتجت ألوانًا مستقلة.',
  ],
  [
    'خمس درجات للزوايا',
    'جرّب الحواف الحادة لأزياء الشارع، أو حدة خفيفة للصور مع أزرار مستقيمة. تتدرج الخيارات الأخرى من المعتدل إلى الناعم ثم المستدير. راجع النتيجة على الصور والأزرار معًا.',
  ],
  [
    'عرض المحتوى',
    'اجمع بطاقات المنتجات داخل حاوية تضبط محاذاتها حتى 1280 بكسل على الشاشات الكبيرة. للحملات اختر عرضًا واسعًا بهوامش أو مدّ الصورة حتى طرفي الشاشة حسب المكوّن.',
  ],
  [
    'شاشات التحميل',
    'استخدم سحّاب الصورة عند توفر لقطة بمحور وسطي، أو السحّاب اللوني مع عدّاد لهوية أبسط. اختر التحميل الأساسي للدخول السريع وتجنّب تكرار السحّاب في الافتتاحية.',
  ],
  [
    'نافذة الوصول المبكر',
    'اعرض صورة المجموعة ودعوة واضحة للتسجيل قبل الإطلاق. اختبر الوجهة على الجوال وأوقف النافذة عند إتاحة المنتجات للجميع.',
  ],
];
const audience = [
  ['الأزياء وأزياء الشارع', 'اعرض المجموعة على ستاند تفاعلي يتيح استكشاف القصة والظهر بالسحب.', 1],
  [
    'الأحذية والإكسسوارات',
    'اعرض الاختيارات في بطاقات متتابعة، وقدّم الخامة واللون قبل التفاصيل الطويلة.',
    3,
  ],
  ['العلامات الفاخرة والناشئة', 'عرّف عميلك بقصة المجموعة ثم انقله من الحملة إلى القسم المناسب.', 4],
] as const;

export default function Home() {
  return (
    <main>
      <BrandMotion />
      <Hero />
      <dl data-dock="metrics" className="metrics wrap">
        {metrics.map(([value, name]) => (
          <div key={name}>
            <dt>{name}</dt>
            <dd dir="ltr">{value}</dd>
          </div>
        ))}
      </dl>
      <Showcase />
      <Rack />
      <div className="brandLane" aria-hidden="true" />
      <section data-dock className="wrap block">
        <div className="row sectionTitle">
          <h2>لمن صُمّم شيك؟</h2>
          <Link href="/guide" className="row">
            كل المكوّنات <ArrowLeft />
          </Link>
        </div>
        <div className="trio">
          {audience.map(([title, text, i]) => (
            <Link href={guideUrl(catalog[i].slug)} key={title} className="story">
              <div className="crop">
                <img src={catalog[i].image} alt={catalog[i].ar} loading="lazy" />
              </div>
              <h3 className="row">
                {title} <ArrowUpLeft />
              </h3>
              <p>{text}</p>
            </Link>
          ))}
        </div>
      </section>
      <section data-dock className="tint">
        <div className="wrap block duo">
          <div className="feature">
            <img src="/chic/look-3.webp" loading="lazy" alt="من حملة شيك لأزياء الشارع" />
            <div className="eyebrow" dir="ltr">
              REACT / TWILIGHT ENGINE
            </div>
          </div>
          <div>
            <h2>هوية واحدة في كل صفحة</h2>
            <p>
              بُني شيك على React ومحرك Twilight من سلة. تفاعلات بالسحب، ومشاهد ثلاثية الأبعاد، وبدائل أخف
              عند تعذّر تشغيل المؤثرات.
            </p>
            {identity.map(([title, copy]) => (
              <details key={title} className="fold">
                <summary className="row">
                  {title}
                  <Plus />
                </summary>
                <p>{copy}</p>
              </details>
            ))}
            <Link href={guideUrl('global-settings')} className="btn">
              دليل الإعدادات العامة <ArrowLeft />
            </Link>
          </div>
        </div>
      </section>
      <section data-dock className="wrap block">
        <div className="row sectionTitle">
          <h2>خصّص صفحات متجرك</h2>
          <Link className="row" href={guideUrl('global-settings')}>
            الإعدادات العامة <ArrowLeft />
          </Link>
        </div>
        <div className="pages">
          {catalog.slice(stats.components + 1).map((e, i) => (
            <Link key={e.slug} href={guideUrl(e.slug)}>
              <img className="pageThumb" width="880" height="495" src={e.image} loading="lazy" alt="" />
              <span className="row small">
                <bdi dir="ltr">
                  0{i + 1} / {e.en}
                </bdi>
                <ArrowUpLeft />
              </span>
              <h3>{e.ar}</h3>
              <p>{e.intro}</p>
            </Link>
          ))}
        </div>
      </section>
      <section data-dock className="toolStrip">
        <div className="wrap tools">
          <Link href="/guide?library=prompts">
            <Images />
            <div>
              <h3>جهّز صور متجرك</h3>
              <p>اختر المقاس وانسخ برومبت الصورة المناسبة لكل قسم.</p>
            </div>
            <ArrowLeft />
          </Link>
          <Link href="/upload">
            <UploadCloud />
            <div>
              <h3>ارفع ملفاتك</h3>
              <p>احصل على رابط مباشر للفيديو أو الصورة أو المجسّم.</p>
            </div>
            <ArrowLeft />
          </Link>
        </div>
      </section>
      <section data-dock id="contact" className="wrap block contact" aria-labelledby="contactTitle">
        <div className="contactIntro">
          <div className="eyebrow" dir="ltr">
            CHIC / SUPPORT
          </div>
          <h2 id="contactTitle">كيف نقدر نساعدك؟</h2>
          <p>
            اختر الخدمة وشاركنا تفاصيل مشروعك. يصل طلبك مباشرة إلى استوديو مريم، وللدعم الخاص بثيم شيك
            تواصل معنا عبر واتساب.
          </p>
          <a className="btn light" href={site.support}>
            <MessageCircle /> تواصل عبر واتساب <ArrowUpLeft />
          </a>
        </div>
        <ContactForm />
      </section>
    </main>
  );
}
