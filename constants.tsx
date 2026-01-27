
import { CategoryType, CategoryConfig, Currency, PackingTemplate } from './types';

export const CURRENCIES: Currency[] = [
  { code: 'CNY', symbol: '¥', name: '人民币', defaultRate: 1 },
  { code: 'USD', symbol: '$', name: '美元', defaultRate: 7.24 },
  { code: 'JPY', symbol: '¥', name: '日元', defaultRate: 0.048 },
  { code: 'EUR', symbol: '€', name: '欧元', defaultRate: 7.85 },
  { code: 'KRW', symbol: '₩', name: '韩元', defaultRate: 0.0054 },
  { code: 'GBP', symbol: '£', name: '英镑', defaultRate: 9.15 },
  { code: 'AUD', symbol: 'A$', name: '澳元', defaultRate: 4.78 },
  { code: 'CAD', symbol: 'C$', name: '加元', defaultRate: 5.35 },
  { code: 'THB', symbol: '฿', name: '泰铢', defaultRate: 0.21 },
  { code: 'SGD', symbol: 'S$', name: '新币', defaultRate: 5.42 },
  { code: 'HKD', symbol: 'HK$', name: '港币', defaultRate: 0.92 },
  { code: 'TWD', symbol: 'NT$', name: '台币', defaultRate: 0.23 },
  { code: 'MYR', symbol: 'RM', name: '林吉特', defaultRate: 1.55 },
  { code: 'VND', symbol: '₫', name: '越南盾', defaultRate: 0.00029 },
  { code: 'IDR', symbol: 'Rp', name: '印尼盾', defaultRate: 0.00046 },
  { code: 'CHF', symbol: 'CHF', name: '瑞郎', defaultRate: 8.25 },
  { code: 'NZD', symbol: 'NZ$', name: '纽币', defaultRate: 4.32 },
  { code: 'RUB', symbol: '₽', name: '卢布', defaultRate: 0.078 },
  { code: 'AED', symbol: 'د.إ', name: '迪拉姆', defaultRate: 1.97 },
  { code: 'TRY', symbol: '₺', name: '里拉', defaultRate: 0.22 },
  { code: 'PHP', symbol: '₱', name: '比索', defaultRate: 0.13 },
  { code: 'MXN', symbol: '$', name: '墨币', defaultRate: 0.42 },
  { code: 'BRL', symbol: 'R$', name: '雷亚尔', defaultRate: 1.45 },
  { code: 'SEK', symbol: 'kr', name: '克朗', defaultRate: 0.69 },
  { code: 'NOK', symbol: 'kr', name: '挪威克朗', defaultRate: 0.68 },
  { code: 'DKK', symbol: 'kr', name: '丹麦克朗', defaultRate: 1.05 },
  { code: 'PLN', symbol: 'zł', name: '兹罗提', defaultRate: 1.82 },
  { code: 'HUF', symbol: 'Ft', name: '福林', defaultRate: 0.02 },
  { code: 'CZK', symbol: 'Kč', name: '捷克克朗', defaultRate: 0.31 },
  { code: 'ILS', symbol: '₪', name: '谢克尔', defaultRate: 1.95 },
  { code: 'SAR', symbol: 'SR', name: '沙特里亚尔', defaultRate: 1.93 },
  { code: 'INR', symbol: '₹', name: '卢比', defaultRate: 0.087 },
  { code: 'EGP', symbol: 'E£', name: '埃镑', defaultRate: 0.15 },
  { code: 'ZAR', symbol: 'R', name: '兰特', defaultRate: 0.41 },
  { code: 'MVR', symbol: 'Rf', name: '卢菲亚', defaultRate: 0.47 },
  { code: 'MOP', symbol: 'MOP$', name: '澳元', defaultRate: 0.90 },
  { code: 'ISK', symbol: 'kr', name: '冰岛克朗', defaultRate: 0.052 },
  { code: 'MAD', symbol: 'DH', name: '迪拉姆', defaultRate: 0.72 },
  { code: 'ARS', symbol: '$', name: '披索', defaultRate: 0.0086 },
  { code: 'CLP', symbol: '$', name: '披索', defaultRate: 0.0075 },
  { code: 'PEN', symbol: 'S/', name: '索尔', defaultRate: 1.94 },
  { code: 'COP', symbol: '$', name: '披索', defaultRate: 0.0018 },
  { code: 'KES', symbol: 'KSh', name: '先令', defaultRate: 0.056 },
  { code: 'QAR', symbol: 'QR', name: '里亚尔', defaultRate: 1.99 },
  { code: 'KWD', symbol: 'KD', name: '第纳尔', defaultRate: 23.5 },
  { code: 'LKR', symbol: 'Rs', name: '卢比', defaultRate: 0.024 },
  { code: 'NPR', symbol: 'Rs', name: '卢比', defaultRate: 0.054 },
  { code: 'PKR', symbol: 'Rs', name: '卢比', defaultRate: 0.026 },
  { code: 'BHD', symbol: 'BD', name: '第纳尔', defaultRate: 19.2 },
  { code: 'KZT', symbol: '₸', name: '坚戈', defaultRate: 0.015 },
  // 新增货币
  { code: 'LAK', symbol: '₭', name: '基普', defaultRate: 0.00034 },
  { code: 'KHR', symbol: '៛', name: '瑞尔', defaultRate: 0.0018 },
  { code: 'MNT', symbol: '₮', name: '图格里克', defaultRate: 0.0021 },
  { code: 'FJD', symbol: 'FJ$', name: '斐济元', defaultRate: 3.25 },
  { code: 'TZS', symbol: 'TSh', name: '坦桑尼亚先令', defaultRate: 0.0028 },
];

