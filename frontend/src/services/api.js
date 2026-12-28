
import axios from 'axios';

const BASE_URL =
  import.meta.env.VITE_API_BASE_URL ||
  'https://finscope-production-8816.up.railway.app';

const API_CLIENT = axios.create({
  baseURL: `${BASE_URL}/api`,
  timeout: 10000
});

// Automatically attach JWT token from localStorage
API_CLIENT.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('finscope_token');

    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    return config;
  },
  (error) => Promise.reject(error)
);

// Keep mock categories exported for components that may import them.
// Actual API methods do not fall back to these values.
export const MOCK_CATEGORIES = [
  { id: 1, name: 'Food & Dining', icon: 'utensils', color: '#ff6b6b', type: 'EXPENSE' },
  { id: 2, name: 'Transportation', icon: 'car', color: '#4ecdc4', type: 'EXPENSE' },
  { id: 3, name: 'Shopping', icon: 'shopping-bag', color: '#45b7d1', type: 'EXPENSE' },
  { id: 4, name: 'Entertainment', icon: 'film', color: '#96ceb4', type: 'EXPENSE' },
  { id: 5, name: 'Bills & Utilities', icon: 'zap', color: '#54a0ff', type: 'EXPENSE' },
  { id: 6, name: 'Salary', icon: 'briefcase', color: '#1dd1a1', type: 'INCOME' },
  { id: 7, name: 'Freelance', icon: 'code', color: '#10ac84', type: 'INCOME' },
  { id: 8, name: 'Investments', icon: 'trending-up', color: '#f368e0', type: 'INCOME' }
];

export const api = {
  // Retained for compatibility. Simulation Mode is disabled.
  isSimulated: false,

  // =========================
  // AUTHENTICATION
  // =========================

  async login(email, password) {
    const res = await API_CLIENT.post('/auth/login', {
      email,
      password
    });

    return res.data;
  },

  async register(name, email, password, phone) {
    const res = await API_CLIENT.post('/auth/register', {
      name,
      email,
      password,
      phone
    });

    return res.data;
  },

  getCurrentUser() {
    return JSON.parse(
      localStorage.getItem('finscope_user') || '{}'
    );
  },

  // =========================
  // TRANSACTIONS
  // =========================

  async getTransactions() {
    const res = await API_CLIENT.get('/transactions');
    return res.data;
  },

  async saveTransaction(txData, id = null) {
    if (id) {
      const res = await API_CLIENT.put(
        `/transactions/${id}`,
        txData
      );

      return res.data;
    }

    const res = await API_CLIENT.post(
      '/transactions',
      txData
    );

    return res.data;
  },

  async deleteTransaction(id) {
    const res = await API_CLIENT.delete(
      `/transactions/${id}`
    );

    return res.data;
  },

  // =========================
  // BUDGETS
  // =========================

  async getBudgets() {
    const res = await API_CLIENT.get('/budgets/current');

    return res.data.map((b) => ({
      id: b.id,
      name: b.name || 'Budget limit',
      amount: b.amount,
      spent: b.spent || 0,

      category:
        typeof b.category === 'object' && b.category !== null
          ? b.category
          : {
              name: b.category || 'General',
              color: b.categoryColor || '#4f9cf9'
            },

      month: b.month,
      year: b.year
    }));
  },

  async saveBudget(budgetData, id = null) {
    if (id) {
      const res = await API_CLIENT.put(
        `/budgets/${id}`,
        budgetData
      );

      return res.data;
    }

    const res = await API_CLIENT.post(
      '/budgets',
      budgetData
    );

    return res.data;
  },

  async deleteBudget(id) {
    const res = await API_CLIENT.delete(
      `/budgets/${id}`
    );

    return res.data;
  },

  // =========================
  // CATEGORIES
  // =========================

  async getCategories() {
    const res = await API_CLIENT.get('/categories');
    return res.data;
  },

  // =========================
  // USER PROFILE
  // =========================

  async updateProfile(data) {
    const res = await API_CLIENT.put(
      '/users/profile',
      data
    );

    return res.data;
  },

  async updatePassword(data) {
    const res = await API_CLIENT.put(
      '/users/password',
      data
    );

    return res.data;
  },

  async updateSettings(data) {
    const res = await API_CLIENT.put(
      '/users/settings',
      data
    );

    return res.data;
  },

  // =========================
  // ADMIN ROUTES
  // =========================

  async getAdminAnalytics() {
    const res = await API_CLIENT.get(
      '/admin/analytics'
    );

    return res.data;
  },

  async getAdminUsers() {
    const res = await API_CLIENT.get(
      '/admin/users'
    );

    return res.data;
  },

  async toggleUserStatus(id) {
    const res = await API_CLIENT.put(
      `/admin/users/${id}/status`
    );

    return res.data;
  },

  async updateUserRole(id, role) {
    const res = await API_CLIENT.put(
      `/admin/users/${id}/role`,
      { role }
    );

    return res.data;
  },

  async deleteUser(id) {
    const res = await API_CLIENT.delete(
      `/admin/users/${id}`
    );

    return res.data;
  }
};
