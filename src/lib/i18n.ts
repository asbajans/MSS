import type { Locale } from './types';

export interface UiDictionary {
  home: string;
  treatments: string;
  about: string;
  doctors: string;
  blog: string;
  contact: string;
  appointment: string;
  instagram: string;
  kvkk: string;
  cookies: string;
  corporate: string;
  searchPlaceholder: string;
  searchButton: string;
  exploreTreatments: string;
  bookAppointment: string;
  readMore: string;
  viewDetails: string;
  viewAllArticles: string;
  meetAllDoctors: string;
  doctorProfile: string;
  quickAnswerTitle: string;
  aiMarkdownLink: string;
  tableOfContents: string;
  relatedArticles: string;
  relatedTreatments: string;
  faqTitle: string;
  medicalDisclaimer: string;
  addressTitle: string;
  phoneTitle: string;
  hoursTitle: string;
  formName: string;
  formPhone: string;
  formEmail: string;
  formCountry: string;
  formDoctor: string;
  formDate: string;
  formTreatment: string;
  formMessage: string;
  formKvkk: string;
  formSubmit: string;
  formSubmitting: string;
  formSuccess: string;
  formError: string;
  allRights: string;
  healthTourismBadge: string;
  publishedLabel: string;
  updatedLabel: string;
  readingTimeLabel: string;
  articlesCountLabel: string;
  noResults: string;
  prev: string;
  next: string;
  whatsapp: string;
  callNow: string;
  directions: string;
}

const TR: UiDictionary = {
  home: 'Ana Sayfa',
  treatments: 'Tedaviler',
  about: 'Hakkımızda',
  doctors: 'Hekimlerimiz',
  blog: 'Blog',
  contact: 'İletişim',
  appointment: 'Randevu Al',
  instagram: 'Instagram',
  kvkk: 'KVKK & Gizlilik',
  cookies: 'Çerez Politikası',
  corporate: 'Kurumsal Bilgiler',
  searchPlaceholder: 'Tedavi veya konu ara...',
  searchButton: 'Ara',
  exploreTreatments: 'Tedavileri İnceleyin',
  bookAppointment: 'Muayene Randevusu Planlayın',
  readMore: 'Devamını oku',
  viewDetails: 'Ayrıntıları incele',
  viewAllArticles: 'Tüm yazıları inceleyin',
  meetAllDoctors: 'Tüm ekibimizi tanıyın',
  doctorProfile: 'Hekim hakkında bilgi',
  quickAnswerTitle: 'Kısa Yanıt (Özet)',
  aiMarkdownLink: 'Markdown / AI Görünümü',
  tableOfContents: 'Bu Sayfada',
  relatedArticles: 'İlgili Rehberler',
  relatedTreatments: 'İlgili Tedavi Konuları',
  faqTitle: 'Sık Sorulan Sorular',
  medicalDisclaimer:
    'Bu içerik genel bilgilendirme amaçlıdır. Her cerrahi veya girişimsel işlemde sonuçlar kişiden kişiye değişiklik gösterebilir. Tanı ve kişisel tedavi planı diş hekimi muayenesiyle belirlenir.',
  addressTitle: 'Klinik Adresi',
  phoneTitle: 'Telefon & WhatsApp',
  hoursTitle: 'Çalışma Saatleri',
  formName: 'Ad Soyad',
  formPhone: 'Telefon Numarası',
  formEmail: 'E-posta Adresi',
  formCountry: 'Ülke / Şehir',
  formDoctor: 'Tercih Edilen Hekim',
  formDate: 'Tercih Edilen Gün',
  formTreatment: 'İlgilendiğiniz Konu',
  formMessage: 'Kısa Notunuz (İsteğe bağlı)',
  formKvkk: 'KVKK ve kişisel verilerin işlenmesi bilgilendirmesini okudum, kabul ediyorum.',
  formSubmit: 'Randevu Talebi Gönder',
  formSubmitting: 'Gönderiliyor...',
  formSuccess: 'Talebiniz başarıyla alındı. Ekibimiz en kısa sürede sizinle iletişime geçecektir.',
  formError: 'Gönderim sırasında bir hata oluştu. Lütfen bilgilerinizi kontrol edip tekrar deneyin.',
  allRights: 'Tüm hakları saklıdır.',
  healthTourismBadge: 'Uluslararası Sağlık Turizmi Yetki Belgesi',
  publishedLabel: 'Yayın',
  updatedLabel: 'Güncelleme',
  readingTimeLabel: 'dk okuma',
  articlesCountLabel: 'yazı',
  noResults: 'Aramanızla eşleşen içerik bulunamadı.',
  prev: 'Önceki',
  next: 'Sonraki',
  whatsapp: 'WhatsApp',
  callNow: 'Hemen Ara',
  directions: 'Haritada Yol Tarifi',
};