export const CATEGORIES: Record<CategoryType, CategoryConfig> = {
  '餐饮': {
    icon: '🍜',
    subCategories: ['早餐', '午餐', '晚餐', '零食饮料', '夜宵', '其他'],
  },
  '交通': {
    icon: '✈️',
    subCategories: ['飞机', '火车', '市内交通', '租车/打车', '其他'],
  },
  '住宿': {
    icon: '🏨',
    subCategories: ['酒店', '民宿', '青旅', '营地', '其他'],
  },
  '购物': {
    icon: '🛍️',
    subCategories: ['服饰', '化妆品', '纪念品', '超市', '数码', '药店', '其他'],
  },
  '玩乐': {
    icon: '🎡',
    subCategories: ['门票', '演出', '玩乐项目', '按摩SPA', '其他'],
  },
  '其他': {
    icon: '📦',
    subCategories: ['保险', '电话卡', '签证费', '杂费', '小费', '其他'],
  },
};

export const COUNTRIES = [
  { name: '中国', currency: 'CNY', continent: '亚洲' },
  { name: '日本', currency: 'JPY', continent: '亚洲' },
  { name: '泰国', currency: 'THB', continent: '亚洲' },
  { name: '韩国', currency: 'KRW', continent: '亚洲' },
  { name: '新加坡', currency: 'SGD', continent: '亚洲' },
  { name: '中国香港', currency: 'HKD', continent: '亚洲' },
  { name: '中国澳门', currency: 'MOP', continent: '亚洲' },
  { name: '中国台湾', currency: 'TWD', continent: '亚洲' },
  { name: '马来西亚', currency: 'MYR', continent: '亚洲' },
  { name: '越南', currency: 'VND', continent: '亚洲' },
  { name: '印度尼西亚', currency: 'IDR', continent: '亚洲' },
  { name: '菲律宾', currency: 'PHP', continent: '亚洲' },
  { name: '老挝', currency: 'LAK', continent: '亚洲' },
  { name: '柬埔寨', currency: 'KHR', continent: '亚洲' },
  { name: '哈萨克斯坦', currency: 'KZT', continent: '亚洲' },
  { name: '蒙古', currency: 'MNT', continent: '亚洲' },
  { name: '巴基斯坦', currency: 'PKR', continent: '亚洲' },
  { name: '阿联酋', currency: 'AED', continent: '亚洲' },
  { name: '沙特阿拉伯', currency: 'SAR', continent: '亚洲' },
  { name: '卡塔尔', currency: 'QAR', continent: '亚洲' },
  { name: '科威特', currency: 'KWD', continent: '亚洲' },
  { name: '以色列', currency: 'ILS', continent: '亚洲' },
  { name: '印度', currency: 'INR', continent: '亚洲' },
  { name: '斯里兰卡', currency: 'LKR', continent: '亚洲' },
  { name: '尼泊尔', currency: 'NPR', continent: '亚洲' },
  { name: '马尔代夫', currency: 'MVR', continent: '亚洲' },
  
  { name: '英国', currency: 'GBP', continent: '欧洲' },
  { name: '法国', currency: 'EUR', continent: '欧洲' },
  { name: '德国', currency: 'EUR', continent: '欧洲' },
  { name: '意大利', currency: 'EUR', continent: '欧洲' },
  { name: '葡萄牙', currency: 'EUR', continent: '欧洲' },
  { name: '比利时', currency: 'EUR', continent: '欧洲' },
  { name: '芬兰', currency: 'EUR', continent: '欧洲' },
  { name: '爱尔兰', currency: 'EUR', continent: '欧洲' },
  { name: '波兰', currency: 'PLN', continent: '欧洲' },
  { name: '捷克', currency: 'CZK', continent: '欧洲' },
  { name: '匈牙利', currency: 'HUF', continent: '欧洲' },
  { name: '瑞士', currency: 'CHF', continent: '欧洲' },
  { name: '西班牙', currency: 'EUR', continent: '欧洲' },
  { name: '荷兰', currency: 'EUR', continent: '欧洲' },
  { name: '希腊', currency: 'EUR', continent: '欧洲' },
  { name: '克罗地亚', currency: 'EUR', continent: '欧洲' },
  { name: '冰岛', currency: 'ISK', continent: '欧洲' },
  { name: '挪威', currency: 'NOK', continent: '欧洲' },
  { name: '瑞典', currency: 'SEK', continent: '欧洲' },
  { name: '丹麦', currency: 'DKK', continent: '欧洲' },
  { name: '奥地利', currency: 'EUR', continent: '欧洲' },
  { name: '俄罗斯', currency: 'RUB', continent: '欧洲' },
  { name: '土耳其', currency: 'TRY', continent: '欧洲' },

  { name: '美国', currency: 'USD', continent: '北美洲' },
  { name: '加拿大', currency: 'CAD', continent: '北美洲' },
  { name: '墨西哥', currency: 'MXN', continent: '北美洲' },
  { name: '古巴', currency: 'USD', continent: '北美洲' },
  { name: '巴拿马', currency: 'USD', continent: '北美洲' },
  { name: '哥斯达黎加', currency: 'USD', continent: '北美洲' },

  { name: '巴西', currency: 'BRL', continent: '南美洲' },
  { name: '阿根廷', currency: 'ARS', continent: '南美洲' },
  { name: '秘鲁', currency: 'PEN', continent: '南美洲' },
  { name: '哥伦比亚', currency: 'COP', continent: '南美洲' },
  { name: '智利', currency: 'CLP', continent: '南美洲' },
  { name: '厄瓜多尔', currency: 'USD', continent: '南美洲' },

  { name: '澳大利亚', currency: 'AUD', continent: '大洋洲' },
  { name: '新西兰', currency: 'NZD', continent: '大洋洲' },
  { name: '斐济', currency: 'FJD', continent: '大洋洲' },
  { name: '帕劳', currency: 'USD', continent: '大洋洲' },

  { name: '埃及', currency: 'EGP', continent: '非洲' },
  { name: '南非', currency: 'ZAR', continent: '非洲' },
  { name: '摩洛哥', currency: 'MAD', continent: '非洲' },
  { name: '肯尼亚', currency: 'KES', continent: '非洲' },
  { name: '坦桑尼亚', currency: 'TZS', continent: '非洲' },
  { name: '突尼斯', currency: 'USD', continent: '非洲' },
];

