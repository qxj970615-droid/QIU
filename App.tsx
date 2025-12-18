
import React, { useState, useEffect, useMemo } from 'react';
import { 
  Settings, 
  Plus, 
  History, 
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
  ChevronUp
} from 'lucide-react';
import { Book, Expense, CategoryType, CurrencyCode, PaymentMethod, ExchangeEntry } from './types';
import { CURRENCIES, CATEGORIES, COUNTRIES } from './constants';

// --- Components ---

const Modal = ({ isOpen, onClose, title, children }: { isOpen: boolean, onClose: () => void, title: string, children: React.ReactNode }) => {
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
  const [books, setBooks] = useState<Book[]>([]);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [activeBookId, setActiveBookId] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<'main' | 'history'>('main');
  const [isStatsExpanded, setIsStatsExpanded] = useState(true);
  
  // Sorting State
  const [sortConfig, setSortConfig] = useState<{ field: 'date' | 'amount', order: 'asc' | 'desc' }>({ field: 'date', order: 'desc' });

  // Modals state
  const [isBookModalOpen, setIsBookModalOpen] = useState(false);
  const [isExpenseModalOpen, setIsExpenseModalOpen] = useState(false);
  const [isSettingsModalOpen, setIsSettingsModalOpen] = useState(false);
  const [isExchangeModalOpen, setIsExchangeModalOpen] = useState(false);
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);
  
  // Form states
  const [editingExpense, setEditingExpense] = useState<Expense | null>(null);
  const [selectedExpenseForDetail, setSelectedExpenseForDetail] = useState<Expense | null>(null);

  // Load Data
  useEffect(() => {
    const savedBooks = localStorage.getItem('tripledger_books');
    const savedExpenses = localStorage.getItem('tripledger_expenses');
    if (savedBooks) setBooks(JSON.parse(savedBooks));
    if (savedExpenses) setExpenses(JSON.parse(savedExpenses));
  }, []);

  // Save Data
  useEffect(() => {
    localStorage.setItem('tripledger_books', JSON.stringify(books));
    localStorage.setItem('tripledger_expenses', JSON.stringify(expenses));
  }, [books, expenses]);

  // Computed
  const activeBook = useMemo(() => books.find(b => b.id === activeBookId), [books, activeBookId]);
  
  // Default to first active book if none selected
  useEffect(() => {
    if (!activeBookId && books.length > 0) {
      const firstActive = books.find(b => !b.isArchived);
      if (firstActive) setActiveBookId(firstActive.id);
    }
  }, [books, activeBookId]);

  const filteredBooks = useMemo(() => 
    books.filter(b => viewMode === 'history' ? b.isArchived : !b.isArchived), 
  [books, viewMode]);

  // Handle filtered and sorted expenses
  const sortedExpenses = useMemo(() => {
    const filtered = expenses.filter(e => e.bookId === activeBookId);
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
  }, [expenses, activeBookId, sortConfig]);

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
  const handleCreateBook = (name: string, countries: string[]) => {
    const newCurrencies: Record<string, number> = {};
    countries.forEach(country => {
      const config = COUNTRIES.find(c => c.name === country);
      if (config) {
        const curr = CURRENCIES.find(curr => curr.code === config.currency);
        if (curr) newCurrencies[curr.code] = curr.defaultRate;
      }
    });
    if (countries.includes('中国')) newCurrencies['CNY'] = 1;
    if (!(countries.length === 1 && countries[0] === '中国')) {
      newCurrencies['USD'] = newCurrencies['USD'] || 7.24;
    }

    const newBook: Book = {
      id: Date.now().toString(),
      name,
      countries,
      isArchived: false,
      currencies: newCurrencies,
      createdAt: Date.now()
    };
    setBooks([...books, newBook]);
    setActiveBookId(newBook.id);
    setIsBookModalOpen(false);
  };

  const handleDeleteBook = (id: string) => {
    setBooks(books.filter(b => b.id !== id));
    setExpenses(expenses.filter(e => e.bookId !== id));
    setIsSettingsModalOpen(false);
    setActiveBookId(null);
  };

  const handleArchiveBook = (id: string) => {
    setBooks(books.map(b => b.id === id ? { ...b, isArchived: !b.isArchived } : b));
    setIsSettingsModalOpen(false);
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

  const handleUpdateRates = (newRates: Record<string, number>) => {
    if (!activeBookId) return;
    setBooks(books.map(b => b.id === activeBookId ? { ...b, currencies: { ...b.currencies, ...newRates } } : b));
    setIsExchangeModalOpen(false);
  };

  const toggleSort = (field: 'date' | 'amount') => {
    if (sortConfig.field === field) {
      setSortConfig({ field, order: sortConfig.order === 'asc' ? 'desc' : 'asc' });
    } else {
      setSortConfig({ field, order: 'asc' });
    }
  };

  return (
    <div className="max-w-md mx-auto min-h-screen bg-slate-50 flex flex-col relative pb-20">
      {/* Top Header/Functional Bar with Unified Book Management */}
      <header className="bg-white px-4 pt-4 pb-3 sticky top-0 z-30 shadow-sm border-b border-slate-100 flex items-center gap-2">
        {/* Toggle History View */}
        <button 
          onClick={() => setViewMode(viewMode === 'main' ? 'history' : 'main')}
          className={`p-2 rounded-full transition-colors flex-shrink-0 ${viewMode === 'history' ? 'bg-indigo-100 text-indigo-600' : 'hover:bg-slate-100 text-slate-500'}`}
          title={viewMode === 'main' ? '查看存档' : '返回当前'}
        >
          {viewMode === 'main' ? <History className="w-5 h-5" /> : <ChevronLeft className="w-5 h-5" />}
        </button>

        {/* Book Switcher (Horizontal Scrolling) */}
        <div className="flex-1 overflow-x-auto horizontal-scroll flex items-center gap-1.5 py-1">
          {filteredBooks.length > 0 ? (
            filteredBooks.map(book => (
              <button
                key={book.id}
                onClick={() => setActiveBookId(book.id)}
                className={`flex-shrink-0 px-3 py-1.5 rounded-full text-xs font-black transition-all border whitespace-nowrap ${
                  activeBookId === book.id 
                    ? 'bg-blue-600 text-white border-blue-600 shadow-sm' 
                    : 'bg-slate-50 text-slate-500 border-slate-200 hover:border-blue-300'
                }`}
              >
                {book.name}
              </button>
            ))
          ) : (
            <div className="text-slate-300 text-[10px] italic py-1 whitespace-nowrap">暂无账本</div>
          )}
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-1 flex-shrink-0">
          {viewMode === 'main' && (
            <button 
              onClick={() => setIsBookModalOpen(true)}
              className="p-2 rounded-full hover:bg-blue-50 text-blue-500 transition-colors border border-blue-100"
              title="新增账本"
            >
              <Plus className="w-5 h-5" />
            </button>
          )}
          {activeBook && !isDomesticMode && viewMode === 'main' && (
            <button 
              onClick={() => setIsExchangeModalOpen(true)} 
              className="p-2 rounded-full hover:bg-slate-100 text-blue-600 transition-colors"
              title="汇率管理"
            >
              <Calculator className="w-5 h-5" />
            </button>
          )}
          {activeBook && (
            <button 
              onClick={() => setIsSettingsModalOpen(true)} 
              className="p-2 rounded-full hover:bg-slate-100 text-slate-600 transition-colors"
              title="设置"
            >
              <Settings className="w-5 h-5" />
            </button>
          )}
        </div>
      </header>

      {activeBook ? (
        <div className="flex-1 flex flex-col">
          {/* Dashboard Card - Compact height, Amount on Right, Enlarged Label */}
          <div className="px-4 py-3">
            <div className={`px-5 py-3 rounded-2xl shadow-md transition-all flex justify-between items-center ${
              isDomesticMode 
                ? 'bg-gradient-to-r from-orange-400 to-rose-500 shadow-orange-100' 
                : 'bg-gradient-to-r from-blue-500 to-indigo-600 shadow-blue-100'
            } text-white`}>
              <div className="flex flex-col min-w-0 pr-4">
                <div className="text-base font-black opacity-90 uppercase tracking-tight truncate leading-tight">
                  {isDomesticMode ? '国内游总支出' : '境外游折算总额'}
                </div>
                {Object.keys(totals.skipStats).length > 0 && (
                  <div className="flex flex-wrap gap-1 mt-0.5">
                    {Object.entries(totals.skipStats).map(([cur, amt]) => (
                      <span key={cur} className="text-[9px] font-bold bg-white/25 rounded px-1.5 py-0.5 whitespace-nowrap">
                        ⚠️ {cur} {amt.toLocaleString()}
                      </span>
                    ))}
                  </div>
                )}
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
                              className={`h-full rounded-full transition-all duration-700 ${isDomesticMode ? 'bg-orange-400' : 'bg-blue-400'}`}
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

          {/* Expense List */}
          <div className="px-4 pb-12 flex-1">
            <div className="flex items-center justify-between mb-3 px-1">
              <h4 className="font-bold text-slate-700 text-sm">账单流水</h4>
              <div className="flex gap-2">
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

            <div className="space-y-2">
              {sortedExpenses.length === 0 ? (
                <div className="text-center py-12 flex flex-col items-center gap-3">
                  <div className="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center text-3xl opacity-50 grayscale">✈️</div>
                  <div className="text-slate-400 text-sm font-medium">还没有记账，点击右下角开始吧</div>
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
                      <div className="w-10 h-10 flex-shrink-0 rounded-full bg-slate-50 flex items-center justify-center text-xl shadow-inner border border-slate-100 group-hover:bg-blue-50">
                        {CATEGORIES[expense.category]?.icon || '📦'}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="font-bold text-slate-800 text-sm truncate">
                          {expense.category}{expense.subCategory ? `-${expense.subCategory}` : ''}
                        </div>
                        <div className="text-[11px] text-slate-500 flex items-center gap-1">
                          <span>{expense.date.split('-').slice(1).join('-')}</span>
                          <span>•</span>
                          <span className="font-bold">{expense.paymentMethod}</span>
                          {expense.remark && <span className="truncate opacity-50">• {expense.remark}</span>}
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
          <p className="text-xs opacity-60">点击顶部功能栏的 <span className="inline-block p-1 bg-blue-50 text-blue-500 rounded-md"><Plus className="w-3 h-3" /></span> 按钮来创建你的第一本旅行账本</p>
        </div>
      )}

      {/* FAB - Hidden in history mode to avoid confusion */}
      {viewMode === 'main' && activeBook && (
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

      <Modal isOpen={isSettingsModalOpen} onClose={() => setIsSettingsModalOpen(false)} title="账本设置">
        <div className="space-y-6">
          <div>
            <label className="block text-sm font-black text-slate-600 mb-2">账本名称</label>
            <input 
              className="w-full p-3 rounded-xl bg-slate-50 border border-slate-200 font-bold text-slate-800 focus:ring-2 focus:ring-blue-500 outline-none transition-all"
              defaultValue={activeBook?.name}
              onBlur={(e) => {
                if (activeBook) setBooks(books.map(b => b.id === activeBook.id ? { ...b, name: e.target.value } : b));
              }}
            />
          </div>
          <div className="grid grid-cols-1 gap-3">
            <button 
              onClick={() => handleArchiveBook(activeBook!.id)}
              className="flex items-center justify-center gap-2 w-full p-3.5 rounded-xl bg-slate-100 text-slate-700 font-black text-sm hover:bg-slate-200 transition-colors"
            >
              <Archive className="w-5 h-5" />
              {activeBook?.isArchived ? '从存档移出' : '移入存档 (不再显示在当前页)'}
            </button>
            <button 
              onClick={() => {
                if (window.confirm('确定要彻底删除此账本吗？所有记账数据将无法找回。')) {
                  handleDeleteBook(activeBook!.id);
                }
              }}
              className="flex items-center justify-center gap-2 w-full p-3.5 rounded-xl bg-red-50 text-red-600 font-black text-sm hover:bg-red-100 transition-colors"
            >
              <Trash2 className="w-5 h-5" />
              彻底删除此账本
            </button>
          </div>
        </div>
      </Modal>

      <Modal 
        isOpen={isExpenseModalOpen} 
        onClose={() => {
          setIsExpenseModalOpen(false);
          setEditingExpense(null);
        }} 
        title={editingExpense ? "修改流水" : "记录一笔支出"}
      >
        {activeBook && (
          <ExpenseForm 
            initialValues={editingExpense || undefined}
            activeBook={activeBook}
            onSubmit={handleSaveExpense}
          />
        )}
      </Modal>

      <Modal isOpen={isExchangeModalOpen} onClose={() => setIsExchangeModalOpen(false)} title="汇率管理">
        {activeBook && (
          <ExchangeForm 
            currencies={activeBook.currencies}
            onSave={handleUpdateRates}
          />
        )}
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
               <div className="flex justify-between items-center text-sm">
                  <span className="text-slate-400 font-bold uppercase tracking-wider text-[10px]">消费日期</span>
                  <span className="text-slate-800 font-black">{selectedExpenseForDetail.date}</span>
               </div>
               <div className="flex justify-between items-center text-sm">
                  <span className="text-slate-400 font-bold uppercase tracking-wider text-[10px]">分类/项目</span>
                  <span className="text-slate-800 font-black">
                    {selectedExpenseForDetail.category}
                    {selectedExpenseForDetail.subCategory && <span className="text-blue-500 ml-1">#{selectedExpenseForDetail.subCategory}</span>}
                  </span>
               </div>
               <div className="flex justify-between items-center text-sm">
                  <span className="text-slate-400 font-bold uppercase tracking-wider text-[10px]">支付方式</span>
                  <span className="text-slate-800 font-black flex items-center gap-1.5">
                    {selectedExpenseForDetail.paymentMethod === '信用卡' ? <CreditCard className="w-4 h-4" /> : <Banknote className="w-4 h-4" />}
                    {selectedExpenseForDetail.paymentMethod}
                  </span>
               </div>
               {selectedExpenseForDetail.remark && (
                 <div className="bg-slate-50 p-3 rounded-xl border border-slate-100 italic text-slate-600 text-sm">
                   “{selectedExpenseForDetail.remark}”
                 </div>
               )}
            </div>

            <div className="pt-6 flex gap-3">
              <button 
                onClick={() => {
                  setEditingExpense(selectedExpenseForDetail);
                  setIsDetailModalOpen(false);
                  setIsExpenseModalOpen(true);
                }}
                className="flex-1 py-4 bg-blue-600 text-white rounded-2xl font-black shadow-lg active:scale-95 transition-all text-sm flex items-center justify-center gap-2"
              >
                ✏️ 修改此条
              </button>
              <button 
                onClick={() => {
                  if (confirm('确定要删除吗？')) handleDeleteExpense(selectedExpenseForDetail.id);
                }}
                className="flex-1 py-4 bg-red-50 text-red-600 rounded-2xl font-black active:scale-95 transition-all text-sm flex items-center justify-center gap-2"
              >
                🗑️ 彻底删除
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}

// --- Form Sub-components ---

function BookForm({ onSubmit }: { onSubmit: (name: string, countries: string[]) => void }) {
  const [name, setName] = useState('');
  const [selectedCountries, setSelectedCountries] = useState<string[]>([]);
  const [showAll, setShowAll] = useState(false);

  const toggleCountry = (country: string) => {
    setSelectedCountries(prev => 
      prev.includes(country) ? prev.filter(c => c !== country) : [...prev, country]
    );
  };

  const displayedCountries = useMemo(() => {
    return showAll ? COUNTRIES : COUNTRIES.slice(0, 10);
  }, [showAll]);

  return (
    <div className="space-y-6">
      <div>
        <label className="block text-sm font-black text-slate-700 mb-2">旅行/账本名称</label>
        <input 
          autoFocus
          className="w-full p-4 rounded-xl bg-slate-50 border border-slate-200 outline-none focus:ring-2 focus:ring-blue-500 font-black transition-all"
          placeholder="如：2024 春季日本赏樱之旅"
          value={name}
          onChange={e => setName(e.target.value)}
        />
      </div>
      <div>
        <label className="block text-sm font-black text-slate-700 mb-2">选择目的地 (多选)</label>
        <div className="flex flex-wrap gap-2 max-h-[30vh] overflow-y-auto pr-1">
          {displayedCountries.map(c => (
            <button
              key={c.name}
              onClick={() => toggleCountry(c.name)}
              className={`px-4 py-2.5 rounded-xl border-2 text-sm font-black transition-all ${
                selectedCountries.includes(c.name) 
                  ? 'bg-blue-600 border-blue-600 text-white shadow-md' 
                  : 'bg-white border-slate-100 text-slate-600 hover:border-blue-200'
              }`}
            >
              {c.name}
            </button>
          ))}
          {!showAll && (
            <button
              onClick={() => setShowAll(true)}
              className="px-4 py-2.5 rounded-xl border-2 border-dashed border-slate-300 text-slate-400 text-sm font-black hover:border-blue-400 hover:text-blue-500 transition-colors flex items-center gap-1"
            >
              <Plus className="w-4 h-4" />
              显示更多
            </button>
          )}
        </div>
      </div>
      <button 
        disabled={!name || selectedCountries.length === 0}
        onClick={() => onSubmit(name, selectedCountries)}
        className="w-full py-4 rounded-2xl bg-blue-600 text-white font-black disabled:opacity-50 shadow-xl active:scale-[0.98] transition-all text-base"
      >
        生成旅行账本
      </button>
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
    rate: 1,
  });

  const currencyOptions = useMemo(() => {
    const keys = Object.keys(activeBook.currencies) as CurrencyCode[];
    if (!isDomestic && !keys.includes('CNY')) {
      return [...keys, 'CNY' as CurrencyCode];
    }
    return keys;
  }, [activeBook.currencies, isDomestic]);

  useEffect(() => {
    if (!initialValues) {
      const rate = formData.currency === 'CNY' ? 1 : (activeBook.currencies[formData.currency!] || 1);
      setFormData(prev => ({ ...prev, rate }));
    }
  }, [formData.currency, activeBook.currencies, initialValues]);

  const catConfig = CATEGORIES[formData.category as CategoryType] || CATEGORIES['其他'];

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="block text-[10px] font-black text-slate-400 uppercase mb-1">日期</label>
          <input 
            type="date"
            className="w-full p-3 rounded-xl bg-slate-50 border border-slate-200 text-sm font-black focus:ring-1 focus:ring-blue-300 outline-none"
            value={formData.date}
            onChange={e => setFormData({ ...formData, date: e.target.value })}
          />
        </div>
        <div>
          <label className="block text-[10px] font-black text-slate-400 uppercase mb-1">方式</label>
          <div className="flex gap-1">
            {(['信用卡', '现金', '其他'] as PaymentMethod[]).map(pm => (
              <button
                key={pm}
                onClick={() => setFormData({ ...formData, paymentMethod: pm })}
                className={`flex-1 p-2 rounded-lg border font-black text-[10px] transition-all ${
                  formData.paymentMethod === pm 
                    ? 'bg-blue-600 border-blue-600 text-white shadow-sm' 
                    : 'bg-white border-slate-200 text-slate-500 hover:bg-slate-50'
                }`}
              >
                {pm}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="block text-[10px] font-black text-slate-400 uppercase mb-1">币种</label>
          <select 
            className="w-full p-3 rounded-xl bg-slate-50 border border-slate-200 text-sm font-black appearance-none outline-none focus:ring-1 focus:ring-blue-300"
            value={formData.currency}
            onChange={e => setFormData({ ...formData, currency: e.target.value as CurrencyCode })}
          >
            {currencyOptions.map(c => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-[10px] font-black text-slate-400 uppercase mb-1">金额</label>
          <input 
            type="number"
            autoFocus={!initialValues}
            className="w-full p-3 rounded-xl bg-slate-50 border border-slate-200 font-black text-slate-800 focus:ring-2 focus:ring-blue-500 outline-none text-lg"
            placeholder="0.00"
            value={formData.amount || ''}
            onChange={e => setFormData({ ...formData, amount: parseFloat(e.target.value) || 0 })}
          />
        </div>
      </div>

      {!isDomestic && (
        <div className="flex items-center justify-between p-3 bg-indigo-50/50 rounded-xl border border-indigo-100">
          <div className="flex flex-col">
             <span className="text-[10px] font-black text-indigo-500 mb-0.5">参考汇率</span>
             <span className="text-sm font-black text-indigo-800">1 {formData.currency} = {formData.rate} CNY</span>
          </div>
          <label className="flex items-center gap-2 text-[11px] font-bold text-indigo-600 cursor-pointer">
            <input 
              type="checkbox"
              checked={formData.skipRate}
              onChange={e => setFormData({ ...formData, skipRate: e.target.checked })}
              className="w-4 h-4 rounded border-indigo-300 text-indigo-600"
            />
            不计入总额
          </label>
        </div>
      )}

      <div>
        <label className="block text-[10px] font-black text-slate-400 uppercase mb-2 tracking-widest">主分类</label>
        <div className="flex overflow-x-auto gap-2 py-1 horizontal-scroll">
          {Object.keys(CATEGORIES).map(cat => (
            <button
              key={cat}
              onClick={() => setFormData({ ...formData, category: cat as CategoryType, subCategory: undefined, platform: undefined })}
              className={`flex-shrink-0 px-4 py-2.5 rounded-2xl text-[11px] font-black flex flex-col items-center gap-1 transition-all border ${
                formData.category === cat 
                  ? 'bg-blue-600 text-white border-blue-600 shadow-sm' 
                  : 'bg-slate-50 text-slate-500 border-slate-100 hover:border-blue-100'
              }`}
            >
              <span className="text-2xl">{CATEGORIES[cat as CategoryType]?.icon || '📦'}</span>
              <span>{cat}</span>
            </button>
          ))}
        </div>
      </div>

      {catConfig.subCategories && (
        <div className="flex flex-wrap gap-2 pt-1">
          {catConfig.subCategories.map(sub => (
            <button
              key={sub}
              onClick={() => setFormData({ ...formData, subCategory: sub })}
              className={`px-3 py-1.5 rounded-lg text-[10px] font-black border transition-all ${
                formData.subCategory === sub 
                  ? 'bg-blue-100 border-blue-400 text-blue-800' 
                  : 'bg-white border-slate-200 text-slate-500 hover:border-slate-300'
              }`}
            >
              {sub}
            </button>
          ))}
        </div>
      )}

      <div>
        <label className="block text-[10px] font-black text-slate-400 uppercase mb-1">备注说明</label>
        <textarea 
          className="w-full p-3 rounded-xl bg-slate-50 border border-slate-200 text-sm font-black outline-none focus:ring-2 focus:ring-blue-500 transition-all"
          placeholder="在哪儿花的？花了些啥？"
          rows={2}
          value={formData.remark}
          onChange={e => setFormData({ ...formData, remark: e.target.value })}
        />
      </div>

      <button 
        onClick={() => onSubmit(formData)}
        className="w-full py-4 rounded-2xl bg-blue-600 text-white font-black shadow-xl hover:bg-blue-700 active:scale-95 transition-all text-base mt-2"
      >
        保存这笔账
      </button>
    </div>
  );
}

function ExchangeForm({ currencies, onSave }: { currencies: Record<string, number>, onSave: (newRates: Record<string, number>) => void }) {
  const [selectedCurrency, setSelectedCurrency] = useState<CurrencyCode>(Object.keys(currencies).find(k => k !== 'CNY') as CurrencyCode || 'USD');
  const [entries, setEntries] = useState<ExchangeEntry[]>([{ amount: 0, rate: currencies[selectedCurrency] || 1 }]);
  const [currentRates, setCurrentRates] = useState(currencies);

  const weightedAverage = useMemo(() => {
    const totalAmount = entries.reduce((acc, e) => acc + e.amount, 0);
    if (totalAmount === 0) return entries[0].rate;
    const totalCny = entries.reduce((acc, e) => acc + (e.amount * (e.rate || 0)), 0);
    return parseFloat((totalCny / totalAmount).toFixed(6));
  }, [entries]);

  const addEntry = () => setEntries([...entries, { amount: 0, rate: weightedAverage }]);
  const removeEntry = (index: number) => setEntries(entries.filter((_, i) => i !== index));
  const updateEntry = (index: number, field: keyof ExchangeEntry, value: number) => {
    setEntries(entries.map((e, i) => i === index ? { ...e, [field]: value } : e));
  };

  const handleSaveCurrency = () => {
    const nextRates = { ...currentRates, [selectedCurrency]: weightedAverage };
    setCurrentRates(nextRates);
    onSave(nextRates);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3 p-4 bg-slate-50 rounded-2xl border border-slate-200 shadow-inner">
        <label className="text-sm font-black text-slate-700 whitespace-nowrap">币种管理:</label>
        <select 
          className="flex-1 p-2.5 rounded-xl border border-slate-200 bg-white font-black outline-none focus:ring-1 focus:ring-blue-300"
          value={selectedCurrency}
          onChange={e => {
            const nextCur = e.target.value as CurrencyCode;
            setSelectedCurrency(nextCur);
            setEntries([{ amount: 0, rate: currentRates[nextCur] || 1 }]);
          }}
        >
          {Object.keys(currencies).filter(c => c !== 'CNY').map(c => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>
      </div>

      <div className="space-y-3 max-h-[40vh] overflow-y-auto pr-1">
        <div className="text-[10px] font-black text-slate-400 px-1 uppercase tracking-widest">多笔兑换加权计算</div>
        {entries.map((entry, index) => (
          <div key={index} className="flex gap-2 items-end bg-white p-4 rounded-2xl border border-slate-100 shadow-sm transition-all hover:border-blue-100">
            <div className="flex-1">
              <label className="text-[10px] font-black text-slate-400 mb-1.5 ml-1">换汇金额 ({selectedCurrency})</label>
              <input 
                type="number"
                className="w-full p-2.5 rounded-xl border border-slate-200 text-sm font-black focus:ring-1 focus:ring-blue-300 outline-none"
                placeholder="0.00"
                value={entry.amount || ''}
                onChange={e => updateEntry(index, 'amount', parseFloat(e.target.value) || 0)}
              />
            </div>
            <div className="flex-1">
              <label className="text-[10px] font-black text-slate-400 mb-1.5 ml-1">成交汇率 (对 CNY)</label>
              <input 
                type="number"
                className="w-full p-2.5 rounded-xl border border-slate-200 text-sm font-black focus:ring-1 focus:ring-blue-300 outline-none"
                placeholder="汇率"
                value={entry.rate || ''}
                onChange={e => updateEntry(index, 'rate', parseFloat(e.target.value) || 0)}
              />
            </div>
            <button 
              disabled={entries.length === 1}
              onClick={() => removeEntry(index)}
              className="p-3 rounded-xl text-red-400 hover:bg-red-50 disabled:opacity-0 transition-colors"
            >
              <Trash2 className="w-5 h-5" />
            </button>
          </div>
        ))}
      </div>

      <button 
        onClick={addEntry}
        className="w-full py-3 border-2 border-dashed border-slate-200 rounded-2xl text-slate-400 text-xs font-black hover:border-blue-300 hover:text-blue-500 transition-colors bg-white/50"
      >
        + 新增一笔换汇流水
      </button>

      <div className="p-5 bg-blue-600 rounded-2xl text-white shadow-xl shadow-blue-100">
        <div className="flex justify-between items-center">
          <div className="min-w-0 pr-4">
            <div className="text-[10px] font-black opacity-75 mb-1 uppercase tracking-widest">结算加权参考价</div>
            <div className="text-xl font-black tracking-tight truncate">1 {selectedCurrency} = {weightedAverage} CNY</div>
          </div>
          <button 
            onClick={handleSaveCurrency}
            className="flex-shrink-0 px-6 py-3 bg-white text-blue-600 rounded-xl font-black active:scale-95 transition-all shadow-lg text-sm"
          >
            保存应用
          </button>
        </div>
      </div>
    </div>
  );
}
