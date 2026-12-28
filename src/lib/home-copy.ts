import type { Locale } from './types';

export const HOME_COPY: Record<
  Locale,
  {
    eyebrow: string;
    heroSub: string;
    topicsTitle: string;
    topicsSub: string;
    topics: Array<{ number: string; label: string; slug: string }>;
    treatmentsTitle: string;
    doctorsEyebrow: string;
    doctorsTitle: string;
    stepsEyebrow: string;
    stepsTitle: string;
    steps: Array<{ num: string; title: string; desc: string }>;
    implantTitle: string;
    implantSub: string;
    labEyebrow: string;
    labTitle: string;
    labSub: string;
    labCards: Array<{ title: string; desc: string; img: string }>;
    clinicEyebrow: string;
    clinicTitle: string;
    intlEyebrow: string;
    intlTitle: string;
    intlSub: string;
    intlSteps: Array<{ num: string; title: string; desc: string }>;
    blogEyebrow: string;
    blogTitle: string;
    visitTitle: string;
    visitSub: string;
  }
> = {
  tr: {
    eyebrow: 'Maltepe · İstanbul · Uluslararası Diş Kliniği',
    heroSub:
      'Maltepe’deki kliniğimizde, Ağız, Diş ve Çene Cerrahı Dr. Dt. Mustafa Saatçi ve hekim ekibimizle implant, estetik diş hekimliği ve koruyucu bakımı aynı çatı altında buluşturuyoruz.',
    topicsTitle: 'Ne hakkında bilgi almak istersiniz?',
    topicsSub: 'Merak ettiğiniz konuyu seçerek ilgili tedavi açıklamasına ulaşın veya rehberlerimizde arayın.',
    topics: [
      { number: '01', label: 'Eksik diş & implant', slug: '/tr/tedaviler/diş-implantı-tedavisi' },
      { number: '02', label: 'Diş eti / kanama', slug: '/tr/tedaviler/periodontoloji' },
      { number: '03', label: 'Diş rengi / sararma', slug: '/tr/tedaviler/diş-beyazlatma' },
      { number: '04', label: 'Çocuk diş sağlığı', slug: '/tr/tedaviler/pedodonti' },
      { number: '05', label: 'Çapraşık dişler', slug: '/tr/tedaviler/ortodont' },
      { number: '06', label: 'Çene ve kapanış', slug: '/tr/tedaviler/çene-düzeltme-ameliyatı' },
    ],
    treatmentsTitle: 'Tedavi Alanlarımız',
    doctorsEyebrow: 'Hekim Kadromuz',
    doctorsTitle: 'Hekimlerimizle tanışın',
    stepsEyebrow: 'Randevudan Takibe',
    stepsTitle: 'İlk ziyaretiniz nasıl ilerler?',
    steps: [
      { num: '01', title: 'İletişim', desc: 'Randevu talebinizi, uygun olduğunuz günleri ve varsa dil desteği ihtiyacınızı paylaşın.' },
      { num: '02', title: 'Muayene', desc: 'Hekiminiz şikâyetlerinizi ve sağlık öykünüzü dinler; ağız ve diş sağlığınızı değerlendirir.' },
      { num: '03', title: 'Planın açıklanması', desc: 'Tedavi seçeneklerini, planlanan ziyaretleri, ücretlendirmeyi ve bakım adımlarını açıkça paylaşıyoruz.' },
      { num: '04', title: 'Kontrol ve takip', desc: 'Sonraki randevularınızı birlikte planlıyor, iyileşme sürecindeki sorularınız için iletişimde kalıyoruz.' },
    ],
    implantTitle: 'İmplant tedavisi adım adım',
    implantSub:
      'İmplant, muayene ve planlama sonrasında uygun kemik bölgesine yerleştirilir. Bağlantı parçası ve üst protez aşamaları kişisel bulgulara göre planlanır; düzenli bakım ve kontroller önem taşır.',
    labEyebrow: 'Bünyemizdeki Teknoloji',
    labTitle: 'Mustafa Saatçi Dijital Laboratuvarı',
    labSub:
      'Ölçü, dijital tasarım ve üretim aşamalarını hekimlerimizin tedavi planıyla aynı çatı altında birleştiriyoruz.',
    labCards: [
      { title: 'Dijital Ölçü ve Tasarım', desc: 'Ağız içi tarama verileriyle restorasyon formu ve kapanış ilişkisi planlanır.', img: '/images/home/lab/craftsmanship.webp' },
      { title: 'İmplant Üstü Parçalar', desc: 'Kullanılan implant sistemi ve kişisel plana uyumlu bağlantı bileşenleri.', img: '/images/home/lab/abutments.webp' },
      { title: 'Üretim ve Uyum Kontrolü', desc: 'Prova aşamasında ağız içi uyum, kenarlar ve estetik görünüm kontrol edilir.', img: '/images/home/lab/implants.webp' },
      { title: 'Restorasyon Materyalleri', desc: 'Seramik, zirkonya ve metal destekli seçenekler kişisel ihtiyaca göre seçilir.', img: '/images/home/lab/restoration-materials-v1.png' },
    ],
    clinicEyebrow: 'İstanbul · Maltepe',
    clinicTitle: 'Kliniği yakından tanıyın',
    intlEyebrow: 'Uluslararası Sağlık Turizmi · ST-6075',
    intlTitle: 'Seyahatinizden önce, birlikte planlayalım',
    intlSub: 'Yurt dışından gelen hastalarımız için iletişim yola çıkmadan başlar; muayene, ziyaret planı ve dönüş sonrası takip birlikte koordine edilir.',
    intlSteps: [
      { num: '01', title: 'Gelmeden önce', desc: 'İhtiyaçlarınızı, mevcut kayıtlarınızı ve iletişim dilini (TR/EN/DE/AR) netleştiriyoruz.' },
      { num: '02', title: 'İstanbul’daki ziyaretler', desc: 'Klinik muayene sonrası tedavi aşamalarını ve kontrol aralıklarını birlikte planlıyoruz.' },
      { num: '03', title: 'Dönüş sonrası iletişim', desc: 'Bakım önerileri ve kontrol planıyla ülkenize döndüğünüzde de yanınızdayız.' },
    ],
    blogEyebrow: 'Ağız Sağlığı Rehberi',
    blogTitle: 'Muayene öncesi faydalı yazılar',
    visitTitle: 'Bizi Maltepe’de ziyaret edin',
    visitSub: 'Sorularınızı konuşmak ve size uygun bir muayene zamanı belirlemek için ekibimize ulaşın.',
  },
  en: {
    eyebrow: 'Maltepe · Istanbul · International Dental Clinic',
    heroSub:
      'Oral and maxillofacial surgeon Dr. Dt. Mustafa Saatçi and our clinical team bring together dental implants, aesthetic dentistry, and preventive care under one roof in Maltepe, Istanbul.',
    topicsTitle: 'What would you like to learn about?',
    topicsSub: 'Choose a topic to explore relevant treatment information or search our clinical guides.',
    topics: [
      { number: '01', label: 'Missing teeth', slug: '/en/tedaviler/diş-implantı-tedavisi' },
      { number: '02', label: 'Gums / bleeding', slug: '/en/tedaviler/periodontoloji' },
      { number: '03', label: 'Tooth whitening', slug: '/en/tedaviler/diş-beyazlatma' },
      { number: '04', label: 'Pediatric dentistry', slug: '/en/tedaviler/pedodonti' },
      { number: '05', label: 'Crooked teeth', slug: '/en/tedaviler/ortodont' },
      { number: '06', label: 'Jaw and bite', slug: '/en/tedaviler/çene-düzeltme-ameliyatı' },
    ],
    treatmentsTitle: 'Our Treatments',
    doctorsEyebrow: 'Our Clinical Team',
    doctorsTitle: 'Meet your clinicians',
    stepsEyebrow: 'First Visit Journey',
    stepsTitle: 'What happens at your first visit?',
    steps: [
      { num: '01', title: 'Get in touch', desc: 'Share your preferred dates and any language support you may need.' },
      { num: '02', title: 'Examination', desc: 'Your clinician reviews your health history and assesses your oral and dental health.' },
      { num: '03', title: 'Clear plan', desc: 'We explain treatment options, planned visits, fees, and aftercare clearly.' },
      { num: '04', title: 'Follow-up', desc: 'We schedule reviews together and stay in touch for recovery questions.' },
    ],
    implantTitle: 'Dental implant treatment, step by step',
    implantSub:
      'After examination and planning, the implant is placed in a suitable bone site. Connector and final restoration stages are tailored to your individual healing and clinical findings.',
    labEyebrow: 'In-House Technology',
    labTitle: 'Mustafa Saatçi Digital Laboratory',
    labSub: 'Connecting digital impressions, CAD/CAM design, and production directly with your dentist’s treatment plan.',
    labCards: [
      { title: 'Impressions & Design', desc: 'Digital scans guide shape, contour, and bite planning with your clinician.', img: '/images/home/lab/craftsmanship.webp' },
      { title: 'Implant Components', desc: 'Restorations and connectors matched to your implant system and plan.', img: '/images/home/lab/abutments.webp' },
      { title: 'Fit & Quality Checks', desc: 'Each restoration is checked for fit, bite, and appearance during try-in.', img: '/images/home/lab/implants.webp' },
      { title: 'Restorative Materials', desc: 'Ceramic, zirconia, and metal-supported options chosen for your needs.', img: '/images/home/lab/restoration-materials-v1.png' },
    ],
    clinicEyebrow: 'Maltepe · Istanbul',
    clinicTitle: 'Take a look inside the clinic',
    intlEyebrow: 'International Health Tourism · ST-6075',
    intlTitle: 'Plan your visit before you travel',
    intlSub: 'For patients visiting from abroad, guidance starts before your trip and continues after you return home.',
    intlSteps: [
      { num: '01', title: 'Before you travel', desc: 'Discuss needs, existing records, and your preferred language (TR/EN/DE/AR).' },
      { num: '02', title: 'During your stay', desc: 'Treatment stages and review intervals are confirmed following examination.' },
      { num: '03', title: 'After returning home', desc: 'Receive aftercare guidance and stay connected with our team.' },
    ],
    blogEyebrow: 'Patient Education Guides',
    blogTitle: 'Discover more about your oral health',
    visitTitle: 'Visit us in Maltepe, Istanbul',
    visitSub: 'Reach out to our team to discuss your questions and schedule an examination.',
  },
  de: {
    eyebrow: 'Maltepe · Istanbul · Internationale Zahnklinik',
    heroSub:
      'Dr. Dt. Mustafa Saatçi (Oral- und Kieferchirurgie) und unser Team vereinen Zahnimplantate, ästhetische Zahnmedizin und Prophylaxe unter einem Dach in Maltepe, Istanbul.',
    topicsTitle: 'Worüber möchten Sie sich informieren?',
    topicsSub: 'Wählen Sie ein Thema oder durchsuchen Sie unsere zahnmedizinischen Ratgeber.',
    topics: [
      { number: '01', label: 'Zahnimplantate', slug: '/de/tedaviler/diş-implantı-tedavisi' },
      { number: '02', label: 'Zahnfleisch / Bluten', slug: '/de/tedaviler/periodontoloji' },
      { number: '03', label: 'Zahnaufhellung', slug: '/de/tedaviler/diş-beyazlatma' },
      { number: '04', label: 'Kinderzahnheilkunde', slug: '/de/tedaviler/pedodonti' },
      { number: '05', label: 'Kieferorthopädie', slug: '/de/tedaviler/ortodont' },
      { number: '06', label: 'Kiefer & Biss', slug: '/de/tedaviler/çene-düzeltme-ameliyatı' },
    ],
    treatmentsTitle: 'Unsere Behandlungen',
    doctorsEyebrow: 'Unser Ärzteteam',
    doctorsTitle: 'Lernen Sie unsere Zahnärzte kennen',
    stepsEyebrow: 'Ihr erster Besuch',
    stepsTitle: 'Wie läuft Ihr Ersttermin ab?',
    steps: [
      { num: '01', title: 'Kontaktaufnahme', desc: 'Teilen Sie Ihren Wunschtermin und Ihren Sprachbedarf mit.' },
      { num: '02', title: 'Untersuchung', desc: 'Ausführliche Anamnese und klinische Befundaufnahme.' },
      { num: '03', title: 'Klare Planung', desc: 'Optionen, Termine, Kosten und Nachsorge werden transparent erklärt.' },
      { num: '04', title: 'Nachsorge', desc: 'Gemeinsame Kontrolltermine und Begleitung nach der Behandlung.' },
    ],
    implantTitle: 'Zahnimplantat Schritt für Schritt',
    implantSub:
      'Nach Untersuchung und Planung wird das Implantat in den geeigneten Kieferknochen eingesetzt. Aufbau und Zahnersatz folgen individuell nach Heilungsverlauf.',
    labEyebrow: 'Eigenes Labor',
    labTitle: 'Mustafa Saatçi Digitallabor',
    labSub: 'Digitale Abformung, Design und Fertigung direkt im Austausch mit Ihrem behandelnden Zahnarzt.',
    labCards: [
      { title: 'Digitaler Scan & Design', desc: 'Präzise Planung von Form und Biss anhand digitaler Scans.', img: '/images/home/lab/craftsmanship.webp' },
      { title: 'Implantatkomponenten', desc: 'Passende Aufbauten abgestimmt auf Ihr Implantatsystem.', img: '/images/home/lab/abutments.webp' },
      { title: 'Passformkontrolle', desc: 'Sorgfältige Anprobe von Sitz, Biss und Ästhetik.', img: '/images/home/lab/implants.webp' },
      { title: 'Materialauswahl', desc: 'Keramik, Zirkon und metallgestützte Optionen je nach Bedarf.', img: '/images/home/lab/restoration-materials-v1.png' },
    ],
    clinicEyebrow: 'Maltepe · Istanbul',
    clinicTitle: 'Einblick in unsere Klinik',
    intlEyebrow: 'Internationaler Gesundheitstourismus · ST-6075',
    intlTitle: 'Planen Sie Ihren Besuch vor der Reise',
    intlSub: 'Wir begleiten internationale Patienten vor der Abreise, während des Aufenthalts und nach der Rückkehr.',
    intlSteps: [
      { num: '01', title: 'Vor der Reise', desc: 'Erste Abstimmung von Wünschen, Unterlagen und Sprache (TR/EN/DE/AR).' },
      { num: '02', title: 'In Istanbul', desc: 'Konkreter Ablauf und Kontrollen nach klinischer Untersuchung.' },
      { num: '03', title: 'Nach der Rückkehr', desc: 'Nachsorgehinweise und direkter Kontakt zu unserem Team.' },
    ],
    blogEyebrow: 'Patientenratgeber',
    blogTitle: 'Wissen für Ihren Zahnarzttermin',
    visitTitle: 'Besuchen Sie uns in Maltepe',
    visitSub: 'Kontaktieren Sie unser Team für Fragen oder Ihren Untersuchungstermin.',
  },
  ar: {
    eyebrow: 'مالتبه · إسطنبول · عيادة أسنان دولية',
    heroSub:
      'يجمع د. مصطفى ساتشي، أخصائي جراحة الفم والفكين، وفريقنا الطبي بين زراعة الأسنان وطب الأسنان التجميلي والعناية الوقائية تحت سقف واحد في مالتبه بإسطنبول.',
    topicsTitle: 'ما الموضوع الذي ترغب في معرفة المزيد عنه؟',
    topicsSub: 'اختر موضوعاً لاستعراض معلومات العلاج أو ابحث في مقالاتنا الطبية.',
    topics: [
      { number: '01', label: 'زراعة الأسنان', slug: '/ar/tedaviler/diş-implantı-tedavisi' },
      { number: '02', label: 'اللثة والنزيف', slug: '/ar/tedaviler/periodontoloji' },
      { number: '03', label: 'تبييض الأسنان', slug: '/ar/tedaviler/diş-beyazlatma' },
      { number: '04', label: 'طب أسنان الأطفال', slug: '/ar/tedaviler/pedodonti' },
      { number: '05', label: 'تقويم الأسنان', slug: '/ar/tedaviler/ortodont' },
      { number: '06', label: 'الفك والإطباق', slug: '/ar/tedaviler/çene-düzeltme-ameliyatı' },
    ],
    treatmentsTitle: 'علاجاتنا',
    doctorsEyebrow: 'فريقنا الطبي',
    doctorsTitle: 'تعرف على أطبائنا',
    stepsEyebrow: 'زيارتك الأولى',
    stepsTitle: 'كيف تسير زيارتك الأولى؟',
    steps: [
      { num: '01', title: 'التواصل', desc: 'شاركنا الأيام المناسبة لك واللغة المفضلة للتواصل.' },
      { num: '02', title: 'الفحص', desc: 'يستمع الطبيب لشكواك وتاريخك الصحي ويقيّم صحة الفم والأسنان.' },
      { num: '03', title: 'شرح الخطة', desc: 'نوضح خيارات العلاج والزيارات والتكلفة وخطوات العناية بوضوح.' },
      { num: '04', title: 'المتابعة', desc: 'نخطط مواعيد المراجعة معاً ونبقى على تواصل للإجابة عن استفساراتك.' },
    ],
    implantTitle: 'زراعة الأسنان خطوة بخطوة',
    implantSub:
      'بعد الفحص والتخطيط يتم وضع الزرعة في منطقة العظم المناسبة، ثم تُخطط مراحل الدعامة والتركيبة النهائية وفقاً للشفاء والفحص السريري.',
    labEyebrow: 'المختبر الرقمي الداخلي',
    labTitle: 'مختبر مصطفى ساتشي الرقمي',
    labSub: 'نجمع بين القياس الرقمي والتصميم والإنتاج مباشرةً بالتنسيق مع خطة الطبيب.',
    labCards: [
      { title: 'المسح والتصميم الرقمي', desc: 'تخطيط شكل التركيبة والإطباق باستخدام بيانات المسح الرقمي.', img: '/images/home/lab/craftsmanship.webp' },
      { title: 'مكونات الزرعات', desc: 'دعامات وتركيبات متوافقة مع نظام الزرعة وخطة العلاج.', img: '/images/home/lab/abutments.webp' },
      { title: 'فحص التطابق والجودة', desc: 'التحقق من الملاءمة والإطباق والمظهر خلال جلسة التجربة.', img: '/images/home/lab/implants.webp' },
      { title: 'مواد الترميم', desc: 'خيارات السيراميك والزركونيا وفقاً لاحتياج كل حالة.', img: '/images/home/lab/restoration-materials-v1.png' },
    ],
    clinicEyebrow: 'مالتبه · إسطنبول',
    clinicTitle: 'جولة داخل العيادة',
    intlEyebrow: 'السياحة العلاجية الدولية · ST-6075',
    intlTitle: 'خطط لرحلتك قبل السفر',
    intlSub: 'نرافق مرضانا القادمين من خارج تركيا قبل السفر وأثناء الإقامة وبعد العودة إلى بلدانهم.',
    intlSteps: [
      { num: '01', title: 'قبل السفر', desc: 'مناقشة الاحتياجات والسجلات السابقة واللغة المفضلة.' },
      { num: '02', title: 'أثناء الزيارة', desc: 'تأكيد مراحل العلاج والمراجعات بعد الفحص السريري.' },
      { num: '03', title: 'بعد العودة', desc: 'إرشادات العناية والمتابعة المستمرة عن بُعد.' },
    ],
    blogEyebrow: 'دليل صحة الفم',
    blogTitle: 'مقالات مفيدة قبل الموعد',
    visitTitle: 'تفضل بزيارتنا في مالتبه، إسطنبول',
    visitSub: 'تواصل مع فريقنا للإجابة عن استفساراتك وتحديد موعد للفحص.',
  },
};
