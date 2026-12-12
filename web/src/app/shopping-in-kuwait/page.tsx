import Link from 'next/link';
import store from '@/data/store-identity.json';

export const metadata = {
  title: 'Buying a watch in Kuwait | دليل شراء الساعات في الكويت',
  description: 'Where to find Diamond Milano, how to choose a finish and order, and how free delivery works in Kuwait. عنوان المحل وطريقة الطلب والتوصيل المجاني داخل الكويت.',
  alternates: { canonical: '/shopping-in-kuwait' },
};

export default function KuwaitShoppingGuide() {
  return <article className="container information-page">
    <header className="page-heading">
      <h1>Buying a watch in Kuwait <span lang="ar" dir="rtl">· شراء ساعة في الكويت</span></h1>
      <a className="text-link" href="#arabic" lang="ar" dir="rtl">اقرأ الدليل بالعربية ↓</a>
    </header>
    <div className="information-copy">
      <section lang="en" dir="ltr" aria-label="English">
        <h2>Where is the watch shop?</h2>
        <p>Visit Diamond Milano at {store.address[0]}. You can also browse <Link href="/collection?gender=men">men’s watches</Link> and <Link href="/collection?gender=women">women’s watches</Link> online before your visit.</p>
        <h2>Is delivery free across Kuwait?</h2>
        <p>Yes. Delivery is free to all areas of Kuwait. Our team arranges a delivery time with you before dispatch. <Link href="/delivery">Delivery and payment details</Link></p>
        <h2>How do I order the colour I want?</h2>
        <p>Select the finish on the watch page to see its photos and price in Kuwaiti dinars. Add it to your bag, enter your delivery details, then send the prepared WhatsApp message. Our team confirms availability, the total and payment arrangements.</p>
      </section>
      <section id="arabic" lang="ar" dir="rtl" aria-label="العربية">
        <h2>أين يقع محل دايموند ميلانو للساعات؟</h2>
        <p>عنواننا: {store.address[1]}. يمكنك تصفّح <Link href="/collection?gender=men">الساعات الرجالية</Link> و<Link href="/collection?gender=women">الساعات النسائية</Link> قبل زيارة المحل.</p>
        <h2>هل التوصيل مجاني في جميع مناطق الكويت؟</h2>
        <p>نعم، نوصّل مجاناً إلى جميع مناطق الكويت. يتواصل معك فريقنا لتنسيق موعد التوصيل قبل الشحن. <Link href="/delivery">تفاصيل التوصيل والدفع</Link></p>
        <h2>كيف أطلب الساعة باللون الذي أريده؟</h2>
        <p>اختر اللون في صفحة الساعة لعرض صوره وسعره بالدينار الكويتي. أضف الساعة إلى الحقيبة، وأدخل بيانات التوصيل، ثم أرسل رسالة الطلب الجاهزة عبر واتساب. يؤكّد فريقنا توافر الساعة والمبلغ الإجمالي وطريقة الدفع.</p>
      </section>
    </div>
  </article>;
}
