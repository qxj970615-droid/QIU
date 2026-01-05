
import React, { useState, useEffect, useMemo, useRef } from 'react';
import { 
  Settings, 
  Plus, 
  History as HistoryIcon, 
  Calculator, 
  ChevronRight, 
  ChevronDown,
  Check, 
  Trash2, 
  X, 
  Archive,
  CreditCard,
  Banknote,
  MoreHorizontal,
  ChevronLeft,
  ArrowRight,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  Layers,
  ChevronUp,
  Filter,
  Wallet,
  Download,
  Upload,
  Menu,
  Briefcase,
  BookOpen,
  Calendar,
  Clock,
  MapPin,
  Map,
  Compass,
  Clock3,
  Zap,
  Edit2,
  ListChecks,
  Tag as TagIcon,
  Plane,
  Home,
  Trophy,
  Navigation,
  TrainFront,
  PlusCircle,
  SortAsc,
  SortDesc
} from 'lucide-react';
import { Book, Expense, CategoryType, CurrencyCode, PaymentMethod, ExchangeEntry, PackingTemplate, ChecklistItem, Flight, RaceInfo, Accommodation } from './types';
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
  
  return { type: 'PAST', value: 0 };
};

// --- Components ---

const Modal = ({ isOpen, onClose, title, children }: { isOpen: boolean, onClose: () => void, title: string, children?: React.ReactNode }) => {
  if (!isOpen) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
      <div className="bg-white rounded-2xl w-full max-w-md max-h-[90vh] overflow-y-auto flex flex-col shadow-2xl">
        <div className="p-4 border-b flex justify-between items-center bg-slate-50/50">
          <h3 className="font-bold text-lg text-slate-800">{title}</h3>
          <button onClick={onClose} className="p-2 hover:bg-slate-200 rounded-full transition-colors text-slate-500"><X className="w-5 h-5" /></button>
        </div>
        <div className="p-6">
          {children}
        </div>
      </div>
    </div>
  );
};

