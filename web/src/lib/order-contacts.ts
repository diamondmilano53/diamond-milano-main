import store from '@/data/store-identity.json';
import type { Catalog } from './catalogue';

export function orderWhatsAppLinks(settings: Catalog['settings']) {
  const digits = (value?: string) => (value ?? '').replace(/\D/g, '');
  const care = digits(store.customerCare.whatsapp);
  const allowed = (number: string) => /^\d{7,15}$/.test(number) && number !== care;
  const configured = digits(settings?.whatsapp);
  const primary = allowed(configured) ? configured : digits(store.orderWhatsApp);
  const alternate = settings?.whatsappAlternates?.map(item => digits(item.number))
    .find(number => allowed(number) && number !== primary);
  return {
    primaryWhatsApp: 'https://wa.me/' + primary,
    secondaryWhatsApp: alternate ? 'https://wa.me/' + alternate : null,
  };
}
