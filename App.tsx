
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
  Compass
} from 'lucide-react';
import { Book, Expense, CategoryType, CurrencyCode, PaymentMethod, ExchangeEntry } from './types';
import { CURRENCIES, CATEGORIES, COUNTRIES } from './constants';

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
  
  const [books, setBooks] = useState<Book[]>([]);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [activeBookId, setActiveBookId] = useState<string | null>(null);
  const [lastNonArchivedId, setLastNonArchivedId] = useState<string | null>(null);
  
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
  }, []);

  // Save Data
  useEffect(() => {
    localStorage.setItem('tripledger_books', JSON.stringify(books));
    localStorage.setItem('tripledger_expenses', JSON.stringify(expenses));
  }, [books, expenses]);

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

  // Actions
  const handleCreateBook = (name: string, countries: string[], year: string, duration: number) => {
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

    if (countries.includes('中国')) {
      newCurrencies['CNY'] = 1;
    }
    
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

    const newBook: Book = {
      id: Date.now().toString(),
      name,
      year,
      duration,
      countries,
      isArchived: false,
      currencies: newCurrencies,
      exchangeHistory,
      createdAt: Date.now()
    };
    setBooks([...books, newBook]);
    setActiveBookId(newBook.id);
    setLastNonArchivedId(newBook.id);
    setIsBookModalOpen(false);
    setIsSidebarOpen(false);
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

  const toggleSort = (field: 'date' | 'amount') => {
    if (sortConfig.field === field) {
      setSortConfig({ field, order: sortConfig.order === 'asc' ? 'desc' : 'asc' });
    } else {
      setSortConfig({ field, order: 'asc' });
    }
  };

  const handleExport = () => {
    const data = { books, expenses, version: '1.0', exportAt: new Date().toISOString() };
    const jsonStr = JSON.stringify(data, null, 2);
    const fileName = `tripledger_backup_${new Date().toISOString().split('T')[0]}.json`;

    // Detect HTML5+ (plus) environment for App native file operations
    const plus = (window as any).plus;
    if (plus) {
      plus.nativeUI.showWaiting('正在准备备份数据...');
      
      // Request access to the public documents directory
      plus.io.requestFileSystem(plus.io.PUBLIC_DOCUMENTS, (fs: any) => {
        fs.root.getFile(fileName, { create: true }, (fileEntry: any) => {
          fileEntry.createWriter((writer: any) => {
            writer.onwrite = () => {
              plus.nativeUI.closeWaiting();
              // For Android, usually files go to the app's document folder or the root of internal storage
              plus.nativeUI.alert(
                `备份文件已导出成功！\n\n文件名: ${fileName}\n路径: ${fileEntry.fullPath}\n\n您可以使用文件管理器查找并迁移。`,
                null, 
                "导出成功", 
                "确定"
              );
            };
            writer.onerror = (e: any) => {
              plus.nativeUI.closeWaiting();
              plus.nativeUI.toast("导出失败: 无法写入文件内容");
            };
            writer.write(jsonStr);
          }, (e: any) => {
            plus.nativeUI.closeWaiting();
            plus.nativeUI.toast("导出失败: 无法创建文件写入器");
          });
        }, (e: any) => {
          plus.nativeUI.closeWaiting();
          plus.nativeUI.toast("导出失败: 无法创建本地文件对象");
        });
      }, (e: any) => {
        plus.nativeUI.closeWaiting();
        plus.nativeUI.toast("导出失败: 无法访问本地文件系统");
      });
    } else {
      // Standard Browser environment
      const blob = new Blob([jsonStr], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = fileName;
      link.click();
      URL.revokeObjectURL(url);
    }
  };

  const handleImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const data = JSON.parse(event.target?.result as string);
        if (data.books && data.expenses) {
          if (confirm('导入数据将覆盖当前所有账本和支出，确定要继续吗？')) {
            setBooks(data.books);
            setExpenses(data.expenses);
            const firstActive = data.books.find((b: Book) => !b.isArchived);
            setActiveBookId(firstActive?.id || data.books[0]?.id || null);
            setLastNonArchivedId(firstActive?.id || null);
            
            const plus = (window as any).plus;
            if (plus) {
              plus.nativeUI.toast('导入成功！');
            } else {
              alert('导入成功！');
            }
            setIsSettingsModalOpen(false);
          }
        } else { alert('数据格式不正确'); }
      } catch (err) { alert('文件读取失败'); }
    };
    reader.readAsText(file);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const selectBook = (book: Book) => {
    setActiveBookId(book.id);
    if (!book.isArchived) setLastNonArchivedId(book.id);
    setIsSidebarOpen(false);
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

  return (
    <div className="max-w-md mx-auto min-h-screen bg-slate-50 flex flex-col relative pb-20 overflow-x-hidden">
      {/* Sidebar Overlay */}
      {isSidebarOpen && (
        <div 
          className="fixed inset-0 z-[60] bg-black/40 backdrop-blur-xs transition-opacity animate-in fade-in"
          onClick={() => setIsSidebarOpen(false)}
        />
      )}
      
      {/* Sidebar Content */}
      <aside className={`fixed inset-y-0 left-0 z-[70] w-72 bg-white shadow-2xl transition-transform duration-300 transform ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full'} flex flex-col`}>
        <div className="p-6 border-b bg-slate-50/50 flex justify-between items-center">
          <h2 className="text-xl font-black text-slate-800">我的旅程</h2>
          <button onClick={() => setIsSidebarOpen(false)} className="p-2 hover:bg-slate-200 rounded-full transition-colors text-slate-400">
            <X className="w-5 h-5" />
          </button>
        </div>
        
        <div className="flex-1 overflow-y-auto py-4 px-3 space-y-6">
          {/* Active Books */}
          <section>
            <div className="flex items-center justify-between mb-2 px-3">
              <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest">正在进行的旅行</h4>
              <button 
                onClick={() => { setIsBookModalOpen(true); setIsSidebarOpen(false); }}
                className="text-blue-600 p-1 hover:bg-blue-50 rounded-full transition-colors"
                title="新建账本"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-1">
              {books.filter(b => !b.isArchived).length > 0 ? (
                books.filter(b => !b.isArchived).map(book => (
                  <button
                    key={book.id}
                    onClick={() => selectBook(book)}
                    className={`w-full flex items-center justify-between p-4 rounded-2xl transition-all group ${
                      activeBookId === book.id && !isViewingArchived
                        ? 'bg-blue-600 text-white shadow-lg' 
                        : 'hover:bg-slate-50 text-slate-700 shadow-sm'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0 text-left">
                      <div className={`w-10 h-10 flex-shrink-0 rounded-full flex items-center justify-center shadow-inner border ${activeBookId === book.id && !isViewingArchived ? 'bg-white/20 border-white/20' : 'bg-white border-slate-100'}`}>
                        <Compass className={`w-5 h-5 ${activeBookId === book.id && !isViewingArchived ? 'text-white' : 'text-blue-500'}`} />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="font-bold truncate text-sm flex items-center gap-1.5">
                          {book.name}
                          {book.year && <span className={`text-[9px] font-black px-1 rounded ${activeBookId === book.id && !isViewingArchived ? 'bg-blue-400 text-white' : 'bg-slate-200 text-slate-500'}`}>{book.year}</span>}
                        </div>
                        <div className={`text-[10px] font-black opacity-70 ${activeBookId === book.id && !isViewingArchived ? 'text-white' : 'text-slate-400'}`}>
                          折算: ¥{bookTotals[book.id]?.toLocaleString()}
                        </div>
                      </div>
                    </div>
                    <div className={`text-[9px] font-black uppercase opacity-60 ml-2 whitespace-normal text-right max-w-[70px] leading-tight ${activeBookId === book.id && !isViewingArchived ? 'text-white' : 'text-slate-500'}`}>
                      {book.countries.join(' · ')}
                    </div>
                  </button>
                ))
              ) : (
                <div className="text-slate-300 text-[10px] italic px-4 py-2">暂无进行中的旅行</div>
              )}
            </div>
          </section>

          {/* Archived Books */}
          <section>
            <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 px-3">历史足迹</h4>
            <div className="space-y-1">
              {books.filter(b => b.isArchived).length > 0 ? (
                books.filter(b => b.isArchived).map(book => (
                  <button
                    key={book.id}
                    onClick={() => selectBook(book)}
                    className={`w-full flex items-center justify-between p-4 rounded-2xl transition-all group ${
                      activeBookId === book.id && isViewingArchived
                        ? 'bg-indigo-900 text-white shadow-lg' 
                        : 'bg-slate-100 text-slate-500 hover:bg-slate-200'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0 text-left">
                      <div className={`w-10 h-10 flex-shrink-0 rounded-full flex items-center justify-center shadow-inner border ${activeBookId === book.id && isViewingArchived ? 'bg-white/10 border-white/10' : 'bg-slate-50 border-slate-200'}`}>
                        <Map className={`w-5 h-5 ${activeBookId === book.id && isViewingArchived ? 'text-white' : 'text-slate-400'}`} />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="font-bold truncate text-sm flex items-center gap-1.5">
                          {book.name}
                          {book.year && <span className={`text-[9px] font-black px-1 rounded ${activeBookId === book.id && isViewingArchived ? 'bg-indigo-800 text-white' : 'bg-slate-300 text-slate-600'}`}>{book.year}</span>}
                        </div>
                        <div className={`text-[10px] font-black opacity-70 ${activeBookId === book.id && isViewingArchived ? 'text-indigo-100' : 'text-slate-400'}`}>
                          总支: ¥{bookTotals[book.id]?.toLocaleString()}
                        </div>
                      </div>
                    </div>
                    <div className={`text-[9px] font-black uppercase opacity-40 ml-2 whitespace-normal text-right max-w-[70px] leading-tight ${activeBookId === book.id && isViewingArchived ? 'text-white' : 'text-slate-600'}`}>
                      {book.countries.join(' · ')}
                    </div>
                  </button>
                ))
              ) : (
                <div className="text-slate-300 text-[10px] italic px-4 py-2">暂无历史记录</div>
              )}
            </div>
          </section>
        </div>
        
        <div className="p-4 bg-slate-50 border-t">
          <p className="text-[10px] text-slate-400 text-center font-bold">TripLedger v2.0</p>
        </div>
      </aside>

      {/* Main Header */}
      <header className="bg-white px-4 pt-4 pb-3 sticky top-0 z-30 shadow-sm border-b border-slate-100 flex items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          {isViewingArchived ? (
            <button 
              onClick={returnToActive}
              className="p-2 rounded-full hover:bg-slate-100 text-slate-600 transition-colors flex items-center gap-1.5"
              title="返回当前账本"
            >
              <ChevronLeft className="w-6 h-6" />
              <span className="text-xs font-black hidden sm:inline">退出详情</span>
            </button>
          ) : (
            <button 
              onClick={() => setIsSidebarOpen(true)}
              className="p-2 rounded-full hover:bg-slate-100 text-slate-600 transition-colors"
              title="菜单"
            >
              <Menu className="w-6 h-6" />
            </button>
          )}
        </div>

        <div className="flex-1 text-center min-w-0">
          <h1 className={`text-sm font-black truncate px-2 ${isViewingArchived ? 'text-indigo-900' : 'text-slate-800'}`}>
            {activeBook ? activeBook.name : '旅行记账'}
            {isViewingArchived && <span className="ml-1 text-[10px] bg-indigo-100 text-indigo-700 px-1 rounded uppercase tracking-tighter">存档</span>}
          </h1>
        </div>

        <div className="flex items-center gap-1 flex-shrink-0">
          {activeBook && !isDomesticMode && !isViewingArchived && (
            <button 
              onClick={() => setIsExchangeModalOpen(true)} 
              className="p-2 rounded-full hover:bg-slate-100 text-blue-600 transition-colors"
              title="汇率管理"
            >
              <Calculator className="w-5 h-5" />
            </button>
          )}
          <button 
            onClick={() => setIsSettingsModalOpen(true)} 
            className={`p-2 rounded-full hover:bg-slate-100 text-slate-600 transition-colors ${activeBook ? '' : 'opacity-50'}`}
            title="设置与管理"
          >
            <Settings className="w-5 h-5" />
          </button>
        </div>
      </header>

      {activeBook ? (
        <div className="flex-1 flex flex-col">
          {/* Dashboard Card */}
          <div className="px-4 py-3">
            <div className={`px-5 py-3 rounded-2xl shadow-md transition-all flex justify-between items-center ${
              isViewingArchived
                ? 'bg-gradient-to-r from-slate-700 to-indigo-900 shadow-indigo-100'
                : isDomesticMode 
                  ? 'bg-gradient-to-r from-orange-400 to-rose-500 shadow-orange-100' 
                  : 'bg-gradient-to-r from-blue-500 to-indigo-600 shadow-blue-100'
            } text-white`}>
              <div className="flex flex-col min-w-0 pr-4">
                <div className="text-base font-black opacity-90 uppercase tracking-tight truncate leading-tight">
                  {isViewingArchived ? '已存档账本总额' : isDomesticMode ? '国内游总支出' : '境外游折算总额'}
                </div>
                <div className="flex items-center gap-2 mt-1">
                  <span className="text-[10px] font-black bg-black/20 rounded px-1.5 py-0.5 whitespace-nowrap">
                    {activeBook.year}年 · {activeBook.duration}天
                  </span>
                  {Object.keys(totals.skipStats).length > 0 && (
                    <div className="flex flex-wrap gap-1">
                      {Object.entries(totals.skipStats).map(([cur, amt]) => (
                        <span key={cur} className="text-[9px] font-bold bg-white/25 rounded px-1.5 py-0.5 whitespace-nowrap">
                          ⚠️ {cur} {amt.toLocaleString()}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </div>
              <div className="text-2xl font-black text-right flex-shrink-0">
                <span className="text-sm mr-0.5 opacity-80 font-bold">¥</span>
                {totals.totalCny.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </div>
            </div>
          </div>

          {/* Collapsible Stats Bar */}
          {categoryStats.length > 0 && (
            <div className="px-4 mb-4">
              <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
                <button 
                  onClick={() => setIsStatsExpanded(!isStatsExpanded)}
                  className="w-full flex items-center justify-between p-4 bg-white hover:bg-slate-50 transition-colors"
                >
                  <div className="flex items-center gap-2">
                    <h4 className="font-bold text-slate-700 text-sm">消费构成</h4>
                    <span className="text-[10px] text-slate-400 font-bold">CNY 折算</span>
                  </div>
                  {isStatsExpanded ? <ChevronUp className="w-4 h-4 text-slate-400" /> : <ChevronDown className="w-4 h-4 text-slate-400" />}
                </button>
                
                {isStatsExpanded && (
                  <div className="px-4 pb-4 space-y-3">
                    {categoryStats.map(([cat, amount]) => {
                      const percentage = (amount / totals.totalCny) * 100;
                      return (
                        <div key={cat} className="space-y-1">
                          <div className="flex justify-between text-[11px] font-bold text-slate-600">
                            <div className="flex items-center gap-1">
                              <span>{CATEGORIES[cat as CategoryType]?.icon}</span>
                              <span>{cat}</span>
                            </div>
                            <span>¥ {amount.toLocaleString()}</span>
                          </div>
                          <div className="w-full bg-slate-100 h-1.5 rounded-full overflow-hidden">
                            <div 
                              className={`h-full rounded-full transition-all duration-700 ${isViewingArchived ? 'bg-indigo-400' : isDomesticMode ? 'bg-orange-400' : 'bg-blue-400'}`}
                              style={{ width: `${Math.max(percentage, 5)}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Expense List Header with Filter & Sort */}
          <div className="px-4 pb-12 flex-1">
            <div className="flex items-center justify-between mb-3 px-1">
              <h4 className="font-bold text-slate-700 text-sm">账单流水</h4>
              <div className="flex gap-2 items-center">
                <div className="flex items-center gap-1 bg-white border border-slate-200 px-2.5 py-1 rounded-full text-[10px] font-bold text-slate-500 hover:border-blue-300 transition-colors shadow-sm relative group">
                  <Filter className="w-3 h-3 text-slate-400" />
                  <select 
                    value={categoryFilter} 
                    onChange={(e) => setCategoryFilter(e.target.value as any)}
                    className="bg-transparent outline-none appearance-none cursor-pointer pr-4"
                  >
                    <option value="全部">全部支出</option>
                    {Object.keys(CATEGORIES).map(cat => (
                      <option key={cat} value={cat}>{cat}</option>
                    ))}
                  </select>
                  <ChevronDown className="w-3 h-3 text-slate-400 absolute right-1.5 pointer-events-none" />
                </div>

                <div className="flex gap-1">
                  <button 
                    onClick={() => toggleSort('date')}
                    className={`flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold transition-all border ${
                      sortConfig.field === 'date' 
                        ? 'bg-blue-100 text-blue-700 border-blue-200' 
                        : 'bg-white text-slate-400 border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    日期 {sortConfig.field === 'date' && (sortConfig.order === 'asc' ? '↑' : '↓')}
                  </button>
                  <button 
                    onClick={() => toggleSort('amount')}
                    className={`flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold transition-all border ${
                      sortConfig.field === 'amount' 
                        ? 'bg-blue-100 text-blue-700 border-blue-200' 
                        : 'bg-white text-slate-400 border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    金额 {sortConfig.field === 'amount' && (sortConfig.order === 'asc' ? '↑' : '↓')}
                  </button>
                </div>
              </div>
            </div>

            <div className="space-y-2">
              {sortedExpenses.length === 0 ? (
                <div className="text-center py-12 flex flex-col items-center gap-3">
                  <div className="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center text-3xl opacity-50 grayscale">✈️</div>
                  <div className="text-slate-400 text-sm font-medium">
                    {categoryFilter === '全部' ? '还没有记账，点击右下角开始吧' : `暂无 ${categoryFilter} 类支出记录`}
                  </div>
                </div>
              ) : (
                sortedExpenses.map(expense => (
                  <div 
                    key={expense.id}
                    onClick={() => {
                      setSelectedExpenseForDetail(expense);
                      setIsDetailModalOpen(true);
                    }}
                    className="bg-white rounded-xl p-4 flex items-center justify-between active:scale-[0.98] transition-all cursor-pointer shadow-sm border border-slate-100 hover:border-blue-100 hover:shadow-md"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-10 h-10 flex-shrink-0 rounded-full bg-slate-50 flex items-center justify-center text-xl shadow-inner border border-slate-100">
                        {CATEGORIES[expense.category]?.icon || '📦'}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="font-bold text-slate-800 text-sm truncate flex items-center gap-2">
                          <span>{expense.category}{expense.subCategory ? `-${expense.subCategory}` : ''}</span>
                          <span className="flex items-center gap-0.5 text-[9px] px-1.5 py-0.5 bg-slate-100 text-slate-600 rounded-md font-black">
                            {expense.paymentMethod === '现金' && <Banknote className="w-3 h-3" />}
                            {expense.paymentMethod === '信用卡' && <CreditCard className="w-3 h-3" />}
                            {expense.paymentMethod}
                          </span>
                        </div>
                        <div className="text-[11px] text-slate-500 flex items-center gap-1.5 mt-0.5 truncate">
                          <span className="flex-shrink-0 font-medium">{expense.date.split('-').slice(1).join('-')}</span>
                          {expense.remark && (
                            <>
                              <span className="text-slate-300">•</span>
                              <span className="truncate italic opacity-80">{expense.remark}</span>
                            </>
                          )}
                        </div>
                      </div>
                    </div>
                    <div className="text-right flex-shrink-0 ml-3">
                      <div className="font-bold text-slate-800 text-sm">
                        {expense.currency} {expense.amount.toLocaleString()}
                      </div>
                      {!isDomesticMode && !expense.skipRate && (
                        <div className="text-[10px] text-slate-400 font-medium">
                          ≈ ¥ {(expense.amount * (expense.rate || 1)).toLocaleString(undefined, { maximumFractionDigits: 1 })}
                        </div>
                      )}
                      {expense.skipRate && (
                        <div className="text-[9px] text-orange-500 font-black tracking-tight">不计入总额</div>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      ) : (
        <div className="flex-1 flex flex-col items-center justify-center text-slate-400 px-10 text-center animate-in fade-in duration-500">
          <div className="w-20 h-20 bg-slate-100 rounded-3xl flex items-center justify-center mb-6 shadow-inner">
             <Layers className="w-10 h-10 opacity-20" />
          </div>
          <p className="text-sm font-black text-slate-500 mb-1">开启一段新的旅程</p>
          <p className="text-xs opacity-60">点击左上角菜单打开侧边栏来创建旅行账本</p>
        </div>
      )}

      {/* FAB */}
      {!isViewingArchived && activeBook && (
        <button 
          onClick={() => {
            setEditingExpense(null);
            setIsExpenseModalOpen(true);
          }}
          className="fixed bottom-6 right-6 w-14 h-14 rounded-full bg-blue-600 text-white shadow-2xl flex items-center justify-center active:scale-90 transition-transform z-40 border-4 border-white/20 hover:bg-blue-700"
        >
          <Plus className="w-8 h-8" />
        </button>
      )}

      {/* Modals */}
      <Modal isOpen={isBookModalOpen} onClose={() => setIsBookModalOpen(false)} title="创建新账本">
        <BookForm onSubmit={handleCreateBook} />
      </Modal>

      <Modal isOpen={isSettingsModalOpen} onClose={() => setIsSettingsModalOpen(false)} title="系统与账本设置">
        <div className="space-y-8">
          {activeBook && (
            <section className="space-y-4">
              <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-1">当前账本管理</h4>
              <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100 space-y-4">
                <div>
                  <label className="block text-sm font-black text-slate-600 mb-2">账本名称</label>
                  <input 
                    className="w-full p-3 rounded-xl bg-white border border-slate-200 font-bold text-slate-800 focus:ring-2 focus:ring-blue-500 outline-none transition-all"
                    defaultValue={activeBook?.name}
                    onBlur={(e) => {
                      if (activeBook) setBooks(books.map(b => b.id === activeBook.id ? { ...b, name: e.target.value } : b));
                    }}
                  />
                </div>
                <div className="grid grid-cols-1 gap-3">
                  <button 
                    onClick={() => handleArchiveBook(activeBook!.id)}
                    className="flex items-center justify-center gap-2 w-full p-3 rounded-xl bg-white border border-slate-200 text-slate-700 font-black text-xs hover:bg-slate-100 transition-colors"
                  >
                    <Archive className="w-4 h-4" />
                    {activeBook?.isArchived ? '从存档中移出' : '移入存档'}
                  </button>
                  <button 
                    onClick={() => {
                      if (window.confirm('确定要彻底删除此账本吗？')) {
                        handleDeleteBook(activeBook!.id);
                      }
                    }}
                    className="flex items-center justify-center gap-2 w-full p-3 rounded-xl bg-red-50 text-red-600 font-black text-xs hover:bg-red-100 transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                    删除此账本
                  </button>
                </div>
              </div>
            </section>
          )}

          <section className="space-y-4">
            <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-1">全域数据管理</h4>
            <div className="grid grid-cols-2 gap-3">
              <button 
                onClick={handleExport}
                className="flex flex-col items-center justify-center gap-2 p-5 rounded-2xl bg-indigo-50 text-indigo-700 font-black border border-indigo-100 hover:bg-indigo-100 transition-all active:scale-95 shadow-sm"
              >
                <Download className="w-6 h-6" />
                <span className="text-xs">导出全部备份</span>
              </button>
              <button 
                onClick={() => fileInputRef.current?.click()}
                className="flex flex-col items-center justify-center gap-2 p-5 rounded-2xl bg-amber-50 text-amber-700 font-black border border-amber-100 hover:bg-amber-100 transition-all active:scale-95 shadow-sm"
              >
                <Upload className="w-6 h-6" />
                <span className="text-xs">导入数据恢复</span>
                <input type="file" ref={fileInputRef} className="hidden" accept=".json" onChange={handleImport} />
              </button>
            </div>
            <p className="text-[10px] text-slate-400 italic text-center px-4">建议定期导出备份文件，以防本地浏览器数据丢失。</p>
          </section>
        </div>
      </Modal>

      <Modal isOpen={isExpenseModalOpen} onClose={() => { setIsExpenseModalOpen(false); setEditingExpense(null); }} title={editingExpense ? "修改流水" : "记录支出"}>
        {activeBook && <ExpenseForm initialValues={editingExpense || undefined} activeBook={activeBook} onSubmit={handleSaveExpense} />}
      </Modal>

      <Modal isOpen={isExchangeModalOpen} onClose={() => setIsExchangeModalOpen(false)} title="汇率管理">
        {activeBook && <ExchangeForm book={activeBook} onSave={handleUpdateRates} />}
      </Modal>

      <Modal isOpen={isDetailModalOpen} onClose={() => setIsDetailModalOpen(false)} title="流水详情">
        {selectedExpenseForDetail && (
          <div className="space-y-6">
            <div className="flex items-center justify-center flex-col py-6 bg-slate-50 rounded-2xl border border-slate-100">
              <div className="w-16 h-16 bg-white rounded-full flex items-center justify-center text-4xl shadow-sm mb-3">
                {CATEGORIES[selectedExpenseForDetail.category]?.icon || '📦'}
              </div>
              <div className="text-3xl font-black text-slate-800">
                <span className="text-lg font-bold opacity-60 mr-1">{selectedExpenseForDetail.currency}</span>
                {selectedExpenseForDetail.amount.toLocaleString()}
              </div>
              {!isDomesticMode && !selectedExpenseForDetail.skipRate && (
                 <div className="text-slate-400 font-black mt-1">
                   ≈ ¥ {(selectedExpenseForDetail.amount * (selectedExpenseForDetail.rate || 1)).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                 </div>
              )}
            </div>
            <div className="space-y-4 px-2">
               <div className="flex justify-between items-center text-sm"><span className="text-slate-400 font-bold uppercase tracking-wider text-[10px]">消费日期</span><span className="text-slate-800 font-black">{selectedExpenseForDetail.date}</span></div>
               <div className="flex justify-between items-center text-sm"><span className="text-slate-400 font-bold uppercase tracking-wider text-[10px]">分类/项目</span><span className="text-slate-800 font-black">{selectedExpenseForDetail.category}{selectedExpenseForDetail.subCategory && <span className="text-blue-500 ml-1">#{selectedExpenseForDetail.subCategory}</span>}</span></div>
               <div className="flex justify-between items-center text-sm"><span className="text-slate-400 font-bold uppercase tracking-wider text-[10px]">支付方式</span><span className="text-slate-800 font-black flex items-center gap-1">
                 {selectedExpenseForDetail.paymentMethod === '现金' && <Banknote className="w-4 h-4" />}
                 {selectedExpenseForDetail.paymentMethod === '信用卡' && <CreditCard className="w-4 h-4" />}
                 {selectedExpenseForDetail.paymentMethod}
               </span></div>
               {selectedExpenseForDetail.platform && <div className="flex justify-between items-center text-sm"><span className="text-slate-400 font-bold uppercase tracking-wider text-[10px]">预订平台</span><span className="text-indigo-600 font-black">{selectedExpenseForDetail.platform}</span></div>}
               {selectedExpenseForDetail.remark && <div className="bg-slate-50 p-3 rounded-xl border border-slate-100 italic text-slate-600 text-sm">“{selectedExpenseForDetail.remark}”</div>}
            </div>
            {!isViewingArchived && (
              <div className="pt-6 flex gap-3">
                <button onClick={() => { setEditingExpense(selectedExpenseForDetail); setIsDetailModalOpen(false); setIsExpenseModalOpen(true); }} className="flex-1 py-4 bg-blue-600 text-white rounded-2xl font-black shadow-lg active:scale-95 transition-all text-sm">✏️ 修改</button>
                <button onClick={() => { if (confirm('确定删除？')) handleDeleteExpense(selectedExpenseForDetail.id); }} className="flex-1 py-4 bg-red-50 text-red-600 rounded-2xl font-black active:scale-95 transition-all text-sm">🗑️ 删除</button>
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}

// --- Form Sub-components ---

function BookForm({ onSubmit }: { onSubmit: (name: string, countries: string[], year: string, duration: number) => void }) {
  const [name, setName] = useState('');
  const [year, setYear] = useState(new Date().getFullYear().toString());
  const [duration, setDuration] = useState<number>(1);
  const [selectedCountries, setSelectedCountries] = useState<string[]>([]);
  const [showAll, setShowAll] = useState(false);
  
  const years = useMemo(() => {
    const currentYear = new Date().getFullYear();
    const result = [];
    for (let y = currentYear + 1; y >= currentYear - 5; y--) {
      result.push(y.toString());
    }
    return result;
  }, []);

  const toggleCountry = (country: string) => setSelectedCountries(prev => prev.includes(country) ? prev.filter(c => c !== country) : [...prev, country]);
  const displayedCountries = useMemo(() => showAll ? COUNTRIES : COUNTRIES.slice(0, 10), [showAll]);

  return (
    <div className="space-y-6">
      <div>
        <label className="block text-sm font-black text-slate-700 mb-2">旅行/账本名称</label>
        <div className="relative">
          <Briefcase className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 w-5 h-5" />
          <input 
            autoFocus 
            className="w-full pl-12 pr-4 py-4 rounded-xl bg-slate-50 border border-slate-200 outline-none focus:ring-2 focus:ring-blue-500 font-black transition-all" 
            placeholder="如：2025 欧亚大陆巡游" 
            value={name} 
            onChange={e => setName(e.target.value)} 
          />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1.5">出发年份</label>
          <div className="relative">
            <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 w-4 h-4 z-10" />
            <select 
              className="w-full pl-9 pr-8 py-3 rounded-xl bg-slate-50 border border-slate-200 text-sm font-black appearance-none focus:ring-2 focus:ring-blue-500 outline-none"
              value={year}
              onChange={e => setYear(e.target.value)}
            >
              {years.map(y => <option key={y} value={y}>{y} 年</option>)}
            </select>
            <ChevronDown className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          </div>
        </div>
        <div>
          <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1.5">预计时长 (天)</label>
          <div className="flex items-center bg-slate-50 border border-slate-200 rounded-xl px-3 group focus-within:ring-2 focus-within:ring-blue-500 transition-all">
            <Clock className="w-4 h-4 text-slate-400 mr-2" />
            <input 
              type="number" 
              min="1"
              className="w-full py-3 bg-transparent text-sm font-black focus:outline-none" 
              placeholder="1" 
              value={duration} 
              onChange={e => setDuration(parseInt(e.target.value) || 1)} 
            />
          </div>
        </div>
      </div>

      <div>
        <label className="block text-sm font-black text-slate-700 mb-2 flex items-center gap-2">
          <MapPin className="w-4 h-4 text-blue-500" />
          选择目的地 (多选)
        </label>
        <div className="flex flex-wrap gap-2 max-h-[25vh] overflow-y-auto pr-1">
          {displayedCountries.map(c => (
            <button 
              key={c.name} 
              onClick={() => toggleCountry(c.name)} 
              className={`px-4 py-2.5 rounded-xl border-2 text-sm font-black transition-all flex items-center gap-2 ${
                selectedCountries.includes(c.name) 
                  ? 'bg-blue-600 border-blue-600 text-white shadow-md' 
                  : 'bg-white border-slate-100 text-slate-600 hover:border-blue-200'
              }`}
            >
              <span>{c.name}</span>
            </button>
          ))}
          {!showAll && <button onClick={() => setShowAll(true)} className="px-4 py-2.5 rounded-xl border-2 border-dashed border-slate-300 text-slate-400 text-sm font-black hover:border-blue-400 transition-colors flex items-center gap-1"><Plus className="w-4 h-4" />更多</button>}
        </div>
      </div>
      <button disabled={!name || selectedCountries.length === 0} onClick={() => onSubmit(name, selectedCountries, year, duration)} className="w-full py-4 rounded-2xl bg-blue-600 text-white font-black disabled:opacity-50 shadow-xl active:scale-[0.98] transition-all text-lg mt-2">生成旅程账本</button>
    </div>
  );
}

function ExpenseForm({ initialValues, activeBook, onSubmit }: { initialValues?: Expense, activeBook: Book, onSubmit: (data: Partial<Expense>) => void }) {
  const isDomestic = activeBook.countries.length === 1 && activeBook.countries[0] === '中国';
  const [formData, setFormData] = useState<Partial<Expense>>(initialValues || { 
    date: new Date().toISOString().split('T')[0], 
    category: '餐饮', 
    currency: (Object.keys(activeBook.currencies)[0] as CurrencyCode) || 'CNY', 
    paymentMethod: '现金', 
    skipRate: false, 
    rate: 1 
  });

  const currencyOptions = useMemo(() => {
    const keys = Object.keys(activeBook.currencies) as CurrencyCode[];
    return !isDomestic && !keys.includes('CNY') ? [...keys, 'CNY' as CurrencyCode] : keys;
  }, [activeBook.currencies, isDomestic]);

  useEffect(() => {
    if (!initialValues) setFormData(prev => ({ ...prev, rate: prev.currency === 'CNY' ? 1 : (activeBook.currencies[prev.currency!] || 1) }));
  }, [formData.currency, activeBook.currencies, initialValues]);

  const catConfig = CATEGORIES[formData.category as CategoryType] || CATEGORIES['其他'];

  const getPaymentIcon = (pm: PaymentMethod) => {
    switch (pm) {
      case '现金': return <Banknote className="w-6 h-6" />;
      case '信用卡': return <CreditCard className="w-6 h-6" />;
      default: return <Wallet className="w-6 h-6" />;
    }
  };

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1 block">日期</label>
          <input type="date" className="w-full p-3 rounded-xl bg-slate-50 border border-slate-200 text-sm font-black" value={formData.date} onChange={e => setFormData({ ...formData, date: e.target.value })} />
        </div>
        <div>
          <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1 block">支付方式</label>
          <div className="flex gap-1">
            {(['现金', '信用卡', '其他'] as PaymentMethod[]).map(pm => (
              <button 
                key={pm} 
                onClick={() => setFormData({ ...formData, paymentMethod: pm })} 
                className={`flex-1 p-2 py-3 rounded-xl border flex flex-col items-center gap-1 transition-all ${
                  formData.paymentMethod === pm 
                    ? 'bg-blue-600 border-blue-600 text-white shadow-md scale-[1.05]' 
                    : 'bg-white border-slate-200 text-slate-400 hover:bg-slate-50'
                }`}
              >
                {getPaymentIcon(pm)}
                <span className="text-[9px] font-black">{pm}</span>
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1 block">币种</label>
          <select className="w-full p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-sm font-black appearance-none" value={formData.currency} onChange={e => setFormData({ ...formData, currency: e.target.value as CurrencyCode })}>{currencyOptions.map(c => <option key={c} value={c}>{c}</option>)}</select>
        </div>
        <div>
          <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1 block">金额</label>
          <input type="number" className="w-full p-3 rounded-xl bg-slate-50 border border-slate-200 font-black text-slate-800 text-xl" placeholder="0.00" value={formData.amount || ''} onChange={e => setFormData({ ...formData, amount: parseFloat(e.target.value) || 0 })} />
        </div>
      </div>

      {!isDomestic && (
        <div className="flex items-center justify-between p-3 bg-indigo-50 rounded-xl border border-indigo-100">
          <span className="text-xs font-black text-indigo-800">1 {formData.currency} = {formData.rate} CNY</span>
          <label className="text-[11px] font-bold text-indigo-600 cursor-pointer flex items-center gap-1.5">
            <input type="checkbox" checked={formData.skipRate} onChange={e => setFormData({ ...formData, skipRate: e.target.checked })} className="w-4 h-4 rounded" />
            不计总额
          </label>
        </div>
      )}

      <div>
        <label className="text-[10px] font-black text-slate-400 uppercase mb-2 block tracking-widest">主分类</label>
        <div className="flex overflow-x-auto gap-2 py-1 horizontal-scroll">
          {Object.keys(CATEGORIES).map(cat => (
            <button 
              key={cat} 
              onClick={() => setFormData({ ...formData, category: cat as CategoryType, subCategory: undefined, platform: undefined })} 
              className={`flex-shrink-0 px-4 py-2.5 rounded-2xl text-[11px] font-black flex flex-col items-center border transition-all ${
                formData.category === cat ? 'bg-blue-600 text-white border-blue-600 shadow-md scale-105' : 'bg-slate-50 text-slate-500 border-slate-100 hover:border-slate-300'
              }`}
            >
              <span className="text-2xl mb-1">{CATEGORIES[cat as CategoryType]?.icon}</span>
              {cat}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-4">
        {catConfig.subCategories && (
          <div>
            <label className="text-[10px] font-black text-slate-400 uppercase mb-2 block tracking-widest">子项</label>
            <div className="flex flex-wrap gap-2">
              {catConfig.subCategories.map(sub => (
                <button 
                  key={sub} 
                  onClick={() => setFormData({ ...formData, subCategory: sub })} 
                  className={`px-3 py-2 rounded-xl text-[10px] font-black border transition-all ${
                    formData.subCategory === sub ? 'bg-blue-100 border-blue-400 text-blue-800' : 'bg-white border-slate-200 text-slate-500 hover:border-slate-300'
                  }`}
                >
                  {sub}
                </button>
              ))}
            </div>
          </div>
        )}

        {catConfig.platforms && (
          <div>
            <label className="text-[10px] font-black text-slate-400 uppercase mb-2 block tracking-widest">预订平台</label>
            <div className="flex flex-wrap gap-2">
              {catConfig.platforms.map(p => (
                <button 
                  key={p} 
                  onClick={() => setFormData({ ...formData, platform: p })} 
                  className={`px-3 py-2 rounded-xl text-[10px] font-black border transition-all ${
                    formData.platform === p ? 'bg-indigo-100 border-indigo-400 text-indigo-800 shadow-sm' : 'bg-white border-slate-200 text-slate-500 hover:border-indigo-200'
                  }`}
                >
                  {p}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      <div className="pt-2">
        <label className="text-[10px] font-black text-slate-400 uppercase mb-1 block tracking-widest">备注</label>
        <textarea className="w-full p-3 rounded-xl bg-slate-50 border border-slate-200 text-sm font-black focus:ring-2 focus:ring-blue-500 outline-none transition-all" placeholder="补充一点说明..." rows={2} value={formData.remark} onChange={e => setFormData({ ...formData, remark: e.target.value })} />
      </div>

      <button onClick={() => onSubmit(formData)} className="w-full py-4 rounded-2xl bg-blue-600 text-white font-black shadow-xl hover:bg-blue-700 active:scale-95 transition-all text-base mt-2">
        保存记录
      </button>
    </div>
  );
}

function ExchangeForm({ book, onSave }: { book: Book, onSave: (currency: CurrencyCode, history: ExchangeEntry[], rate: number) => void }) {
  const [selectedCurrency, setSelectedCurrency] = useState<CurrencyCode>(
    (Object.keys(book.currencies).find(k => k !== 'CNY') as CurrencyCode) || 'USD'
  );
  
  // Load existing entries or a default one
  const [entries, setEntries] = useState<ExchangeEntry[]>(() => {
    const existing = book.exchangeHistory?.[selectedCurrency];
    return existing && existing.length > 0 ? existing : [{ 
      id: Date.now().toString(),
      amount: 0, 
      rate: book.currencies[selectedCurrency] || 1,
      date: new Date().toISOString().split('T')[0]
    }];
  });

  // Re-load entries when currency changes
  useEffect(() => {
    const existing = book.exchangeHistory?.[selectedCurrency];
    if (existing && existing.length > 0) {
      setEntries(existing);
    } else {
      setEntries([{ 
        id: Date.now().toString(),
        amount: 0, 
        rate: book.currencies[selectedCurrency] || 1,
        date: new Date().toISOString().split('T')[0]
      }]);
    }
  }, [selectedCurrency, book.exchangeHistory, book.currencies]);

  const weightedAverage = useMemo(() => {
    const totalAmount = entries.reduce((acc, e) => acc + (e.amount || 0), 0);
    if (totalAmount === 0) {
      // If no amounts entered, use the average of the rates as a fallback or the first entry's rate
      const validRates = entries.filter(e => e.rate > 0);
      if (validRates.length === 0) return 1;
      return validRates[0].rate;
    }
    return parseFloat((entries.reduce((acc, e) => acc + ((e.amount || 0) * e.rate), 0) / totalAmount).toFixed(6));
  }, [entries]);

  const updateEntry = (id: string, field: keyof ExchangeEntry, value: string | number) => {
    setEntries(entries.map(e => e.id === id ? { ...e, [field]: value } : e));
  };

  const addEntry = () => {
    setEntries([...entries, { 
      id: Date.now().toString(), 
      amount: 0, 
      rate: weightedAverage,
      date: new Date().toISOString().split('T')[0]
    }]);
  };

  const deleteEntry = (id: string) => {
    if (entries.length === 1) return;
    setEntries(entries.filter(e => e.id !== id));
  };

  return (
    <div className="space-y-6">
      <div className="relative">
        <label className="text-[10px] font-black text-slate-400 uppercase mb-1.5 block tracking-widest">选择操作币种</label>
        <select 
          className="w-full p-3 rounded-xl border border-slate-200 bg-slate-50 font-black text-sm appearance-none outline-none focus:ring-2 focus:ring-blue-500" 
          value={selectedCurrency} 
          onChange={e => setSelectedCurrency(e.target.value as CurrencyCode)}
        >
          {Object.keys(book.currencies).filter(c => c !== 'CNY').map(c => <option key={c} value={c}>{c}</option>)}
        </select>
        <ChevronDown className="w-4 h-4 text-slate-400 absolute right-3 bottom-3.5 pointer-events-none" />
      </div>

      <div className="space-y-4 max-h-[45vh] overflow-y-auto pr-1">
        <div className="flex items-center justify-between px-1">
          <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-1.5">
            <HistoryIcon className="w-3 h-3" />
            已保存的兑换记录
          </h4>
          <span className="text-[9px] text-slate-400 font-bold">共 {entries.length} 笔</span>
        </div>
        
        {entries.map((entry, index) => (
          <div key={entry.id} className="flex flex-col gap-2 bg-white p-4 rounded-2xl border border-slate-100 shadow-sm relative group hover:border-blue-200 transition-colors">
            <div className="flex justify-between items-center mb-1">
              <span className="text-[10px] font-black text-slate-300">#记录 {index + 1}</span>
              <button 
                disabled={entries.length === 1} 
                onClick={() => deleteEntry(entry.id)} 
                className="p-1.5 rounded-full text-slate-300 hover:text-red-500 hover:bg-red-50 disabled:opacity-30 transition-all"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
            
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-[9px] font-black text-slate-400 uppercase mb-1 block">兑换金额 ({selectedCurrency})</label>
                <input 
                  type="number" 
                  className="w-full p-2.5 rounded-xl border border-slate-100 bg-slate-50/50 text-sm font-black focus:bg-white focus:ring-2 focus:ring-blue-100 outline-none transition-all" 
                  value={entry.amount || ''} 
                  onChange={e => updateEntry(entry.id, 'amount', parseFloat(e.target.value) || 0)} 
                  placeholder="0.00"
                />
              </div>
              <div>
                <label className="text-[9px] font-black text-slate-400 uppercase mb-1 block">实时汇率 (CNY)</label>
                <input 
                  type="number" 
                  className="w-full p-2.5 rounded-xl border border-slate-100 bg-slate-50/50 text-sm font-black focus:bg-white focus:ring-2 focus:ring-blue-100 outline-none transition-all" 
                  value={entry.rate || ''} 
                  onChange={e => updateEntry(entry.id, 'rate', parseFloat(e.target.value) || 0)} 
                  placeholder="0.0000"
                />
              </div>
            </div>
            <div className="mt-1">
              <label className="text-[9px] font-black text-slate-400 uppercase mb-1 block">日期</label>
              <input 
                type="date" 
                className="w-full p-2 rounded-xl border border-slate-100 bg-slate-50/50 text-[11px] font-bold focus:bg-white focus:ring-2 focus:ring-blue-100 outline-none transition-all" 
                value={entry.date} 
                onChange={e => updateEntry(entry.id, 'date', e.target.value)} 
              />
            </div>
          </div>
        ))}
      </div>

      <button 
        onClick={addEntry} 
        className="w-full py-3 border-2 border-dashed border-slate-200 rounded-2xl text-slate-400 text-xs font-black flex items-center justify-center gap-2 hover:border-blue-300 hover:text-blue-500 hover:bg-blue-50/30 transition-all"
      >
        <Plus className="w-4 h-4" />
        新增兑换记录
      </button>

      <div className="p-5 bg-gradient-to-br from-blue-600 to-indigo-700 rounded-3xl text-white shadow-xl">
        <div className="flex justify-between items-start mb-4">
          <div className="min-w-0 pr-4">
            <div className="text-[10px] font-black opacity-75 uppercase tracking-widest mb-1">加权平均汇率</div>
            <div className="text-2xl font-black truncate leading-none">
              <span className="text-sm mr-1 opacity-70">1 {selectedCurrency} =</span>
              {weightedAverage} 
              <span className="text-xs ml-1 opacity-70">CNY</span>
            </div>
          </div>
          <Calculator className="w-8 h-8 opacity-20" />
        </div>
        
        <div className="text-[10px] opacity-60 italic mb-4 font-medium border-t border-white/10 pt-3">
          * 系统将根据输入的每笔记录金额和汇率自动计算加权平均值，作为该币种的当前记账汇率。
        </div>

        <button 
          onClick={() => onSave(selectedCurrency, entries, weightedAverage)} 
          className="w-full py-4 bg-white text-blue-600 rounded-2xl font-black text-sm shadow-xl active:scale-95 transition-all hover:bg-slate-50"
        >
          保存并更新汇率
        </button>
      </div>
    </div>
  );
}