export const DEFAULT_PACKING_TEMPLATES: PackingTemplate[] = [
  {
    tagName: '国际旅行',
    items: [
      '护照及有效签证', '身份证(国内中转)', '多币种信用卡/双币卡', '外币现金(少量应急)', '全球转换插头', '多口快充头', '充电线(多条)', '移动电源(2万毫安内)', '环球流量卡/随身WiFi', '国际旅行保险单(纸质)', '酒店及机票预订单', '离线地图/Google Maps', '在线翻译APP', '长途降噪耳机', '机舱充气枕/眼罩/耳塞', '折叠拖鞋', '换洗内衣裤(5套+)', '速干袜(3-5双)', '洗漱套装(100ml内)', '折叠晴雨伞', '常备药(感冒/消炎/止泻)', '消毒湿巾/免洗洗手液'
    ]
  },
  {
    tagName: '国内旅行',
    items: [
      '身份证原件', '驾驶证(如租车)', '智能手机(必带)', '移动电源/充电头', '充电数据线', '舒适走路鞋', '当季衣物(3套)', '睡衣/家居服', '内衣裤及袜', '牙刷/小样牙膏', '毛巾/干发帽', '面霜/防晒霜', '指甲刀/便携镜', '折叠雨伞', '保湿喷雾/面膜', '常用药品(创可贴/肠胃)', '保温杯/空水瓶', '帆布袋/备用袋', '有声书/视频会员', '本地健康码/乘车码', '预定类APP'
    ]
  },
  {
    tagName: '徒步',
    items: [
      '专业徒步鞋/登山鞋', '快干排汗内衣', '防风防雨冲锋衣', '抓绒保暖层', '吸湿排汗徒步袜', '登山包(带防雨罩)', '碳纤维/铝合金登山杖', '头灯(含备用电池)', '离线轨迹/北斗定位', '指南针/防水地图', '急救包(碘伏/纱布)', '求生口哨', '打火机/防水火柴', '过滤水壶/净水片', '压缩干粮/牛肉干', '路书/海拔图', '防晒帽/魔术头巾', '防滑手套', '墨镜(防紫外线)', '护膝', '垃圾袋(无痕山林)', '便携折叠刀'
    ]
  },
  {
    tagName: '越野跑',
    items: [
      '越野跑鞋(抓地力强)', '补给背心/越野包', '软水壶(500ml*2)', '水袋包(1.5L)', '强制装备包', '折叠轻量头灯', '备用头灯/电池', '太空急救毯', '能量胶(每小时1支)', '盐丸/电解质片', '号码布扣/腰带', 'GPS运动手表', '手机(含离线地图)', '全密封防水雨衣', '保暖长袖/压缩衣', '越野跑袜(防磨损)', '太阳帽/遮阳镜', '防磨膏/凡士林', '止疼药/创可贴', '一次性雨衣', '垃圾收纳袋'
    ]
  },
  {
    tagName: '滑雪',
    items: [
      '单板/双板(及固定器)', '滑雪鞋(内胆烘干)', '滑雪杖', '滑雪头盔(保护首位)', '防雾双层雪镜', '防水滑雪服', '防水滑雪裤', '长袖速干排汗层', '抓绒/羽绒保暖层', '加长滑雪袜', '防水滑雪手套', '护臀/护膝(单板必备)', '护脸/围脖(防风)', '高倍数防晒霜', '滋润唇膏', '暖宝宝/暖脚贴', '雪板调节工具', '雪票挂件/卡包', '滑雪包/托运袋', '速干擦板巾', '运动护具'
    ]
  },
  {
    tagName: '潜水',
    items: [
      '潜水电脑表(关键)', '潜水面镜(已除雾)', '呼吸管', '湿式潜水衣(3mm/5mm)', '调节器套装', 'BCD(浮力调节器)', '潜水蹼(调整/套脚)', '潜水靴/潜水袜', '水母衣(防刮伤)', '象拔(SMB)/线轮', '水下潜水灯', '水下相机及防水壳', '潜水日志本', '潜水证原件(OW/AOW)', '流钩(强流区必备)', '防雾喷剂', '叮叮棒/指北针', '密封防水箱/包', '备用O-ring套装', '环保防晒霜', '水下书写板'
    ]
  }
];
