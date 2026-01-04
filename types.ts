export type CurrencyCode = 
  | 'CNY' | 'USD' | 'JPY' | 'EUR' | 'KRW' | 'GBP' | 'AUD' | 'CAD' | 'THB' | 'SGD' 
  | 'HKD' | 'TWD' | 'MYR' | 'VND' | 'IDR' | 'PHP' | 'AED' | 'RUB' | 'BRL' | 'MXN' 
  | 'EGP' | 'ZAR' | 'TRY' | 'NZD' | 'ILS' | 'SAR' | 'INR' | 'ARS' | 'CLP' | 'PEN' 
  | 'COP' | 'ISK' | 'MAD' | 'KES' | 'MVR' | 'CHF' | 'SEK' | 'NOK' | 'DKK' | 'PLN' 
  | 'HUF' | 'CZK' | 'KZT' | 'MOP' | 'LKR' | 'NPR' | 'PKR' | 'QAR' | 'KWD' | 'BHD';

export interface Currency {
  code: CurrencyCode;
  symbol: string;
  name: string;
  defaultRate: number; // Against CNY
}

export interface ExchangeEntry {
  id: string;
  amount: number;
  rate: number;
  date: string;
}

export interface ChecklistItem {
  id: string;
  text: string;
  checked: boolean;
}

export interface Flight {
  id: string;
  flightNo: string;
  from: string;
  to: string;
  time: string; // YYYY-MM-DDTHH:mm (Departure)
  arrivalTime?: string; // YYYY-MM-DDTHH:mm
}

export interface RaceInfo {
  group: string;
  distance: string;
  elevation: string;
  date: string;
}

export interface Accommodation {
  id: string;
  name: string;
  address: string;
  dateRange: string;
}

export interface Book {
  id: string;
  name: string;
  startDate: string; // ISO format: YYYY-MM-DD
  duration: number;
  countries: string[];
  tags: string[];
  checklist: ChecklistItem[];
  flights?: Flight[];
  raceInfo?: RaceInfo;
  accommodations?: Accommodation[];
  isArchived: boolean;
  currencies: Record<string, number>; // Code -> Current Average Rate
  exchangeHistory?: Record<string, ExchangeEntry[]>; // Code -> Array of entries
  createdAt: number;
}

export type CategoryType = '餐饮' | '交通' | '住宿' | '购物' | '玩乐' | '其他';

export type PaymentMethod = '信用卡' | '现金' | '其他';

export interface Expense {
  id: string;
  bookId: string;
  date: string;
  category: CategoryType;
  subCategory?: string;
  platform?: string;
  amount: number;
  currency: CurrencyCode;
  rate: number;
  skipRate: boolean;
  paymentMethod: PaymentMethod;
  remark: string;
}

export interface CategoryConfig {
  icon: string;
  subCategories?: string[];
  platforms?: string[];
}

export interface PackingTemplate {
  tagName: string;
  items: string[];
}