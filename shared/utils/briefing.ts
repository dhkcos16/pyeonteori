import type { BrandCode, DealDataset, DealItem } from '../types/deal';
import { calcSets } from './price-calc';

/** 음성으로 읽을 때 쓰는 편의점 이름 (영문 약자를 한글 발음으로) */
export const BRAND_SPOKEN: Record<BrandCode, string> = {
  CU: '씨유',
  GS25: '지에스이십오',
  SEVEN: '세븐일레븐',
  EMART24: '이마트이십사',
};

const DIGITS = ['', '일', '이', '삼', '사', '오', '육', '칠', '팔', '구'];
const SMALL = ['', '십', '백', '천'];
const NATIVE_COUNT = ['', '한', '두', '세', '네', '다섯', '여섯', '일곱', '여덟', '아홉', '열'];
const ORDINAL = ['', '첫째', '둘째', '셋째', '넷째', '다섯째', '여섯째', '일곱째', '여덟째', '아홉째', '열째'];

/** 0 이상 1억 미만 정수를 한자어 수사로 (1800 → "천팔백", 12500 → "만이천오백") */
export function koreanNumber(n: number): string {
  n = Math.floor(n);
  if (n === 0) return '영';
  if (n < 0 || n >= 1e8) return String(n);
  const four = (x: number) => {
    let s = '';
    for (let i = 3; i >= 0; i--) {
      const d = Math.floor(x / 10 ** i) % 10;
      if (d === 0) continue;
      s += (d === 1 && i > 0 ? '' : DIGITS[d]) + SMALL[i];
    }
    return s;
  };
  const man = Math.floor(n / 10000);
  const rest = n % 10000;
  return (man ? (man === 1 ? '' : four(man)) + '만' : '') + four(rest);
}

export const spokenWon = (n: number) => `${koreanNumber(n)}원`;

/** 꿀템 TOP: 1+1 꿀템 우선, 한 세트에 아끼는 금액 큰 순 (꿀템 탭과 같은 기준). 꿀템이 모자라면 일반 1+1로 채움 */
export function pickBriefingItems(items: DealItem[], count = 5): DealItem[] {
  const saving = (d: DealItem) => calcSets(d.originalPrice, d.promo, 1).promoSaving;
  const sorted = items.filter((d) => d.promo === '1+1').sort((a, b) => saving(b) - saving(a));
  const honey = sorted.filter((d) => d.isHoneyPick);
  const rest = sorted.filter((d) => !d.isHoneyPick);
  return [...honey, ...rest].slice(0, count);
}

export interface Briefing {
  month: string;
  /** 화면에 보여줄 글 (숫자·편의점 이름 그대로) */
  text: string;
  /** ElevenLabs에 보낼 대본 (숫자·약자를 한글 발음으로) */
  speech: string;
  itemIds: string[];
}

const BRAND_LABEL: Record<BrandCode, string> = { CU: 'CU', GS25: 'GS25', SEVEN: '세븐일레븐', EMART24: '이마트24' };
const ORDINAL_NUM = (i: number) => `${i}위`;

/** 매달 한 번 ElevenLabs로 읽힐 30초 남짓의 브리핑 대본 */
export function buildBriefing(dataset: DealDataset, count = 5): Briefing {
  count = Math.min(count, 10);
  const m = Number(dataset.month.slice(5));
  const items = pickBriefingItems(dataset.items, count);
  const write = (spoken: boolean) => {
    const num = spoken ? koreanNumber : String;
    const money = spoken ? spokenWon : (n: number) => `${n.toLocaleString('ko-KR')}원`;
    const brand = spoken ? BRAND_SPOKEN : BRAND_LABEL;
    const lines = [`편털이 ${num(m)}월 꿀템 브리핑이에요.`];
    if (items.length === 0) {
      lines.push('이번 달은 1+1 행사 상품이 아직 없어요. 다음 업데이트를 기다려 주세요.');
    } else {
      lines.push(`이번 달 ${spoken ? '일플러스일' : '1+1'} 가성비 꿀템 ${NATIVE_COUNT[items.length]} 개를 알려드릴게요.`);
      items.forEach((d, i) => {
        const saving = calcSets(d.originalPrice, d.promo, 1).promoSaving;
        lines.push(`${spoken ? ORDINAL[i + 1] : ORDINAL_NUM(i + 1)}, ${brand[d.brand]} ${d.name}. 하나에 ${money(d.unitPrice)}꼴이고, 두 개 사면 ${money(saving)} 아껴요.`);
      });
    }
    lines.push('같은 상품이 어디서 제일 싼지는 꿀템 비교 탭에서 확인해 보세요.');
    return lines.join(spoken ? ' ' : '\n');
  };
  return { month: dataset.month, text: write(false), speech: write(true), itemIds: items.map((d) => d.id) };
}
