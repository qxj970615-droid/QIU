
import React, { useState, useEffect, useMemo } from 'react';
import { 
  Settings, 
  Plus, 
  History, 
  Calculator, 
  ChevronRight, 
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
  ArrowDown
} from 'lucide-react';
import { Book, Expense, CategoryType, CurrencyCode, PaymentMethod, ExchangeEntry } from './types';
import { CURRENCIES, CATEGORIES, COUNTRIES } from './constants';

// --- Components ---

const Modal = ({ isOpen, onClose, title, children }: { isOpen: boolean, onClose: () => void, title: string, children: React.ReactNode }) => {
  if (!isOpen) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
      <div className="bg-white rounded-2xl w-full max-w-md max-h-[90vh] overflow-y-auto flex flex-col">
        <div className="p-4 border-b flex justify-between items-center">
          <h3 className="font-bold text-lg">{title}</h3>
          <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-full"><X className="w-5 h-5" /></button>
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
  
  // Sorting State
  const [sortConfig, setSortConfig] = useState<{ field: 'date' | 'amount', order: 'asc' | 'desc' }>({ field: 'date', order: 'desc' });

  // Modals state
  const [isBookModalOpen, setIsBookModalOpen] = useState(false);
  const [isExpenseModalOpen, setIsExpenseModalOpen] = useState(false);
  const [isSettingsModalOpen, setIsSettingsModalOpen] = useState(false);
  const [isExchangeModalOpen, setIsExchangeModalOpen] = useState(false);
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);
  
  // Form states
  const [editingBook, setEditingBook] = useState<Book | null>(null);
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
        // Compare based on converted CNY value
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
    // Ensure CNY is always there if domestic
    if (countries.includes('中国')) newCurrencies['CNY'] = 1;
    // Always add USD for international as a fallback/common second currency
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
        category: '其他',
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
      {/* Header */}
      <header className="bg-white px-4 pt-6 pb-4 flex items-center justify-between sticky top-0 z-30 shadow-sm">
        <button 
          onClick={() => setViewMode(viewMode === 'main' ? 'history' : 'main')}
          className="p-2 rounded-full hover:bg-gray-100 text-gray-600 transition-colors"
        >
          {viewMode === 'main' ? <History className="w-6 h-6" /> : <ChevronLeft className="w-6 h-6" />}
        </button>
        <h1 className="text-xl font-bold text-slate-800">
          {viewMode === 'main' ? '我的旅行账本' : '历史归档账本'}
        </h1>
        <div className="flex gap-1">
          {activeBook && !isDomesticMode && viewMode === 'main' && (
            <button onClick={() => setIsExchangeModalOpen(true)} className="p-2 rounded-full hover:bg-gray-100 text-blue-600">
              <Calculator className="w-6 h-6" />
            </button>
          )}
          {activeBook && (
            <button onClick={() => setIsSettingsModalOpen(true)} className="p-2 rounded-full hover:bg-gray-100 text-slate-600">
              <Settings className="w-6 h-6" />
            </button>
          )}
        </div>
      </header>

      {/* Book Selector */}
      <div className="px-4 py-3 overflow-x-auto whitespace-nowrap horizontal-scroll flex items-center gap-3 bg-white border-b">
        {viewMode === 'main' && (
          <button 
            onClick={() => setIsBookModalOpen(true)}
            className="flex-shrink-0 w-12 h-12 rounded-xl border-2 border-dashed border-blue-400 flex items-center justify-center text-blue-500 hover:bg-blue-50"
          >
            <Plus className="w-6 h-6" />
          </button>
        )}
        {filteredBooks.length === 0 ? (
          <div className="text-gray-400 py-3 italic text-sm">暂无{viewMode === 'history' ? '归档' : ''}账本</div>
        ) : (
          filteredBooks.map(book => (
            <button
              key={book.id}
              onClick={() => setActiveBookId(book.id)}
              className={`flex-shrink-0 px-5 py-2 rounded-full font-medium transition-all ${
                activeBookId === book.id 
                  ? 'bg-blue-600 text-white shadow-md' 
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {book.name}
            </button>
          ))
        )}
      </div>

      {activeBook ? (
        <div className="flex-1 flex flex-col">
          {/* Dashboard Card */}
          <div className="px-4 py-4">
            <div className={`p-6 rounded-3xl shadow-lg transition-colors ${
              isDomesticMode 
                ? 'bg-gradient-to-br from-orange-500 to-rose-600' 
                : 'bg-gradient-to-br from-cyan-600 to-blue-700'
            } text-white`}>
              <div className="text-sm opacity-80 mb-1">
                {isDomesticMode ? '总支出 (CNY)' : '已折算人民币总支出'}
              </div>
              <div className="text-4xl font-bold mb-4">
                <span className="text-2xl mr-1">¥</span>
                {totals.totalCny.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </div>
              
              {Object.keys(totals.skipStats).length > 0 && (
                <div className="pt-3 border-t border-white/20 flex flex-wrap gap-3">
                  {Object.entries(totals.skipStats).map(([cur, amt]) => (
                    <div key={cur} className="flex items-center text-xs font-semibold bg-white/20 rounded-lg px-2 py-1">
                      <span className="mr-1">⚠️ {cur}</span>
                      <span>{amt.toLocaleString()}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Stats Bar */}
          {categoryStats.length > 0 && (
            <div className="px-4 mb-4">
              <div className="bg-white rounded-2xl p-4 shadow-sm">
                <div className="flex items-center justify-between mb-3">
                  <h4 className="font-bold text-slate-700">消费构成</h4>
                  <span className="text-xs text-slate-400">折算人民币金额</span>
                </div>
                <div className="space-y-3">
                  {categoryStats.map(([cat, amount]) => {
                    const percentage = (amount / totals.totalCny) * 100;
                    return (
                      <div key={cat} className="space-y-1">
                        <div className="flex justify-between text-xs font-medium text-slate-600">
                          <div className="flex items-center gap-1">
                            <span>{CATEGORIES[cat as CategoryType].icon}</span>
                            <span>{cat}</span>
                          </div>
                          <span>¥ {amount.toLocaleString()}</span>
                        </div>
                        <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                          <div 
                            className={`h-full rounded-full ${isDomesticMode ? 'bg-orange-400' : 'bg-blue-400'}`}
                            style={{ width: `${Math.max(percentage, 5)}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* Expense List Header with Sort Buttons */}
          <div className="px-4 pb-12 flex-1">
            <div className="flex items-center justify-between mb-3 px-1">
              <h4 className="font-bold text-slate-700">收支列表</h4>
              <div className="flex gap-2">
                <button 
                  onClick={() => toggleSort('date')}
                  className={`flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium transition-colors ${
                    sortConfig.field === 'date' 
                      ? 'bg-blue-100 text-blue-700 border border-blue-200' 
                      : 'bg-white text-slate-500 border border-slate-200'
                  }`}
                >
                  日期
                  {sortConfig.field === 'date' ? (
                    sortConfig.order === 'asc' ? <ArrowUp className="w-3 h-3" /> : <ArrowDown className="w-3 h-3" />
                  ) : <ArrowUpDown className="w-3 h-3 opacity-30" />}
                </button>
                <button 
                  onClick={() => toggleSort('amount')}
                  className={`flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium transition-colors ${
                    sortConfig.field === 'amount' 
                      ? 'bg-blue-100 text-blue-700 border border-blue-200' 
                      : 'bg-white text-slate-500 border border-slate-200'
                  }`}
                >
                  金额
                  {sortConfig.field === 'amount' ? (
                    sortConfig.order === 'asc' ? <ArrowUp className="w-3 h-3" /> : <ArrowDown className="w-3 h-3" />
                  ) : <ArrowUpDown className="w-3 h-3 opacity-30" />}
                </button>
              </div>
            </div>

            <div className="space-y-2">
              {sortedExpenses.length === 0 ? (
                <div className="text-center py-12 text-slate-400">
                  开始记录你的第一笔旅行开销吧 ✈️
                </div>
              ) : (
                sortedExpenses.map(expense => (
                  <div 
                    key={expense.id}
                    onClick={() => {
                      setSelectedExpenseForDetail(expense);
                      setIsDetailModalOpen(true);
                    }}
                    className="bg-white rounded-xl p-4 flex items-center justify-between active:scale-95 transition-transform cursor-pointer shadow-sm border border-slate-100"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-slate-50 flex items-center justify-center text-xl shadow-inner">
                        {CATEGORIES[expense.category]?.icon}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="font-semibold text-slate-800 truncate">
                          {expense.category}{expense.subCategory ? `-${expense.subCategory}` : ''}
                        </div>
                        <div className="text-xs text-slate-500 flex items-center gap-1">
                          <span>{expense.date.split('-').slice(1).join('-')}</span>
                          <span>•</span>
                          <span>{expense.paymentMethod === '信用卡' ? '💳' : expense.paymentMethod === '现金' ? '💵' : '🪙'}</span>
                          {expense.remark && (
                            <>
                              <span>•</span>
                              <span className="truncate max-w-[100px]">{expense.remark}</span>
                            </>
                          )}
                        </div>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="font-bold text-slate-800">
                        {expense.currency} {expense.amount.toLocaleString()}
                      </div>
                      {!isDomesticMode && !expense.skipRate && (
                        <div className="text-xs text-slate-400">
                          ≈ ¥ {(expense.amount * (expense.rate || 1)).toLocaleString(undefined, { maximumFractionDigits: 1 })}
                        </div>
                      )}
                      {expense.skipRate && (
                        <div className="text-[10px] text-orange-500 font-bold">不计算汇率</div>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      ) : (
        <div className="flex-1 flex flex-col items-center justify-center text-slate-400 px-10 text-center">
          <Plus className="w-16 h-16 mb-4 opacity-20" />
          <p>请点击上方“新建”按钮创建你的第一个旅行账本</p>
        </div>
      )}

      {/* FAB */}
      {viewMode === 'main' && activeBook && (
        <button 
          onClick={() => {
            setEditingExpense(null);
            setIsExpenseModalOpen(true);
          }}
          className="fixed bottom-6 right-6 w-14 h-14 rounded-full bg-blue-600 text-white shadow-xl flex items-center justify-center active:scale-90 transition-transform z-40"
        >
          <Plus className="w-8 h-8" />
        </button>
      )}

      {/* Modals */}
      
      {/* 1. Create/Edit Book Modal */}
      <Modal isOpen={isBookModalOpen} onClose={() => setIsBookModalOpen(false)} title="创建新账本">
        <BookForm onSubmit={handleCreateBook} />
      </Modal>

      {/* 2. Settings Modal */}
      <Modal isOpen={isSettingsModalOpen} onClose={() => setIsSettingsModalOpen(false)} title="账本设置">
        <div className="space-y-6">
          <div>
            <label className="block text-sm font-medium text-slate-500 mb-2">修改名称</label>
            <input 
              className="w-full p-3 rounded-xl bg-slate-50 border border-slate-200"
              defaultValue={activeBook?.name}
              onBlur={(e) => {
                if (activeBook) setBooks(books.map(b => b.id === activeBook.id ? { ...b, name: e.target.value } : b));
              }}
            />
          </div>
          <div className="grid grid-cols-1 gap-3">
            <button 
              onClick={() => handleArchiveBook(activeBook!.id)}
              className="flex items-center justify-center gap-2 w-full p-3 rounded-xl bg-slate-100 text-slate-700 font-medium"
            >
              <Archive className="w-5 h-5" />
              {activeBook?.isArchived ? '取消封存' : '封存账本'}
            </button>
            <button 
              onClick={() => {
                if (window.confirm('确定要删除此账本吗？所有记账数据将永久清空。')) {
                  handleDeleteBook(activeBook!.id);
                }
              }}
              className="flex items-center justify-center gap-2 w-full p-3 rounded-xl bg-red-50 text-red-600 font-medium"
            >
              <Trash2 className="w-5 h-5" />
              彻底删除
            </button>
          </div>
        </div>
      </Modal>

      {/* 3. Expense Modal */}
      <Modal 
        isOpen={isExpenseModalOpen} 
        onClose={() => {
          setIsExpenseModalOpen(false);
          setEditingExpense(null);
        }} 
        title={editingExpense ? "修改记账" : "记录支出"}
      >
        {activeBook && (
          <ExpenseForm 
            initialValues={editingExpense || undefined}
            activeBook={activeBook}
            onSubmit={handleSaveExpense}
          />
        )}
      </Modal>

      {/* 4. Exchange Rate Modal */}
      <Modal isOpen={isExchangeModalOpen} onClose={() => setIsExchangeModalOpen(false)} title="汇率管理 (加权计算)">
        {activeBook && (
          <ExchangeForm 
            currencies={activeBook.currencies}
            onSave={handleUpdateRates}
          />
        )}
      </Modal>

      {/* 5. Detail Modal */}
      <Modal isOpen={isDetailModalOpen} onClose={() => setIsDetailModalOpen(false)} title="支出详情">
        {selectedExpenseForDetail && (
          <div className="space-y-6">
            <div className="flex items-center justify-center flex-col py-4 border-b border-slate-100">
              <div className="text-4xl mb-2">{CATEGORIES[selectedExpenseForDetail.category].icon}</div>
              <div className="text-2xl font-bold text-slate-800">
                {selectedExpenseForDetail.currency} {selectedExpenseForDetail.amount.toLocaleString()}
              </div>
              {!isDomesticMode && !selectedExpenseForDetail.skipRate && (
                 <div className="text-slate-500">
                   ≈ ¥ {(selectedExpenseForDetail.amount * (selectedExpenseForDetail.rate || 1)).toLocaleString()}
                 </div>
              )}
            </div>
            
            <div className="grid grid-cols-2 gap-y-4 text-sm">
              <div className="text-slate-400">时间</div>
              <div className="text-slate-700 font-medium">{selectedExpenseForDetail.date}</div>
              
              <div className="text-slate-400">分类</div>
              <div className="text-slate-700 font-medium">
                {selectedExpenseForDetail.category}
                {selectedExpenseForDetail.subCategory && ` - ${selectedExpenseForDetail.subCategory}`}
              </div>
              
              {selectedExpenseForDetail.platform && (
                <>
                  <div className="text-slate-400">下单平台</div>
                  <div className="text-slate-700 font-medium">{selectedExpenseForDetail.platform}</div>
                </>
              )}
              
              <div className="text-slate-400">支付方式</div>
              <div className="text-slate-700 font-medium">{selectedExpenseForDetail.paymentMethod}</div>
              
              {selectedExpenseForDetail.remark && (
                <>
                  <div className="text-slate-400">备注</div>
                  <div className="text-slate-700 font-medium">{selectedExpenseForDetail.remark}</div>
                </>
              )}
              
              {!isDomesticMode && (
                <>
                  <div className="text-slate-400">汇率设置</div>
                  <div className="text-slate-700 font-medium">
                    {selectedExpenseForDetail.skipRate ? '不计入总支出' : `1 ${selectedExpenseForDetail.currency} = ${selectedExpenseForDetail.rate} CNY`}
                  </div>
                </>
              )}
            </div>

            <div className="pt-6 flex gap-3">
              <button 
                onClick={() => {
                  setEditingExpense(selectedExpenseForDetail);
                  setIsDetailModalOpen(false);
                  setIsExpenseModalOpen(true);
                }}
                className="flex-1 py-3 bg-blue-600 text-white rounded-xl font-bold shadow-md active:scale-95"
              >
                ✏️ 编辑
              </button>
              <button 
                onClick={() => {
                  if (confirm('确定要删除吗？')) handleDeleteExpense(selectedExpenseForDetail.id);
                }}
                className="flex-1 py-3 bg-red-50 text-red-600 rounded-xl font-bold active:scale-95"
              >
                🗑️ 删除
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}

// --- Sub-components (Forms) ---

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
        <label className="block text-sm font-bold text-slate-700 mb-2">旅行名称</label>
        <input 
          autoFocus
          className="w-full p-4 rounded-xl bg-slate-50 border border-slate-200 outline-blue-500"
          placeholder="例如：十一日本游、成都周末行"
          value={name}
          onChange={e => setName(e.target.value)}
        />
      </div>
      <div>
        <label className="block text-sm font-bold text-slate-700 mb-2">目的地 (可多选)</label>
        <div className="flex flex-wrap gap-2">
          {displayedCountries.map(c => (
            <button
              key={c.name}
              onClick={() => toggleCountry(c.name)}
              className={`px-4 py-2 rounded-lg border-2 transition-all ${
                selectedCountries.includes(c.name) 
                  ? 'bg-blue-600 border-blue-600 text-white shadow-sm' 
                  : 'bg-white border-slate-200 text-slate-600 hover:border-blue-300'
              }`}
            >
              {c.name}
            </button>
          ))}
          {!showAll && (
            <button
              onClick={() => setShowAll(true)}
              className="px-4 py-2 rounded-lg border-2 border-dashed border-slate-300 text-slate-400 hover:border-blue-400 hover:text-blue-500 transition-colors flex items-center gap-1"
            >
              <Plus className="w-3 h-3" />
              更多 (+{COUNTRIES.length - 10})
            </button>
          )}
        </div>
      </div>
      <button 
        disabled={!name || selectedCountries.length === 0}
        onClick={() => onSubmit(name, selectedCountries)}
        className="w-full py-4 rounded-xl bg-blue-600 text-white font-bold disabled:opacity-50 shadow-lg active:scale-[0.98] transition-all"
      >
        开启旅行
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

  // Calculate currency options
  const currencyOptions = useMemo(() => {
    const keys = Object.keys(activeBook.currencies) as CurrencyCode[];
    if (!isDomestic && !keys.includes('CNY')) {
      return [...keys, 'CNY' as CurrencyCode];
    }
    return keys;
  }, [activeBook.currencies, isDomestic]);

  // Automatically update rate when currency changes
  useEffect(() => {
    if (!initialValues) {
      const rate = formData.currency === 'CNY' ? 1 : (activeBook.currencies[formData.currency!] || 1);
      setFormData(prev => ({ ...prev, rate }));
    }
  }, [formData.currency, activeBook.currencies, initialValues]);

  const catConfig = CATEGORIES[formData.category as CategoryType];

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="block text-xs font-bold text-slate-500 mb-1">日期</label>
          <input 
            type="date"
            className="w-full p-3 rounded-xl bg-slate-50 border border-slate-100 text-sm"
            value={formData.date}
            onChange={e => setFormData({ ...formData, date: e.target.value })}
          />
        </div>
        <div>
          <label className="block text-xs font-bold text-slate-500 mb-1">支付方式</label>
          <div className="flex gap-1">
            {(['信用卡', '现金', '其他'] as PaymentMethod[]).map(pm => (
              <button
                key={pm}
                onClick={() => setFormData({ ...formData, paymentMethod: pm })}
                className={`flex-1 p-2 text-xs rounded-lg border ${formData.paymentMethod === pm ? 'bg-blue-600 border-blue-600 text-white' : 'bg-white border-slate-200 text-slate-500'}`}
              >
                {pm === '信用卡' ? '💳' : pm === '现金' ? '💵' : '🪙'}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="col-span-1">
          <label className="block text-xs font-bold text-slate-500 mb-1">币种</label>
          <select 
            className="w-full p-3 rounded-xl bg-slate-50 border border-slate-100 text-sm"
            value={formData.currency}
            onChange={e => setFormData({ ...formData, currency: e.target.value as CurrencyCode })}
          >
            {currencyOptions.map(c => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        </div>
        <div className="col-span-1">
          <label className="block text-xs font-bold text-slate-500 mb-1">金额</label>
          <input 
            type="number"
            autoFocus={!initialValues}
            className="w-full p-3 rounded-xl bg-slate-50 border border-slate-100 font-bold text-slate-800"
            placeholder="0.00"
            value={formData.amount || ''}
            onChange={e => setFormData({ ...formData, amount: parseFloat(e.target.value) || 0 })}
          />
        </div>
      </div>

      {!isDomestic && (
        <div className="flex items-center justify-between p-3 bg-blue-50/50 rounded-xl border border-blue-100">
          <div className="flex flex-col">
             <span className="text-[10px] uppercase tracking-wider font-bold text-blue-500 mb-0.5">当前汇率</span>
             <span className="text-sm font-medium text-blue-700">1 {formData.currency} = {formData.rate} CNY</span>
          </div>
          <label className="flex items-center gap-2 text-xs text-blue-600 cursor-pointer">
            <input 
              type="checkbox"
              checked={formData.skipRate}
              onChange={e => setFormData({ ...formData, skipRate: e.target.checked })}
              className="w-4 h-4 rounded"
            />
            不计入总额
          </label>
        </div>
      )}

      <div>
        <label className="block text-xs font-bold text-slate-500 mb-1">分类</label>
        <div className="flex overflow-x-auto gap-2 py-1 horizontal-scroll">
          {Object.keys(CATEGORIES).map(cat => (
            <button
              key={cat}
              onClick={() => setFormData({ ...formData, category: cat as CategoryType, subCategory: undefined, platform: undefined })}
              className={`flex-shrink-0 px-3 py-2 rounded-xl text-xs flex flex-col items-center gap-1 transition-all ${
                formData.category === cat ? 'bg-blue-600 text-white' : 'bg-slate-50 text-slate-500 border border-slate-100'
              }`}
            >
              <span className="text-lg">{CATEGORIES[cat as CategoryType].icon}</span>
              <span>{cat}</span>
            </button>
          ))}
        </div>
      </div>

      {catConfig.subCategories && (
        <div className="flex flex-wrap gap-2">
          {catConfig.subCategories.map(sub => (
            <button
              key={sub}
              onClick={() => setFormData({ ...formData, subCategory: sub })}
              className={`px-3 py-1.5 rounded-lg text-xs border transition-all ${
                formData.subCategory === sub ? 'bg-blue-100 border-blue-300 text-blue-700' : 'bg-white border-slate-200 text-slate-500'
              }`}
            >
              {sub}
            </button>
          ))}
        </div>
      )}

      {catConfig.platforms && (
        <div>
          <label className="block text-xs font-bold text-slate-500 mb-1">平台</label>
          <div className="flex flex-wrap gap-2">
            {catConfig.platforms.map(p => (
              <button
                key={p}
                onClick={() => setFormData({ ...formData, platform: p })}
                className={`px-3 py-1.5 rounded-lg text-xs border transition-all ${
                  formData.platform === p ? 'bg-blue-100 border-blue-300 text-blue-700' : 'bg-white border-slate-200 text-slate-500'
                }`}
              >
                {p}
              </button>
            ))}
          </div>
        </div>
      )}

      <div>
        <label className="block text-xs font-bold text-slate-500 mb-1">备注</label>
        <textarea 
          className="w-full p-3 rounded-xl bg-slate-50 border border-slate-100 text-sm outline-none focus:border-blue-300 transition-colors"
          placeholder="有什么想记录的？"
          rows={2}
          value={formData.remark}
          onChange={e => setFormData({ ...formData, remark: e.target.value })}
        />
      </div>

      <button 
        onClick={() => onSubmit(formData)}
        className="w-full py-4 rounded-2xl bg-blue-600 text-white font-bold shadow-lg hover:bg-blue-700 active:scale-95 transition-all"
      >
        完成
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
      <div className="flex items-center gap-3 p-4 bg-slate-50 rounded-2xl border border-slate-100">
        <label className="text-sm font-bold text-slate-700">管理币种:</label>
        <select 
          className="flex-1 p-2 rounded-lg border border-slate-200 bg-white"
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
        <div className="text-xs font-bold text-slate-400 px-1 uppercase tracking-wider">换汇记录记录</div>
        {entries.map((entry, index) => (
          <div key={index} className="flex gap-2 items-end">
            <div className="flex-1">
              <label className="text-[10px] text-slate-500 mb-1 ml-1">外币金额</label>
              <input 
                type="number"
                className="w-full p-2.5 rounded-xl border border-slate-200 text-sm"
                placeholder="0.00"
                value={entry.amount || ''}
                onChange={e => updateEntry(index, 'amount', parseFloat(e.target.value) || 0)}
              />
            </div>
            <div className="flex-1">
              <label className="text-[10px] text-slate-500 mb-1 ml-1">换汇汇率</label>
              <input 
                type="number"
                className="w-full p-2.5 rounded-xl border border-slate-200 text-sm"
                placeholder="汇率"
                value={entry.rate || ''}
                onChange={e => updateEntry(index, 'rate', parseFloat(e.target.value) || 0)}
              />
            </div>
            <button 
              disabled={entries.length === 1}
              onClick={() => removeEntry(index)}
              className="p-2.5 rounded-xl border border-red-100 text-red-400 hover:bg-red-50 disabled:opacity-0"
            >
              <Trash2 className="w-5 h-5" />
            </button>
          </div>
        ))}
      </div>

      <button 
        onClick={addEntry}
        className="w-full py-2.5 border-2 border-dashed border-slate-200 rounded-xl text-slate-400 text-sm font-medium hover:border-blue-300 hover:text-blue-500 transition-colors"
      >
        + 添加一笔换汇
      </button>

      <div className="p-4 bg-blue-600 rounded-2xl text-white shadow-lg">
        <div className="flex justify-between items-center">
          <div>
            <div className="text-xs opacity-80 mb-1">加权平均汇率</div>
            <div className="text-xl font-bold">1 {selectedCurrency} = {weightedAverage} CNY</div>
          </div>
          <button 
            onClick={handleSaveCurrency}
            className="px-4 py-2 bg-white text-blue-600 rounded-xl font-bold active:scale-95 transition-transform shadow-md"
          >
            保存此汇率
          </button>
        </div>
      </div>
    </div>
  );
}