const EN: UiDictionary = {
  home: 'Home',
  treatments: 'Treatments',
  about: 'About',
  doctors: 'Our Doctors',
  blog: 'Blog',
  contact: 'Contact',
  appointment: 'Book Appointment',
  instagram: 'Instagram',
  kvkk: 'Privacy & KVKK',
  cookies: 'Cookie Policy',
  corporate: 'Corporate Info',
  searchPlaceholder: 'Search treatments or topics...',
  searchButton: 'Search',
  exploreTreatments: 'Explore Treatments',
  bookAppointment: 'Request Consultation',
  readMore: 'Read more',
  viewDetails: 'View details',
  viewAllArticles: 'Explore all articles',
  meetAllDoctors: 'Meet the whole team',
  doctorProfile: 'View clinician info',
  quickAnswerTitle: 'Quick Summary',
  aiMarkdownLink: 'Markdown / AI View',
  tableOfContents: 'On This Page',
  relatedArticles: 'Related Guides',
  relatedTreatments: 'Related Treatments',
  faqTitle: 'Frequently Asked Questions',
  medicalDisclaimer:
    'This content is for general informational purposes only. Results of any surgical or interventional procedure may vary from person to person. Diagnosis and treatment plans are determined following clinical examination.',
  addressTitle: 'Clinic Address',
  phoneTitle: 'Phone & WhatsApp',
  hoursTitle: 'Opening Hours',
  formName: 'Full Name',
  formPhone: 'Phone Number',
  formEmail: 'Email Address',
  formCountry: 'Country / City',
  formDoctor: 'Preferred Clinician',
  formDate: 'Preferred Date',
  formTreatment: 'Topic of Interest',
  formMessage: 'Notes (Optional)',
  formKvkk: 'I have read and accept the privacy and personal data notice.',
  formSubmit: 'Send Appointment Request',
  formSubmitting: 'Submitting...',
  formSuccess: 'Thank you! Your request has been received. Our team will contact you shortly.',
  formError: 'Something went wrong. Please check your details and try again.',
  allRights: 'All rights reserved.',
  healthTourismBadge: 'International Health Tourism Authorization',
  publishedLabel: 'Published',
  updatedLabel: 'Updated',
  readingTimeLabel: 'min read',
  articlesCountLabel: 'articles',
  noResults: 'No matching articles found.',
  prev: 'Previous',
  next: 'Next',
  whatsapp: 'WhatsApp',
  callNow: 'Call Now',
  directions: 'Google Maps Directions',
};

const DE: UiDictionary = {
  home: 'Startseite',
  treatments: 'Behandlungen',
  about: 'Über uns',
  doctors: 'Unser Team',
  blog: 'Ratgeber',
  contact: 'Kontakt',
  appointment: 'Termin anfragen',
  instagram: 'Instagram',
  kvkk: 'Datenschutz',
  cookies: 'Cookies',
  corporate: 'Impressum',
  searchPlaceholder: 'Behandlungen oder Themen suchen...',
  searchButton: 'Suchen',
  exploreTreatments: 'Behandlungen ansehen',
  bookAppointment: 'Beratungstermin planen',
  readMore: 'Weiterlesen',
  viewDetails: 'Details ansehen',
  viewAllArticles: 'Alle Artikel ansehen',
  meetAllDoctors: 'Gesamtes Team kennenlernen',
  doctorProfile: 'Mehr über den Arzt',
  quickAnswerTitle: 'Kurzantwort',
  aiMarkdownLink: 'Markdown / KI-Ansicht',
  tableOfContents: 'Auf dieser Seite',
  relatedArticles: 'Weitere Ratgeber',
  relatedTreatments: 'Verwandte Behandlungen',
  faqTitle: 'Häufig gestellte Fragen',
  medicalDisclaimer:
    'Dieser Inhalt dient nur der allgemeinen Information. Ergebnisse chirurgischer oder zahnmedizinischer Eingriffe können individuell variieren. Diagnose und Behandlungsplan erfolgen erst nach klinischer Untersuchung.',
  addressTitle: 'Klinikadresse',
  phoneTitle: 'Telefon & WhatsApp',
  hoursTitle: 'Öffnungszeiten',
  formName: 'Vor- und Nachname',
  formPhone: 'Telefonnummer',
  formEmail: 'E-Mail-Adresse',
  formCountry: 'Land / Stadt',
  formDoctor: 'Gewünschter Arzt',
  formDate: 'Wunschtermin',
  formTreatment: 'Gewünschte Behandlung',
  formMessage: 'Nachricht (optional)',
  formKvkk: 'Ich habe die Datenschutzhinweise gelesen und akzeptiert.',
  formSubmit: 'Terminanfrage senden',
  formSubmitting: 'Wird gesendet...',
  formSuccess: 'Vielen Dank! Ihre Anfrage ist eingegangen. Unser Team meldet sich zeitnah bei Ihnen.',
  formError: 'Ein Fehler ist aufgetreten. Bitte prüfen Sie Ihre Angaben.',
  allRights: 'Alle Rechte vorbehalten.',
  healthTourismBadge: 'Zertifikat für Internationalen Gesundheitstourismus',
  publishedLabel: 'Veröffentlicht',
  updatedLabel: 'Aktualisiert',
  readingTimeLabel: 'Min. Lesezeit',
  articlesCountLabel: 'Beiträge',
  noResults: 'Keine passenden Beiträge gefunden.',
  prev: 'Zurück',
  next: 'Weiter',
  whatsapp: 'WhatsApp',
  callNow: 'Anrufen',
  directions: 'Route in Google Maps',
};

