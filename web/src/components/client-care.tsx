'use client';
import Link from 'next/link';
import { Icon, type IconName } from './icon';
import { useShop } from './shop';

const services = [
  { url: '/warranty', icon: 'shield', title: ['Warranty & Care', 'الضمان والعناية'], copy: ['Ask about coverage for your selected watch.', 'اسأل عن تغطية الضمان لساعتك المختارة.'] },
  { url: '/delivery', icon: 'truck', title: ['Free delivery across Kuwait', 'توصيل مجاني إلى جميع مناطق الكويت'], copy: ['No delivery charge. We arrange a time with you.', 'بلا رسوم توصيل. ننسّق معك الموعد.'] },
  { url: '/returns', icon: 'return', title: ['Returns & Exchanges', 'الإرجاع والاستبدال'], copy: ['Confirm the return terms before payment.', 'تحقّق من شروط الإرجاع قبل الدفع.'] },
  { url: '/contact', icon: 'user', title: ['Personal Assistance', 'المساعدة الشخصية'], copy: ['Speak with our team on WhatsApp.', 'تواصل مع فريقنا عبر واتساب.'] },
] as const;

export function ClientCare({ compact = false }: { compact?: boolean }) {
  const { arabic, t } = useShop();
  return <nav className={compact ? 'purchase-care' : 'service-strip container'} aria-label={t('Client care', 'خدمة العملاء')}>
    {services.map(({ url, icon, title, copy }) => <Link key={url} href={url} aria-label={title[Number(arabic)]}>
      <Icon name={icon as IconName} size={compact ? 15 : 22} />
      {compact ? <span>{title[Number(arabic)]}</span> : <><h3 id={'service-'+url.slice(1)}>{title[Number(arabic)]}</h3><p>{copy[Number(arabic)]}</p></>}
    </Link>)}
  </nav>;
}
