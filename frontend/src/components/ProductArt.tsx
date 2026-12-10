import type { CategoryCode } from '@shared/types/deal';
import { productKind } from '@shared/utils/product-kind';
import { cn } from '../lib/utils';
import { NOTO_VIEWBOX, notoBody } from './noto-icons';

/** 품목별 파스텔 배경 */
export const CATEGORY_TONE: Record<CategoryCode, string> = {
  drink: '#E2F1FF',
  snack: '#FFF0DC',
  icecream: '#FFE8F0',
  food: '#E3F6EC',
  life: '#EEF0F4',
};

/** 상품 그림: Noto Emoji(Apache-2.0) 중 상품 모양에 맞는 것 */
export function ProductArt({ name, category, className, artClassName }: { name: string; category: CategoryCode; className?: string; artClassName?: string }) {
  const body = notoBody(productKind(name, category));
  return (
    <div className={cn('flex size-11 shrink-0 items-center justify-center rounded-lg', className)} style={{ background: CATEGORY_TONE[category] }} aria-hidden>
      <svg viewBox={NOTO_VIEWBOX} className={cn('size-[64%]', artClassName)} dangerouslySetInnerHTML={{ __html: body }} />
    </div>
  );
}
