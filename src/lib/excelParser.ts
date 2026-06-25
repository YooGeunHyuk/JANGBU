import * as XLSX from 'xlsx';
import { File } from 'expo-file-system';
import { Transaction, TransactionType } from '../types';
import { CATEGORY_KEYWORDS } from './categories';

export interface ParsedRow {
  date: string; // YYYY-MM-DD
  amount: number;
  type: TransactionType;
  memo: string;
  category: string;
  source: string;
}

export interface ParseResult {
  rows: ParsedRow[];
  detectedFormat: string;
  totalRows: number;
  skipped: number;
}

function inferCategory(memo: string): string {
  const text = memo ?? '';
  for (const [catId, keywords] of Object.entries(CATEGORY_KEYWORDS)) {
    for (const kw of keywords) {
      if (text.includes(kw)) return catId;
    }
  }
  return 'etc';
}

function normalizeDate(value: any): string | null {
  if (value == null || value === '') return null;
  // 엑셀 serial number
  if (typeof value === 'number') {
    const d = XLSX.SSF.parse_date_code(value);
    if (!d) return null;
    const yyyy = String(d.y).padStart(4, '0');
    const mm = String(d.m).padStart(2, '0');
    const dd = String(d.d).padStart(2, '0');
    return `${yyyy}-${mm}-${dd}`;
  }
  const s = String(value).trim();
  // YYYY-MM-DD, YYYY.MM.DD, YYYY/MM/DD 또는 시간 포함
  const m = s.match(/(\d{4})[.\-/](\d{1,2})[.\-/](\d{1,2})/);
  if (m) {
    return `${m[1]}-${m[2].padStart(2, '0')}-${m[3].padStart(2, '0')}`;
  }
  return null;
}

function parseAmount(value: any): number | null {
  if (value == null || value === '') return null;
  if (typeof value === 'number') return Math.abs(Math.round(value));
  const s = String(value).replace(/[,\s원₩]/g, '').replace(/[()]/g, '');
  const n = parseFloat(s);
  if (isNaN(n)) return null;
  return Math.abs(Math.round(n));
}

function findHeaderRow(rows: any[][]): { headerIdx: number; map: Record<string, number> } | null {
  const keywords: Record<string, RegExp[]> = {
    date: [/날짜|일자|거래일|승인일/],
    amount: [/금액|거래금액|이용금액|승인금액|출금|입금/],
    memo: [/내용|적요|가맹점|상호|거래내역|메모/],
    type: [/구분|타입|유형|입출금|거래구분/],
    withdraw: [/출금|출금액/],
    deposit: [/입금|입금액/],
  };

  for (let i = 0; i < Math.min(rows.length, 20); i++) {
    const row = rows[i];
    if (!row || row.length < 2) continue;
    const map: Record<string, number> = {};
    let matched = 0;
    row.forEach((cell, idx) => {
      const text = String(cell ?? '').trim();
      if (!text) return;
      for (const [key, patterns] of Object.entries(keywords)) {
        if (map[key] !== undefined) continue;
        if (patterns.some((p) => p.test(text))) {
          map[key] = idx;
          matched++;
        }
      }
    });
    // 날짜 + (금액 or 입출금)이 있으면 헤더로 인정
    if (map.date !== undefined && (map.amount !== undefined || map.withdraw !== undefined || map.deposit !== undefined)) {
      return { headerIdx: i, map };
    }
    if (matched >= 3) return { headerIdx: i, map };
  }
  return null;
}

function detectFormat(filename: string, sheetName: string): string {
  const name = (filename + ' ' + sheetName).toLowerCase();
  if (name.includes('뱅크샐러드') || name.includes('banksalad')) return 'banksalad';
  if (name.includes('신한')) return 'shinhan';
  if (name.includes('국민') || name.includes('kb')) return 'kb';
  if (name.includes('삼성카드')) return 'samsung';
  if (name.includes('현대카드')) return 'hyundai';
  if (name.includes('카카오')) return 'kakao';
  if (name.includes('토스')) return 'toss';
  return 'generic';
}

export async function parseExcelFile(fileUri: string, fileName: string): Promise<ParseResult> {
  const file = new File(fileUri);
  const b64 = await file.base64();
  const wb = XLSX.read(b64, { type: 'base64', cellDates: false });

  const sheetName = wb.SheetNames[0];
  const sheet = wb.Sheets[sheetName];
  const rows: any[][] = XLSX.utils.sheet_to_json(sheet, { header: 1, raw: true, defval: '' }) as any[][];
  const detectedFormat = detectFormat(fileName, sheetName);

  const header = findHeaderRow(rows);
  if (!header) {
    return { rows: [], detectedFormat, totalRows: rows.length, skipped: rows.length };
  }

  const parsed: ParsedRow[] = [];
  let skipped = 0;

  for (let i = header.headerIdx + 1; i < rows.length; i++) {
    const r = rows[i];
    if (!r || r.every((c) => c === '' || c == null)) {
      skipped++;
      continue;
    }
    const dateRaw = header.map.date !== undefined ? r[header.map.date] : null;
    const date = normalizeDate(dateRaw);
    if (!date) {
      skipped++;
      continue;
    }

    let amount: number | null = null;
    let type: TransactionType = 'expense';

    if (header.map.withdraw !== undefined || header.map.deposit !== undefined) {
      const w = header.map.withdraw !== undefined ? parseAmount(r[header.map.withdraw]) : 0;
      const d = header.map.deposit !== undefined ? parseAmount(r[header.map.deposit]) : 0;
      if (w && w > 0) {
        amount = w;
        type = 'expense';
      } else if (d && d > 0) {
        amount = d;
        type = 'income';
      }
    } else if (header.map.amount !== undefined) {
      const raw = r[header.map.amount];
      amount = parseAmount(raw);
      // 음수면 지출, 양수면 수입으로 추정 (뱅크샐러드 스타일)
      if (typeof raw === 'number' && raw > 0) type = 'income';
      else if (typeof raw === 'string' && raw.includes('-')) type = 'expense';
      // 카드 명세는 보통 모두 지출
      if (detectedFormat.includes('card') || detectedFormat === 'samsung' || detectedFormat === 'hyundai') {
        type = 'expense';
      }
    }

    if (header.map.type !== undefined) {
      const typeText = String(r[header.map.type] ?? '').trim();
      if (typeText.includes('입금') || typeText.includes('수입') || typeText.includes('입출+')) type = 'income';
      else if (typeText.includes('출금') || typeText.includes('지출') || typeText.includes('입출-')) type = 'expense';
    }

    if (!amount || amount <= 0) {
      skipped++;
      continue;
    }

    const memo = header.map.memo !== undefined ? String(r[header.map.memo] ?? '').trim() : '';
    const category = inferCategory(memo);

    parsed.push({
      date,
      amount,
      type,
      memo,
      category,
      source: detectedFormat,
    });
  }

  return { rows: parsed, detectedFormat, totalRows: rows.length, skipped };
}