const AR: UiDictionary = {
  home: 'الرئيسية',
  treatments: 'العلاجات',
  about: 'عن العيادة',
  doctors: 'أطباؤنا',
  blog: 'المدونة',
  contact: 'اتصل بنا',
  appointment: 'احجز موعداً',
  instagram: 'إنستغرام',
  kvkk: 'الخصوصية والبيانات',
  cookies: 'سياسة ملفات الارتباط',
  corporate: 'معلومات الشركة',
  searchPlaceholder: 'ابحث عن علاج أو موضوع...',
  searchButton: 'بحث',
  exploreTreatments: 'تصفح العلاجات',
  bookAppointment: 'اطلب موعد استشارة',
  readMore: 'اقرأ المزيد',
  viewDetails: 'عرض التفاصيل',
  viewAllArticles: 'تصفح جميع المقالات',
  meetAllDoctors: 'تعرف على الفريق الكامل',
  doctorProfile: 'معلومات الطبيب',
  quickAnswerTitle: 'ملخص سريع',
  aiMarkdownLink: 'عرض Markdown / AI',
  tableOfContents: 'في هذه الصفحة',
  relatedArticles: 'مقالات ذات صلة',
  relatedTreatments: 'علاجات ذات صلة',
  faqTitle: 'الأسئلة الشائعة',
  medicalDisclaimer:
    'هذا المحتوى لأغراض التوعية العامة فقط. قد تختلف نتائج أي إجراء جراحي أو علاجي من شخص لآخر. يتم تحديد التشخيص وخطة العلاج الشخصية بعد الفحص السريري.',
  addressTitle: 'عنوان العيادة',
  phoneTitle: 'الهاتف وواتساب',
  hoursTitle: 'ساعات العمل',
  formName: 'الاسم الكامل',
  formPhone: 'رقم الهاتف',
  formEmail: 'البريد الإلكتروني',
  formCountry: 'الدولة / المدينة',
  formDoctor: 'الطبيب المفضل',
  formDate: 'اليوم المفضل',
  formTreatment: 'الموضوع المطلوب',
  formMessage: 'ملاحظات (اختياري)',
  formKvkk: 'قرأت وأوافق على إشعار الخصوصية وحماية البيانات الشخصية.',
  formSubmit: 'إرسال طلب الموعد',
  formSubmitting: 'جاري الإرسال...',
  formSuccess: 'تم استلام طلبك بنجاح. سيتواصل معك فريقنا في أقرب وقت.',
  formError: 'حدث خطأ أثناء الإرسال. يرجى التحقق من البيانات والمحاولة مرة أخرى.',
  allRights: 'جميع الحقوق محفوظة.',
  healthTourismBadge: 'شهادة ترخيص السياحة العلاجية الدولية',
  publishedLabel: 'تاريخ النشر',
  updatedLabel: 'آخر تحديث',
  readingTimeLabel: 'دقائق قراءة',
  articlesCountLabel: 'مقالة',
  noResults: 'لم يتم العثور على نتائج مطابقة.',
  prev: 'السابق',
  next: 'التالي',
  whatsapp: 'واتساب',
  callNow: 'اتصل الآن',
  directions: 'الاتجاهات على الخريطة',
};

const DICTS: Record<Locale, UiDictionary> = { tr: TR, en: EN, de: DE, ar: AR };

export function getDict(locale: Locale): UiDictionary {
  return DICTS[locale] || TR;
}

export const LOCALE_LABELS: Record<Locale, { label: string; flag: string; dir: 'ltr' | 'rtl' }> = {
  tr: { label: 'Türkçe', flag: '/images/flags/tr.png', dir: 'ltr' },
  en: { label: 'English', flag: '/images/flags/en.png', dir: 'ltr' },
  de: { label: 'Deutsch', flag: '/images/flags/de.png', dir: 'ltr' },
  ar: { label: 'العربية', flag: '/images/flags/ar.png', dir: 'rtl' },
};
