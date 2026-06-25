import { Category } from '../types';

export const DEFAULT_CATEGORIES: Category[] = [
  // 지출
  { id: 'food', name: '식비', type: 'expense', color: '#E07856', icon: '🍚', builtin: true },
  { id: 'cafe', name: '카페·간식', type: 'expense', color: '#C99063', icon: '☕', builtin: true },
  { id: 'transport', name: '교통', type: 'expense', color: '#7C9EB2', icon: '🚇', builtin: true },
  { id: 'shopping', name: '쇼핑', type: 'expense', color: '#B5719A', icon: '🛍️', builtin: true },
  { id: 'living', name: '생활', type: 'expense', color: '#8FA876', icon: '🏠', builtin: true },
  { id: 'health', name: '의료·건강', type: 'expense', color: '#9B7BB8', icon: '💊', builtin: true },
  { id: 'culture', name: '문화·여가', type: 'expense', color: '#D4A574', icon: '🎬', builtin: true },
  { id: 'education', name: '교육', type: 'expense', color: '#5B8AAE', icon: '📚', builtin: true },
  { id: 'communication', name: '통신', type: 'expense', color: '#A88A6C', icon: '📱', builtin: true },
  { id: 'utility', name: '공과금', type: 'expense', color: '#6B7B8C', icon: '💡', builtin: true },
  { id: 'etc', name: '기타', type: 'expense', color: '#9B8B7A', icon: '📦', builtin: true },
  // 수입
  { id: 'salary', name: '급여', type: 'income', color: '#5B8C5A', icon: '💰', builtin: true },
  { id: 'side', name: '부수입', type: 'income', color: '#7BA679', icon: '✨', builtin: true },
  { id: 'transfer', name: '이체', type: 'income', color: '#A0B89F', icon: '↩️', builtin: true },
];

export const CATEGORY_KEYWORDS: Record<string, string[]> = {
  food: ['식당', '음식', '맛집', '배달', '쿠팡이츠', '배민', '요기요', '김밥', '치킨', '피자', '버거', '국밥', '한식', '중식', '일식', '분식'],
  cafe: ['스타벅스', '커피', '카페', '투썸', '이디야', '메가커피', '컴포즈', '베이커리', '파리바게뜨', '뚜레쥬르', '디저트'],
  transport: ['지하철', '버스', '택시', '카카오T', '우버', '교통카드', '주유', 'SK에너지', 'GS칼텍스', '주차', '톨게이트', '하이패스'],
  shopping: ['쿠팡', '11번가', '지마켓', 'SSG', '무신사', '에이블리', '올리브영', '다이소', '이마트', '백화점', '아울렛'],
  living: ['편의점', 'CU', 'GS25', '세븐일레븐', '이마트24', '마트', '홈플러스', '롯데마트', '생필품'],
  health: ['병원', '약국', '의원', '치과', '한의원', '의료'],
  culture: ['영화', 'CGV', '메가박스', '롯데시네마', '넷플릭스', '유튜브', '디즈니', '왓챠', '티빙', '쿠팡플레이', '공연', '전시'],
  education: ['학원', '인강', '서점', '교보문고', '예스24', '알라딘', '강의'],
  communication: ['SKT', 'KT', 'LG U+', '통신', '인터넷'],
  utility: ['전기', '가스', '수도', '관리비', '공과금'],
  salary: ['급여', '월급', '상여', '보너스'],
  side: ['이자', '환급', '입금'],
};
