
import React, { useState } from 'react';
import Card from '../components/ui/Card';
import {
  FiArrowUpRight,
  FiArrowDownLeft,
  FiBookOpen,
  FiDownload,
  FiFileText
} from 'react-icons/fi';
import { useToast } from '../context/ToastContext';
import Button from '../components/ui/Button';
import {
  BarChart,
  Bar,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  ResponsiveContainer
} from 'recharts';

export default function Reports({
  transactions = [],
  categories = [],
  onAdviceHubClick
}) {
  const { showToast } = useToast();
  const [reportType, setReportType] = useState('monthly');

  // Safely convert API values into numbers
  const toNumber = (value) => {
    const number = Number(value ?? 0);
    return Number.isFinite(number) ? number : 0;
  };

  // Safely handle incoming data
  const safeTransactions = Array.isArray(transactions)
    ? transactions
    : [];

  const safeCategories = Array.isArray(categories)
    ? categories
    : [];

  // Format currency
  const formatCurrency = (value) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 2
    }).format(toNumber(value));
  };

  // Parse transaction dates without shifting date-only values
  const getDateKey = (value) => {
    if (!value) return null;

    if (typeof value === 'string') {
      const match = value.match(/^(\d{4})-(\d{2})-(\d{2})/);

      if (match) {
        return `${match[1]}-${match[2]}-${match[3]}`;
      }
    }

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) return null;

    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');

    return `${year}-${month}-${day}`;
  };

  // Calculate total income
  const totalIncome = safeTransactions
    .filter(t => t.type === 'INCOME')
    .reduce((sum, t) => sum + toNumber(t.amount), 0);

  // Calculate total expenses
  const totalExpense = safeTransactions
    .filter(t => t.type === 'EXPENSE')
    .reduce((sum, t) => sum + toNumber(t.amount), 0);

  // Savings calculations
  const savings = totalIncome - totalExpense;

  const savingsRate = totalIncome > 0
    ? ((savings / totalIncome) * 100).toFixed(1)
    : '0.0';

  // Calculate expense totals category-wise
  const expenseCategoryTotals = safeTransactions
    .filter(t => t.type === 'EXPENSE')
    .reduce((acc, transaction) => {
      const categoryName = transaction.category?.name || 'General';

      acc[categoryName] =
        (acc[categoryName] || 0) + toNumber(transaction.amount);

      return acc;
    }, {});

  // Expense category rankings
  const categoryRankings = Object.entries(expenseCategoryTotals)
    .map(([name, value]) => {
      const category = safeCategories.find(c => c.name === name);

      return {
        name,
        value: Number(value.toFixed(2)),
        color: category?.color || '#cbd5e0'
      };
    })
    .sort((a, b) => b.value - a.value);

  // Calculate income totals category-wise
  const incomeCategoryTotals = safeTransactions
    .filter(t => t.type === 'INCOME')
    .reduce((acc, transaction) => {
      const categoryName = transaction.category?.name || 'General';

      acc[categoryName] =
        (acc[categoryName] || 0) + toNumber(transaction.amount);

      return acc;
    }, {});

  // Find leading income source
  const incomeRankings = Object.entries(incomeCategoryTotals)
    .map(([name, value]) => ({
      name,
      value: Number(value.toFixed(2))
    }))
    .sort((a, b) => b.value - a.value);

  const topIncomeSource = incomeRankings[0];

  // Generate actual weekly/monthly cash flow data
  const now = new Date();

  const barData = reportType === 'weekly'
    ? Array.from({ length: 7 }, (_, index) => {
        const date = new Date(now);
        date.setDate(now.getDate() - 6 + index);

        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, '0');
        const day = String(date.getDate()).padStart(2, '0');
        const dateKey = `${year}-${month}-${day}`;

        const dayTransactions = safeTransactions.filter(
          t => getDateKey(t.date) === dateKey
        );

        return {
          name: date.toLocaleDateString('en-IN', {
            day: '2-digit',
            month: 'short'
          }),
          Income: dayTransactions
            .filter(t => t.type === 'INCOME')
            .reduce((sum, t) => sum + toNumber(t.amount), 0),
          Expense: dayTransactions
            .filter(t => t.type === 'EXPENSE')
            .reduce((sum, t) => sum + toNumber(t.amount), 0)
        };
      })
    : Array.from({ length: 6 }, (_, index) => {
        const date = new Date(
          now.getFullYear(),
          now.getMonth() - 5 + index,
          1
        );

        const monthTransactions = safeTransactions.filter(t => {
          const transactionDate = getDateKey(t.date);

          if (!transactionDate) return false;

          const [year, month] = transactionDate.split('-').map(Number);

          return (
            year === date.getFullYear() &&
            month === date.getMonth() + 1
          );
        });

        return {
          name: date.toLocaleDateString('en-IN', {
            month: 'short',
            year: '2-digit'
          }),
          Income: monthTransactions
            .filter(t => t.type === 'INCOME')
            .reduce((sum, t) => sum + toNumber(t.amount), 0),
          Expense: monthTransactions
            .filter(t => t.type === 'EXPENSE')
            .reduce((sum, t) => sum + toNumber(t.amount), 0)
        };
      });

  // Export actual transactions to CSV
  const handleExportCSV = () => {
    if (safeTransactions.length === 0) {
      showToast('error', 'No transactions available to export.');
      return;
    }

    const escapeCSV = (value) => {
      const text = String(value ?? '');
      return `"${text.replace(/"/g, '""')}"`;
    };

    const headers = [
      'Date',
      'Description',
      'Category',
      'Type',
      'Amount'
    ];

    const rows = safeTransactions.map(t => [
      t.date,
      t.description,
      t.category?.name || 'General',
      t.type,
      toNumber(t.amount).toFixed(2)
    ]);

    const csvContent = [
      headers.map(escapeCSV).join(','),
      ...rows.map(row => row.map(escapeCSV).join(','))
    ].join('\n');

    const blob = new Blob(
      ['\uFEFF' + csvContent],
      { type: 'text/csv;charset=utf-8;' }
    );

    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');

    link.href = url;
    link.download = `finscope_report_${reportType}.csv`;

    document.body.appendChild(link);
    link.click();
    link.remove();

    URL.revokeObjectURL(url);

    showToast('success', 'CSV report generated successfully.');
  };

  // Download report as PDF using browser print
  const handleDownloadPDF = () => {
    window.print();
    showToast('success', 'Preparing PDF report for printing.');
  };

  return (
    <div className="space-y-6 anim-slide print:m-0 print:p-0">

      {/* Header and Actions */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 print:hidden">
        <div>
          <h2 className="text-2xl font-black text-[var(--text-primary)]">
            Financial Reports
          </h2>

          <p className="text-xs text-[var(--text-muted)] mt-1">
            Download and analyze your financial history.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <select
            value={reportType}
            onChange={e => setReportType(e.target.value)}
            className="input-ui select-ui !py-2 !px-3 text-xs w-[120px]"
          >
            <option value="monthly">Monthly</option>
            <option value="weekly">Weekly</option>
          </select>

          <Button
            onClick={handleExportCSV}
            variant="secondary"
            className="!py-2 !px-3 text-xs"
          >
            <FiFileText />
            CSV
          </Button>

          <Button
            onClick={handleDownloadPDF}
            variant="primary"
            className="!py-2 !px-3 text-xs"
          >
            <FiDownload />
            PDF
          </Button>
        </div>
      </div>

      {/* Metrics Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

        {/* Savings Rate */}
        <Card className="p-6 flex flex-col justify-between relative overflow-hidden">
          <div className="absolute top-0 right-0 w-32 h-32 bg-[var(--primary-glow)] rounded-full blur-2xl pointer-events-none" />

          <div>
            <h4 className="font-bold text-md text-[var(--text-secondary)]">
              Cumulative Savings Rate
            </h4>

            <p className="text-xs text-[var(--text-muted)] mt-1">
              Percentage of income kept after expenses
            </p>

            <h3 className="text-3xl font-black tracking-tight text-[var(--primary)] mt-4">
              {savingsRate}%
            </h3>

            <p className="text-sm text-[var(--text-secondary)] mt-2">
              Net Savings: {formatCurrency(savings)}
            </p>
          </div>
        </Card>

        {/* Cash Flow Chart */}
        <Card className="lg:col-span-2 p-6 flex flex-col">
          <h4 className="font-bold text-md text-[var(--text-primary)]">
            Cash Flow Analytics
          </h4>

          <p className="text-xs text-[var(--text-muted)] mt-1">
            {reportType === 'monthly'
              ? 'Monthly comparison of income and expenses'
              : 'Daily comparison of income and expenses for the last 7 days'}
          </p>

          <div className="h-72 w-full mt-4 flex-1">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={barData}
                margin={{ top: 15, right: 10, left: -25, bottom: 0 }}
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke="var(--border)"
                />

                <XAxis
                  dataKey="name"
                  stroke="var(--text-muted)"
                  fontSize={11}
                  tickLine={false}
                />

                <YAxis
                  stroke="var(--text-muted)"
                  fontSize={11}
                  tickLine={false}
                />

                <Tooltip
                  formatter={(value) => formatCurrency(value)}
                  contentStyle={{
                    background: 'var(--bg-surface)',
                    border: '1px solid var(--border)',
                    borderRadius: 8,
                    color: 'var(--text-primary)'
                  }}
                  labelStyle={{
                    color: 'var(--text-primary)',
                    fontWeight: 'bold'
                  }}
                />

                <Legend wrapperStyle={{ fontSize: 12, paddingTop: 10 }} />

                <Bar
                  dataKey="Income"
                  fill="var(--success)"
                  radius={[4, 4, 0, 0]}
                />

                <Bar
                  dataKey="Expense"
                  fill="var(--danger)"
                  radius={[4, 4, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      {/* Rankings and Insights */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">

        {/* Expense Category Rankings */}
        <Card className="p-6">
          <h4 className="font-bold text-md text-[var(--text-primary)] mb-4 border-b border-[var(--border)] pb-3">
            Spending Rankings
          </h4>

          <div className="space-y-4">
            {categoryRankings.map((item, index) => (
              <div
                key={item.name}
                className="flex items-center justify-between text-sm"
              >
                <div className="flex items-center gap-3 overflow-hidden">
                  <span className="w-5 text-center font-bold text-[var(--text-muted)]">
                    {index + 1}
                  </span>

                  <div
                    className="w-2.5 h-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: item.color }}
                  />

                  <span className="text-[var(--text-primary)] font-medium truncate">
                    {item.name}
                  </span>
                </div>

                <span className="font-bold text-[var(--text-primary)] shrink-0">
                  {formatCurrency(item.value)}
                </span>
              </div>
            ))}

            {categoryRankings.length === 0 && (
              <div className="py-8 text-center text-[var(--text-muted)]">
                No spending distributions available.
              </div>
            )}
          </div>
        </Card>

        {/* Financial Insights */}
        <Card className="p-6 flex flex-col justify-between">
          <div>
            <h4 className="font-bold text-md text-[var(--text-primary)] mb-4 border-b border-[var(--border)] pb-3">
              Financial Insights
            </h4>

            <div className="space-y-3.5">

              {/* Leading Income Source */}
              <div className="p-3.5 bg-[rgba(16,185,129,0.03)] border border-[var(--success-glow)] rounded-lg flex gap-3 text-sm">
                <FiArrowUpRight
                  size={18}
                  className="text-[var(--success)] mt-0.5 shrink-0"
                />

                <div className="leading-relaxed text-[var(--text-secondary)]">
                  <strong className="text-[var(--success)] block mb-0.5">
                    Leading Income Source
                  </strong>

                  {topIncomeSource ? (
                    <>
                      Your highest income category is{' '}
                      <span className="font-bold text-[var(--text-primary)]">
                        "{topIncomeSource.name}"
                      </span>
                      , contributing{' '}
                      <span className="font-bold text-[var(--text-primary)]">
                        {formatCurrency(topIncomeSource.value)}
                      </span>.
                    </>
                  ) : (
                    <span>No income records available yet.</span>
                  )}
                </div>
              </div>

              {/* Highest Expense Category */}
              <div className="p-3.5 bg-[rgba(244,63,94,0.03)] border border-[var(--danger-glow)] rounded-lg flex gap-3 text-sm">
                <FiArrowDownLeft
                  size={18}
                  className="text-[var(--danger)] mt-0.5 shrink-0"
                />

                <div className="leading-relaxed text-[var(--text-secondary)]">
                  <strong className="text-[var(--danger)] block mb-0.5">
                    Highest Expense Category
                  </strong>

                  {categoryRankings.length > 0 ? (
                    <>
                      Your highest spending area is{' '}
                      <span className="font-bold text-[var(--text-primary)]">
                        "{categoryRankings[0].name}"
                      </span>
                      , with a total expense of{' '}
                      <span className="font-bold text-[var(--text-primary)]">
                        {formatCurrency(categoryRankings[0].value)}
                      </span>.
                    </>
                  ) : (
                    <span>No expense items recorded for comparison yet.</span>
                  )}
                </div>
              </div>

              {/* Net Savings Insight */}
              <div className="p-3.5 rounded-lg border border-[var(--border)] flex gap-3 text-sm">
                <FiBookOpen
                  size={18}
                  className="text-[var(--primary)] mt-0.5 shrink-0"
                />

                <div className="leading-relaxed text-[var(--text-secondary)]">
                  <strong className="text-[var(--primary)] block mb-0.5">
                    Net Financial Position
                  </strong>

                  {savings >= 0
                    ? `You have retained ${formatCurrency(savings)} after expenses.`
                    : `Your expenses exceed your income by ${formatCurrency(Math.abs(savings))}.`
                  }
                </div>
              </div>
            </div>
          </div>

          <div className="mt-6 flex items-center gap-2 text-xs text-[var(--text-muted)] font-medium">
            <FiBookOpen size={14} />
            <span>Insights calculated from your transaction history.</span>
          </div>
        </Card>
      </div>
    </div>
  );
}
