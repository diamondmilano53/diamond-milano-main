'use client';
import Image from 'next/image';
import Link from 'next/link';
import { useMemo, useRef, useState } from 'react';
import { useShop } from './shop';
import { Icon } from './icon';
import {ResponsivePhoto} from './responsive-photo';
import { emptyFilters, filteredFinishes } from '@/lib/filters';
import { finishHref, priceLabel, productTitle, watchImage, type Finish } from '@/lib/catalogue';
import './watch-gallery.css';

export function WatchGallery() {
  const { catalog, arabic, t } = useShop();
  const [selectedSku, setSelectedSku] = useState<string | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const trigger = useRef<HTMLButtonElement | null>(null);
  const rows = useMemo(() => filteredFinishes(catalog.products, emptyFilters).sort((a,b)=>a.index-b.index), [catalog.products]);
  const position = rows.findIndex(row => row.variant.sku === selectedSku);
  const selected = rows[position];
  const label = (row: Finish) => productTitle(row.watch, row.variant, arabic) + ' · ' + row.variant.dial[Number(arabic)];
  function open(row: Finish, button: HTMLButtonElement) {
    trigger.current = button;
    setSelectedSku(row.variant.sku);
    dialog.current?.showModal();
  }
  function step(direction: number) {
    if (rows.length) setSelectedSku(rows[(position + direction + rows.length) % rows.length].variant.sku);
  }
  return <section className="container watch-gallery-page">
    <h1 className="sr-only">{t('The Watch Gallery', 'معرض الساعات')}</h1>
    <div className="watch-gallery-grid">{rows.map((row, photoIndex) => {
      const { watch, variant, index } = row, caption = label(row), meta = catalog.details[variant.images[0]];
      const frame=['portrait','detail','portrait','square','detail','portrait'][photoIndex%6];
      return <figure className="watch-gallery-tile" key={variant.sku} data-sku={variant.sku} data-frame={frame}>
        <button type="button" aria-label={t('Enlarge ', 'كبّر ')+caption} onClick={event => open(row, event.currentTarget)}>
          <ResponsivePhoto src={watchImage(catalog, watch, index)} alt={caption} width={meta?.width || 900} height={meta?.height || 1100} sizes="(max-width:460px) 100vw, (max-width:700px) 50vw, (max-width:1000px) 33vw, 25vw" priority={photoIndex===0}/>
        </button>
      </figure>;
    })}</div>
    {!rows.length && <p className="empty-state">{t('Our gallery will be available soon.', 'سيُتاح معرضنا قريباً.')}</p>}
    <dialog ref={dialog} className="watch-gallery-dialog" aria-label={t('Watch gallery photograph', 'صورة من معرض الساعات')} onClose={() => { setSelectedSku(null); trigger.current?.focus({ preventScroll: true }); }} onClick={event => { if (event.target === event.currentTarget) dialog.current?.close(); }} onKeyDown={event => {
      if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') { event.preventDefault(); step((event.key === 'ArrowRight' ? 1 : -1) * (arabic ? -1 : 1)); }
    }}>
      <button className="gallery-lightbox-close icon-button" type="button" aria-label={t('Close photograph', 'أغلق الصورة')} onClick={() => dialog.current?.close()}><Icon name="close" size={25}/></button>
      {selected ? <>
        <button className="gallery-lightbox-prev icon-button" type="button" aria-label={t('Previous photograph', 'الصورة السابقة')} onClick={() => step(-1)}><Icon name="arrow"/></button>
        <figure className="gallery-lightbox-content">
          <div className="gallery-lightbox-image"><Image src={watchImage(catalog, selected.watch, selected.index)} alt={label(selected)} fill sizes="90vw" unoptimized/></div>
          <figcaption><strong>{label(selected)}</strong><bdi>{priceLabel(selected.variant, arabic)}</bdi><Link className="button" href={finishHref(selected.watch, selected.index, arabic)} onClick={() => dialog.current?.close()}>{t('View this watch', 'اعرض هذه الساعة')}<Icon name="arrow" size={18}/></Link></figcaption>
        </figure>
        <button className="gallery-lightbox-next icon-button" type="button" aria-label={t('Next photograph', 'الصورة التالية')} onClick={() => step(1)}><Icon name="arrow"/></button>
      </> : <p>{t('This finish is currently unavailable.', 'هذا اللون غير متاح حالياً.')}</p>}
    </dialog>
  </section>;
}
