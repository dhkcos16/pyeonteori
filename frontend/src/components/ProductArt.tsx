import type { CategoryCode } from '@shared/types/deal';
import { productKind } from '@shared/utils/product-kind';
import { cn } from '../lib/utils';
import { NOTO_VIEWBOX, notoBody } from './noto-icons';

/**
 * 상품 그림: 상품명으로 모양(캔·우유팩·컵라면 등)을 고르고 Noto Emoji(Apache-2.0) 그림으로 보여줘요.
 * 실제 상품 사진이 아니라 상품 종류를 나타내는 그림이에요.
 */
export function ProductArt({ name, category, className }: { name: string; category: CategoryCode; className?: string }) {
  const body = notoBody(productKind(name, category));
  return (
    <div className={cn('flex size-11 shrink-0 items-center justify-center rounded-lg bg-muted', className)} aria-hidden>
      <svg viewBox={NOTO_VIEWBOX} className="size-[64%]" dangerouslySetInnerHTML={{ __html: body }} />
    </div>
  );
}
