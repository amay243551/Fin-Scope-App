
import React, { useMemo, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import Card from '../components/ui/Card';
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, BarChart, Bar, Legend
} from 'recharts';

// Parse dates without shifting YYYY-MM-DD dates across time zones.
const parseLocalDate = (value) => {
  if (!value) return null;

  if (typeof value === 'string') {
    const match = value.match(/^(\d{4})-(\d{2})-(\d{2})/);

    if (match) {
      return new Date(
        Number(match[1]),
        Number(match[2]) - 1,
        Number(match[3])
      );
    }
  }

  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
};

const dateKey = (date) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

export default function Analytics({ transactions = [], categories = [] }) {
  const { user } = useAuth();

  const [selectedMonth, setSelectedMonth] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });

  const formatCurrency = (value) =>
    new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0
    }).format(Number(value) || 0);

  const expenses = transactions.filter(
    t => t.type === 'EXPENSE'
  );

  const incomes = transactions.filter(
    t => t.type === 'INCOME'
  );

  // Income vs Expense Trend
  const trendData = useMemo(() => {
    const grouped = {};

    transactions.forEach(transaction => {
      const date = parseLocalDate(transaction.date);
      if (!date) return;

      const key = dateKey(date);

      if (!grouped[key]) {
        grouped[key] = {
          name: date.toLocaleDateString('en-IN', {
            month: 'short',
            day: 'numeric'
          }),
          Income: 0,
          Expense: 0,
          timestamp: date.getTime()
        };
      }

      const amount = Number(transaction.amount) || 0;

      if (transaction.type === 'INCOME') {
        grouped[key].Income += amount;
      } else if (transaction.type === 'EXPENSE') {
        grouped[key].Expense += amount;
      }
    });

    return Object.values(grouped)
      .sort((a, b) => a.timestamp - b.timestamp);
  }, [transactions]);

  // Top Spending Categories
  const categoryData = useMemo(() => {
    const grouped = {};

    expenses.forEach(transaction => {
      const name = transaction.category?.name || 'General';
      grouped[name] = (grouped[name] || 0) +
        (Number(transaction.amount) || 0);
    });

    return Object.entries(grouped)
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 5);
  }, [expenses]);

  // Daily expense totals for the selected month
  const dailySpending = useMemo(() => {
    const totals = {};

    expenses.forEach(transaction => {
      const date = parseLocalDate(transaction.date);
      if (!date) return;

      if (
        date.getFullYear() !== selectedMonth.getFullYear() ||
        date.getMonth() !== selectedMonth.getMonth()
      ) return;

      const key = dateKey(date);
      totals[key] = (totals[key] || 0) +
        (Number(transaction.amount) || 0);
    });

    return totals;
  }, [expenses, selectedMonth]);

  const daysInMonth = new Date(
    selectedMonth.getFullYear(),
    selectedMonth.getMonth() + 1,
    0
  ).getDate();

  // Monday-first calendar
  const firstDayOffset = (
    new Date(
      selectedMonth.getFullYear(),
      selectedMonth.getMonth(),
      1
    ).getDay() + 6
  ) % 7;

  const calendarCells = [
    ...Array(firstDayOffset).fill(null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1)
  ];

  const maxSpending = Math.max(
    0,
    ...Object.values(dailySpending)
  );

  const totalMonthlySpending = Object.values(dailySpending)
    .reduce((sum, amount) => sum + amount, 0);

  const daysWithSpending = Object.values(dailySpending)
    .filter(amount => amount > 0).length;

  const currentMonth = new Date();
  const isCurrentOrFutureMonth =
    selectedMonth.getFullYear() > currentMonth.getFullYear() ||
    (
      selectedMonth.getFullYear() === currentMonth.getFullYear() &&
      selectedMonth.getMonth() >= currentMonth.getMonth()
    );

  const getIntensity = (amount) => {
    if (!amount || !maxSpending) return 0;

    const ratio = amount / maxSpending;

    if (ratio <= 0.25) return 1;
    if (ratio <= 0.50) return 2;
    if (ratio <= 0.75) return 3;
    return 4;
  };

  const heatColors = [
    'rgba(255,255,255,0.035)',
    'rgba(34,197,94,0.20)',
    'rgba(34,197,94,0.40)',
    'rgba(34,197,94,0.65)',
    'rgba(34,197,94,0.95)'
  ];

  const changeMonth = (amount) => {
    setSelectedMonth(previous =>
      new Date(
        previous.getFullYear(),
        previous.getMonth() + amount,
        1
      )
    );
  };

  return (
    <div className="space-y-6 anim-slide">
      <div>
        <h2 className="text-2xl font-black text-[var(--text-primary)]">
          Analytics & Insights
        </h2>
        <p className="text-xs text-[var(--text-muted)] mt-1">
          Deep dive into your financial data.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="p-6 h-80 flex flex-col">
          <h4 className="font-bold text-md text-[var(--text-primary)] mb-4">
            Income vs Expense Trend
          </h4>

          <div className="flex-1 min-h-0">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={trendData}>
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke="var(--border)"
                  vertical={false}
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
                  width={60}
                />
                <Tooltip
                  formatter={(value) => formatCurrency(value)}
                  contentStyle={{
                    background: 'var(--bg-surface)',
                    border: '1px solid var(--border)',
                    borderRadius: 8,
                    color: 'var(--text-primary)'
                  }}
                />
                <Legend wrapperStyle={{ fontSize: 12, paddingTop: 10 }} />
                <Line
                  type="monotone"
                  dataKey="Income"
                  stroke="var(--success)"
                  strokeWidth={3}
                  dot={false}
                  activeDot={{ r: 6 }}
                />
                <Line
                  type="monotone"
                  dataKey="Expense"
                  stroke="var(--danger)"
                  strokeWidth={3}
                  dot={false}
                  activeDot={{ r: 6 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="p-6 h-80 flex flex-col">
          <h4 className="font-bold text-md text-[var(--text-primary)] mb-4">
            Top Spending Categories
          </h4>

          <div className="flex-1 min-h-0">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={categoryData}
                layout="vertical"
                margin={{ left: 20 }}
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke="var(--border)"
                  horizontal={false}
                />
                <XAxis
                  type="number"
                  stroke="var(--text-muted)"
                  fontSize={11}
                  tickLine={false}
                />
                <YAxis
                  dataKey="name"
                  type="category"
                  stroke="var(--text-muted)"
                  fontSize={11}
                  tickLine={false}
                  width={80}
                />
                <Tooltip
                  formatter={(value) => formatCurrency(value)}
                  contentStyle={{
                    background: 'var(--bg-surface)',
                    border: '1px solid var(--border)',
                    borderRadius: 8
                  }}
                />
                <Bar
                  dataKey="value"
                  fill="var(--danger)"
                  radius={[0, 4, 4, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      {/* Monthly Spending Heatmap */}
      <Card className="p-6">
        <div className="flex flex-wrap justify-between items-center gap-4 mb-6">
          <div>
            <h4 className="font-bold text-md text-[var(--text-primary)]">
              Spending Heatmap Overview
            </h4>
            <p className="text-xs text-[var(--text-muted)] mt-1">
              Daily expense activity based on your transactions.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={() => changeMonth(-1)}
              className="px-3 py-2 rounded-lg border border-[var(--border)] text-[var(--text-primary)] hover:bg-[var(--bg-surface)]"
              aria-label="Previous month"
            >
              ‹
            </button>

            <span className="font-semibold text-sm text-[var(--text-primary)] min-w-28 text-center">
              {selectedMonth.toLocaleDateString('en-IN', {
                month: 'long',
                year: 'numeric'
              })}
            </span>

            <button
              onClick={() => changeMonth(1)}
              disabled={isCurrentOrFutureMonth}
              className="px-3 py-2 rounded-lg border border-[var(--border)] text-[var(--text-primary)] hover:bg-[var(--bg-surface)] disabled:opacity-30 disabled:cursor-not-allowed"
              aria-label="Next month"
            >
              ›
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mb-6">
          <div className="rounded-xl p-3 bg-[var(--bg-surface)] border border-[var(--border)]">
            <p className="text-xs text-[var(--text-muted)]">
              Total spending
            </p>
            <p className="font-bold text-lg text-[var(--text-primary)] mt-1">
              {formatCurrency(totalMonthlySpending)}
            </p>
          </div>

          <div className="rounded-xl p-3 bg-[var(--bg-surface)] border border-[var(--border)]">
            <p className="text-xs text-[var(--text-muted)]">
              Active spending days
            </p>
            <p className="font-bold text-lg text-[var(--text-primary)] mt-1">
              {daysWithSpending}
            </p>
          </div>

          <div className="rounded-xl p-3 bg-[var(--bg-surface)] border border-[var(--border)]">
            <p className="text-xs text-[var(--text-muted)]">
              Highest daily spending
            </p>
            <p className="font-bold text-lg text-[var(--text-primary)] mt-1">
              {formatCurrency(maxSpending)}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-7 gap-2 mb-2">
          {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(day => (
            <div
              key={day}
              className="text-center text-xs font-semibold text-[var(--text-muted)] py-2"
            >
              {day}
            </div>
          ))}
        </div>

        <div className="grid grid-cols-7 gap-2">
          {calendarCells.map((day, index) => {
            if (day === null) {
              return <div key={`empty-${index}`} />;
            }

            const date = new Date(
              selectedMonth.getFullYear(),
              selectedMonth.getMonth(),
              day
            );

            const amount = dailySpending[dateKey(date)] || 0;
            const intensity = getIntensity(amount);

            return (
              <div
                key={day}
                title={`${date.toLocaleDateString('en-IN', {
                  day: 'numeric',
                  month: 'long',
                  year: 'numeric'
                })} — ${formatCurrency(amount)} spent`}
                className="aspect-square min-h-9 rounded-lg flex items-center justify-center text-xs sm:text-sm font-semibold border border-[var(--border)] transition-transform hover:scale-105 cursor-default"
                style={{
                  backgroundColor: heatColors[intensity],
                  color: 'var(--text-primary)'
                }}
              >
                {day}
              </div>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 mt-5">
          <p className="text-xs text-[var(--text-muted)]">
            Hover over a day to see its spending total.
          </p>

          <div className="flex items-center gap-2">
            <span className="text-xs text-[var(--text-muted)]">
              Less
            </span>

            {heatColors.map((color, index) => (
              <div
                key={index}
                className="w-4 h-4 rounded border border-[var(--border)]"
                style={{ backgroundColor: color }}
                title={`Spending intensity ${index}`}
              />
            ))}

            <span className="text-xs text-[var(--text-muted)]">
              More
            </span>
          </div>
        </div>

        {daysWithSpending === 0 && (
          <p className="text-center text-sm text-[var(--text-muted)] mt-5">
            No expense transactions found for this month.
            Add an expense to populate your heatmap.
          </p>
        )}
      </Card>
    </div>
  );
}
