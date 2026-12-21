import { Box, Film, Image as Picture } from 'lucide-react';
import UploadForm from './UploadForm';
import styles from './upload.module.css';

export const metadata = {
  title: 'رفع الملفات | ثيم شيك',
  alternates: { canonical: '/upload' },
  description: 'ارفع فيديو أو صورة أو مجسّمًا ثلاثي الأبعاد واحصل على رابط مباشر لمتجرك على سلة.',
};

export default function UploadPage() {
  return (
    <main className="wrap block">
      <div className={styles.content}>
        <section className={styles.intro}>
          <div className={styles.art} aria-hidden="true">
            <i>
              <Box />
            </i>
            <i>
              <Film />
            </i>
            <i>
              <Picture />
            </i>
          </div>
          <h1>
            ارفع ملفك،
            <br />
            <span>وانسخ الرابط</span>
          </h1>
          <p>أضف فيديو أو صورة أو مجسّمًا ثلاثي الأبعاد إلى متجرك على سلة برابط مباشر.</p>
        </section>
        <UploadForm />
      </div>
    </main>
  );
}
