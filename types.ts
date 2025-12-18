
export type CurrencyCode = 'CNY' | 'USD' | 'JPY' | 'EUR' | 'KRW' | 'GBP' | 'AUD';

export interface Currency {
  code: CurrencyCode;
  symbol: string;
  name: string;
  defaultRate: number; // Against CNY
}

export interface ExchangeEntry {
  amount: number;
  rate: number;
}

export interface Book {
  id: string;
  name: string;
  countries: string[];
  isArchived: boolean;
  currencies: Record<string, number>; // Code -> Rate
  createdAt: number;
}

export type CategoryType = '餐饮' | '交通' | '住宿' | '购物' | '门票' | '其他';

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
