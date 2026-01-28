
import React, { useState, useEffect, useMemo, useRef } from 'react';
import { 
  Settings, Plus, History as HistoryIcon, Calculator, ChevronRight, ChevronDown,
  Check, Trash2, X, Archive, CreditCard, Banknote, MoreHorizontal, ChevronLeft,
  ArrowRight, ArrowRightLeft, RefreshCw, Smartphone, Bus, Ship, Hotel,
  Layers, ChevronUp, Filter, Wallet, Download, Upload, Menu, Briefcase, 
  BookOpen, Calendar, Clock, MapPin, Map, Compass, Clock3, Zap, Edit2, 
  ListChecks, Tag as TagIcon, Plane, Home, Trophy, Navigation, TrainFront, 
  PlusCircle, SortAsc, SortDesc, Coins, Package, Layout, PieChart,
  Mountain, Waves, Snowflake, Globe, ArrowDownNarrowWide, ArrowUpWideNarrow 
} from 'lucide-react';
import { Book, Expense, CategoryType, CurrencyCode, PaymentMethod, ExchangeEntry, PackingTemplate, ChecklistItem, Flight, RaceInfo, Accommodation, TransportType } from './types';
import { CURRENCIES, CATEGORIES, COUNTRIES, DEFAULT_PACKING_TEMPLATES } from './constants';

// --- Helpers ---

const getDaysDiff = (dateStr: string) => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const target = new Date(dateStr);
  target.setHours(0, 0, 0, 0);
  const diffTime = target.getTime() - today.getTime();
  return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
};

const getTripStatus = (book: Book) => {
  const daysUntilStart = getDaysDiff(book.startDate);
  if (daysUntilStart > 0) return { type: 'UPCOMING', value: daysUntilStart };
  const currentDay = Math.abs(daysUntilStart) + 1;
  if (currentDay <= book.duration) return { type: 'ONGOING', value: currentDay };
  return { type: 'PAST', value: Math.abs(daysUntilStart + book.duration - 1) };
};

