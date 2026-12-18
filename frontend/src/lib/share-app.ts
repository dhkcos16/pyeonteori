import type { DealDataset } from '@shared/types/deal';
import { toast } from '../components/Toast';
import { buildShareDeepLink, haptic, logEvent, shareMessage } from './toss';

export type ShareFrom = 'home' | 'honey';

/** 친구에게 보낼 문구. 가격·상품명은 넣지 않고 앱 소개만 해요(데이터가 바뀌어도 틀리지 않게). */
export function buildAppShareText(dataset: DealDataset, from: ShareFrom, link: string): string {
  const m = Number(dataset.month.slice(5));
  const n = dataset.items.length.toLocaleString('ko-KR');
  const head =
    from === 'honey'
      ? `[편털이] 오늘의 편의점 1+1 꿀템 20개 골라 놨어요 🍯 (매일 바뀌어요)`
      : `[편털이] ${m}월 편의점 1+1·2+1 행사 ${n}개, 한 번에 비교해요 🛒`;
  return `${head}\nCU·GS25·세븐일레븐·이마트24 개당 최저가를 바로 볼 수 있어요.\n👉 ${link}`;
}

/** 편털이 미니앱 링크를 친구에게 공유해요. 토스 밖에서는 브라우저 공유 → 복사로 대체돼요. */
export async function shareApp(dataset: DealDataset, from: ShareFrom): Promise<void> {
  const r = await shareMessage(
    (link) => buildAppShareText(dataset, from, link),
    buildShareDeepLink(`app_${dataset.month}`, from === 'honey' ? 'honey' : 'app'),
  );
  if (r === 'failed') return;
  haptic('success');
  logEvent('app_shared', { method: r, from });
  if (r === 'copied') toast('소개 문구와 링크를 복사했어요');
}