export default function App() {
  // State
  const [isSidebarOpen, setIsSidebarOpen] = useState<boolean>(false);
  const [isBookModalOpen, setIsBookModalOpen] = useState<boolean>(false);
  const [isExpenseModalOpen, setIsExpenseModalOpen] = useState<boolean>(false);
  const [isSettingsModalOpen, setIsSettingsModalOpen] = useState<boolean>(false);
  const [isExchangeModalOpen, setIsExchangeModalOpen] = useState<boolean>(false);
  const [isDetailModalOpen, setIsDetailModalOpen] = useState<boolean>(false);
  const [isTemplateModalOpen, setIsTemplateModalOpen] = useState<boolean>(false);
  const [activeTab, setActiveTab] = useState<'ledger' | 'itinerary'>('ledger');
  
  const [books, setBooks] = useState<Book[]>([]);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [activeBookId, setActiveBookId] = useState<string | null>(null);
  const [lastNonArchivedId, setLastNonArchivedId] = useState<string | null>(null);
  
  const [packingTemplates, setPackingTemplates] = useState<PackingTemplate[]>([]);
  
  const [isStatsExpanded, setIsStatsExpanded] = useState(true);
  const [categoryFilter, setCategoryFilter] = useState<CategoryType | '全部'>('全部');
  const [sortConfig, setSortConfig] = useState<{ field: 'date' | 'amount', order: 'asc' | 'desc' }>({ field: 'date', order: 'desc' });

  const [editingExpense, setEditingExpense] = useState<Expense | null>(null);
  const [selectedExpenseForDetail, setSelectedExpenseForDetail] = useState<Expense | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  // Load Data
  useEffect(() => {
    const savedBooks = localStorage.getItem('tripledger_books');
    const savedExpenses = localStorage.getItem('tripledger_expenses');
    const savedTemplates = localStorage.getItem('tripledger_templates');

    if (savedBooks) {
      const parsedBooks = JSON.parse(savedBooks);
      setBooks(parsedBooks);
      const firstActive = parsedBooks.find((b: Book) => !b.isArchived);
      if (firstActive) {
        setActiveBookId(firstActive.id);
        setLastNonArchivedId(firstActive.id);
      } else if (parsedBooks.length > 0) {
        setActiveBookId(parsedBooks[0].id);
      }
    }
    if (savedExpenses) setExpenses(JSON.parse(savedExpenses));
    
    if (savedTemplates) {
      setPackingTemplates(JSON.parse(savedTemplates));
    } else {
      setPackingTemplates(DEFAULT_PACKING_TEMPLATES);
    }
  }, []);

  // Save Data
  useEffect(() => {
    localStorage.setItem('tripledger_books', JSON.stringify(books));
    localStorage.setItem('tripledger_expenses', JSON.stringify(expenses));
    localStorage.setItem('tripledger_templates', JSON.stringify(packingTemplates));
  }, [books, expenses, packingTemplates]);

  // Computed
  const activeBook = useMemo(() => books.find(b => b.id === activeBookId), [books, activeBookId]);
  const isViewingArchived = activeBook?.isArchived || false;

  const bookTotals = useMemo(() => {
    const totals: Record<string, number> = {};
    books.forEach(book => {
      let total = 0;
      expenses.filter(e => e.bookId === book.id && !e.skipRate).forEach(e => {
        total += e.amount * (e.rate || 1);
      });
      totals[book.id] = total;
    });
    return totals;
  }, [books, expenses]);

  const sortedExpenses = useMemo(() => {
    let filtered = expenses.filter(e => e.bookId === activeBookId);
    if (categoryFilter !== '全部') {
      filtered = filtered.filter(e => e.category === categoryFilter);
    }
    return [...filtered].sort((a, b) => {
      let comparison = 0;
      if (sortConfig.field === 'date') {
        comparison = a.date.localeCompare(b.date);
      } else {
        const valA = a.amount * (a.rate || 1);
        const valB = b.amount * (b.rate || 1);
        comparison = valA - valB;
      }
      return sortConfig.order === 'asc' ? comparison : -comparison;
    });
  }, [expenses, activeBookId, sortConfig, categoryFilter]);

  const isDomesticMode = activeBook?.countries.length === 1 && activeBook.countries[0] === '中国';

  const totals = useMemo(() => {
    let totalCny = 0;
    const skipStats: Record<string, number> = {};
    expenses.filter(e => e.bookId === activeBookId).forEach(e => {
      if (e.skipRate) {
        skipStats[e.currency] = (skipStats[e.currency] || 0) + e.amount;
      } else {
        totalCny += e.amount * (e.rate || 1);
      }
    });
    return { totalCny, skipStats };
  }, [expenses, activeBookId]);

  const categoryStats = useMemo(() => {
    const stats: Record<string, number> = {};
    expenses.filter(e => e.bookId === activeBookId).forEach(e => {
      if (!e.skipRate) {
        stats[e.category] = (stats[e.category] || 0) + (e.amount * (e.rate || 1));
      }
    });
    return Object.entries(stats).sort((a, b) => b[1] - a[1]);
  }, [expenses, activeBookId]);

  const currentTripStatus = useMemo(() => activeBook ? getTripStatus(activeBook) : null, [activeBook]);

  // Sidebar Grouping
  const sidebarGroups = useMemo(() => {
    const groups = {
      ongoing: [] as Book[],
      upcoming: [] as Book[],
      past: [] as Book[],
      archived: [] as Book[]
    };
    books.forEach(b => {
      if (b.isArchived) groups.archived.push(b);
      else {
        const status = getTripStatus(b);
        if (status.type === 'ONGOING') groups.ongoing.push(b);
        else if (status.type === 'UPCOMING') groups.upcoming.push(b);
        else groups.past.push(b);
      }
    });
    return groups;
  }, [books]);

  // Actions
  const handleCreateBook = (name: string, countries: string[], startDate: string, duration: number, selectedTags: string[]) => {
    const newCurrencies: Record<string, number> = {};
    const exchangeHistory: Record<string, ExchangeEntry[]> = {};

    countries.forEach(country => {
      const config = COUNTRIES.find(c => c.name === country);
      if (config) {
        const curr = CURRENCIES.find(curr => curr.code === config.currency);
        if (curr) {
          newCurrencies[curr.code] = curr.defaultRate;
          exchangeHistory[curr.code] = [{
            id: 'init-' + Date.now(),
            amount: 0,
            rate: curr.defaultRate,
            date: new Date().toISOString().split('T')[0]
          }];
        }
      }
    });

    if (countries.includes('中国')) newCurrencies['CNY'] = 1;
    if (!(countries.length === 1 && countries[0] === '中国')) {
      if (!newCurrencies['USD']) {
        newCurrencies['USD'] = 7.24;
        exchangeHistory['USD'] = [{
          id: 'init-usd-' + Date.now(),
          amount: 0,
          rate: 7.24,
          date: new Date().toISOString().split('T')[0]
        }];
      }
    }

    const initialChecklist: ChecklistItem[] = [];
    selectedTags.forEach(tag => {
      const template = packingTemplates.find(t => t.tagName === tag);
      if (template) {
        template.items.forEach(item => {
          initialChecklist.push({ id: Math.random().toString(36).substr(2, 9), text: item, checked: false });
        });
      }
    });

    const newBook: Book = {
      id: Date.now().toString(),
      name,
      startDate,
      duration,
      countries,
      tags: selectedTags,
      checklist: initialChecklist,
      isArchived: false,
      currencies: newCurrencies,
      exchangeHistory,
      createdAt: Date.now(),
      flights: [],
      accommodations: []
    };
    setBooks([...books, newBook]);
    setActiveBookId(newBook.id);
    setLastNonArchivedId(newBook.id);
    setIsBookModalOpen(false);
    setIsSidebarOpen(false);
    setActiveTab('ledger');
  };

  const handleUpdateBook = (id: string, updates: Partial<Book>) => {
    setBooks(books.map(b => b.id === id ? { ...b, ...updates } : b));
  };

  const handleDeleteBook = (id: string) => {
    const newBooks = books.filter(b => b.id !== id);
    setBooks(newBooks);
    setExpenses(expenses.filter(e => e.bookId !== id));
    setIsSettingsModalOpen(false);
    const nextBook = newBooks.find(b => !b.isArchived) || newBooks[0];
    setActiveBookId(nextBook?.id || null);
    if (nextBook && !nextBook.isArchived) setLastNonArchivedId(nextBook.id);
  };

  const returnToActive = () => {
    if (lastNonArchivedId) {
      setActiveBookId(lastNonArchivedId);
    } else {
      const firstActive = books.find(b => !b.isArchived);
      if (firstActive) {
        setActiveBookId(firstActive.id);
        setLastNonArchivedId(firstActive.id);
      }
    }
  };

  const handleArchiveBook = (id: string) => {
    const newBooks = books.map(b => b.id === id ? { ...b, isArchived: !b.isArchived } : b);
    setBooks(newBooks);
    setIsSettingsModalOpen(false);
    const firstActive = newBooks.find(b => !b.isArchived);
    if (firstActive) {
      setActiveBookId(firstActive.id);
      setLastNonArchivedId(firstActive.id);
    }
  };

  const handleSaveExpense = (expenseData: Partial<Expense>) => {
    if (editingExpense) {
      setExpenses(expenses.map(e => e.id === editingExpense.id ? { ...e, ...expenseData } as Expense : e));
    } else {
      const isBookDomestic = activeBook?.countries.length === 1 && activeBook.countries[0] === '中国';
      const newExpense: Expense = {
        id: Date.now().toString(),
        bookId: activeBookId!,
        date: new Date().toISOString().split('T')[0],
        category: '餐饮',
        amount: 0,
        currency: isBookDomestic ? 'CNY' : (Object.keys(activeBook?.currencies || {})[0] as CurrencyCode || 'CNY'),
        rate: 1,
        skipRate: false,
        paymentMethod: '现金',
        remark: '',
        ...expenseData
      };
      setExpenses([newExpense, ...expenses]);
    }
    setIsExpenseModalOpen(false);
    setEditingExpense(null);
  };

  const handleDeleteExpense = (id: string) => {
    setExpenses(expenses.filter(e => e.id !== id));
    setIsDetailModalOpen(false);
  };

  const handleUpdateRates = (currency: CurrencyCode, history: ExchangeEntry[], averageRate: number) => {
    if (!activeBookId) return;
    setBooks(books.map(b => {
      if (b.id === activeBookId) {
        return {
          ...b,
          currencies: { ...b.currencies, [currency]: averageRate },
          exchangeHistory: { ...b.exchangeHistory, [currency]: history }
        };
      }
      return b;
    }));
    setIsExchangeModalOpen(false);
  };

  const handleExport = () => {
    const data = { books, expenses, templates: packingTemplates, version: '2.9', exportAt: new Date().toISOString() };
    const jsonStr = JSON.stringify(data, null, 2);
    const fileName = `tripledger_backup_${new Date().toISOString().split('T')[0]}.json`;
    const blob = new Blob([jsonStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = fileName;
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const data = JSON.parse(event.target?.result as string);
        if (data.books && data.expenses) {
          if (confirm('导入数据将覆盖当前所有账本，确定要继续吗？')) {
            setBooks(data.books);
            setExpenses(data.expenses);
            if (data.templates) setPackingTemplates(data.templates);
            const firstActive = data.books.find((b: Book) => !b.isArchived);
            setActiveBookId(firstActive?.id || data.books[0]?.id || null);
            setLastNonArchivedId(firstActive?.id || null);
            setIsSettingsModalOpen(false);
          }
        }
      } catch (err) { alert('文件读取失败'); }
    };
    reader.readAsText(file);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const toggleChecklistItem = (itemId: string) => {
    if (!activeBook) return;
    const newChecklist = activeBook.checklist.map(item => 
      item.id === itemId ? { ...item, checked: !item.checked } : item
    );
    handleUpdateBook(activeBook.id, { checklist: newChecklist });
  };

  const addChecklistItem = (text: string) => {
    if (!activeBook || !text) return;
    const newItem: ChecklistItem = { id: Math.random().toString(36).substr(2, 9), text, checked: false };
    handleUpdateBook(activeBook.id, { checklist: [...activeBook.checklist, newItem] });
  };

  const updatePackingTemplate = (tagName: string, items: string[]) => {
    setPackingTemplates(prev => {
        const existing = prev.find(t => t.tagName === tagName);
        if (existing) {
            return prev.map(t => t.tagName === tagName ? { ...t, items } : t);
        } else {
            return [...prev, { tagName, items }];
        }
    });
  };

  const deletePackingTemplate = (tagName: string) => {
    if (confirm(`确定要彻底删除 "${tagName}" 清单模板标签吗？`)) {
      setPackingTemplates(prev => prev.filter(t => t.tagName !== tagName));
    }
  };

  const addNewPackingTemplate = (tagName: string) => {
    if (!packingTemplates.find(t => t.tagName === tagName)) {
      setPackingTemplates([...packingTemplates, { tagName, items: [] }]);
    }
  };

  const renderBookItem = (book: Book) => {
    const status = getTripStatus(book);
    const isActive = activeBookId === book.id;
    let badgeText = '';
    let badgeColor = '';

    if (book.isArchived) {
      badgeText = '已存档';
      badgeColor = isActive ? 'bg-indigo-700' : 'bg-slate-200 text-slate-500';
    } else if (status.type === 'UPCOMING') {
      badgeText = `倒计时 ${status.value}天`;
      badgeColor = isActive ? 'bg-amber-400' : 'bg-amber-100 text-amber-700';
    } else if (status.type === 'ONGOING') {
      badgeText = `Day ${status.value}`;
      badgeColor = isActive ? 'bg-emerald-400' : 'bg-emerald-100 text-emerald-700';
    } else {
      badgeText = '已结束';
      badgeColor = isActive ? 'bg-slate-500' : 'bg-slate-200 text-slate-500';
    }

    return (
      <button
        key={book.id}
        onClick={() => { 
          setActiveBookId(book.id); 
          if (!book.isArchived) setLastNonArchivedId(book.id);
          setIsSidebarOpen(false); 
        }}
        className={`w-full flex items-center justify-between p-4 rounded-2xl transition-all group ${
          isActive
            ? (book.isArchived ? 'bg-indigo-900 text-white shadow-lg' : status.type === 'UPCOMING' ? 'bg-amber-500 text-white shadow-lg' : 'bg-blue-600 text-white shadow-lg')
            : 'hover:bg-slate-50 text-slate-700 shadow-sm border border-slate-100'
        }`}
      >
        <div className="flex items-center gap-3 min-w-0 text-left">
          <div className={`w-10 h-10 flex-shrink-0 rounded-full flex items-center justify-center shadow-inner border ${isActive ? 'bg-white/20 border-white/20' : 'bg-white border-slate-100'}`}>
            {book.isArchived ? <Archive className="w-5 h-5" /> : status.type === 'UPCOMING' ? <Clock3 className="w-5 h-5" /> : <Compass className="w-5 h-5" />}
          </div>
          <div className="min-w-0 flex-1">
            <div className="font-bold truncate text-sm flex flex-col">
              {book.name}
              <div className="flex items-center gap-1.5 mt-0.5">
                <span className={`text-[9px] font-black px-1.5 py-0.5 rounded uppercase tracking-tighter ${badgeColor}`}>
                  {badgeText}
                </span>
                <span className={`text-[9px] font-bold opacity-60 truncate ${isActive ? 'text-white' : 'text-slate-400'}`}>
                   {book.countries.join(', ')}
                </span>
              </div>
            </div>
          </div>
        </div>
      </button>
    );
  };

  const toggleSort = (field: 'date' | 'amount') => {
    setSortConfig(prev => ({
      field,
      order: prev.field === field ? (prev.order === 'asc' ? 'desc' : 'asc') : 'desc'
    }));
  };

  return (
    <div className="max-w-md mx-auto min-h-screen bg-slate-50 flex flex-col relative pb-20 overflow-x-hidden">
      {/* Sidebar Overlay */}
      {isSidebarOpen && <div className="fixed inset-0 z-[60] bg-black/40 backdrop-blur-xs transition-opacity animate-in fade-in" onClick={() => setIsSidebarOpen(false)} />}
      
      {/* Sidebar Content */}
      <aside className={`fixed inset-y-0 left-0 z-[70] w-72 bg-white shadow-2xl transition-transform duration-300 transform ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full'} flex flex-col`}>
        <div className="p-6 border-b bg-slate-50/50 flex justify-between items-center">
          <h2 className="text-xl font-black text-slate-800">TripLedger</h2>
          <button onClick={() => setIsSidebarOpen(false)} className="p-2 hover:bg-slate-200 rounded-full transition-colors text-slate-400"><X className="w-5 h-5" /></button>
        </div>
        
        <div className="flex-1 overflow-y-auto py-4 px-3 space-y-6">
          <section>
            <div className="flex items-center justify-between mb-2 px-3">
              <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-1.5"><Zap className="w-3 h-3 text-emerald-500 fill-emerald-500" /> 进行中</h4>
              <button onClick={() => { setIsBookModalOpen(true); setIsSidebarOpen(false); }} className="text-blue-600 p-1 hover:bg-blue-50 rounded-full"><Plus className="w-4 h-4" /></button>
            </div>
            <div className="space-y-1">
              {sidebarGroups.ongoing.length > 0 ? sidebarGroups.ongoing.map(renderBookItem) : <div className="text-slate-300 text-[10px] italic px-4 py-2">暂无进行中的旅行</div>}
            </div>
          </section>

          <section>
            <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 px-3 flex items-center gap-1.5"><Clock3 className="w-3 h-3 text-amber-500" /> 即将开始</h4>
            <div className="space-y-1">
              {sidebarGroups.upcoming.length > 0 ? sidebarGroups.upcoming.map(renderBookItem) : <div className="text-slate-300 text-[10px] italic px-4 py-2">暂无计划中的旅行</div>}
            </div>
          </section>

          <section>
            <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 px-3">历史存档</h4>
            <div className="space-y-1">
              {sidebarGroups.archived.length > 0 ? sidebarGroups.archived.map(renderBookItem) : <div className="text-slate-300 text-[10px] italic px-4 py-2">暂无存档记录</div>}
            </div>
          </section>

          <div className="px-3 pt-4 border-t">
            <button onClick={() => { setIsTemplateModalOpen(true); setIsSidebarOpen(false); }} className="w-full flex items-center gap-3 p-4 rounded-2xl bg-slate-100 text-slate-600 font-bold text-sm hover:bg-slate-200 transition-colors">
              <ListChecks className="w-5 h-5" /> 装备清单模板管理
            </button>
          </div>
        </div>
      </aside>

      {/* Main Header */}
      <header className="bg-white px-4 pt-4 pb-3 sticky top-0 z-30 shadow-sm border-b border-slate-100 flex items-center justify-between gap-4">
        <button onClick={() => isViewingArchived ? returnToActive() : setIsSidebarOpen(true)} className="p-2 rounded-full hover:bg-slate-100 text-slate-600">
          {isViewingArchived ? <ChevronLeft className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
        </button>
        <div className="flex-1 text-center min-w-0">
          <h1 className={`text-sm font-black truncate px-2 ${isViewingArchived ? 'text-indigo-900' : 'text-slate-800'}`}>
            {activeBook ? activeBook.name : '旅行记账'}
          </h1>
        </div>
        <div className="flex items-center gap-1">
           {!isDomesticMode && activeBook && (
             <button onClick={() => setIsExchangeModalOpen(true)} className="p-2 rounded-full hover:bg-slate-100 text-blue-600"><Calculator className="w-5 h-5" /></button>
           )}
           <button onClick={() => setIsSettingsModalOpen(true)} className="p-2 rounded-full hover:bg-slate-100 text-slate-600"><Settings className="w-5 h-5" /></button>
        </div>
      </header>

      {/* Main Content Area */}
      {activeBook ? (
        activeTab === 'ledger' ? (
          <div className="flex-1 flex flex-col animate-in fade-in slide-in-from-right-4 duration-300">
            {/* Ledger View Components */}
            <DashboardCard book={activeBook} status={currentTripStatus} totalCny={totals.totalCny} isArchived={isViewingArchived} />
            
            {categoryStats.length > 0 && (
              <div className="px-4 mb-4">
                <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
                  <button onClick={() => setIsStatsExpanded(!isStatsExpanded)} className="w-full flex items-center justify-between p-4 hover:bg-slate-50">
                    <div className="flex items-center gap-2"><h4 className="font-bold text-slate-700 text-sm">消费分析</h4></div>
                    {isStatsExpanded ? <ChevronUp className="w-4 h-4 text-slate-400" /> : <ChevronDown className="w-4 h-4 text-slate-400" />}
                  </button>
                  {isStatsExpanded && (
                    <div className="px-4 pb-4 space-y-3">
                      {categoryStats.map(([cat, amount]) => (
                        <div key={cat} className="space-y-1">
                          <div className="flex justify-between text-[11px] font-bold text-slate-600">
                            <div className="flex items-center gap-1"><span>{CATEGORIES[cat as CategoryType]?.icon}</span><span>{cat}</span></div>
                            <span>¥ {amount.toLocaleString()}</span>
                          </div>
                          <div className="w-full bg-slate-100 h-1.5 rounded-full overflow-hidden">
                            <div className={`h-full rounded-full transition-all duration-700 ${isViewingArchived ? 'bg-indigo-400' : 'bg-blue-400'}`} style={{ width: `${(amount / totals.totalCny) * 100}%` }} />
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}

            <div className="px-4 pb-12 flex-1">
              <div className="flex flex-col gap-3 mb-4">
                <div className="flex items-center justify-between px-1">
                  <h4 className="font-bold text-slate-700 text-sm">记录流水</h4>
                </div>
                <div className="flex items-center gap-2 overflow-x-auto pb-1 horizontal-scroll px-1">
                  <button onClick={() => toggleSort('date')} className={`flex-shrink-0 flex items-center gap-1 px-3 py-1.5 rounded-full text-[10px] font-black border transition-all ${sortConfig.field === 'date' ? 'bg-blue-600 text-white border-blue-600' : 'bg-white text-slate-500 border-slate-200'}`}>
                    日期 {sortConfig.field === 'date' && (sortConfig.order === 'asc' ? <SortAsc className="w-3 h-3" /> : <SortDesc className="w-3 h-3" />)}
                  </button>
                  <button onClick={() => toggleSort('amount')} className={`flex-shrink-0 flex items-center gap-1 px-3 py-1.5 rounded-full text-[10px] font-black border transition-all ${sortConfig.field === 'amount' ? 'bg-blue-600 text-white border-blue-600' : 'bg-white text-slate-500 border-slate-200'}`}>
                    金额 {sortConfig.field === 'amount' && (sortConfig.order === 'asc' ? <SortAsc className="w-3 h-3" /> : <SortDesc className="w-3 h-3" />)}
                  </button>
                  <div className="flex-shrink-0 flex items-center gap-1 bg-white border border-slate-200 px-3 py-1.5 rounded-full text-[10px] font-black text-slate-500 shadow-sm relative min-w-[100px]">
                    <Filter className="w-3 h-3 text-slate-400" />
                    <select value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value as any)} className="bg-transparent outline-none appearance-none pr-4 w-full cursor-pointer">{['全部', ...Object.keys(CATEGORIES)].map(c => <option key={c} value={c}>{c}</option>)}</select>
                    <ChevronDown className="w-3 h-3 text-slate-400 absolute right-1.5 pointer-events-none" />
                  </div>
                </div>
              </div>
              <div className="space-y-2">
                {sortedExpenses.length > 0 ? sortedExpenses.map(expense => (
                  <ExpenseItem key={expense.id} expense={expense} isDomestic={isDomesticMode} onClick={() => { setSelectedExpenseForDetail(expense); setIsDetailModalOpen(true); }} />
                )) : (
                  <div className="text-center py-10 text-slate-300 text-xs italic">暂无流水记录</div>
                )}
              </div>
            </div>
          </div>
        ) : (
          <div className="flex-1 flex flex-col animate-in fade-in slide-in-from-left-4 duration-300">
            <ItineraryPage 
              book={activeBook} 
              onUpdate={updates => handleUpdateBook(activeBook.id, updates)}
              toggleChecklistItem={toggleChecklistItem}
              addChecklistItem={addChecklistItem}
            />
          </div>
        )
      ) : (
        <EmptyState />
      )}

      {/* Modals */}
      <Modal isOpen={isBookModalOpen} onClose={() => setIsBookModalOpen(false)} title="创建新旅程"><BookForm templates={packingTemplates} onSubmit={handleCreateBook} /></Modal>
      <Modal isOpen={isSettingsModalOpen} onClose={() => setIsSettingsModalOpen(false)} title="设置"><SettingsModal activeBook={activeBook} onArchive={handleArchiveBook} onDelete={handleDeleteBook} onUpdate={handleUpdateBook} onExport={handleExport} onImportClick={() => fileInputRef.current?.click()} /></Modal>
      <Modal isOpen={isTemplateModalOpen} onClose={() => setIsTemplateModalOpen(false)} title="清单模板管理"><TemplateManager templates={packingTemplates} onUpdate={updatePackingTemplate} onAddNewTemplate={addNewPackingTemplate} onDeleteTag={deletePackingTemplate} /></Modal>
      <Modal isOpen={isExpenseModalOpen} onClose={() => setIsExpenseModalOpen(false)} title={editingExpense ? "修改记录" : "记录支出"}>{activeBook && <ExpenseForm initialValues={editingExpense || undefined} activeBook={activeBook} onSubmit={handleSaveExpense} />}</Modal>
      <Modal isOpen={isExchangeModalOpen} onClose={() => setIsExchangeModalOpen(false)} title="汇率管理">{activeBook && <ExchangeForm book={activeBook} onSave={handleUpdateRates} />}</Modal>
      <Modal isOpen={isDetailModalOpen} onClose={() => setIsDetailModalOpen(false)} title="流水详情">{selectedExpenseForDetail && <ExpenseDetail expense={selectedExpenseForDetail} onEdit={() => { setEditingExpense(selectedExpenseForDetail); setIsDetailModalOpen(false); setIsExpenseModalOpen(true); }} onDelete={() => confirm('删除？') && handleDeleteExpense(selectedExpenseForDetail.id)} isArchived={isViewingArchived} />}</Modal>
      <input type="file" ref={fileInputRef} className="hidden" accept=".json" onChange={handleImport} />

      {/* Add Button */}
      {!isViewingArchived && activeBook && activeTab === 'ledger' && (
        <button onClick={() => { setEditingExpense(null); setIsExpenseModalOpen(true); }} className="fixed bottom-24 right-6 w-14 h-14 rounded-full bg-blue-600 text-white shadow-2xl flex items-center justify-center active:scale-90 transition-transform z-40 border-4 border-white/20"><Plus className="w-8 h-8" /></button>
      )}

      {/* Bottom Nav */}
      {activeBook && (
        <nav className="fixed bottom-0 left-0 right-0 max-w-md mx-auto h-20 bg-white border-t border-slate-100 px-8 flex items-center justify-between z-40">
          <button onClick={() => setActiveTab('ledger')} className={`flex flex-col items-center gap-1 transition-all ${activeTab === 'ledger' ? 'text-blue-600' : 'text-slate-400'}`}>
            <Briefcase className={`w-6 h-6 ${activeTab === 'ledger' ? 'fill-blue-50' : ''}`} />
            <span className="text-[10px] font-black">账本</span>
          </button>
          <button onClick={() => setActiveTab('itinerary')} className={`flex flex-col items-center gap-1 transition-all ${activeTab === 'itinerary' ? 'text-blue-600' : 'text-slate-400'}`}>
            <Navigation className={`w-6 h-6 ${activeTab === 'itinerary' ? 'fill-blue-50' : ''}`} />
            <span className="text-[10px] font-black">行程</span>
          </button>
        </nav>
      )}
    </div>
  );
}

// --- Specific Page Components ---

function ItineraryPage({ book, onUpdate, toggleChecklistItem, addChecklistItem }: { book: Book, onUpdate: (updates: Partial<Book>) => void, toggleChecklistItem: (id: string) => void, addChecklistItem: (text: string) => void }) {
  const [showTransportForm, setShowTransportForm] = useState(false);
  const [showHotelForm, setShowHotelForm] = useState(false);
  const [isChecklistExpanded, setIsChecklistExpanded] = useState(true);

  const addTransport = (transport: Flight) => onUpdate({ flights: [...(book.flights || []), transport] });
  const addHotel = (hotel: Accommodation) => onUpdate({ accommodations: [...(book.accommodations || []), hotel] });
  const updateRace = (race: RaceInfo) => onUpdate({ raceInfo: race });
  
  const removeTransport = (id: string) => onUpdate({ flights: book.flights?.filter(f => f.id !== id) });
  const removeHotel = (id: string) => onUpdate({ accommodations: book.accommodations?.filter(h => h.id !== id) });

  return (
    <div className="p-4 space-y-6 pb-24">
      {/* Transport Section */}
      <section className="space-y-3">
        <div className="flex justify-between items-center px-1">
          <h4 className="font-bold text-slate-700 text-sm flex items-center gap-2"><Navigation className="w-4 h-4 text-blue-500" /> 交通信息</h4>
          <button onClick={() => setShowTransportForm(true)} className="text-blue-600 p-1 hover:bg-blue-50 rounded-full"><Plus className="w-5 h-5" /></button>
        </div>
        <div className="space-y-2">
          {book.flights?.map(f => (
            <div key={f.id} className="bg-white p-4 rounded-2xl border border-slate-100 shadow-sm flex flex-col gap-3 group">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                    <div className="bg-blue-50 text-blue-600 px-2 py-0.5 rounded text-[10px] font-black">{f.flightNo}</div>
                    <div className="text-[10px] font-bold text-slate-400">{f.time.split('T')[0].split('-').slice(1).join('/')}</div>
                </div>
                <button onClick={() => removeTransport(f.id)} className="text-slate-300 hover:text-red-500 p-1 transition-colors"><X className="w-4 h-4" /></button>
              </div>
              <div className="flex items-center justify-between gap-4">
                <div className="flex-1">
                  <div className="text-lg font-black text-slate-800 leading-tight">{f.from}</div>
                  <div className="text-xs font-bold text-slate-400 mt-0.5">{f.time.split('T')[1]} 出发</div>
                </div>
                <ArrowRight className="w-4 h-4 text-slate-300" />
                <div className="flex-1 text-right">
                  <div className="text-lg font-black text-slate-800 leading-tight">{f.to}</div>
                  <div className="text-xs font-bold text-slate-400 mt-0.5">{f.arrivalTime?.split('T')[1] || '--:--'} 到达</div>
                </div>
              </div>
              {f.arrivalTime && f.arrivalTime.split('T')[0] !== f.time.split('T')[0] && (
                <div className="text-[9px] font-black text-amber-600 text-center bg-amber-50 rounded py-0.5">到达日期: {f.arrivalTime.split('T')[0]}</div>
              )}
            </div>
          ))}
          {(!book.flights || book.flights.length === 0) && <p className="text-center py-4 text-slate-300 text-xs italic">暂无交通记录</p>}
        </div>
      </section>

      {/* Running Race Section */}
      {book.tags.includes('越野跑') && (
        <section className="space-y-3">
          <h4 className="font-bold text-slate-700 text-sm flex items-center gap-2 px-1"><Trophy className="w-4 h-4 text-amber-500" /> 越野跑赛事</h4>
          <RaceInfoForm race={book.raceInfo} onUpdate={updateRace} />
        </section>
      )}

      {/* Accommodations Section */}
      <section className="space-y-3">
        <div className="flex justify-between items-center px-1">
          <h4 className="font-bold text-slate-700 text-sm flex items-center gap-2"><Home className="w-4 h-4 text-emerald-500" /> 住宿安排</h4>
          <button onClick={() => setShowHotelForm(true)} className="text-emerald-600 p-1 hover:bg-emerald-50 rounded-full"><Plus className="w-5 h-5" /></button>
        </div>
        <div className="space-y-2">
          {book.accommodations?.map(h => (
            <div key={h.id} className="bg-white p-4 rounded-2xl border border-slate-100 shadow-sm flex items-center justify-between group">
              <div className="flex-1 min-w-0">
                <div className="font-black text-slate-800 text-sm">{h.name}</div>
                <div className="text-[10px] text-slate-400 font-bold truncate">{h.address}</div>
                <div className="text-[10px] text-blue-500 font-black mt-1 uppercase tracking-tighter">{h.dateRange}</div>
              </div>
              <button onClick={() => removeHotel(h.id)} className="ml-2 text-slate-300 hover:text-red-500 p-1 transition-opacity"><X className="w-4 h-4" /></button>
            </div>
          ))}
          {(!book.accommodations || book.accommodations.length === 0) && <p className="text-center py-4 text-slate-300 text-xs italic">暂无住宿安排</p>}
        </div>
      </section>

      {/* Checklist Section */}
      <section className="space-y-3">
        <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
          <button onClick={() => setIsChecklistExpanded(!isChecklistExpanded)} className="w-full flex items-center justify-between p-4 hover:bg-slate-50">
            <div className="flex items-center gap-2"><ListChecks className="w-4 h-4 text-blue-500" /><h4 className="font-bold text-slate-700 text-sm">出行必备清单</h4></div>
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-black text-slate-400">{book.checklist.filter(i => i.checked).length} / {book.checklist.length}</span>
              {isChecklistExpanded ? <ChevronUp className="w-4 h-4 text-slate-400" /> : <ChevronDown className="w-4 h-4 text-slate-400" />}
            </div>
          </button>
          {isChecklistExpanded && (
            <div className="px-4 pb-4 space-y-2">
              <div className="grid grid-cols-2 gap-2">
                {book.checklist.map(item => (
                  <div key={item.id} onClick={() => toggleChecklistItem(item.id)} className="flex items-center gap-2 p-2 rounded-xl hover:bg-slate-50 cursor-pointer transition-colors group">
                    <div className={`w-5 h-5 rounded flex items-center justify-center border-2 transition-all ${item.checked ? 'bg-blue-600 border-blue-600' : 'border-slate-200 bg-white'}`}>
                      {item.checked && <Check className="w-3 h-3 text-white" />}
                    </div>
                    <span className={`text-xs font-bold transition-all truncate ${item.checked ? 'text-slate-300 line-through' : 'text-slate-600'}`}>{item.text}</span>
                  </div>
                ))}
              </div>
              <div className="mt-4 pt-4 border-t border-slate-100"><ChecklistAdder onAdd={addChecklistItem} /></div>
            </div>
          )}
        </div>
      </section>

      <Modal isOpen={showTransportForm} onClose={() => setShowTransportForm(false)} title="新增交通信息">
        <TransportForm onSubmit={f => { addTransport(f); setShowTransportForm(false); }} />
      </Modal>
      <Modal isOpen={showHotelForm} onClose={() => setShowHotelForm(false)} title="新增住宿安排">
        <HotelForm onSubmit={h => { addHotel(h); setShowHotelForm(false); }} />
      </Modal>
    </div>
  );
}

// --- Forms ---

function TransportForm({ onSubmit }: { onSubmit: (f: Flight) => void }) {
  const [f, setF] = useState<Partial<Flight>>({ 
      flightNo: '', 
      from: '', 
      to: '', 
      time: new Date().toISOString().slice(0, 16),
      arrivalTime: new Date().toISOString().slice(0, 16)
  });
  return (
    <div className="space-y-4">
      <div className="space-y-1">
        <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">航班号 / 车次号</label>
        <input className="w-full p-3 bg-slate-50 border rounded-xl font-black text-sm" placeholder="如: CX888 / G123" value={f.flightNo} onChange={e => setF({ ...f, flightNo: e.target.value })} />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-1">
            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">起点站</label>
            <input className="w-full p-3 bg-slate-50 border rounded-xl font-black text-sm" placeholder="城市/航站楼" value={f.from} onChange={e => setF({ ...f, from: e.target.value })} />
        </div>
        <div className="space-y-1">
            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">终点站</label>
            <input className="w-full p-3 bg-slate-50 border rounded-xl font-black text-sm" placeholder="目的地" value={f.to} onChange={e => setF({ ...f, to: e.target.value })} />
        </div>
      </div>
      <div className="space-y-1">
        <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">出发日期与时间</label>
        <input type="datetime-local" className="w-full p-3 bg-slate-50 border rounded-xl font-black text-sm" value={f.time} onChange={e => setF({ ...f, time: e.target.value })} />
      </div>
      <div className="space-y-1">
        <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest text-blue-600">预计到达时间</label>
        <input type="datetime-local" className="w-full p-3 bg-slate-50 border-2 border-blue-50 rounded-xl font-black text-sm" value={f.arrivalTime} onChange={e => setF({ ...f, arrivalTime: e.target.value })} />
      </div>
      <button onClick={() => onSubmit({ id: Date.now().toString(), ...f } as Flight)} className="w-full py-4 bg-blue-600 text-white font-black rounded-2xl shadow-xl transition-transform active:scale-95">保存交通信息</button>
    </div>
  );
}

function RaceInfoForm({ race, onUpdate }: { race?: RaceInfo, onUpdate: (r: RaceInfo) => void }) {
  const [r, setR] = useState<RaceInfo>(race || { group: '', distance: '', elevation: '', date: '' });
  const save = () => onUpdate(r);
  return (
    <div className="bg-white p-4 rounded-2xl border border-slate-100 shadow-sm space-y-4">
      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-1"><label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">组别名称</label><input className="w-full p-2.5 bg-slate-50 border rounded-lg font-black text-xs" placeholder="如: UTMB / CCC" value={r.group} onChange={e => setR({ ...r, group: e.target.value })} onBlur={save} /></div>
        <div className="space-y-1"><label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">比赛日期</label><input type="date" className="w-full p-2.5 bg-slate-50 border rounded-lg font-black text-xs" value={r.date} onChange={e => setR({ ...r, date: e.target.value })} onBlur={save} /></div>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-1"><label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">距离 (KM)</label><input type="number" className="w-full p-2.5 bg-slate-50 border rounded-lg font-black text-xs" value={r.distance} onChange={e => setR({ ...r, distance: e.target.value })} onBlur={save} /></div>
        <div className="space-y-1"><label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">总爬升 (M)</label><input type="number" className="w-full p-2.5 bg-slate-50 border rounded-lg font-black text-xs" value={r.elevation} onChange={e => setR({ ...r, elevation: e.target.value })} onBlur={save} /></div>
      </div>
    </div>
  );
}

function HotelForm({ onSubmit }: { onSubmit: (h: Accommodation) => void }) {
  const [h, setH] = useState<Partial<Accommodation>>({ name: '', address: '', dateRange: '' });
  return (
    <div className="space-y-4">
      <div className="space-y-1"><label className="text-[10px] font-black text-slate-400">酒店/民宿名称</label><input className="w-full p-3 bg-slate-50 border rounded-xl font-black text-sm" placeholder="如: Ritz-Carlton Paris" value={h.name} onChange={e => setH({ ...h, name: e.target.value })} /></div>
      <div className="space-y-1"><label className="text-[10px] font-black text-slate-400">详细地址</label><input className="w-full p-3 bg-slate-50 border rounded-xl font-black text-sm" placeholder="填写具体方位或地图坐标" value={h.address} onChange={e => setH({ ...h, address: e.target.value })} /></div>
      <div className="space-y-1"><label className="text-[10px] font-black text-slate-400">入离日期</label><input className="w-full p-3 bg-slate-50 border rounded-xl font-black text-sm" placeholder="如: 08/20 - 08/25" value={h.dateRange} onChange={e => setH({ ...h, dateRange: e.target.value })} /></div>
      <button onClick={() => onSubmit({ id: Date.now().toString(), ...h } as Accommodation)} className="w-full py-4 bg-emerald-600 text-white font-black rounded-2xl shadow-xl transition-transform active:scale-95">保存住宿安排</button>
    </div>
  );
}

// --- Helper UI Components ---

function DashboardCard({ book, status, totalCny, isArchived }: { book: Book, status: any, totalCny: number, isArchived: boolean }) {
  return (
    <div className="px-4 py-3">
      <div className={`px-5 py-5 rounded-3xl border border-white/10 transition-all flex flex-col gap-4 relative overflow-hidden ${
        isArchived ? 'bg-gradient-to-br from-slate-700 to-indigo-900 shadow-lg' :
        status?.type === 'UPCOMING' ? 'bg-gradient-to-br from-amber-400 to-orange-500 shadow-lg' :
        'bg-gradient-to-br from-blue-500 to-indigo-600 shadow-lg'
      } text-white`}>
        <div className="flex justify-between items-start z-10">
          <div className="flex flex-col">
            <div className="text-[11px] font-black opacity-80 uppercase tracking-widest mb-1">{isArchived ? '历史存档记录' : status?.type === 'UPCOMING' ? '准备出发' : '累计旅途支出'}</div>
            <div className="text-3xl font-black flex items-baseline gap-1.5"><span className="text-sm font-bold opacity-80">¥</span>{totalCny.toLocaleString(undefined, { minimumFractionDigits: 1, maximumFractionDigits: 1 })}</div>
          </div>
          {status && !isArchived && (
            <div className="bg-white/20 backdrop-blur-md px-4 py-2 rounded-2xl flex flex-col items-center min-w-[80px]">
              <div className="text-[10px] font-black opacity-70 uppercase mb-0.5 tracking-tighter">{status.type === 'UPCOMING' ? '倒计时' : '进行中'}</div>
              <div className="text-xl font-black">{status.type === 'UPCOMING' ? `${status.value}天` : `Day ${status.value}`}</div>
            </div>
          )}
        </div>
        <div className="z-10 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1 bg-black/10 rounded-full px-2.5 py-1 text-[10px] font-black uppercase"><Calendar className="w-3 h-3" />{book.startDate.replace(/-/g, '/')}</div>
            <div className="flex items-center gap-1 bg-black/10 rounded-full px-2.5 py-1 text-[10px] font-black uppercase"><Clock className="w-3 h-3" />{book.duration} DAYS</div>
          </div>
          <div className="flex flex-wrap gap-1">
            {book.tags.slice(0, 2).map(tag => (
                <span key={tag} className="text-[8px] font-black px-1.5 py-0.5 bg-white/20 rounded uppercase tracking-tighter">{tag}</span>
            ))}
          </div>
        </div>
        <Compass className="absolute -right-6 -bottom-6 w-32 h-32 opacity-10 pointer-events-none" />
      </div>
    </div>
  );
}

function ExpenseItem({ expense, isDomestic, onClick }: { expense: Expense, isDomestic: boolean, onClick: () => void, key?: any }) {
  return (
    <div onClick={onClick} className="bg-white rounded-2xl p-4 flex items-center justify-between shadow-sm border border-slate-100 active:scale-[0.98] transition-all cursor-pointer">
      <div className="flex items-center gap-3 min-w-0">
        <div className="w-10 h-10 flex-shrink-0 rounded-full bg-slate-50 flex items-center justify-center text-xl">{CATEGORIES[expense.category]?.icon || '📦'}</div>
        <div className="flex-1 min-w-0">
          <div className="font-bold text-slate-800 text-sm truncate">{expense.category}{expense.subCategory ? `-${expense.subCategory}` : ''}</div>
          <div className="text-[10px] text-slate-400 font-bold truncate">
            {expense.date.split('-').slice(1).join('/')} · {expense.paymentMethod}
            {expense.remark && ` · ${expense.remark}`}
          </div>
        </div>
      </div>
      <div className="text-right flex-shrink-0 ml-3">
        <div className="font-black text-slate-800 text-sm">{expense.currency} {expense.amount.toLocaleString()}</div>
        {!isDomestic && !expense.skipRate && <div className="text-[10px] text-slate-400 font-bold">≈ ¥ {(expense.amount * (expense.rate || 1)).toLocaleString()}</div>}
      </div>
    </div>
  );
}

function SettingsModal({ activeBook, onArchive, onDelete, onUpdate, onExport, onImportClick }: { activeBook?: Book, onArchive: (id: string) => void, onDelete: (id: string) => void, onUpdate: (id: string, updates: any) => void, onExport: () => void, onImportClick: () => void }) {
  return (
    <div className="space-y-6">
      {activeBook && (
        <div className="space-y-4">
          <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-1">账本设置</h4>
          <BookEditForm book={activeBook} onUpdate={updates => onUpdate(activeBook.id, updates)} />
          <div className="space-y-2">
            <button onClick={() => onArchive(activeBook.id)} className="w-full p-4 rounded-xl bg-slate-50 border border-slate-200 text-slate-700 font-black text-xs flex items-center justify-center gap-2"><Archive className="w-4 h-4" />{activeBook.isArchived ? '移出存档' : '归档该账本'}</button>
            <button onClick={() => confirm('彻底删除该账本数据吗？') && onDelete(activeBook.id)} className="w-full p-4 rounded-xl bg-red-50 text-red-600 font-black text-xs flex items-center justify-center gap-2"><Trash2 className="w-4 h-4" />删除账本</button>
          </div>
        </div>
      )}
      <div className="space-y-4 border-t pt-6">
        <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-1">数据同步</h4>
        <div className="grid grid-cols-2 gap-3">
          <button onClick={onExport} className="flex flex-col items-center justify-center gap-2 p-5 rounded-2xl bg-indigo-50 text-indigo-700 font-black border border-indigo-100"><Download className="w-6 h-6" /><span className="text-xs">导出全部</span></button>
          <button onClick={onImportClick} className="flex flex-col items-center justify-center gap-2 p-5 rounded-2xl bg-amber-50 text-amber-700 font-black border border-amber-100"><Upload className="w-6 h-6" /><span className="text-xs">导入数据</span></button>
        </div>
      </div>
    </div>
  );
}

function EmptyState() {
  return (
    <div className="flex-1 flex flex-col items-center justify-center text-slate-400 px-10 text-center">
      <div className="w-20 h-20 bg-slate-100 rounded-3xl flex items-center justify-center mb-6 shadow-inner"><Layers className="w-10 h-10 opacity-20" /></div>
      <p className="text-sm font-black text-slate-500 mb-1">开启一段新的旅程</p>
      <p className="text-xs opacity-60">点击左上角菜单打开侧边栏来创建旅行账本</p>
    </div>
  );
}

function ChecklistAdder({ onAdd }: { onAdd: (text: string) => void }) {
  const [text, setText] = useState('');
  const handleAdd = () => { if (text.trim()) { onAdd(text.trim()); setText(''); } };
  return (
    <div className="flex gap-2">
      <input className="flex-1 px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 font-bold text-xs outline-none" placeholder="增加必备物品..." value={text} onChange={e => setText(e.target.value)} onKeyPress={e => e.key === 'Enter' && handleAdd()} />
      <button onClick={handleAdd} className="px-4 bg-blue-600 text-white rounded-xl font-black text-xs">增加</button>
    </div>
  );
}

function TemplateManager({ templates, onUpdate, onAddNewTemplate, onDeleteTag }: { templates: PackingTemplate[], onUpdate: (tagName: string, items: string[]) => void, onAddNewTemplate: (tagName: string) => void, onDeleteTag: (tagName: string) => void }) {
  const [activeTag, setActiveTag] = useState(templates[0]?.tagName || '');
  const currentTemplate = templates.find(t => t.tagName === activeTag);
  const [itemInput, setItemInput] = useState('');
  const [newTagInput, setNewTagInput] = useState('');
  const [isAddingTag, setIsAddingTag] = useState(false);

  const handleAddItem = () => { if (itemInput.trim() && currentTemplate) { onUpdate(activeTag, [...currentTemplate.items, itemInput.trim()]); setItemInput(''); } };
  const removeItem = (itemText: string) => { if (currentTemplate) onUpdate(activeTag, currentTemplate.items.filter(i => i !== itemText)); };
  
  const handleCreateNewTag = () => {
    if (newTagInput.trim()) {
      onAddNewTemplate(newTagInput.trim());
      setActiveTag(newTagInput.trim());
      setNewTagInput('');
      setIsAddingTag(false);
    }
  };

  const handleDeleteActiveTag = () => {
    if (activeTag) {
      onDeleteTag(activeTag);
      const remaining = templates.filter(t => t.tagName !== activeTag);
      setActiveTag(remaining[0]?.tagName || '');
    }
  };

  return (
    <div className="space-y-6">
      <div className="space-y-3">
        <div className="flex items-center justify-between px-1">
          <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">选择/管理模板</label>
          <button onClick={() => setIsAddingTag(!isAddingTag)} className="text-[10px] font-black text-blue-600 flex items-center gap-1">
            {isAddingTag ? '取消' : <><Plus className="w-3 h-3" /> 新增模板</>}
          </button>
        </div>
        
        {isAddingTag && (
          <div className="flex gap-2 p-3 bg-blue-50 rounded-xl animate-in slide-in-from-top-2">
            <input 
              className="flex-1 px-3 py-2 rounded-lg border border-blue-100 font-bold text-xs outline-none" 
              placeholder="模板名称 (如: 滑雪, 摄影...)" 
              value={newTagInput} 
              onChange={e => setNewTagInput(e.target.value)}
              onKeyPress={e => e.key === 'Enter' && handleCreateNewTag()}
            />
            <button onClick={handleCreateNewTag} className="px-4 bg-blue-600 text-white rounded-lg font-black text-xs">创建</button>
          </div>
        )}

        <div className="flex gap-2 overflow-x-auto pb-2 horizontal-scroll">
          {templates.map(t => (<button key={t.tagName} onClick={() => setActiveTag(t.tagName)} className={`px-4 py-2 rounded-xl font-black text-xs transition-all flex-shrink-0 ${activeTag === t.tagName ? 'bg-blue-600 text-white shadow-md' : 'bg-slate-100 text-slate-500 hover:bg-slate-200'}`}>{t.tagName}</button>))}
        </div>
      </div>

      <div className="space-y-3">
        <div className="flex justify-between items-center px-1">
          <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">清单内容</label>
          {activeTag && (
            <button onClick={handleDeleteActiveTag} className="text-red-500 hover:text-red-600 flex items-center gap-1 text-[10px] font-black transition-colors">
              <Trash2 className="w-3.5 h-3.5" /> 删除该标签
            </button>
          )}
        </div>
        <div className="flex flex-wrap gap-2 min-h-[100px] p-4 bg-slate-50 rounded-2xl border border-slate-100">
          {currentTemplate?.items.map(item => (<div key={item} className="flex items-center gap-1.5 px-3 py-1.5 bg-white rounded-lg border border-slate-200 shadow-sm animate-in zoom-in-95"><span className="text-xs font-bold text-slate-600">{item}</span><button onClick={() => removeItem(item)} className="p-0.5 text-slate-300 hover:text-red-500"><X className="w-3 h-3" /></button></div>))}
          {(!currentTemplate || currentTemplate.items.length === 0) && <p className="text-slate-300 text-xs italic">此模板暂无物品</p>}
        </div>
        <div className="flex gap-2">
          <input className="flex-1 px-4 py-3 rounded-xl bg-slate-50 border border-slate-200 font-bold text-sm outline-none" placeholder="新增模板物品..." value={itemInput} onChange={e => setItemInput(e.target.value)} onKeyPress={e => e.key === 'Enter' && handleAddItem()} />
          <button onClick={handleAddItem} className="px-6 bg-slate-800 text-white rounded-xl font-black text-sm">添加</button>
        </div>
      </div>
    </div>
  );
}

function BookForm({ templates, onSubmit }: { templates: PackingTemplate[], onSubmit: (name: string, countries: string[], startDate: string, duration: number, tags: string[]) => void }) {
  const [name, setName] = useState('');
  const [startDate, setStartDate] = useState(new Date().toISOString().split('T')[0]);
  const [duration, setDuration] = useState<number>(1);
  const [selectedCountries, setSelectedCountries] = useState<string[]>([]);
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [customTagName, setCustomTagName] = useState('');
  const [localTags, setLocalTags] = useState(templates.map(t => t.tagName));

  const toggleTag = (tagName: string) => { setSelectedTags(prev => prev.includes(tagName) ? prev.filter(t => t !== tagName) : [...prev, tagName]); };
  
  const handleAddCustomTag = () => {
    if (customTagName.trim() && !localTags.includes(customTagName.trim())) {
        const newTag = customTagName.trim();
        setLocalTags([...localTags, newTag]);
        setSelectedTags([...selectedTags, newTag]);
        setCustomTagName('');
    }
  };

  return (
    <div className="space-y-6">
      <div className="space-y-2"><label className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-1">旅程名称</label><input className="w-full px-4 py-4 rounded-xl bg-slate-50 border border-slate-200 outline-none font-black" placeholder="如：2026 珠峰大本营徒步" value={name} onChange={e => setName(e.target.value)} /></div>
      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2"><label className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-1">出发时间</label><input type="date" className="w-full p-3.5 rounded-xl bg-slate-50 border border-slate-200 font-black text-sm" value={startDate} onChange={e => setStartDate(e.target.value)} /></div>
        <div className="space-y-2"><label className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-1">预计时长 (天)</label><input type="number" min="1" className="w-full p-3.5 rounded-xl bg-slate-50 border border-slate-200 font-black text-sm" value={duration} onChange={e => setDuration(parseInt(e.target.value) || 1)} /></div>
      </div>
      
      <div className="space-y-2">
        <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-1 flex items-center gap-1"><TagIcon className="w-3 h-3" /> 旅程标签 (支持多选/自定义)</label>
        <div className="flex flex-wrap gap-2">
            {localTags.map(tag => (
                <button key={tag} onClick={() => toggleTag(tag)} className={`px-4 py-2 rounded-xl border-2 text-[11px] font-black transition-all ${selectedTags.includes(tag) ? 'bg-slate-800 border-slate-800 text-white shadow-md' : 'bg-white border-slate-100 text-slate-600'}`}>{tag}</button>
            ))}
        </div>
        <div className="flex gap-2 mt-2">
          <input 
            className="flex-1 px-3 py-2 bg-slate-50 border rounded-xl text-xs font-bold outline-none" 
            placeholder="自定义标签名..." 
            value={customTagName} 
            onChange={e => setCustomTagName(e.target.value)}
            onKeyPress={e => e.key === 'Enter' && handleAddCustomTag()}
          />
          <button onClick={handleAddCustomTag} className="p-2 text-blue-600 hover:bg-blue-50 rounded-full transition-colors"><PlusCircle className="w-6 h-6" /></button>
        </div>
      </div>

      <div className="space-y-2"><label className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-1">目的地</label><div className="flex flex-wrap gap-2 max-h-[20vh] overflow-y-auto pr-2 custom-scrollbar">{COUNTRIES.map(c => (<button key={c.name} onClick={() => setSelectedCountries(prev => prev.includes(c.name) ? prev.filter(cn => cn !== c.name) : [...prev, c.name])} className={`px-4 py-2.5 rounded-xl border-2 text-[11px] font-black transition-all ${selectedCountries.includes(c.name) ? 'bg-blue-600 border-blue-600 text-white shadow-md' : 'bg-white border-slate-100 text-slate-600'}`}>{c.name}</button>))}</div></div>
      <button disabled={!name || selectedCountries.length === 0} onClick={() => onSubmit(name, selectedCountries, startDate, duration, selectedTags)} className="w-full py-4 rounded-2xl bg-blue-600 text-white font-black shadow-xl transition-transform active:scale-95 disabled:opacity-50">开启旅程账本</button>
    </div>
  );
}

function BookEditForm({ book, onUpdate }: { book: Book, onUpdate: (updates: Partial<Book>) => void }) {
  const [name, setName] = useState(book.name);
  const [startDate, setStartDate] = useState(book.startDate);
  const [duration, setDuration] = useState(book.duration);
  return (
    <div className="bg-white p-4 rounded-2xl border border-slate-100 shadow-sm space-y-4">
      <div className="space-y-1"><label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">名称</label><input className="w-full p-3 rounded-xl bg-slate-50 border border-slate-100 font-bold text-sm" value={name} onChange={e => setName(e.target.value)} onBlur={() => onUpdate({ name })} /></div>
      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-1"><label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">出发日期</label><input type="date" className="w-full p-3 rounded-xl bg-slate-50 border border-slate-100 font-bold text-sm" value={startDate} onChange={e => setStartDate(e.target.value)} onBlur={() => onUpdate({ startDate })} /></div>
        <div className="space-y-1"><label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">天数</label><input type="number" className="w-full p-3 rounded-xl bg-slate-50 border border-slate-100 font-bold text-sm" value={duration} onChange={e => setDuration(parseInt(e.target.value) || 1)} onBlur={() => onUpdate({ duration })} /></div>
      </div>
    </div>
  );
}

function ExpenseForm({ initialValues, activeBook, onSubmit }: { initialValues?: Expense, activeBook: Book, onSubmit: (data: Partial<Expense>) => void }) {
  const [formData, setFormData] = useState<Partial<Expense>>(initialValues || { date: new Date().toISOString().split('T')[0], category: '餐饮', currency: (Object.keys(activeBook.currencies)[0] as CurrencyCode) || 'CNY', paymentMethod: '现金', skipRate: false, rate: 1, platform: '', remark: '' });
  const catConfig = CATEGORIES[formData.category as CategoryType] || CATEGORIES['其他'];
  const currencyOptions = useMemo(() => { const options = Object.keys(activeBook.currencies); if (!options.includes('CNY')) options.push('CNY'); return options as CurrencyCode[]; }, [activeBook.currencies]);
  
  useEffect(() => { 
    if (!initialValues) { 
      const currentRate = formData.currency === 'CNY' ? 1 : (activeBook.currencies[formData.currency!] || 1); 
      setFormData(prev => ({ ...prev, rate: currentRate })); 
    } 
  }, [formData.currency, activeBook.currencies, initialValues]);

  // Show platform input only for these categories
  const showPlatformInput = ['交通', '住宿', '玩乐'].includes(formData.category as string);

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-3">
        <input type="date" className="p-3 rounded-xl bg-slate-50 border border-slate-200 font-black text-sm" value={formData.date} onChange={e => setFormData({ ...formData, date: e.target.value })} />
        <select className="p-3 rounded-xl bg-slate-50 border border-slate-200 font-black text-sm" value={formData.paymentMethod} onChange={e => setFormData({ ...formData, paymentMethod: e.target.value as PaymentMethod })}>
          <option value="现金">现金</option>
          <option value="信用卡">信用卡</option>
          <option value="其他">其他</option>
        </select>
      </div>
      <div className="grid grid-cols-3 gap-3">
        <select className="p-3 rounded-xl bg-slate-50 border border-slate-200 font-black text-sm" value={formData.currency} onChange={e => setFormData({ ...formData, currency: e.target.value as CurrencyCode })}>
          {currencyOptions.map(c => <option key={c} value={c}>{c}</option>)}
        </select>
        <input type="number" className="p-3 rounded-xl bg-slate-50 border border-slate-200 font-black text-lg col-span-2" placeholder="金额" value={formData.amount || ''} onChange={e => setFormData({ ...formData, amount: parseFloat(e.target.value) || 0 })} />
      </div>
      
      {/* Category Icons */}
      <div className="flex overflow-x-auto gap-2 py-1 horizontal-scroll">
        {Object.keys(CATEGORIES).map(cat => (
          <button key={cat} onClick={() => setFormData({ ...formData, category: cat as CategoryType, subCategory: undefined, platform: '' })} className={`flex-shrink-0 px-4 py-2.5 rounded-xl border text-xs font-black transition-all ${formData.category === cat ? 'bg-blue-600 text-white border-blue-600 shadow-md' : 'bg-slate-50 text-slate-500 border-slate-100'}`}>
            {CATEGORIES[cat as CategoryType].icon} {cat}
          </button>
        ))}
      </div>
      
      <div className="space-y-3">
        {catConfig.subCategories && (
          <div className="flex flex-wrap gap-2">
            {catConfig.subCategories.map(sub => (
              <button key={sub} onClick={() => setFormData({ ...formData, subCategory: sub })} className={`px-3 py-1.5 rounded-lg border text-[10px] font-black transition-all ${formData.subCategory === sub ? 'bg-indigo-100 border-indigo-400 text-indigo-700' : 'bg-white border-slate-200 text-slate-500'}`}>
                {sub}
              </button>
            ))}
          </div>
        )}
        
        <div className="grid grid-cols-1 gap-3">
          {showPlatformInput && (
            <div className="space-y-1">
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-1">预定平台 (选填)</label>
              <input className="w-full p-3 rounded-xl bg-slate-50 border border-slate-200 font-black text-sm" placeholder="如: Booking, 飞猪, 官网..." value={formData.platform} onChange={e => setFormData({ ...formData, platform: e.target.value })} />
            </div>
          )}
          <div className="space-y-1">
            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-1">备注说明</label>
            <textarea className="w-full p-3 rounded-xl bg-slate-50 border border-slate-200 font-black text-sm" placeholder="更多详情..." rows={2} value={formData.remark} onChange={e => setFormData({ ...formData, remark: e.target.value })} />
          </div>
        </div>
      </div>
      <button onClick={() => onSubmit(formData)} className="w-full py-4 rounded-2xl bg-blue-600 text-white font-black shadow-xl transition-transform active:scale-95">保存流水</button>
    </div>
  );
}

function ExchangeForm({ book, onSave }: { book: Book, onSave: (currency: CurrencyCode, history: ExchangeEntry[], rate: number) => void }) {
  const [selectedCurrency, setSelectedCurrency] = useState<CurrencyCode>((Object.keys(book.currencies).find(k => k !== 'CNY') as CurrencyCode) || 'USD');
  const [localEntries, setLocalEntries] = useState<ExchangeEntry[]>(() => book.exchangeHistory?.[selectedCurrency] || [{ id: Date.now().toString(), amount: 0, rate: book.currencies[selectedCurrency] || 1, date: new Date().toISOString().split('T')[0] }]);
  useEffect(() => { setLocalEntries(book.exchangeHistory?.[selectedCurrency] || [{ id: Date.now().toString(), amount: 0, rate: book.currencies[selectedCurrency] || 1, date: new Date().toISOString().split('T')[0] }]); }, [selectedCurrency, book.exchangeHistory, book.currencies]);
  const weightedAverage = useMemo(() => { const totalAmount = localEntries.reduce((acc, e) => acc + (e.amount || 0), 0); if (totalAmount === 0) return localEntries[0]?.rate || book.currencies[selectedCurrency] || 1; const sumProduct = localEntries.reduce((acc, e) => acc + ((e.amount || 0) * (e.rate || 0)), 0); return parseFloat((sumProduct / totalAmount).toFixed(6)); }, [localEntries, selectedCurrency, book.currencies]);
  const addEntry = () => { setLocalEntries([...localEntries, { id: Date.now().toString(), amount: 0, rate: weightedAverage, date: new Date().toISOString().split('T')[0] }]); };
  const updateEntry = (id: string, updates: Partial<ExchangeEntry>) => { setLocalEntries(localEntries.map(e => e.id === id ? { ...e, ...updates } : e)); };
  const deleteEntry = (id: string) => { if (localEntries.length > 1) setLocalEntries(localEntries.filter(e => e.id !== id)); };
  return (
    <div className="space-y-6">
      <select className="w-full p-4 rounded-xl border bg-slate-50 font-black" value={selectedCurrency} onChange={e => setSelectedCurrency(e.target.value as CurrencyCode)}>{Object.keys(book.currencies).filter(c => c !== 'CNY').map(c => <option key={c} value={c}>{c}</option>)}</select>
      <div className="space-y-4 max-h-[40vh] overflow-y-auto pr-1 custom-scrollbar">
        {localEntries.map((entry, idx) => (<div key={entry.id} className="p-4 bg-slate-50 rounded-2xl border border-slate-100 space-y-3 relative group"><div className="flex justify-between items-center mb-1"><span className="text-[10px] font-black text-slate-400">记录 #{idx + 1}</span><button onClick={() => deleteEntry(entry.id)} className="p-1 text-red-500"><Trash2 className="w-4 h-4" /></button></div><div className="grid grid-cols-2 gap-3"><div><label className="text-[9px] font-bold text-slate-400">金额</label><input type="number" className="w-full p-2 rounded-lg border font-bold" value={entry.amount || ''} onChange={e => updateEntry(entry.id, { amount: parseFloat(e.target.value) || 0 })} /></div><div><label className="text-[9px] font-bold text-slate-400">汇率</label><input type="number" className="w-full p-2 rounded-lg border font-bold" value={entry.rate || ''} onChange={e => updateEntry(entry.id, { rate: parseFloat(e.target.value) || 0 })} /></div></div></div>))}
      </div>
      <button onClick={addEntry} className="w-full py-3 border-2 border-dashed rounded-2xl text-slate-400 font-black transition-colors hover:bg-slate-50">+ 新增换汇记录</button>
      <div className="p-6 bg-blue-600 rounded-3xl text-white shadow-xl flex flex-col items-center gap-2 relative overflow-hidden">
        <Calculator className="absolute -right-4 -bottom-4 w-20 h-20 opacity-10" />
        <div className="text-[11px] opacity-70 font-black uppercase tracking-widest">实时加权汇率</div>
        <div className="text-3xl font-black">1 {selectedCurrency} = {weightedAverage} CNY</div>
        <button onClick={() => onSave(selectedCurrency, localEntries, weightedAverage)} className="mt-4 w-full py-4 bg-white text-blue-600 rounded-2xl font-black shadow-lg transition-transform active:scale-95">保存汇率配置</button>
      </div>
    </div>
  );
}

function ExpenseDetail({ expense, onEdit, onDelete, isArchived }: { expense: Expense, onEdit: () => void, onDelete: () => void, isArchived: boolean }) {
  return (
    <div className="space-y-6">
      <div className="flex flex-col items-center p-6 bg-slate-50 rounded-3xl border border-slate-100">
        <div className="text-4xl mb-2">{CATEGORIES[expense.category]?.icon}</div>
        <div className="text-2xl font-black text-slate-800">{expense.currency} {expense.amount.toLocaleString()}</div>
        <div className="text-xs font-bold text-slate-400">≈ ¥ {(expense.amount * expense.rate).toLocaleString()}</div>
      </div>
      <div className="space-y-3 px-1 text-sm font-bold">
        <div className="flex justify-between"><span className="text-slate-400">日期</span><span>{expense.date}</span></div>
        <div className="flex justify-between"><span className="text-slate-400">项目</span><span>{expense.category} | {expense.subCategory || '通用'}</span></div>
        <div className="flex justify-between"><span className="text-slate-400">平台</span><span>{expense.platform || '未记录'}</span></div>
        <div className="flex justify-between"><span className="text-slate-400">方式</span><span>{expense.paymentMethod}</span></div>
        <div className="flex flex-col gap-1 border-t pt-3"><span className="text-slate-400">备注</span><p className="text-slate-700 leading-relaxed font-medium">{expense.remark || '无备注内容'}</p></div>
      </div>
      {!isArchived && <div className="flex gap-3 pt-4"><button onClick={onEdit} className="flex-1 py-4 bg-blue-600 text-white rounded-2xl font-black shadow-lg transition-transform active:scale-95 flex items-center justify-center gap-2"><Edit2 className="w-4 h-4" />编辑</button><button onClick={onDelete} className="flex-1 py-4 bg-red-50 text-red-600 rounded-2xl font-black transition-transform active:scale-95 flex items-center justify-center gap-2"><Trash2 className="w-4 h-4" />删除</button></div>}
    </div>
  );
}