// 格式化日期为 YYYY-MM-DD (本地时间)
const formatDateLocal = (date: Date) => {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

const TAG_COLOR_MAP: Record<string, string> = {
  '越野跑': 'bg-orange-100 border-orange-200/50',
  '滑雪': 'bg-cyan-100 border-cyan-200/50',
  '潜水': 'bg-blue-100 border-blue-200/50',
  '徒步': 'bg-emerald-100 border-emerald-200/50',
  '国内旅行': 'bg-slate-100 border-slate-200/50',
  '国外旅行': 'bg-indigo-100 border-indigo-200/50',
};

const TAG_TEXT_COLOR_MAP: Record<string, string> = {
  '越野跑': 'text-orange-700',
  '滑雪': 'text-cyan-700',
  '潜水': 'text-blue-700',
  '徒步': 'text-emerald-700',
  '国内旅行': 'text-slate-700',
  '国外旅行': 'text-indigo-700',
};

// 根据标签获取对应的图标
const getTagIconElement = (tags: string[], isActive: boolean) => {
  const primaryTag = tags[0];
  const size = 18;
  const className = isActive ? "text-white" : "text-orange-500";

  switch (primaryTag) {
    case '越野跑': return <Trophy size={size} className={className} />;
    case '滑雪': return <Snowflake size={size} className={className} />;
    case '潜水': return <Waves size={size} className={className} />;
    case '徒步': return <Mountain size={size} className={className} />;
    case '国内旅行': return <MapPin size={size} className={className} />;
    case '国外旅行': return <Globe size={size} className={className} />;
    default: return <Compass size={size} className={className} />;
  }
};

// --- Calendar View Component ---

function CalendarPage({ books, expenses }: { books: Book[], expenses: Expense[] }) {
  const [viewDate, setViewDate] = useState(new Date());
  // 初始选中今天
  const [selectedDateStr, setSelectedDateStr] = useState<string>(formatDateLocal(new Date()));
  
  const daysInMonth = (year: number, month: number) => new Date(year, month + 1, 0).getDate();
  const firstDayOfMonth = (year: number, month: number) => new Date(year, month, 1).getDay();
  const currentYear = viewDate.getFullYear();
  const currentMonth = viewDate.getMonth();
  const totalDays = daysInMonth(currentYear, currentMonth);
  const startOffset = firstDayOfMonth(currentYear, currentMonth);
  
  const prevMonth = () => setViewDate(new Date(currentYear, currentMonth - 1, 1));
  const nextMonth = () => setViewDate(new Date(currentYear, currentMonth + 1, 1));

  const getDayData = (dateStr: string) => {
    const checkDate = new Date(dateStr);
    checkDate.setHours(0,0,0,0);
    
    const activeTrips = books.filter(b => {
      const start = new Date(b.startDate);
      start.setHours(0,0,0,0);
      const end = new Date(start);
      end.setDate(start.getDate() + b.duration - 1);
      return checkDate >= start && checkDate <= end;
    });

    const dayExpenses = expenses.filter(e => e.date === dateStr);
    const dayTotal = dayExpenses.reduce((sum, e) => sum + (e.amount * (e.rate || 1)), 0);
    
    const dayFlights = activeTrips.flatMap(t => t.flights || []).filter(f => f.time.startsWith(dateStr));
    
    const dayAccs = activeTrips.flatMap(t => t.accommodations || []).filter(acc => {
      const bookYear = new Date(activeTrips.find(trip => trip.accommodations?.includes(acc))?.startDate || "").getFullYear();
      const [startPart, endPart] = acc.dateRange.split(' - ');
      const startDate = new Date(`${bookYear}/${startPart}`);
      const endDate = new Date(`${bookYear}/${endPart}`);
      startDate.setHours(0,0,0,0);
      endDate.setHours(0,0,0,0);
      return checkDate >= startDate && checkDate <= endDate;
    });

    return { trips: activeTrips, dailyTotal: dayTotal, flights: dayFlights, accommodations: dayAccs, expenses: dayExpenses };
  };

  const selectedDayData = useMemo(() => getDayData(selectedDateStr), [selectedDateStr, books, expenses]);

  const dayHeaders = ['日', '一', '二', '三', '四', '五', '六'];

  return (
    <div className="flex-1 flex flex-col animate-in fade-in duration-300 overflow-hidden bg-slate-50/50">
      <div className="p-4 flex items-center justify-between bg-white border-b border-slate-100 shadow-sm">
        <button onClick={prevMonth} className="p-2 hover:bg-slate-50 rounded-full transition-colors"><ChevronLeft size={20} className="text-slate-400" /></button>
        <h2 className="text-base font-black text-slate-800">{currentYear}年 {currentMonth + 1}月</h2>
        <button onClick={nextMonth} className="p-2 hover:bg-slate-50 rounded-full transition-colors"><ChevronRight size={20} className="text-slate-400" /></button>
      </div>
      
      <div className="flex-1 overflow-y-auto p-4 space-y-6 pb-24">
        <div className="bg-white rounded-3xl border border-slate-100 shadow-xl p-2">
          <div className="grid grid-cols-7 mb-2">
            {dayHeaders.map(d => (<div key={d} className="text-center text-[10px] font-black text-slate-300 py-2">{d}</div>))}
          </div>
          <div className="grid grid-cols-7 gap-px bg-slate-100 rounded-2xl overflow-hidden border border-slate-100 shadow-inner">
            {Array.from({ length: 42 }).map((_, i) => {
              const dayNum = i - startOffset + 1;
              const isValidDay = dayNum > 0 && dayNum <= totalDays;
              const dateObj = isValidDay ? new Date(currentYear, currentMonth, dayNum) : null;
              const dateStr = dateObj ? formatDateLocal(dateObj) : '';
              const isSelected = isValidDay && selectedDateStr === dateStr;
              const isToday = isValidDay && formatDateLocal(new Date()) === dateStr;
              
              const dayData = isValidDay ? getDayData(dateStr) : { trips: [], dailyTotal: 0, flights: [], accommodations: [], expenses: [] };
              
              let dayBgClass = 'bg-white';
              if (isValidDay && dayData.trips.length > 0) {
                const tripTag = dayData.trips[0].tags[0] || '';
                dayBgClass = TAG_COLOR_MAP[tripTag] || 'bg-blue-50';
              } else if (!isValidDay) {
                dayBgClass = 'bg-slate-50/50 opacity-40';
              }

              return (
                <div 
                  key={i} 
                  onClick={() => isValidDay && setSelectedDateStr(dateStr)}
                  className={`aspect-square p-1 flex flex-col transition-all duration-200 cursor-pointer relative ${dayBgClass} ${isSelected ? 'ring-2 ring-blue-600 ring-inset z-10' : ''}`}
                >
                  <div className="flex justify-between items-start">
                    <div className={`text-[10px] font-black w-5 h-5 flex items-center justify-center rounded-full ${isToday ? 'bg-blue-600 text-white shadow-md' : (isSelected ? 'text-blue-600 font-black' : 'text-slate-400')}`}>
                      {isValidDay ? dayNum : ''}
                    </div>
                  </div>
                  
                  {isValidDay && (
                    <div className="flex-1 flex flex-col items-center justify-center gap-0.5 overflow-hidden">
                      <div className="flex flex-wrap items-center justify-center gap-0.5">
                        {dayData.flights.some(f => f.type === '飞机') && <Plane size={10} className="text-blue-500 fill-blue-50" />}
                        {dayData.flights.some(f => f.type === '火车') && <TrainFront size={10} className="text-orange-500" />}
                        {dayData.flights.some(f => f.type === '大巴') && <Bus size={10} className="text-emerald-500" />}
                        {dayData.accommodations.length > 0 && <Home size={10} className="text-indigo-500" />}
                        {dayData.expenses.length > 0 && <Wallet size={10} className="text-slate-400" />}
                      </div>
                      {/* 这里删除了 dailyTotal 的显示代码 */}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* 详情面板 */}
        <div className="space-y-4 animate-in slide-in-from-bottom-4 duration-500">
          <div className="flex items-center justify-between px-1">
            <h3 className="text-sm font-black text-slate-800 flex items-center gap-2">
              <Clock size={16} className="text-blue-600" />
              {selectedDateStr} 详情
            </h3>
            {selectedDayData.trips.length > 0 && (
              <span className={`text-[10px] font-black px-2 py-0.5 rounded-full ${TAG_COLOR_MAP[selectedDayData.trips[0].tags[0]] || 'bg-slate-100'} ${TAG_TEXT_COLOR_MAP[selectedDayData.trips[0].tags[0]] || 'text-slate-600'}`}>
                {selectedDayData.trips[0].name}
              </span>
            )}
          </div>

          <div className="grid gap-3">
            {/* 今日交通 */}
            {selectedDayData.flights.length > 0 && (
              <div className="bg-white rounded-2xl p-4 border border-slate-100 shadow-sm space-y-3">
                <div className="flex items-center gap-2 text-[10px] font-black text-slate-400 uppercase tracking-widest border-b border-slate-50 pb-2">
                  <Navigation size={12} /> 交通行程
                </div>
                {selectedDayData.flights.map(f => (
                  <div key={f.id} className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="p-2 bg-blue-50 rounded-xl text-blue-600">
                        {f.type === '火车' ? <TrainFront size={16} /> : f.type === '大巴' ? <Bus size={16} /> : f.type === '轮渡' ? <Ship size={16} /> : <Plane size={16} />}
                      </div>
                      <div>
                        <p className="text-xs font-bold text-slate-800">{f.flightNo}</p>
                        <p className="text-[10px] font-medium text-slate-400">{f.from} → {f.to}</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-[10px] font-black text-blue-600">{f.time.split('T')[1]}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* 今日住宿 */}
            {selectedDayData.accommodations.length > 0 && (
              <div className="bg-white rounded-2xl p-4 border border-slate-100 shadow-sm space-y-3">
                <div className="flex items-center gap-2 text-[10px] font-black text-slate-400 uppercase tracking-widest border-b border-slate-50 pb-2">
                  <Home size={12} /> 住宿安排
                </div>
                {selectedDayData.accommodations.map(acc => (
                  <div key={acc.id} className="flex items-center gap-3">
                    <div className="p-2 bg-indigo-50 rounded-xl text-indigo-600"><Hotel size={16} /></div>
                    <div className="flex-1 overflow-hidden">
                      <p className="text-xs font-bold text-slate-800 truncate">{acc.name}</p>
                      <p className="text-[10px] font-medium text-slate-400 truncate">{acc.address || '暂无详细地址'}</p>
                    </div>
                    <div className="px-2 py-1 bg-indigo-50 rounded-lg text-[9px] font-black text-indigo-600 whitespace-nowrap">
                      {acc.dateRange}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* 今日支出 */}
            {selectedDayData.expenses.length > 0 && (
              <div className="bg-white rounded-2xl p-4 border border-slate-100 shadow-sm space-y-3">
                <div className="flex items-center justify-between border-b border-slate-50 pb-2">
                  <div className="flex items-center gap-2 text-[10px] font-black text-slate-400 uppercase tracking-widest">
                    <Wallet size={12} /> 今日支出
                  </div>
                  <span className="text-[10px] font-black text-emerald-600">总额: ¥{Math.round(selectedDayData.dailyTotal)}</span>
                </div>
                <div className="space-y-2">
                  {selectedDayData.expenses.map(e => (
                    <div key={e.id} className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="text-sm">{CATEGORIES[e.category]?.icon}</span>
                        <span className="text-xs font-bold text-slate-600">{e.subCategory}</span>
                      </div>
                      <div className="text-right">
                        <p className="text-xs font-black text-slate-800">{e.currency} {e.amount}</p>
                        {e.currency !== 'CNY' && <p className="text-[9px] font-bold text-slate-400">≈ ¥{Math.round(e.amount * e.rate)}</p>}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* 空状态 */}
            {selectedDayData.flights.length === 0 && selectedDayData.accommodations.length === 0 && selectedDayData.expenses.length === 0 && (
              <div className="text-center py-10 bg-white/50 rounded-3xl border border-dashed border-slate-200">
                <p className="text-[11px] font-bold text-slate-300 italic">这一天暂时没有安排和记录</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

// --- Components ---

const Modal = ({ isOpen, onClose, title, children }: { isOpen: boolean, onClose: () => void, title: string, children?: React.ReactNode }) => {
  if (!isOpen) return null;
  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-md transition-all">
      <div className="bg-white rounded-[32px] w-full max-w-md max-h-[85vh] overflow-hidden flex flex-col shadow-2xl animate-in zoom-in duration-200">
        <div className="p-5 border-b flex justify-between items-center bg-slate-50/50">
          <h3 className="font-black text-lg text-slate-800">{title}</h3>
          <button onClick={onClose} className="p-2 hover:bg-slate-200 rounded-full transition-colors text-slate-500"><X className="w-5 h-5" /></button>
        </div>
        <div className="flex-1 overflow-y-auto p-6">{children}</div>
      </div>
    </div>
  );
};

export default function App() {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isBookModalOpen, setIsBookModalOpen] = useState(false);
  const [isExpenseModalOpen, setIsExpenseModalOpen] = useState(false);
  const [isSettingsModalOpen, setIsSettingsModalOpen] = useState(false);
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);
  const [isTemplateModalOpen, setIsTemplateModalOpen] = useState(false);
  const [isExchangeModalOpen, setIsExchangeModalOpen] = useState(false);
  
  const [activeTab, setActiveTab] = useState<'ledger' | 'calendar' | 'itinerary'>('ledger');
  const [books, setBooks] = useState<Book[]>([]);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [activeBookId, setActiveBookId] = useState<string | null>(null);
  const [packingTemplates, setPackingTemplates] = useState<PackingTemplate[]>(DEFAULT_PACKING_TEMPLATES);
  const [editingExpense, setEditingExpense] = useState<Expense | null>(null);
  const [selectedExpenseForDetail, setSelectedExpenseForDetail] = useState<Expense | null>(null);

  // Sorting and Filtering states
  const [sortBy, setSortBy] = useState<'date' | 'amount'>('date');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const [filterCategory, setFilterCategory] = useState<CategoryType | 'all'>('all');

  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const savedBooks = localStorage.getItem('tripledger_books');
    const savedExpenses = localStorage.getItem('tripledger_expenses');
    const savedTemplates = localStorage.getItem('tripledger_templates');
    if (savedBooks) {
      const parsed = JSON.parse(savedBooks);
      setBooks(parsed);
      const active = parsed.find((b: any) => !b.isArchived);
      if (active) setActiveBookId(active.id);
      else if (parsed.length > 0) setActiveBookId(parsed[0].id);
    }
    if (savedExpenses) setExpenses(JSON.parse(savedExpenses));
    if (savedTemplates) setPackingTemplates(JSON.parse(savedTemplates));
  }, []);

  useEffect(() => {
    localStorage.setItem('tripledger_books', JSON.stringify(books));
    localStorage.setItem('tripledger_expenses', JSON.stringify(expenses));
    localStorage.setItem('tripledger_templates', JSON.stringify(packingTemplates));
  }, [books, expenses, packingTemplates]);

  const activeBook = useMemo(() => books.find(b => b.id === activeBookId), [books, activeBookId]);
  const isViewingArchived = activeBook?.isArchived || false;

  const isInternational = useMemo(() => {
    if (!activeBook) return false;
    return Object.keys(activeBook.currencies).some(c => c !== 'CNY');
  }, [activeBook]);

  const sortedExpenses = useMemo(() => {
    let filtered = expenses.filter(e => e.bookId === activeBookId);
    
    if (filterCategory !== 'all') {
      filtered = filtered.filter(e => e.category === filterCategory);
    }

    return filtered.sort((a, b) => {
      let comparison = 0;
      if (sortBy === 'date') {
        comparison = a.date.localeCompare(b.date);
      } else {
        const valA = a.amount * (a.rate || 1);
        const valB = b.amount * (b.rate || 1);
        comparison = valA - valB;
      }
      return sortOrder === 'desc' ? -comparison : comparison;
    });
  }, [expenses, activeBookId, sortBy, sortOrder, filterCategory]);

  const totals = useMemo(() => {
    let totalCny = 0;
    const categoryTotals: Record<CategoryType, number> = {
      '餐饮': 0, '交通': 0, '住宿': 0, '购物': 0, '玩乐': 0, '其他': 0
    };

    expenses.filter(e => e.bookId === activeBookId).forEach(e => {
      const cnyValue = e.amount * (e.rate || 1);
      if (!e.skipRate) {
        totalCny += cnyValue;
        categoryTotals[e.category] += cnyValue;
      }
    });
    return { totalCny, categoryTotals };
  }, [expenses, activeBookId]);

  const categorizedBooks = useMemo(() => {
    const ongoing: Book[] = [];
    const upcoming: Book[] = [];
    const past: Book[] = [];
    books.forEach(b => {
      const status = getTripStatus(b);
      if (status.type === 'ONGOING') ongoing.push(b);
      else if (status.type === 'UPCOMING') upcoming.push(b);
      else past.push(b);
    });
    return { ongoing, upcoming, past };
  }, [books]);

  const handleCreateBook = (name: string, countries: string[], startDate: string, duration: number, selectedTags: string[]) => {
    const newCurrencies: Record<string, number> = { 'CNY': 1 }; // Always include CNY
    countries.forEach(countryName => {
      const config = COUNTRIES.find(c => c.name === countryName);
      if (config) {
        const curr = CURRENCIES.find(curr => curr.code === config.currency);
        if (curr && curr.code !== 'CNY') newCurrencies[curr.code] = curr.defaultRate;
      }
    });
    if (countries.some(c => c !== '中国') && !newCurrencies['USD']) newCurrencies['USD'] = 7.24;

    const initialChecklist: ChecklistItem[] = [];
    selectedTags.forEach(tag => {
      const template = packingTemplates.find(t => t.tagName === tag);
      if (template) template.items.forEach(item => initialChecklist.push({ id: Math.random().toString(36).substr(2, 9), text: item, checked: false }));
    });
    const newBook: Book = { id: Date.now().toString(), name, startDate, duration, countries, tags: selectedTags, checklist: initialChecklist, isArchived: false, currencies: newCurrencies, createdAt: Date.now(), flights: [], accommodations: [] };
    setBooks([...books, newBook]);
    setActiveBookId(newBook.id);
    setIsBookModalOpen(false);
    setIsSidebarOpen(false);
    setActiveTab('ledger');
  };

  const updateBook = (updates: Partial<Book>) => {
    if (!activeBookId) return;
    setBooks(books.map(b => b.id === activeBookId ? { ...b, ...updates } : b));
  };

  const handleDeleteBook = (id: string) => {
    if (confirm('确定要永久删除这个账本及其所有消费记录吗？此操作不可恢复。')) {
      setBooks(books.filter(b => b.id !== id));
      setExpenses(expenses.filter(e => e.bookId !== id));
      setIsSettingsModalOpen(false);
      setActiveBookId(null);
    }
  };

  const handleExportData = () => {
    const data = { books, expenses, templates: packingTemplates };
    const blob = new Blob([JSON.stringify(data)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `tripledger_backup_${new Date().toISOString().split('T')[0]}.json`;
    a.click();
  };

  const handleImportData = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const data = JSON.parse(event.target?.result as string);
        if (data.books) setBooks(data.books);
        if (data.expenses) setExpenses(data.expenses);
        if (data.templates) setPackingTemplates(data.templates);
        alert('导入成功！');
      } catch (err) {
        alert('导入失败，请检查文件格式。');
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="max-w-md mx-auto min-h-screen bg-slate-50 flex flex-col relative pb-20 overflow-x-hidden font-sans">
      <input type="file" ref={fileInputRef} className="hidden" accept=".json" onChange={handleImportData} />
      
      {isSidebarOpen && <div className="fixed inset-0 z-[60] bg-black/40 backdrop-blur-sm" onClick={() => setIsSidebarOpen(false)} />}
      <aside className={`fixed inset-y-0 left-0 z-[70] w-72 bg-white shadow-2xl transition-transform duration-300 transform ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full'} flex flex-col`}>
        <div className="p-6 border-b bg-slate-50 flex justify-between items-center">
          <h2 className="text-xl font-black text-slate-800">TripLedger</h2>
          <button onClick={() => setIsSidebarOpen(false)} className="p-2 text-slate-400 hover:bg-slate-100 rounded-full transition-colors"><X size={20} /></button>
        </div>
        
        <div className="flex-1 overflow-y-auto py-4 px-3 space-y-6">
          <button onClick={() => { setIsBookModalOpen(true); setIsSidebarOpen(false); }} className="w-full flex items-center justify-center gap-2 p-4 rounded-2xl bg-blue-600 text-white font-black text-sm shadow-lg active:scale-95 transition-all"><Plus size={18} />创建新旅程</button>
          
          <div className="space-y-6">
            <SidebarSection title="进行中" books={categorizedBooks.ongoing} activeBookId={activeBookId} onSelect={(id) => { setActiveBookId(id); setIsSidebarOpen(false); }} badgeColor="bg-emerald-500" expenses={expenses} />
            <SidebarSection title="即将开始" books={categorizedBooks.upcoming} activeBookId={activeBookId} onSelect={(id) => { setActiveBookId(id); setIsSidebarOpen(false); }} badgeColor="bg-blue-500" expenses={expenses} />
            <SidebarSection title="已结束" books={categorizedBooks.past} activeBookId={activeBookId} onSelect={(id) => { setActiveBookId(id); setIsSidebarOpen(false); }} badgeColor="bg-slate-300" expenses={expenses} />
          </div>

          <section className="pt-4 border-t border-slate-100">
            <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-3 mb-2">工具与系统</h4>
            <button onClick={() => { setIsTemplateModalOpen(true); setIsSidebarOpen(false); }} className="w-full flex items-center gap-3 p-3 rounded-xl hover:bg-slate-50 text-slate-600 transition-all">
              <Package size={18} /><span className="font-bold text-sm">编辑预设清单</span>
            </button>
          </section>
        </div>
      </aside>

      <header className="bg-white px-4 pt-4 pb-3 sticky top-0 z-30 shadow-sm border-b border-slate-100 flex items-center justify-between gap-4">
        <button onClick={() => setIsSidebarOpen(true)} className="p-2 rounded-full hover:bg-slate-100 text-slate-600"><Menu /></button>
        <h1 className="text-sm font-black truncate text-slate-800">{activeBook?.name || '旅行记账'}</h1>
        <div className="flex items-center gap-1">
          {activeBook && isInternational && (
            <button onClick={() => setIsExchangeModalOpen(true)} className="p-2 rounded-full hover:bg-blue-50 text-blue-600 transition-colors" title="汇率管理"><ArrowRightLeft size={20} /></button>
          )}
          <button onClick={() => setIsSettingsModalOpen(true)} className="p-2 rounded-full hover:bg-slate-100 text-slate-600 transition-colors" title="设置"><Settings /></button>
        </div>
      </header>

      {activeBook ? (
        activeTab === 'ledger' ? (
          <div className="flex-1 flex flex-col animate-in fade-in duration-300">
            <DashboardCard book={activeBook} totalCny={totals.totalCny} />
            
            <CategoryStats categoryTotals={totals.categoryTotals} totalCny={totals.totalCny} />

            <div className="px-4 pt-6 space-y-4">
              <div className="flex items-center justify-between px-1">
                <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest">支出明细</h4>
                <div className="flex items-center gap-2">
                   <button 
                    onClick={() => {
                      if (sortBy === 'date') setSortOrder(sortOrder === 'desc' ? 'asc' : 'desc');
                      else { setSortBy('date'); setSortOrder('desc'); }
                    }} 
                    className={`flex items-center gap-1 px-2 py-1 rounded-lg text-[10px] font-black transition-all ${sortBy === 'date' ? 'bg-blue-100 text-blue-600' : 'bg-slate-100 text-slate-400 hover:bg-slate-200'}`}
                  >
                    时间 {sortBy === 'date' && (sortOrder === 'desc' ? <ArrowDownNarrowWide size={12} /> : <ArrowUpWideNarrow size={12} />)}
                  </button>
                  <button 
                    onClick={() => {
                      if (sortBy === 'amount') setSortOrder(sortOrder === 'desc' ? 'asc' : 'desc');
                      else { setSortBy('amount'); setSortOrder('desc'); }
                    }} 
                    className={`flex items-center gap-1 px-2 py-1 rounded-lg text-[10px] font-black transition-all ${sortBy === 'amount' ? 'bg-blue-100 text-blue-600' : 'bg-slate-100 text-slate-400 hover:bg-slate-200'}`}
                  >
                    金额 {sortBy === 'amount' && (sortOrder === 'desc' ? <ArrowDownNarrowWide size={12} /> : <ArrowUpWideNarrow size={12} />)}
                  </button>
                </div>
              </div>

              {/* Category Filter Pills */}
              <div className="flex items-center gap-2 overflow-x-auto pb-1 horizontal-scroll">
                <button 
                  onClick={() => setFilterCategory('all')}
                  className={`flex-shrink-0 px-3 py-1.5 rounded-full text-[10px] font-black border transition-all ${filterCategory === 'all' ? 'bg-blue-600 text-white border-blue-600 shadow-sm' : 'bg-white text-slate-500 border-slate-100 hover:border-slate-300'}`}
                >
                  全部
                </button>
                {(Object.keys(CATEGORIES) as CategoryType[]).map(cat => (
                  <button 
                    key={cat}
                    onClick={() => setFilterCategory(cat)}
                    className={`flex-shrink-0 px-3 py-1.5 rounded-full text-[10px] font-black border transition-all flex items-center gap-1.5 ${filterCategory === cat ? 'bg-blue-600 text-white border-blue-600 shadow-sm' : 'bg-white text-slate-500 border-slate-100 hover:border-slate-300'}`}
                  >
                    <span>{CATEGORIES[cat].icon}</span>
                    <span>{cat}</span>
                  </button>
                ))}
              </div>

              <div className="space-y-2 pb-24">
                {sortedExpenses.map(e => (
                  <ExpenseItem key={e.id} expense={e} onClick={() => { setSelectedExpenseForDetail(e); setIsDetailModalOpen(true); }} />
                ))}
                {sortedExpenses.length === 0 && (
                  <div className="text-center py-12 bg-white/50 rounded-3xl border border-dashed border-slate-200">
                    <p className="text-[11px] font-bold text-slate-300 italic">没有符合筛选条件的记录</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        ) : activeTab === 'calendar' ? (
          <CalendarPage books={books} expenses={expenses} />
        ) : (
          <ItineraryPage book={activeBook} onUpdate={u => updateBook(u)} />
        )
      ) : <EmptyState />}

      <Modal isOpen={isBookModalOpen} onClose={() => setIsBookModalOpen(false)} title="创建新旅程"><BookForm templates={packingTemplates} onSubmit={handleCreateBook} /></Modal>
      <Modal isOpen={isExpenseModalOpen} onClose={() => setIsExpenseModalOpen(false)} title={editingExpense ? "编辑记录" : "记录支出"}>{activeBook && <ExpenseForm initialValues={editingExpense || undefined} activeBook={activeBook} onSubmit={d => { if(editingExpense) setExpenses(expenses.map(e => e.id === editingExpense.id ? {...e, ...d} as Expense : e)); else setExpenses([{id: Date.now().toString(), bookId: activeBookId!, ...d} as Expense, ...expenses]); setEditingExpense(null); setIsExpenseModalOpen(false); }} />}</Modal>
      <Modal isOpen={isDetailModalOpen} onClose={() => setIsDetailModalOpen(false)} title="支出详情">{selectedExpenseForDetail && <ExpenseDetail expense={selectedExpenseForDetail} onEdit={() => { setEditingExpense(selectedExpenseForDetail); setIsDetailModalOpen(false); setIsExpenseModalOpen(true); }} onDelete={() => { setExpenses(expenses.filter(e => e.id !== selectedExpenseForDetail.id)); setIsDetailModalOpen(false); }} />}</Modal>
      <Modal isOpen={isSettingsModalOpen} onClose={() => setIsSettingsModalOpen(false)} title="旅行设置"><SettingsContent activeBook={activeBook} onUpdateBook={updateBook} onDeleteBook={handleDeleteBook} onExport={handleExportData} onImport={() => fileInputRef.current?.click()} /></Modal>
      <Modal isOpen={isTemplateModalOpen} onClose={() => setIsTemplateModalOpen(false)} title="预设清单管理"><TemplateManager templates={packingTemplates} onUpdate={setPackingTemplates} /></Modal>
      <Modal isOpen={isExchangeModalOpen} onClose={() => setIsExchangeModalOpen(false)} title="汇率兑换管理">{activeBook && <ExchangeManager book={activeBook} onUpdate={updateBook} />}</Modal>

      {activeBook && !isViewingArchived && activeTab === 'ledger' && (
        <button onClick={() => { setEditingExpense(null); setIsExpenseModalOpen(true); }} className="fixed bottom-24 right-6 w-14 h-14 rounded-full bg-blue-600 text-white shadow-2xl flex items-center justify-center active:scale-90 transition-all z-40"><Plus size={32} /></button>
      )}

      {activeBook && (
        <nav className="fixed bottom-0 left-0 right-0 max-w-md mx-auto h-20 bg-white border-t border-slate-100 px-6 flex items-center justify-between z-40">
          <button onClick={() => setActiveTab('ledger')} className={`flex flex-col items-center gap-1 flex-1 ${activeTab === 'ledger' ? 'text-blue-600' : 'text-slate-400'}`}><Briefcase size={22} /><span className="text-[10px] font-black">账本</span></button>
          <button onClick={() => setActiveTab('calendar')} className={`flex flex-col items-center gap-1 flex-1 ${activeTab === 'calendar' ? 'text-blue-600' : 'text-slate-400'}`}><Calendar size={22} /><span className="text-[10px] font-black">日历</span></button>
          <button onClick={() => setActiveTab('itinerary')} className={`flex flex-col items-center gap-1 flex-1 ${activeTab === 'itinerary' ? 'text-blue-600' : 'text-slate-400'}`}><Navigation size={22} /><span className="text-[10px] font-black">行程</span></button>
        </nav>
      )}
    </div>
  );
}

// --- Specific UI Sub-components ---

function SidebarSection({ title, books, activeBookId, onSelect, badgeColor, expenses }: { title: string, books: Book[], activeBookId: string | null, onSelect: (id: string) => void, badgeColor: string, expenses: Expense[] }) {
  if (books.length === 0) return null;

  const getBookTotal = (bookId: string) => {
    return expenses
      .filter(e => e.bookId === bookId && !e.skipRate)
      .reduce((sum, e) => sum + (e.amount * (e.rate || 1)), 0);
  };

  return (
    <section>
      <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-3 mb-2">{title}</h4>
      <div className="space-y-1.5">
        {books.map(b => {
          const status = getTripStatus(b);
          const total = getBookTotal(b.id);
          const isActive = activeBookId === b.id;

          return (
            <button 
              key={b.id} 
              onClick={() => onSelect(b.id)} 
              className={`w-full flex items-center gap-3 p-4 rounded-2xl transition-all border relative overflow-hidden group ${isActive ? 'bg-orange-500 border-orange-500 text-white shadow-lg shadow-orange-200' : 'hover:bg-orange-50 text-slate-600 border-transparent'}`}
            >
              {/* Icon Container */}
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 transition-colors ${isActive ? 'bg-white/20' : 'bg-orange-100'}`}>
                {getTagIconElement(b.tags, isActive)}
              </div>

              <div className="flex-1 min-w-0 text-left relative z-10">
                <div className="flex items-center justify-between w-full mb-0.5">
                  <span className={`font-black truncate text-sm flex-1 ${isActive ? 'text-white' : 'text-slate-800'}`}>{b.name}</span>
                  <span className={`text-[10px] font-black ml-2 ${isActive ? 'text-white/90' : 'text-orange-600'}`}>¥{Math.round(total).toLocaleString()}</span>
                </div>
                
                <div className="flex items-center justify-between w-full">
                  <div className={`flex items-center gap-1 opacity-70 ${isActive ? 'text-white' : 'text-slate-500'}`}>
                    <MapPin size={10} />
                    <span className="text-[10px] font-bold truncate">{b.countries.join(', ')}</span>
                  </div>
                  <span className={`text-[8px] font-black px-1.5 py-0.5 rounded-full ${isActive ? 'bg-white/30 text-white' : 'bg-slate-200 text-slate-600'} ml-2`}>
                    {status.type === 'UPCOMING' ? `倒计时 ${status.value}天` : status.type === 'ONGOING' ? `D${status.value}` : 'End'}
                  </span>
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
}

function CategoryStats({ categoryTotals, totalCny }: { categoryTotals: Record<CategoryType, number>, totalCny: number }) {
  const [isExpanded, setIsExpanded] = useState(false);
  
  const sortedCategories = (Object.keys(categoryTotals) as CategoryType[])
    .filter(cat => categoryTotals[cat] > 0)
    .sort((a, b) => categoryTotals[b] - categoryTotals[a]);

  if (sortedCategories.length === 0) return null;

  return (
    <div className="px-4 mt-2">
      <div className="bg-white rounded-[28px] border border-slate-100 shadow-sm overflow-hidden transition-all duration-300">
        <button 
          onClick={() => setIsExpanded(!isExpanded)}
          className="w-full p-4 flex items-center justify-between hover:bg-slate-50 transition-colors"
        >
          <div className="flex items-center gap-2">
            <PieChart size={16} className="text-blue-600" />
            <span className="text-xs font-black text-slate-800 uppercase tracking-wider">支出分类统计</span>
          </div>
          <div className="flex items-center gap-2">
            {!isExpanded && (
              <div className="flex -space-x-1.5 overflow-hidden">
                {sortedCategories.slice(0, 3).map(cat => (
                  <div key={cat} className="w-5 h-5 rounded-full bg-slate-100 border border-white flex items-center justify-center text-[10px]" title={cat}>
                    {CATEGORIES[cat].icon}
                  </div>
                ))}
              </div>
            )}
            {isExpanded ? <ChevronUp size={16} className="text-slate-400" /> : <ChevronDown size={16} className="text-slate-400" />}
          </div>
        </button>

        {isExpanded && (
          <div className="px-5 pb-5 pt-1 space-y-4 animate-in slide-in-from-top-2 duration-300">
            {sortedCategories.map(cat => {
              const amount = categoryTotals[cat];
              const percentage = totalCny > 0 ? (amount / totalCny) * 100 : 0;
              return (
                <div key={cat} className="space-y-1.5">
                  <div className="flex justify-between items-center px-1">
                    <div className="flex items-center gap-2">
                      <span className="text-sm">{CATEGORIES[cat].icon}</span>
                      <span className="text-[11px] font-black text-slate-700">{cat}</span>
                    </div>
                    <div className="text-right">
                      <span className="text-[11px] font-black text-slate-800">¥ {Math.round(amount).toLocaleString()}</span>
                      <span className="text-[9px] font-bold text-slate-400 ml-2">{percentage.toFixed(1)}%</span>
                    </div>
                  </div>
                  <div className="w-full h-1.5 bg-slate-50 rounded-full overflow-hidden">
                    <div 
                      className="h-full bg-blue-500 rounded-full transition-all duration-1000" 
                      style={{ width: `${percentage}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

function ExchangeManager({ book, onUpdate }: { book: Book, onUpdate: (u: Partial<Book>) => void }) {
  const [selectedCurrency, setSelectedCurrency] = useState<CurrencyCode>((Object.keys(book.currencies).find(c => c !== 'CNY') as CurrencyCode) || 'USD');
  const [foreignAmount, setForeignAmount] = useState<number>(0);
  const [cnyAmount, setCnyAmount] = useState<number>(0);
  const history = book.exchangeHistory?.[selectedCurrency] || [];
  const handleAddExchange = () => {
    if (foreignAmount <= 0 || cnyAmount <= 0) return;
    const rate = cnyAmount / foreignAmount;
    const newEntry: ExchangeEntry = { id: Date.now().toString(), foreignAmount, cnyAmount, rate, date: new Date().toISOString().split('T')[0] };
    const newHistory = { ...book.exchangeHistory, [selectedCurrency]: [newEntry, ...history] };
    const totalForeign = newHistory[selectedCurrency].reduce((sum, e) => sum + e.foreignAmount, 0);
    const totalCny = newHistory[selectedCurrency].reduce((sum, e) => sum + e.cnyAmount, 0);
    const avgRate = totalForeign > 0 ? totalCny / totalForeign : book.currencies[selectedCurrency];
    onUpdate({ exchangeHistory: newHistory, currencies: { ...book.currencies, [selectedCurrency]: avgRate } });
    setForeignAmount(0);
    setCnyAmount(0);
  };
  const handleRemoveExchange = (id: string) => {
    const filtered = history.filter(e => e.id !== id);
    const newHistory = { ...book.exchangeHistory, [selectedCurrency]: filtered };
    const totalForeign = filtered.reduce((sum, e) => sum + e.foreignAmount, 0);
    const totalCny = filtered.reduce((sum, e) => sum + e.cnyAmount, 0);
    let avgRate = book.currencies[selectedCurrency];
    if (filtered.length > 0) avgRate = totalCny / totalForeign;
    else { const def = CURRENCIES.find(c => c.code === selectedCurrency); if (def) avgRate = def.defaultRate; }
    onUpdate({ exchangeHistory: newHistory, currencies: { ...book.currencies, [selectedCurrency]: avgRate } });
  };
  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">选择币种</label>
        <select className="w-full p-4 bg-slate-50 border border-slate-100 rounded-2xl font-black text-sm outline-none" value={selectedCurrency} onChange={(e) => setSelectedCurrency(e.target.value as CurrencyCode)}>
          {Object.keys(book.currencies).filter(c => c !== 'CNY').map(c => (<option key={c} value={c}>{c}</option>))}
        </select>
      </div>
      <div className="p-5 bg-blue-50 rounded-2xl border border-blue-100 flex items-center justify-between">
        <div><p className="text-[10px] font-black text-blue-400 uppercase tracking-widest">当前账本平均汇率</p><p className="text-2xl font-black text-blue-600">1 {selectedCurrency} = {book.currencies[selectedCurrency]?.toFixed(4)} CNY</p></div>
        <RefreshCw size={24} className="text-blue-300" />
      </div>
      <div className="space-y-3 bg-white p-4 rounded-2xl border border-slate-100 shadow-sm">
        <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest">新增兑换记录</h4>
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1"><label className="text-[10px] font-bold text-slate-400 ml-1">兑换金额 ({selectedCurrency})</label><input type="number" className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl font-black text-sm outline-none" placeholder="0.00" value={foreignAmount || ''} onChange={(e) => setForeignAmount(parseFloat(e.target.value) || 0)} /></div>
          <div className="space-y-1"><label className="text-[10px] font-bold text-slate-400 ml-1">消耗金额 (CNY)</label><input type="number" className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl font-black text-sm outline-none" placeholder="0.00" value={cnyAmount || ''} onChange={(e) => setCnyAmount(parseFloat(e.target.value) || 0)} /></div>
        </div>
        <button onClick={handleAddExchange} className="w-full py-3 mt-2 bg-blue-600 text-white rounded-xl font-black text-xs shadow-md active:scale-95 transition-all">确认添加记录</button>
      </div>
      <div className="space-y-3">
        <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-1">账本兑换历史</h4>
        <div className="space-y-2 max-h-[30vh] overflow-y-auto pr-1 custom-scrollbar">
          {history.map(e => (
            <div key={e.id} className="flex items-center justify-between p-3 bg-slate-50 rounded-xl border border-slate-100 group">
              <div><p className="text-xs font-black text-slate-700">{e.foreignAmount} {selectedCurrency} → {e.cnyAmount} CNY</p><p className="text-[10px] font-bold text-slate-400">{e.date} · 汇率: {e.rate.toFixed(4)}</p></div>
              <button onClick={() => handleRemoveExchange(e.id)} className="p-2 text-red-300 opacity-0 group-hover:opacity-100 hover:text-red-500 transition-all"><Trash2 size={16} /></button>
            </div>
          ))}
          {history.length === 0 && (<p className="text-center py-6 text-slate-300 text-xs italic">暂无记录</p>)}
        </div>
      </div>
    </div>
  );
}

function TemplateManager({ templates, onUpdate }: { templates: PackingTemplate[], onUpdate: (t: PackingTemplate[]) => void }) {
  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const [newItemText, setNewItemText] = useState('');
  const handleAddTemplate = () => { const newT: PackingTemplate = { tagName: '新清单', items: [] }; const newTemplates = [...templates, newT]; onUpdate(newTemplates); setEditingIndex(newTemplates.length - 1); };
  const handleRemoveTemplate = (index: number) => { if(confirm('确定删除该清单预设吗？')) { onUpdate(templates.filter((_, i) => i !== index)); setEditingIndex(null); } };
  const current = editingIndex !== null ? templates[editingIndex] : null;
  return (
    <div className="space-y-4">
      {editingIndex === null ? (
        <div className="space-y-3">
          {templates.map((t, idx) => (
            <div key={idx} className="flex items-center justify-between p-4 bg-slate-50 rounded-2xl border border-slate-100">
              <div className="flex items-center gap-3"><TagIcon size={16} className="text-blue-600" /><span className="font-black text-slate-800 text-sm">{t.tagName}</span><span className="text-[10px] font-bold text-slate-400 bg-slate-200/50 px-2 py-0.5 rounded-full">{t.items.length} 项</span></div>
              <div className="flex gap-2">
                <button onClick={() => setEditingIndex(idx)} className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"><Edit2 size={16} /></button>
                <button onClick={() => handleRemoveTemplate(idx)} className="p-2 text-red-400 hover:bg-red-50 rounded-lg transition-colors"><Trash2 size={16} /></button>
              </div>
            </div>
          ))}
          <button onClick={handleAddTemplate} className="w-full py-4 border-2 border-dashed border-slate-200 text-slate-400 rounded-2xl font-black text-sm flex items-center justify-center gap-2 hover:border-blue-400 hover:text-blue-600 transition-all group"><Plus size={18} className="group-hover:scale-110 transition-transform" />新增清单预设</button>
        </div>
      ) : current && (
        <div className="space-y-6 animate-in slide-in-from-right-4 duration-200">
          <button onClick={() => setEditingIndex(null)} className="flex items-center gap-2 text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 hover:text-blue-600 transition-colors"><ChevronLeft size={14} /> 返回列表</button>
          <div className="space-y-2"><label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">清单名称</label><input className="w-full p-4 bg-slate-50 border border-slate-100 rounded-2xl font-black text-sm outline-none focus:border-blue-400 focus:bg-white transition-all" value={current.tagName} onChange={e => { const newT = [...templates]; newT[editingIndex].tagName = e.target.value; onUpdate(newT); }} /></div>
          <div className="space-y-2">
            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">清单物品</label>
            <div className="bg-slate-50 rounded-2xl border border-slate-100 p-4 space-y-4">
              <div className="max-h-[35vh] overflow-y-auto space-y-2 pr-2 custom-scrollbar">
                {current.items.map((item, iIdx) => (
                  <div key={iIdx} className="flex items-center justify-between group bg-white p-2 rounded-xl border border-slate-100 shadow-sm"><span className="text-sm font-bold text-slate-600">{item}</span><button onClick={() => { const newT = [...templates]; newT[editingIndex].items = current.items.filter((_, i) => i !== iIdx); onUpdate(newT); }} className="text-red-300 opacity-0 group-hover:opacity-100 p-1 hover:text-red-500 transition-all"><X size={14} /></button></div>
                ))}
              </div>
              <div className="pt-2 flex gap-2">
                <input className="flex-1 bg-white rounded-xl px-4 py-3 text-xs font-bold border border-slate-200 outline-none focus:border-blue-400 transition-all" placeholder="输入物品名称..." value={newItemText} onChange={e => setNewItemText(e.target.value)} onKeyPress={e => e.key === 'Enter' && newItemText && (onUpdate(templates.map((t, i) => i === editingIndex ? { ...t, items: [...t.items, newItemText] } : t)), setNewItemText(''))} />
                <button onClick={() => newItemText && (onUpdate(templates.map((t, i) => i === editingIndex ? { ...t, items: [...t.items, newItemText] } : t)), setNewItemText(''))} className="bg-blue-600 text-white w-10 h-10 rounded-xl flex items-center justify-center"><Plus size={20} /></button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function SettingsContent({ activeBook, onUpdateBook, onDeleteBook, onExport, onImport }: { activeBook?: Book, onUpdateBook: (u: Partial<Book>) => void, onDeleteBook: (id: string) => void, onExport: () => void, onImport: () => void }) {
  if (!activeBook) return null;
  const isDomestic = activeBook.countries.length === 1 && activeBook.countries[0] === '中国';
  const otherCurrencies = Object.entries(activeBook.currencies).filter(([code]) => code !== 'CNY');
  return (
    <div className="space-y-6">
      <section className="space-y-3">
        <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-1">基础信息</h4>
        <div className="space-y-3">
          <div className="space-y-1"><label className="text-[10px] font-bold text-slate-400 ml-1">账本名称</label><input className="w-full p-4 bg-slate-50 border border-slate-100 rounded-2xl font-black text-sm outline-none focus:bg-white focus:border-blue-400" value={activeBook.name} onChange={e => onUpdateBook({ name: e.target.value })} /></div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1"><label className="text-[10px] font-bold text-slate-400 ml-1">出发日期</label><input type="date" className="w-full p-4 bg-slate-50 border border-slate-100 rounded-2xl font-black text-sm outline-none focus:bg-white focus:border-blue-400" value={activeBook.startDate} onChange={e => onUpdateBook({ startDate: e.target.value })} /></div>
            <div className="space-y-1"><label className="text-[10px] font-bold text-slate-400 ml-1">行程天数</label><input type="number" min="1" className="w-full p-4 bg-slate-50 border border-slate-100 rounded-2xl font-black text-sm outline-none focus:bg-white focus:border-blue-400" value={activeBook.duration} onChange={e => onUpdateBook({ duration: parseInt(e.target.value) || 1 })} /></div>
          </div>
        </div>
      </section>
      {!isDomestic && otherCurrencies.length > 0 && (
        <section className="space-y-3">
          <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-1">基准汇率（预设）</h4>
          <div className="grid grid-cols-2 gap-3">
            {otherCurrencies.map(([code, rate]) => (
              <div key={code} className="p-3 bg-slate-50 rounded-xl border border-slate-100"><div className="text-[10px] font-black text-slate-400 mb-1">{code} / CNY</div><input type="number" step="0.0001" className="w-full bg-transparent font-black text-slate-800 text-sm focus:outline-none" value={rate} onChange={e => { const newRate = parseFloat(e.target.value) || 0; onUpdateBook({ currencies: { ...activeBook.currencies, [code]: newRate } }); }} /></div>
            ))}
          </div>
        </section>
      )}
      <section className="space-y-3">
        <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-1">数据与操作</h4>
        <div className="grid grid-cols-2 gap-3">
          <button onClick={onExport} className="p-4 bg-slate-50 hover:bg-slate-100 rounded-2xl border border-slate-100 flex flex-col items-center gap-2 transition-colors"><Download size={20} className="text-blue-600" /><span className="text-xs font-black">导出备份</span></button>
          <button onClick={onImport} className="p-4 bg-slate-50 hover:bg-slate-100 rounded-2xl border border-slate-100 flex flex-col items-center gap-2 transition-colors"><Upload size={20} className="text-indigo-600" /><span className="text-xs font-black">导入恢复</span></button>
        </div>
      </section>
      <div className="pt-2 space-y-3">
        <button onClick={() => onUpdateBook({ isArchived: !activeBook.isArchived })} className={`w-full py-4 rounded-2xl font-black text-sm shadow-md transition-all ${activeBook.isArchived ? 'bg-emerald-50 text-emerald-600 border border-emerald-100' : 'bg-orange-50 text-orange-600 border border-orange-100'}`}>{activeBook.isArchived ? '激活此账本' : '归档此账本'}</button>
        <button onClick={() => onDeleteBook(activeBook.id)} className="w-full py-4 rounded-2xl bg-red-50 text-red-600 font-black text-sm border border-red-100 shadow-md hover:bg-red-100 transition-all">删除此账本</button>
      </div>
    </div>
  );
}

function ChecklistSection({ checklist, onUpdate }: { checklist: ChecklistItem[], onUpdate: (items: ChecklistItem[]) => void }) {
  const [newItem, setnewItem] = useState('');
  const [isCollapsed, setIsCollapsed] = useState(false);

  return (
    <div className="bg-white rounded-[32px] border border-slate-100 p-6 shadow-sm space-y-4">
      <div className="flex items-center justify-between">
        <h4 className="text-xs font-black text-slate-800 flex items-center gap-2"><ListChecks className="text-blue-600" size={18} /> 装备清单</h4>
        <div className="flex items-center gap-4">
          <span className="text-[10px] font-black text-slate-400">{checklist.filter(i => i.checked).length}/{checklist.length}</span>
          <button 
            onClick={() => setIsCollapsed(!isCollapsed)}
            className="p-1 hover:bg-slate-50 rounded-lg text-slate-400 transition-colors"
          >
            {isCollapsed ? <ChevronDown size={18} /> : <ChevronUp size={18} />}
          </button>
        </div>
      </div>
      
      {!isCollapsed && (
        <div className="animate-in fade-in slide-in-from-top-2 duration-300 space-y-4">
          <div className="space-y-1.5 max-h-[40vh] overflow-y-auto pr-1 custom-scrollbar">
            {checklist.map(item => (
              <div key={item.id} className="flex items-center gap-3 p-1 group">
                <button onClick={() => onUpdate(checklist.map(i => i.id === item.id ? { ...i, checked: !i.checked } : i))} className={`w-5 h-5 rounded-md border transition-all flex items-center justify-center ${item.checked ? 'bg-blue-600 border-blue-600 text-white' : 'border-slate-300 bg-white'}`}>{item.checked && <Check size={14} strokeWidth={4} />}</button>
                <span className={`flex-1 text-sm font-bold transition-all ${item.checked ? 'text-slate-300 line-through' : 'text-slate-600'}`}>{item.text}</span>
                <button onClick={() => onUpdate(checklist.filter(i => i.id !== item.id))} className="p-1 opacity-0 group-hover:opacity-100 text-red-300 hover:text-red-500 transition-all"><Trash2 size={14} /></button>
              </div>
            ))}
          </div>
          <div className="pt-2 flex gap-2">
            <input className="flex-1 bg-slate-50 rounded-xl px-4 py-2.5 text-xs font-bold border border-slate-100 focus:border-blue-300 outline-none" placeholder="添加新项..." value={newItem} onChange={e => setnewItem(e.target.value)} onKeyPress={e => e.key === 'Enter' && newItem && (onUpdate([...checklist, { id: Date.now().toString(), text: newItem, checked: false }]), setnewItem(''))} />
            <button onClick={() => newItem && (onUpdate([...checklist, { id: Date.now().toString(), text: newItem, checked: false }]), setnewItem(''))} className="bg-blue-600 text-white w-10 h-10 rounded-xl flex items-center justify-center"><Plus size={20} /></button>
          </div>
        </div>
      )}
    </div>
  );
}

function BookForm({ templates, onSubmit }: { templates: PackingTemplate[], onSubmit: (n: string, c: string[], sd: string, d: number, t: string[]) => void }) {
  const [name, setName] = useState('');
  const [startDate, setStartDate] = useState(new Date().toISOString().split('T')[0]);
  const [duration, setDuration] = useState(1);
  const [selectedCountries, setSelectedCountries] = useState<string[]>([]);
  const [selectedTags, setSelectedTags] = useState<string[]>([]);

  // Group countries by continent
  const continentOrder = ['亚洲', '欧洲', '北美洲', '南美洲', '大洋洲', '非洲'];
  const groupedCountries = useMemo(() => {
    const groups: Record<string, typeof COUNTRIES> = {};
    COUNTRIES.forEach(c => {
      const continent = c.continent || '其他';
      if (!groups[continent]) groups[continent] = [];
      groups[continent].push(c);
    });
    return groups;
  }, []);

  return (
    <div className="space-y-6">
      <input className="w-full px-4 py-4 rounded-2xl bg-slate-50 border border-slate-200 font-black text-sm" placeholder="旅程名称" value={name} onChange={e => setName(e.target.value)} />
      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-1"><label className="text-[10px] font-black text-slate-400 uppercase ml-1">开始日期</label><input type="date" className="w-full p-3 rounded-xl bg-slate-50 border border-slate-200 font-black text-sm" value={startDate} onChange={e => setStartDate(e.target.value)} /></div>
        <div className="space-y-1"><label className="text-[10px] font-black text-slate-400 uppercase ml-1">行程天数</label><input type="number" min="1" className="w-full p-3 rounded-xl bg-slate-50 border border-slate-200 font-black text-sm" value={duration} onChange={e => setDuration(parseInt(e.target.value) || 1)} /></div>
      </div>
      
      <div className="space-y-4">
        <label className="text-[10px] font-black text-slate-400 uppercase ml-1">目的地</label>
        <div className="space-y-6 max-h-[300px] overflow-y-auto pr-2 custom-scrollbar border border-slate-100 bg-slate-50/30 p-4 rounded-3xl">
          {continentOrder.map(continent => {
            const countries = groupedCountries[continent];
            if (!countries) return null;
            return (
              <div key={continent} className="space-y-2">
                <h5 className="text-[10px] font-black text-slate-300 uppercase tracking-widest pl-1 border-l-2 border-slate-200 leading-none py-1">{continent}</h5>
                <div className="flex flex-wrap gap-2">
                  {countries.map(c => (
                    <button 
                      key={c.name} 
                      onClick={() => setSelectedCountries(p => p.includes(c.name) ? p.filter(x => x !== c.name) : [...p, c.name])} 
                      className={`px-3 py-1.5 rounded-xl border text-[10px] font-black transition-all ${selectedCountries.includes(c.name) ? 'bg-blue-600 border-blue-600 text-white shadow-md' : 'bg-white border-slate-100 text-slate-500 hover:border-slate-300'}`}
                    >
                      {c.name}
                    </button>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="space-y-2"><label className="text-[10px] font-black text-slate-400 uppercase ml-1">旅程属性</label><div className="flex flex-wrap gap-2">{templates.map(t => (<button key={t.tagName} onClick={() => setSelectedTags(p => p.includes(t.tagName) ? p.filter(x => x !== t.tagName) : [...p, t.tagName])} className={`px-4 py-2 rounded-xl border-2 text-[10px] font-black transition-all ${selectedTags.includes(t.tagName) ? 'bg-indigo-600 border-indigo-600 text-white shadow-md' : 'bg-white border-slate-100 text-slate-500'}`}><TagIcon size={10} className="inline mr-1" /> {t.tagName}</button>))}</div></div>
      <button disabled={!name || selectedCountries.length === 0} onClick={() => onSubmit(name, selectedCountries, startDate, duration, selectedTags)} className="w-full py-4 rounded-2xl bg-blue-600 text-white font-black shadow-xl disabled:opacity-50 active:scale-95 transition-all">开启旅程</button>
    </div>
  );
}

function ExpenseForm({ initialValues, activeBook, onSubmit }: { initialValues?: Expense, activeBook: Book, onSubmit: (d: Partial<Expense>) => void }) {
  const [formData, setFormData] = useState<Partial<Expense>>(initialValues || { 
    date: new Date().toISOString().split('T')[0], 
    category: '餐饮', 
    subCategory: '午餐',
    currency: (Object.keys(activeBook.currencies)[0] as CurrencyCode) || 'CNY', 
    amount: 0, 
    remark: '',
    paymentMethod: '手机支付',
    platform: ''
  });

  const [isManualCny, setIsManualCny] = useState(initialValues ? initialValues.currency !== 'CNY' && (initialValues.rate !== activeBook.currencies[initialValues.currency]) : false);
  const [manualCnyAmount, setManualCnyAmount] = useState(initialValues ? initialValues.amount * initialValues.rate : 0);

  const availableCurrencies = Object.keys(activeBook.currencies) as CurrencyCode[];

  const effectiveRate = useMemo(() => {
    if (formData.currency === 'CNY') return 1;
    if (isManualCny && manualCnyAmount > 0 && formData.amount! > 0) {
      return manualCnyAmount / formData.amount!;
    }
    return activeBook.currencies[formData.currency!] || 1;
  }, [formData.currency, formData.amount, isManualCny, manualCnyAmount, activeBook.currencies]);

  const handleSubmit = () => {
    onSubmit({ 
      ...formData, 
      rate: effectiveRate 
    });
  };

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-3">
        <input type="date" className="p-3 rounded-xl bg-slate-50 border border-slate-100 font-black text-sm outline-none" value={formData.date} onChange={e => setFormData({ ...formData, date: e.target.value })} />
        <select className="p-3 rounded-xl bg-slate-50 border border-slate-100 font-black text-sm outline-none" value={formData.currency} onChange={e => {
            const curr = e.target.value as CurrencyCode;
            setFormData({ ...formData, currency: curr });
            if (curr === 'CNY') setIsManualCny(false);
          }}>
          {availableCurrencies.map(c => <option key={c} value={c}>{c}</option>)}
        </select>
      </div>

      <div className="space-y-3">
        <div className="relative">
          <span className="absolute left-4 top-1/2 -translate-y-1/2 font-black text-slate-300 text-xl">{formData.currency}</span>
          <input type="number" step="0.01" className="p-5 pl-16 rounded-2xl bg-slate-50 border border-slate-100 font-black text-3xl w-full focus:bg-white focus:border-blue-400 transition-all outline-none" placeholder="0.00" value={formData.amount || ''} onChange={e => setFormData({ ...formData, amount: parseFloat(e.target.value) || 0 })} autoFocus />
        </div>

        {formData.currency !== 'CNY' && (
          <div className="px-1 space-y-3">
            <div className="flex items-center justify-between">
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-2">
                <input type="checkbox" className="w-3 h-3 rounded text-blue-600" checked={isManualCny} onChange={e => setIsManualCny(e.target.checked)} />
                手动输入人民币金额 (单笔汇率)
              </label>
              {!isManualCny && (
                <div className="text-[10px] font-black text-slate-400">≈ ¥ {(formData.amount! * effectiveRate).toFixed(2)}</div>
              )}
            </div>
            
            {isManualCny && (
              <div className="space-y-2 animate-in slide-in-from-top-2 duration-200">
                <div className="relative">
                  <span className="absolute left-4 top-1/2 -translate-y-1/2 font-black text-slate-300 text-sm">CNY</span>
                  <input type="number" step="0.01" className="p-3 pl-14 rounded-xl bg-blue-50/50 border border-blue-100 font-black text-lg w-full outline-none focus:bg-white focus:border-blue-400 transition-all" placeholder="输入实际扣款的人民币金额" value={manualCnyAmount || ''} onChange={e => setManualCnyAmount(parseFloat(e.target.value) || 0)} />
                </div>
                <div className="text-[10px] font-black text-blue-600 bg-blue-50 px-3 py-1.5 rounded-lg border border-blue-100">
                  当前单笔结算汇率：1 {formData.currency} = {effectiveRate.toFixed(4)} CNY
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      <div className="space-y-4">
        <div className="flex overflow-x-auto gap-2 py-1 horizontal-scroll">
          {(Object.keys(CATEGORIES) as CategoryType[]).map(cat => (
            <button key={cat} onClick={() => setFormData({ ...formData, category: cat, subCategory: CATEGORIES[cat].subCategories?.[0] || '' })} className={`flex-shrink-0 px-5 py-3 rounded-2xl border-2 text-xs font-black transition-all ${formData.category === cat ? 'bg-blue-600 text-white border-blue-600 shadow-md' : 'bg-white text-slate-500 border-slate-100'}`}>{CATEGORIES[cat].icon} {cat}</button>
          ))}
        </div>
        <div className="flex overflow-x-auto gap-2 py-1 horizontal-scroll bg-slate-50 p-2 rounded-2xl">
          {CATEGORIES[formData.category!].subCategories?.map(sub => (<button key={sub} onClick={() => setFormData({ ...formData, subCategory: sub })} className={`flex-shrink-0 px-4 py-2 rounded-xl text-[10px] font-black transition-all ${formData.subCategory === sub ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-400'}`}>{sub}</button>))}
        </div>
      </div>

      <div className={!['餐饮', '购物', '其他'].includes(formData.category!) ? "grid grid-cols-2 gap-3" : "block"}>
        <div className="space-y-1">
          <label className="text-[10px] font-black text-slate-400 uppercase ml-1">支付方式</label>
          <div className="grid grid-cols-2 gap-1 bg-slate-50 p-1 rounded-xl">
            {(['手机支付', '现金', '信用卡', '其他'] as PaymentMethod[]).map(pm => (<button key={pm} onClick={() => setFormData({ ...formData, paymentMethod: pm })} className={`p-2 rounded-lg text-[9px] font-black transition-all ${formData.paymentMethod === pm ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-400'}`}>{pm === '手机支付' && <Smartphone size={10} className="inline mr-1" />}{pm === '现金' && <Banknote size={10} className="inline mr-1" />}{pm === '信用卡' && <CreditCard size={10} className="inline mr-1" />}{pm}</button>))}
          </div>
        </div>
        {!['餐饮', '购物', '其他'].includes(formData.category!) && (
          <div className="space-y-1"><label className="text-[10px] font-black text-slate-400 uppercase ml-1">预定平台</label><input className="w-full p-3 rounded-xl bg-slate-50 border border-slate-100 font-bold text-xs outline-none focus:bg-white focus:border-blue-400" placeholder="如: 美团, Booking" value={formData.platform} onChange={e => setFormData({ ...formData, platform: e.target.value })} /></div>
        )}
      </div>

      <textarea className="w-full p-4 rounded-2xl bg-slate-50 border border-slate-100 font-bold text-sm outline-none focus:bg-white focus:border-blue-400 transition-all" placeholder="备注信息..." rows={2} value={formData.remark} onChange={e => setFormData({ ...formData, remark: e.target.value })} />
      <button onClick={handleSubmit} className="w-full py-5 rounded-2xl bg-blue-600 text-white font-black shadow-xl active:scale-95 transition-all">保存记录</button>
    </div>
  );
}

function DashboardCard({ book, totalCny }: { book: Book, totalCny: number }) {
  const status = getTripStatus(book);
  return (
    <div className="p-4"><div className="bg-gradient-to-br from-blue-600 to-indigo-700 rounded-[32px] p-6 text-white shadow-xl relative overflow-hidden">
      <div className="flex justify-between items-start z-10 relative">
        <div className="space-y-1"><p className="text-[10px] font-black opacity-70 uppercase tracking-widest">累计旅途总支出</p><div className="text-3xl font-black flex items-baseline gap-1"><span className="text-sm opacity-80">¥</span>{totalCny.toLocaleString()}</div></div>
        <div className="bg-white/20 backdrop-blur-md px-4 py-2 rounded-2xl flex flex-col items-center min-w-[70px]"><p className="text-[9px] font-black opacity-70 uppercase tracking-tighter">{status.type === 'UPCOMING' ? '出发倒计时' : status.type === 'ONGOING' ? '进行中' : '已结束'}</p><p className="text-xl font-black">{status.type === 'UPCOMING' ? `${status.value} 天` : status.type === 'ONGOING' ? `第 ${status.value} 天` : '已结束'}</p></div>
      </div>
      <div className="mt-8 flex gap-3 z-10 relative"><div className="bg-black/10 rounded-full px-3 py-1 flex items-center gap-1 text-[10px] font-black"><Calendar size={12} /> {book.startDate}</div><div className="bg-black/10 rounded-full px-3 py-1 flex items-center gap-1 text-[10px] font-black"><Clock size={12} /> {book.duration} DAYS</div></div>
      <Compass className="absolute -right-8 -bottom-8 w-40 h-40 opacity-10 rotate-12" />
    </div></div>
  );
}

// Fix: Added key to props type to resolve TypeScript assignment error in maps
function ExpenseItem({ expense, onClick }: { expense: Expense, onClick: () => void, key?: React.Key }) {
  return (
    <div onClick={onClick} className="bg-white rounded-2xl p-4 flex items-center justify-between shadow-sm border border-slate-100 active:scale-98 transition-all cursor-pointer">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-full bg-slate-50 flex items-center justify-center text-xl">{CATEGORIES[expense.category].icon}</div>
        <div className="flex-1 min-w-0">
          <p className="font-bold text-slate-800 text-sm truncate">
            {expense.category} · {expense.subCategory}{expense.remark ? ` · ${expense.remark}` : ''}
          </p>
          <p className="text-[10px] text-slate-400 font-black truncate">
            {expense.date} · {expense.paymentMethod} {expense.platform ? `· ${expense.platform}` : ''}
          </p>
        </div>
      </div>
      <div className="text-right flex-shrink-0 ml-2">
        <p className="font-black text-slate-800 text-sm">{expense.currency} {expense.amount.toLocaleString()}</p>
        <p className="text-[10px] text-slate-400 font-bold">≈ ¥ {Math.round(expense.amount * (expense.rate || 1)).toLocaleString()}</p>
      </div>
    </div>
  );
}

function ExpenseDetail({ expense, onEdit, onDelete }: { expense: Expense, onEdit: () => void, onDelete: () => void }) {
  return (
    <div className="space-y-6">
      <div className="flex flex-col items-center p-8 bg-slate-50 rounded-[32px] border border-slate-100"><div className="text-5xl mb-3">{CATEGORIES[expense.category].icon}</div><div className="text-3xl font-black text-slate-800">{expense.currency} {expense.amount.toLocaleString()}</div><div className="text-[11px] font-black text-slate-400 mt-1 uppercase tracking-widest">折合约为 ¥ {Math.round(expense.amount * (expense.rate || 1)).toLocaleString()}</div></div>
      <div className="space-y-4 px-2">
        <div className="flex justify-between items-center"><span className="text-[11px] font-black text-slate-400 uppercase tracking-widest">消费日期</span><span className="text-sm font-bold text-slate-800">{expense.date}</span></div>
        <div className="flex justify-between items-center"><span className="text-[11px] font-black text-slate-400 uppercase tracking-widest">所属分类</span><span className="text-sm font-bold text-slate-800">{expense.category} - {expense.subCategory}</span></div>
        <div className="flex justify-between items-center"><span className="text-[11px] font-black text-slate-400 uppercase tracking-widest">支付方式</span><span className="text-sm font-bold text-slate-800">{expense.paymentMethod}</span></div>
        {expense.platform && <div className="flex justify-between items-center"><span className="text-[11px] font-black text-slate-400 uppercase tracking-widest">预定平台</span><span className="text-sm font-bold text-slate-800">{expense.platform}</span></div>}
        <div className="flex flex-col gap-1.5"><span className="text-[11px] font-black text-slate-400 uppercase tracking-widest">消费备注</span><span className="text-sm font-bold text-slate-800 bg-slate-50 p-3 rounded-xl min-h-[50px]">{expense.remark || '未填写备注'}</span></div>
      </div>
      <div className="flex gap-3"><button onClick={onEdit} className="flex-1 py-4 bg-blue-600 text-white rounded-2xl font-black shadow-lg flex items-center justify-center gap-2 transition-all active:scale-95"><Edit2 size={16} />编辑</button><button onClick={onDelete} className="flex-1 py-4 bg-red-50 text-red-600 rounded-2xl font-black flex items-center justify-center gap-2 transition-all active:scale-95 hover:bg-red-100"><Trash2 size={16} />删除</button></div>
    </div>
  );
}

function ItineraryPage({ book, onUpdate }: { book: Book, onUpdate: (u: Partial<Book>) => void }) {
  const [showForm, setShowForm] = useState(false);
  const [showAccForm, setShowAccForm] = useState(false);
  const [newTransport, setNewTransport] = useState<Partial<Flight>>({ type: '飞机' });
  const [newAccommodation, setNewAccommodation] = useState<Partial<Accommodation>>({ name: '', address: '', dateRange: '' });
  const [accDates, setAccDates] = useState({ checkIn: '', checkOut: '' });

  const getTransportIcon = (type: TransportType) => {
    switch(type) {
      case '火车': return <TrainFront size={24} />;
      case '大巴': return <Bus size={24} />;
      case '轮渡': return <Ship size={24} />;
      default: return <Plane size={24} />;
    }
  };

  const handleEditTransport = (f: Flight) => {
    setNewTransport(f);
    setShowForm(true);
  };

  const handleSaveTransport = () => {
    if (newTransport.flightNo && newTransport.from && newTransport.to && newTransport.time) {
      if (newTransport.id) {
        // Edit existing
        const updatedFlights = (book.flights || []).map(f => f.id === newTransport.id ? { ...f, ...newTransport } as Flight : f);
        onUpdate({ flights: updatedFlights });
      } else {
        // Add new
        onUpdate({ flights: [...(book.flights || []), { ...newTransport, id: Date.now().toString() } as Flight] });
      }
      setShowForm(false);
      setNewTransport({ type: '飞机' });
    }
  };

  return (
    <div className="p-4 space-y-8 flex-1 animate-in fade-in overflow-y-auto pb-24">
      {/* 交通记录 */}
      <div className="space-y-4">
        <div className="flex justify-between items-center">
          <h4 className="text-xs font-black text-slate-400 uppercase tracking-widest px-1">交通行程记录</h4>
          <button onClick={() => { setNewTransport({ type: '飞机' }); setShowForm(true); }} className="p-2 bg-blue-600 text-white rounded-xl shadow-lg hover:bg-blue-700 transition-colors"><Plus size={16} /></button>
        </div>
        <div className="space-y-4">
          {book.flights?.map(f => {
            const dateStr = f.time.split('T')[0];
            const depTime = f.time.split('T')[1];
            const arrTime = f.arrivalTime?.split('T')[1] || '--:--';
            
            return (
              <div key={f.id} className="bg-white rounded-[24px] border border-slate-100 shadow-sm overflow-hidden group">
                {/* Header: Light blue box */}
                <div className="bg-blue-50/80 px-5 py-2.5 flex justify-between items-center border-b border-blue-100/50">
                  <div className="flex items-center gap-2">
                    <span className="font-black text-blue-600 text-sm tracking-tight">{f.flightNo}</span>
                    <span className="text-[10px] font-bold text-blue-400 bg-white/60 px-1.5 py-0.5 rounded-md border border-blue-100/50">{f.type}</span>
                  </div>
                  <span className="text-[10px] font-black text-slate-400 flex items-center gap-1">
                    <Calendar size={10} /> {dateStr}
                  </span>
                </div>
                
                {/* Body: From/To with animation */}
                <div className="p-6 relative">
                  <div className="absolute top-2 right-2 flex gap-1 opacity-0 group-hover:opacity-100 transition-all">
                    <button 
                      onClick={() => handleEditTransport(f)} 
                      className="p-1.5 text-blue-400 hover:text-blue-600"
                    >
                      <Edit2 size={14} />
                    </button>
                    <button 
                      onClick={() => onUpdate({ flights: book.flights?.filter(x => x.id !== f.id) })} 
                      className="p-1.5 text-red-300 hover:text-red-500"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                  
                  <div className="flex items-center justify-between gap-2">
                    {/* Departure */}
                    <div className="flex-1">
                      <h5 className="text-xl font-black text-slate-800 mb-1 leading-tight">{f.from}</h5>
                      <p className="text-sm font-bold text-blue-600 flex items-center gap-1">
                        <Clock size={12} strokeWidth={3} /> {depTime}
                      </p>
                    </div>

                    {/* Animated Icon */}
                    <div className="flex flex-col items-center justify-center min-w-[60px] text-slate-200">
                      <div className="animate-slide-right text-blue-400/60">
                        {getTransportIcon(f.type || '飞机')}
                      </div>
                      <div className="w-full h-0.5 bg-slate-100 rounded-full mt-1 relative overflow-hidden">
                        <div className="absolute inset-0 bg-blue-400/20 animate-pulse"></div>
                      </div>
                    </div>

                    {/* Arrival */}
                    <div className="flex-1 text-right">
                      <h5 className="text-xl font-black text-slate-800 mb-1 leading-tight">{f.to}</h5>
                      <p className="text-sm font-bold text-slate-400 flex items-center gap-1 justify-end">
                        {arrTime} <Clock size={12} strokeWidth={3} />
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
        {(!book.flights || book.flights.length === 0) && <div className="text-center py-6 opacity-30 text-[10px] italic flex flex-col items-center gap-2"><Plane size={24} className="opacity-20" /> 暂无行程安排</div>}
      </div>

      {/* 住宿安排 */}
      <div className="space-y-4">
        <div className="flex justify-between items-center">
          <h4 className="text-xs font-black text-slate-400 uppercase tracking-widest px-1">住宿安排</h4>
          <button onClick={() => { setNewAccommodation({ name: '', address: '' }); setAccDates({ checkIn: '', checkOut: '' }); setShowAccForm(true); }} className="p-2 bg-indigo-600 text-white rounded-xl shadow-lg hover:bg-indigo-700 transition-colors"><Plus size={16} /></button>
        </div>
        <div className="space-y-3">
          {book.accommodations?.map(acc => (
            <div key={acc.id} className="bg-white p-5 rounded-[24px] border border-slate-100 shadow-sm flex items-center justify-between group">
              <div className="flex gap-4 items-center">
                <div className="w-10 h-10 rounded-full bg-slate-50 flex items-center justify-center text-indigo-600">
                  <Hotel size={18} />
                </div>
                <div className="space-y-1">
                  <p className="font-black text-sm text-slate-800 truncate max-w-[150px]">{acc.name}</p>
                  <p className="text-[10px] font-black text-slate-400 truncate max-w-[150px]">{acc.address || '暂无详细地址'}</p>
                </div>
              </div>
              <div className="text-right space-y-1">
                <p className="text-[10px] font-black text-indigo-600">{acc.dateRange}</p>
                <button onClick={() => onUpdate({ accommodations: book.accommodations?.filter(x => x.id !== acc.id) })} className="text-[10px] font-black text-red-400 uppercase opacity-0 group-hover:opacity-100 transition-opacity">删除</button>
              </div>
            </div>
          ))}
          {(!book.accommodations || book.accommodations.length === 0) && <div className="text-center py-6 opacity-30 text-[10px] italic flex flex-col items-center gap-2"><Home size={24} className="opacity-20" /> 暂无住宿安排</div>}
        </div>
      </div>
      
      {/* 装备清单 */}
      <ChecklistSection checklist={book.checklist} onUpdate={items => onUpdate({ checklist: items })} />

      {/* 交通表单弹窗 */}
      <Modal isOpen={showForm} onClose={() => { setShowForm(false); setNewTransport({ type: '飞机' }); }} title={newTransport.id ? "编辑行程" : "新增行程"}>
        <div className="space-y-5">
          <div className="space-y-1">
            <label className="text-[10px] font-black text-slate-400 uppercase ml-1">交通工具类型</label>
            <div className="grid grid-cols-4 gap-2">
              {(['飞机', '火车', '大巴', '轮渡'] as TransportType[]).map(t => (
                <button key={t} onClick={() => setNewTransport({ ...newTransport, type: t })} className={`py-3 rounded-xl border-2 flex flex-col items-center gap-1 transition-all ${newTransport.type === t ? 'bg-blue-600 border-blue-600 text-white shadow-md' : 'bg-white text-slate-400 border-slate-100'}`}>
                  {getTransportIcon(t)}
                  <span className="text-[9px] font-black">{t}</span>
                </button>
              ))}
            </div>
          </div>
          <div className="space-y-1">
            <label className="text-[10px] font-black text-slate-400 uppercase ml-1">航班号/车次/编号</label>
            <input className="w-full p-4 bg-slate-50 border border-slate-100 rounded-xl font-black text-sm outline-none focus:border-blue-300 transition-all" placeholder="例如：CA1234, G102" value={newTransport.flightNo || ''} onChange={e => setNewTransport({ ...newTransport, flightNo: e.target.value })} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1"><label className="text-[10px] font-black text-slate-400 uppercase ml-1">出发地</label><input className="w-full p-4 bg-slate-50 border border-slate-100 rounded-xl font-black text-sm outline-none focus:border-blue-300 transition-all" placeholder="城市/枢纽" value={newTransport.from || ''} onChange={e => setNewTransport({ ...newTransport, from: e.target.value })} /></div>
            <div className="space-y-1"><label className="text-[10px] font-black text-slate-400 uppercase ml-1">目的地</label><input className="w-full p-4 bg-slate-50 border border-slate-100 rounded-xl font-black text-sm outline-none focus:border-blue-300 transition-all" placeholder="城市/枢纽" value={newTransport.to || ''} onChange={e => setNewTransport({ ...newTransport, to: e.target.value })} /></div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1"><label className="text-[10px] font-black text-slate-400 uppercase ml-1">出发时间</label><input type="datetime-local" className="w-full p-3 bg-slate-50 border border-slate-100 rounded-xl font-black text-[10px] outline-none focus:border-blue-300 transition-all" value={newTransport.time || ''} onChange={e => setNewTransport({ ...newTransport, time: e.target.value })} /></div>
            <div className="space-y-1"><label className="text-[10px] font-black text-slate-400 uppercase ml-1">到达时间</label><input type="datetime-local" className="w-full p-3 bg-slate-50 border border-slate-100 rounded-xl font-black text-[10px] outline-none focus:border-blue-300 transition-all" value={newTransport.arrivalTime || ''} onChange={e => setNewTransport({ ...newTransport, arrivalTime: e.target.value })} /></div>
          </div>
          <button onClick={handleSaveTransport} className="w-full py-4 bg-blue-600 text-white rounded-2xl font-black shadow-xl active:scale-95 transition-all">保存行程</button>
        </div>
      </Modal>

      {/* 住宿表单弹窗 */}
      <Modal isOpen={showAccForm} onClose={() => setShowAccForm(false)} title="新增住宿安排">
        <div className="space-y-5">
          <div className="space-y-1">
            <label className="text-[10px] font-black text-slate-400 uppercase ml-1">酒店/住所名称</label>
            <input className="w-full p-4 bg-slate-50 border border-slate-100 rounded-xl font-black text-sm outline-none focus:border-blue-300 transition-all" placeholder="输入酒店或民宿名称" value={newAccommodation.name || ''} onChange={e => setNewAccommodation({ ...newAccommodation, name: e.target.value })} />
          </div>
          <div className="space-y-1">
            <label className="text-[10px] font-black text-slate-400 uppercase ml-1">详细地址 (可选)</label>
            <input className="w-full p-4 bg-slate-50 border border-slate-100 rounded-xl font-black text-sm outline-none focus:border-blue-300 transition-all" placeholder="输入住所详细地址" value={newAccommodation.address || ''} onChange={e => setNewAccommodation({ ...newAccommodation, address: e.target.value })} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-[10px] font-black text-slate-400 uppercase ml-1">入住日期</label>
              <input type="date" className="w-full p-4 bg-slate-50 border border-slate-100 rounded-xl font-black text-sm outline-none focus:border-blue-300 transition-all" value={accDates.checkIn} onChange={e => setAccDates({ ...accDates, checkIn: e.target.value })} />
            </div>
            <div className="space-y-1">
              <label className="text-[10px] font-black text-slate-400 uppercase ml-1">退房日期</label>
              <input type="date" className="w-full p-4 bg-slate-50 border border-slate-100 rounded-xl font-black text-sm outline-none focus:border-blue-300 transition-all" value={accDates.checkOut} onChange={e => setAccDates({ ...accDates, checkOut: e.target.value })} />
            </div>
          </div>
          <button onClick={() => {
              if(newAccommodation.name && accDates.checkIn && accDates.checkOut) { 
                const range = `${accDates.checkIn.split('-').slice(1).join('/')} - ${accDates.checkOut.split('-').slice(1).join('/')}`;
                onUpdate({ accommodations: [...(book.accommodations || []), { ...newAccommodation, id: Date.now().toString(), dateRange: range } as Accommodation] }); 
                setShowAccForm(false); 
              }
            }} className="w-full py-4 bg-indigo-600 text-white rounded-2xl font-black shadow-xl active:scale-95 transition-all">保存住宿</button>
        </div>
      </Modal>
    </div>
  );
}

function EmptyState() {
  return (<div className="flex-1 flex flex-col items-center justify-center text-slate-300 px-10 text-center space-y-4"><div className="w-24 h-24 bg-slate-100 rounded-[40px] flex items-center justify-center"><Compass size={48} className="opacity-20 animate-pulse" /></div><div className="space-y-1"><p className="text-sm font-black text-slate-600">还没准备好去哪玩吗？</p><p className="text-[11px] font-bold opacity-70">点击左上角菜单开启您的第一本旅行账本</p></div></div>);
}
