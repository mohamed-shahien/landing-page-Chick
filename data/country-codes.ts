export interface CountryCode {
  nameAr: string;
  nameEn: string;
  code: string;
  flag: string;
}

export const COUNTRY_CODES: CountryCode[] = [
  // ── Gulf Cooperation Council (GCC) ──
  { nameAr: 'السعودية', nameEn: 'Saudi Arabia', code: '+966', flag: 'sa' },
  { nameAr: 'الإمارات', nameEn: 'UAE', code: '+971', flag: 'ae' },
  { nameAr: 'الكويت', nameEn: 'Kuwait', code: '+965', flag: 'kw' },
  { nameAr: 'قطر', nameEn: 'Qatar', code: '+974', flag: 'qa' },
  { nameAr: 'البحرين', nameEn: 'Bahrain', code: '+973', flag: 'bh' },
  { nameAr: 'عُمان', nameEn: 'Oman', code: '+968', flag: 'om' },

  // ── Arab Countries ──
  { nameAr: 'مصر', nameEn: 'Egypt', code: '+20', flag: 'eg' },
  { nameAr: 'الأردن', nameEn: 'Jordan', code: '+962', flag: 'jo' },
  { nameAr: 'العراق', nameEn: 'Iraq', code: '+964', flag: 'iq' },
  { nameAr: 'المغرب', nameEn: 'Morocco', code: '+212', flag: 'ma' },
  { nameAr: 'الجزائر', nameEn: 'Algeria', code: '+213', flag: 'dz' },
  { nameAr: 'تونس', nameEn: 'Tunisia', code: '+216', flag: 'tn' },
  { nameAr: 'لبنان', nameEn: 'Lebanon', code: '+961', flag: 'lb' },
  { nameAr: 'سوريا', nameEn: 'Syria', code: '+963', flag: 'sy' },
  { nameAr: 'فلسطين', nameEn: 'Palestine', code: '+970', flag: 'ps' },
  { nameAr: 'اليمن', nameEn: 'Yemen', code: '+967', flag: 'ye' },
  { nameAr: 'ليبيا', nameEn: 'Libya', code: '+218', flag: 'ly' },
  { nameAr: 'السودان', nameEn: 'Sudan', code: '+249', flag: 'sd' },
  { nameAr: 'موريتانيا', nameEn: 'Mauritania', code: '+222', flag: 'mr' },
  { nameAr: 'الصومال', nameEn: 'Somalia', code: '+252', flag: 'so' },
  { nameAr: 'جيبوتي', nameEn: 'Djibouti', code: '+253', flag: 'dj' },
  { nameAr: 'جزر القمر', nameEn: 'Comoros', code: '+269', flag: 'km' },

  // ── Major International ──
  { nameAr: 'الولايات المتحدة', nameEn: 'USA', code: '+1', flag: 'us' },
  { nameAr: 'بريطانيا', nameEn: 'UK', code: '+44', flag: 'gb' },
  { nameAr: 'كندا', nameEn: 'Canada', code: '+1', flag: 'ca' },
  { nameAr: 'تركيا', nameEn: 'Turkey', code: '+90', flag: 'tr' },
  { nameAr: 'ألمانيا', nameEn: 'Germany', code: '+49', flag: 'de' },
  { nameAr: 'فرنسا', nameEn: 'France', code: '+33', flag: 'fr' },
  { nameAr: 'أستراليا', nameEn: 'Australia', code: '+61', flag: 'au' },
  { nameAr: 'ماليزيا', nameEn: 'Malaysia', code: '+60', flag: 'my' },
  { nameAr: 'هولندا', nameEn: 'Netherlands', code: '+31', flag: 'nl' },
  { nameAr: 'إسبانيا', nameEn: 'Spain', code: '+34', flag: 'es' },
  { nameAr: 'إيطاليا', nameEn: 'Italy', code: '+39', flag: 'it' },
  { nameAr: 'السويد', nameEn: 'Sweden', code: '+46', flag: 'se' },
  { nameAr: 'سويسرا', nameEn: 'Switzerland', code: '+41', flag: 'ch' },
];
