import type { BrandCode, CategoryCode, DealDataset, DealItem, PromoType, RawDeal } from '../../shared/types/deal';
import { extractChosung } from '../../shared/utils/chosung';
import { calcDiscountRate, calcUnitPrice } from '../../shared/utils/price-calc';
import { filterAlcohol, isAlcoholOrAdult } from './alcohol-filter';
import { normalizeKey } from './group-compare';

export const MAX_PRICE = 100_000;
export const BRANDS: BrandCode[] = ['CU', 'GS25', 'SEVEN', 'EMART24'];

export function parsePromo(raw: string): PromoType | null {
  const s = raw.replace(/\s+/g, '').replace('＋', '+');
  if (s === '1+1' || s === '원플러스원') return '1+1';
  if (s === '2+1' || s === '투플러스원') return '2+1';
  return null; // 덤증정·할인 등은 MVP에서 제외
}

// 원천 분류(sourceCategory)가 있으면 그걸 먼저 보고, 없으면 상품명으로 추정해요.
// 상품명은 "제조사)상품명규격" 꼴이라 제조사(나뚜루·2080 등)도 단서가 돼요. 위에서부터 먼저 맞는 것으로 정해요.
const CATEGORY_RULES: [CategoryCode, RegExp][] = [
  ['life', /\d+정$|\d+매|\d+포$|립케어|리들샷|패드\d|오메가|마그네슘|리스테린|가그린|냄새|슬날|탐폰|KF94|KF80|\d+롤|겹|티셔츠|스킨팩|샴푸|린스|컨디셔너|트리트먼트|바디워시|바디로션|핸드크림|치약|칫솔|치실|가글|비누|세제|섬유유연|표백|물티슈|티슈|휴지|화장지|키친타월|생리대|라이너|오버나이트|팬티형|기저귀|면도|건전지|마스크|테이프$|테이프\(|포스트잇|실내건조|세탁|섬유|습기제거|제습|순면|오버나이트|라이너|입는오버|대형\d+P|중형\d+P|소형\d+P|중\d+P|\d+P\(|칫솔모|2080|비타민|루테인|홍삼|앰플|세럼|영양제|유산균|아르기닌|상쾌환|편안활|레모나산|건전지|듀라셀|에너자이저|애묘|애견|고양이|강아지|_H$|_H\b|볼펜|펜$|노트|밴드|로션|클렌징|폼클|선크림|립밤|데오|탈취|방향제|핫팩|우산|양말|스타킹|충전기|케이블|이어폰|라이터|종이컵|위생|세정|헤어|왁스|염색|파스$|파스\d|붙이는|면봉$|면봉\d|화장솜|수세미|고무장갑|봉투|랩$|호일|지퍼백|행주|장갑|베개|슬리퍼|_H$/],
  ['icecream', /아이스|빙과|파인트|콘\d*ml|누가바|메로나|월드콘|싸만코|빵빠레|설레임|투게더|비비빅|폴라포|나뚜루|하겐다즈|빠삐코|돼지바|스크류바|죠스바|브라보콘|더위사냥|쭈쭈바|요맘때|빙수|젤라또|소르베|아맛나|탱크보이|찰떡아이스|옥동자|빵또아|엑셀런트|구구크러스터|바밤바|수박바|캔디바|와일드바디|뽕따|쌍쌍바|부라보|시모나|티코|팥빙|빙빙바|생귤탱귤|붕어|호두마루|녹차마루|체리마루|본젤|끌레도르|라베스트|떡붕|흑당바|모나카|콘$|콘\d|콘\(|아이스바|빙수바/],
  ['drink', /음료|커피|아메리카노|라떼|카페|콜드브루|우유|주스|쥬스|에이드|탄산|사이다|콜라|생수|샘물|워터|에너지|드링크|두유|요구르트|요거트|야쿠르트|프로틴|이온|토닉|스파클링|하이볼|티백|녹차|홍차|보리차|옥수수수염|헛개|비타500|박카스|식혜|수정과|쌍화|매실|아침햇살|밀크티|초코우유|바나나맛|코코아|핫초코|게토레이|포카리|파워에이드|링티|컨디션|여명|숙취|모닝케어|레쓰비|티오피|맥심|칸타타|조지아|펫\s?\d|캔\d*ml|\d+(\.\d+)?\s?(ml|ML|mL|L)\b|\d+(\.\d+)?\s?(ml|ML|mL|L)(\(|\*|x|X|$)|차\d|차$|티$|티\d|제로\d|\d+입?병$|P\d{3}|펫\d|캔\d|\D\d{3}$|베지밀|드링킹|즙|콤부차|논알콜|무알콜|샷\d|병\d/],
  ['food', /도시락|김밥|주먹밥|삼각|샌드위치|버거|햄버거|핫도그|피자|라면|컵면|면\d|큰컵|소컵|사발|우동|짜장|짬뽕|국수|냉면|쌀국수|파스타|스파게티|떡볶이|볶이|즉석|순살|후라이드|닭다리|닭가슴|천하장사|벨큐브|스트링치즈|슬라이스치즈|떡국|낫또|육수|스테이크|장조림|해장국|수제비|호빵|햇반|컵반|덮밥|비빔밥|볶음밥|죽$|죽\d|누룽지|만두|교자|돈까스|돈가스|치킨|너겟|소시지|소세지|후랑크|프랑크|핫바|맛살|크래미|어묵|햄\d|햄$|스팸|참치|리챔|닭가슴살|계란|구운란|달걀|두부|김치|단무지|반찬|카레|짜파|국밥|탕$|탕\d|찌개|스프|수프|미역|콩나물|샐러드|떡$|떡\d|순대|족발|보쌈|훈제|육포|육개장|부대|컵밥|밥$|밥\d|그라탕|브리또|부리또|토스트|베이글|식빵|양념|소스|마요|케찹|케첩|드레싱|조미|간장|고추장|된장|설탕|소금|식용유|오일|시리얼|그래놀라|첵스|콘푸|씨리얼|오트밀|푸딩|요플레|비요뜨|그릭/],
  ['snack', /과자|스낵|칩|간식|초콜릿|초코|캔디|사탕|젤리|구미|껌|쿠키|비스킷|비스켓|크래커|빵|케이크|케익|디저트|마카롱|와플|파이|도넛|츄러스|웨하스|빼빼로|포카|새우깡|꼬북|오징어|땅콩|아몬드|견과|넛츠|팝콘|프레첼|스틱|바$|바\d|양갱|약과|강정|만쥬|타르트|롤$|롤\d|맛동산|홈런볼|에이스|오예스|몽쉘|초코파이|마이쮸|자일리톨|민트|목캔디|츄파|하리보|트롤리|멘토스|사브레|쿠크|콘칩|감자|고구마|칩스|프링글스|도리토스|꼬깔|썬칩|포테토|치토스|육포스낵|오다리|쥐포|버터링|샌드\d|샌드$|칸쵸|오레오|ABC|가나|크런키|킷캣|스니커즈|M&M|투유|쿠앤크|핫브레이크|자유시간|틴캔|\d+g$/],
];

/** 상품명·원천 분류로 카테고리를 정해요. 어디에도 안 맞으면 null */
export function guessCategory(sourceCategory: string | undefined, name: string): CategoryCode | null {
  if (sourceCategory) for (const [code, re] of CATEGORY_RULES) if (re.test(sourceCategory)) return code;
  // 아이스티·아이스커피는 아이스크림이 아니라 음료
  if (/아이스티|아이스커피|아이스아메리카노|아이스라떼/.test(name)) return 'drink';
  if (/팝콘|스위트콘|스윗콘|킷캣|핑거/.test(name)) return 'snack';
  if (/라라스윗|쫀득바|샌드.*\d+ml/i.test(name)) return 'icecream';
  if (/스테이크|닭가슴/.test(name)) return 'food';
  for (const [code, re] of CATEGORY_RULES) if (re.test(name)) return code;
  return null;
}

export function mapCategory(sourceCategory: string | undefined, name: string): CategoryCode {
  // 규칙에 안 걸리는 건 대부분 과자·간식류라 'snack'으로 둬요
  return guessCategory(sourceCategory, name) ?? 'snack';
}

export interface NormalizeReport {
  dataset: DealDataset;
  removedAlcohol: { brand: BrandCode; name: string; matched: string[] }[];
  skipped: { brand: BrandCode; name: string; reason: string }[];
}

export function normalizeDeals(raw: RawDeal[], month: string, updatedAt: string): NormalizeReport {
  const skipped: NormalizeReport['skipped'] = [];
  const { kept, removed } = filterAlcohol(raw);

  const seq: Record<string, number> = {};
  const yyyymm = month.replace('-', '');
  const seen = new Set<string>();
  const items: DealItem[] = [];

  for (const r of kept) {
    const promo = parsePromo(r.promo);
    if (!promo) { skipped.push({ brand: r.brand, name: r.name, reason: `지원하지 않는 행사(${r.promo})` }); continue; }
    if (!Number.isFinite(r.price) || r.price <= 0) { skipped.push({ brand: r.brand, name: r.name, reason: '가격 없음' }); continue; }
    // 편의점 1개 상품이 10만 원을 넘으면 입력 오류(예: "2000"과 "1600"이 붙은 20001600)로 보고 빼요
    if (r.price > MAX_PRICE) { skipped.push({ brand: r.brand, name: r.name, reason: `가격 이상(${r.price.toLocaleString()}원)` }); continue; }
    const name = r.name.trim().replace(/\s+/g, ' ');
    const normalizedKey = normalizeKey(name);
    const dupKey = `${r.brand}|${normalizedKey}|${promo}`;
    if (seen.has(dupKey)) { skipped.push({ brand: r.brand, name, reason: '중복' }); continue; }
    seen.add(dupKey);

    seq[r.brand] = (seq[r.brand] ?? 0) + 1;
    items.push({
      id: `${r.brand}_${yyyymm}_${String(seq[r.brand]).padStart(4, '0')}`,
      brand: r.brand,
      name,
      normalizedKey,
      chosung: extractChosung(name),
      promo,
      category: mapCategory(r.sourceCategory, name),
      originalPrice: Math.round(r.price),
      unitPrice: calcUnitPrice(r.price, promo),
      discountRate: calcDiscountRate(promo),
      ...(r.isHoneyPick ? { isHoneyPick: true } : {}),
      ...(r.startDate && /^\d{4}-\d{2}-\d{2}$/.test(r.startDate) ? { startDate: r.startDate } : {}),
      ...(r.collab?.trim() ? { collab: r.collab.trim() } : {}),
      updatedAt,
    });
  }

  // 꿀템 표시가 하나도 없으면(20개)(편의점 전체 목록을 그대로 넣은 경우) 자동으로 골라요
  if (!items.some((i) => i.isHoneyPick)) for (const i of autoHoneyPicks(items)) i.isHoneyPick = true;

  // 안전장치: 필터 이후에도 주류가 남아 있으면 배포 중단
  const leaked = items.filter((i) => isAlcoholOrAdult(i));
  if (leaked.length) throw new Error(`주류 품목이 데이터셋에 남아 있습니다: ${leaked.map((l) => l.name).join(', ')}`);

  return {
    dataset: { month, totalCount: items.length, items },
    removedAlcohol: removed.map(({ item, matched }) => ({ brand: item.brand, name: item.name, matched })),
    skipped,
  };
}

/**
 * 꿀템 자동 선정: 먹거리(음료·과자·아이스크림·간편식) 1+1 중 정상가 5,000원 이하에서
 * 한 세트에 아끼는 돈(=정상가 1개)이 큰 순서로, 편의점마다 최대 6개, 분류마다 최대 6개씩 모두 20개.
 */
/** 숙취해소·건강 샷은 술자리 연상·약 성격이라 꿀템에서 빼요 */
const HONEY_EXCLUDE = /숙취|컨디션|헛개|노니|슬간생|병100ml|모닝이즈백|모닝케어|천지개벽|내일N|이뮨샷|여명|상쾌환|레디큐|깨수깡|샷\d*ml|비타민|영양/;

export function autoHoneyPicks(items: DealItem[], total = 20, perBrand = 6, maxPrice = 5000): DealItem[] {
  const pool = items
    .filter((i) => i.promo === '1+1' && i.category !== 'life' && i.originalPrice <= maxPrice && !HONEY_EXCLUDE.test(i.name))
    .sort((a, b) => b.originalPrice - a.originalPrice || a.name.localeCompare(b.name));
  const count: Record<string, number> = {};
  const out: DealItem[] = [];
  for (const i of pool) {
    if (out.length >= total) break;
    // 한 편의점·한 분류에 몰리지 않게 (편의점당 perBrand개, 분류당 6개)
    if ((count[i.brand] ?? 0) >= perBrand || (count[i.category] ?? 0) >= 6) continue;
    count[i.brand] = (count[i.brand] ?? 0) + 1;
    count[i.category] = (count[i.category] ?? 0) + 1;
    out.push(i);
  }
  return out;
}
