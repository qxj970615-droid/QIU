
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

export interface Book {
  id: string;
  name: string;
  year: string;
  duration: number;
  countries: string[];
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
