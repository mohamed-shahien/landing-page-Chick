import { ArrowUpLeft, Box, Film, FileImage } from '../components/Icons';
import Link from 'next/link';
import UploadForm from './UploadForm';
import BrandMotion from '../components/BrandMotion';
import styles from './upload.module.css';

export const metadata = {
  title: 'رفع الملفات | ثيم شيك',
  alternates: { canonical: '/upload' },
  description: 'ارفع فيديو أو صورة أو مجسّمًا ثلاثي الأبعاد واحصل على رابط مباشر لمتجرك على سلة.',
};
export default function UploadPage() {
  return (
    <main className={styles.page}>
      <div className={'wrap ' + styles.content}>
        <section className={styles.intro}>
          <div className="eyebrow" dir="ltr">
            CHIC / MEDIA STUDIO
          </div>
          <h1>رابط مباشر لملفاتك</h1>
          <p>ارفع ملفك، وانسخ الرابط إلى الحقل المناسب في تخصيص الثيم على سلة.</p>
          <div className={styles.art}>
            <BrandMotion inline />
          </div>
          <div className={styles.types}>
            <span>
              <Film />
              فيديو
            </span>
            <span>
              <FileImage />
              صور وملفات
            </span>
            <span>
              <Box />
              مجسّمات
            </span>
          </div>
          <Link className="row" href="/guide?library=prompts">
            مقاسات الصور وبرومبتات التوليد <ArrowUpLeft />
          </Link>
        </section>
        <UploadForm />
      </div>
    </main>
  );
}
