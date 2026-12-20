import Link from 'next/link';
import { ArrowLeft, Box, Film, Image as Picture, MessageCircle } from 'lucide-react';
import UploadForm from './UploadForm';
import styles from './upload.module.css';

export const metadata = {
  title: 'رفع الملفات | ثيم شيك',
  alternates: { canonical: '/upload' },
  description: 'ارفع فيديو أو صورة أو مجسّمًا ثلاثي الأبعاد واحصل على رابط مباشر لمتجرك على سلة.',
};

export default function UploadPage() {
  return (
    <main dir="rtl" className={styles.page}>
      <header className="flex items-center justify-between py-7">
        <Link href="/" aria-label="ثيم شيك"><img src="/logo.png" alt="ثيم شيك" className="w-24" /></Link>
        <Link href="/" className="flex items-center gap-2 text-sm text-slate-200 hover:text-white">
          الصفحة الرئيسية <ArrowLeft size={18} />
        </Link>
      </header>
      <div className={styles.content}>
        <section className={styles.intro}>
          <div className={styles.art} aria-hidden="true">
            <i><Box /></i><i><Film /></i><i><Picture /></i>
          </div>
          <h1>ارفع ملفك،<br /><span>وانسخ الرابط</span></h1>
          <p>أضف فيديو أو صورة أو مجسّمًا ثلاثي الأبعاد إلى متجرك على سلة برابط مباشر.</p>
        </section>
        <UploadForm />
      </div>
      <footer className="flex justify-between items-center py-6 text-sm text-slate-300 border-t border-white/10">
        <span>© ثيم شيك</span>
        <a className="flex gap-2 items-center hover:text-white" href="https://wa.me/966568627527"><MessageCircle size={17} /> تواصل مع الدعم</a>
      </footer>
    </main>
  );
}
