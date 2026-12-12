import { localizedWatchPage, watchMetadata, type WatchPageProps } from '@/components/localized-watch-page';

export const generateMetadata = (props: WatchPageProps) => watchMetadata(props, false);
export default function Page(props: WatchPageProps) { return localizedWatchPage(props, false); }
