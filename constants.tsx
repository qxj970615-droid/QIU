
import { CategoryType, CategoryConfig, Currency } from './types';

export const CURRENCIES: Currency[] = [
  { code: 'CNY', symbol: '¥', name: '人民币', defaultRate: 1 },
  { code: 'USD', symbol: '$', name: '美元', defaultRate: 7.24 },
  { code: 'JPY', symbol: '¥', name: '日元', defaultRate: 0.048 },
  { code: 'EUR', symbol: '€', name: '欧元', defaultRate: 7.82 },
  { code: 'KRW', symbol: '₩', name: '韩元', defaultRate: 0.0053 },
  { code: 'GBP', symbol: '£', name: '英镑', defaultRate: 9.12 },
  { code: 'AUD', symbol: 'A$', name: '澳元', defaultRate: 4.75 },
];

export const CATEGORIES: Record<CategoryType, CategoryConfig> = {
  '餐饮': {
    icon: '🍜',
    subCategories: ['早餐', '午餐', '晚餐', '零食饮料', '夜宵'],
  },
  '交通': {
    icon: '✈️',
    subCategories: ['飞机', '火车', '市内交通', '租车/打车'],
    platforms: ['携程', '飞猪', '同程', '12306', '官网', '其他'],
  },
  '住宿': {
    icon: '🏨',
    subCategories: ['酒店', '民宿', '青旅'],
    platforms: ['Booking', 'Agoda', '携程', '飞猪', '同程', '其他'],
  },
  '购物': {
    icon: '🛍️',
    subCategories: ['服饰', '化妆品', '纪念品', '超市'],
  },
  '门票': {
    icon: '🎟️',
    subCategories: ['景区', '博物馆', '演出'],
  },
  '其他': {
    icon: '📦',
    subCategories: ['保险', '电话卡', '签证费', '杂费'],
  },
};

export const COUNTRIES = [
  { name: '中国', currency: 'CNY' },
  { name: '美国', currency: 'USD' },
  { name: '日本', currency: 'JPY' },
  { name: '欧洲', currency: 'EUR' },
  { name: '韩国', currency: 'KRW' },
  { name: '英国', currency: 'GBP' },
  { name: '澳大利亚', currency: 'AUD' },
];
