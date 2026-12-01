import { ShopManager } from '../editor/shopData.js';

const BANK_KEY = 'runner_bank_state';
const ACCOUNT_META_KEY = 'runner_account_meta';

function notifyBankAndCoins() {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('runner:bank-updated'));
    window.dispatchEvent(new CustomEvent('runner:coins-updated'));
  }
}

function createMigratedState() {
  const legacyCoins = ShopManager.getCoins();
  let startBank = 10;
  const transactions = [];

  if (legacyCoins > 25) {
    // Tighten bloated legacy wallets so money stays genuinely scarce
    ShopManager.setCoins(15);
    startBank = Math.min(25, Math.max(10, Math.round(legacyCoins * 0.03)));
    transactions.push({
      id: `tx_${Date.now()}`,
      kind: 'in',
      label: '⚖️ Knappes-Geld-Ausgleich (Sparen zählt!)',
      amount: startBank,
      at: Date.now()
    });
  } else {
    ShopManager.setCoins(Math.min(10, legacyCoins));
    transactions.push({
      id: `tx_${Date.now()}`,
      kind: 'in',
      label: '🏦 Start-Sparkonto',
      amount: startBank,
      at: Date.now()
    });
  }

  return {
    bankBalance: startBank,
    transactions,
    rebalancedV1: true,
    rebalancedV2: true
  };
}

export const BankManager = {
  getState() {
    try {
      const raw = localStorage.getItem(BANK_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && parsed.rebalancedV2) {
          return {
            bankBalance: Math.max(0, Math.floor(parsed.bankBalance || 0)),
            transactions: Array.isArray(parsed.transactions) ? parsed.transactions : [],
            rebalancedV1: true,
            rebalancedV2: true
          };
        }
        if (parsed && parsed.rebalancedV1) {
          const oldBank = Math.max(0, Math.floor(parsed.bankBalance || 0));
          const oldWallet = ShopManager.getCoins();
          const txs = Array.isArray(parsed.transactions) ? [...parsed.transactions] : [];
          let nextBank = oldBank;
          if (oldWallet + oldBank > 45) {
            ShopManager.setCoins(Math.min(oldWallet, 15));
            nextBank = Math.min(25, Math.max(8, Math.round(oldBank * 0.04)));
            txs.unshift({
              id: `tx_${Date.now()}`,
              kind: 'reset',
              label: '⚖️ Knappes-Geld-Update (Sparen zählt!)',
              amount: nextBank,
              at: Date.now()
            });
          }
          const upgraded = {
            bankBalance: nextBank,
            debt: Math.max(0, Math.floor(parsed.debt || 0)),
            transactions: txs,
            rebalancedV1: true,
            rebalancedV2: true
          };
          this.saveState(upgraded);
          return upgraded;
        }
      }
    } catch {
      // fall through to migration
    }

    const migrated = { ...createMigratedState(), debt: 0 };
    this.saveState(migrated);
    return migrated;
  },

  saveState(state) {
    try {
      const trimmed = {
        bankBalance: Math.max(0, Math.floor(state.bankBalance || 0)),
        debt: Math.max(0, Math.floor(state.debt || 0)),
        transactions: Array.isArray(state.transactions) ? state.transactions.slice(0, 24) : [],
        rebalancedV1: true,
        rebalancedV2: true
      };
      localStorage.setItem(BANK_KEY, JSON.stringify(trimmed));
    } catch {
      // ignore storage errors
    }
  },

  getBalance() {
    return this.getState().bankBalance;
  },

  getDebt() {
    return this.getState().debt || 0;
  },

  getCreditLimit() {
    const level = ShopManager.getStats().level || 1;
    return 300 + Math.max(0, level - 1) * 150;
  },

  getAvailableCredit() {
    return Math.max(0, this.getCreditLimit() - this.getDebt());
  },

  getTransactions() {
    return this.getState().transactions;
  },

  depositEarned(amount, label = '💰 Einnahmen') {
    const safe = Math.max(0, Math.floor(amount || 0));
    if (safe <= 0) return this.getBalance();
    const state = this.getState();

    let toBank = safe;
    if (state.debt > 0) {
      const repaid = Math.min(state.debt, Math.floor(safe * 0.5));
      if (repaid > 0) {
        state.debt -= repaid;
        toBank = safe - repaid;
        state.transactions.unshift({
          id: `tx_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          kind: 'repay',
          label: `💳 Tilgung (${label})`,
          amount: repaid,
          at: Date.now()
        });
      }
    }

    if (toBank > 0) {
      state.bankBalance += toBank;
      state.transactions.unshift({
        id: `tx_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        kind: 'in',
        label,
        amount: toBank,
        at: Date.now()
      });
    }

    this.saveState(state);
    notifyBankAndCoins();
    return state.bankBalance;
  },

  recordDebt(amount, label = '🧾 Einkauf auf Schulden') {
    const safe = Math.max(0, Math.floor(amount || 0));
    if (safe <= 0) return { ok: true, added: 0, debt: this.getDebt() };
    const state = this.getState();
    const limit = this.getCreditLimit();
    if (state.debt + safe > limit) {
      return {
        ok: false,
        reason: 'credit_limit_reached',
        available: Math.max(0, limit - state.debt),
        limit
      };
    }
    state.debt += safe;
    state.transactions.unshift({
      id: `tx_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      kind: 'debt',
      label,
      amount: safe,
      at: Date.now()
    });
    this.saveState(state);
    notifyBankAndCoins();
    return { ok: true, added: safe, debt: state.debt, limit };
  },

  borrowToWallet(amount) {
    const req = Math.max(0, Math.floor(amount || 0));
    if (req <= 0) return { ok: false, reason: 'invalid' };
    const state = this.getState();
    const limit = this.getCreditLimit();
    if (state.debt + req > limit) {
      return {
        ok: false,
        reason: 'credit_limit_reached',
        available: Math.max(0, limit - state.debt),
        limit
      };
    }
    state.debt += req;
    state.transactions.unshift({
      id: `tx_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      kind: 'debt',
      label: '💳 Kredit aufgenommen (Portemonnaie)',
      amount: req,
      at: Date.now()
    });
    this.saveState(state);
    const wallet = ShopManager.addCoins(req);
    notifyBankAndCoins();
    return { ok: true, amount: req, debt: state.debt, wallet, limit };
  },

  repayDebt(amount) {
    const state = this.getState();
    if (state.debt <= 0) return { ok: false, reason: 'no_debt' };
    const req = Math.max(0, Math.floor(amount || 0));
    if (req <= 0) return { ok: false, reason: 'invalid' };

    const target = Math.min(state.debt, req);
    const fromBank = Math.min(state.bankBalance, target);
    const wallet = ShopManager.getCoins();
    const fromWallet = Math.min(wallet, target - fromBank);
    const paid = fromBank + fromWallet;

    if (paid <= 0) {
      return { ok: false, reason: 'no_funds' };
    }

    state.bankBalance -= fromBank;
    if (fromWallet > 0) {
      ShopManager.setCoins(wallet - fromWallet);
    }
    state.debt -= paid;
    state.transactions.unshift({
      id: `tx_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      kind: 'repay',
      label: '💳 Schulden abgezahlt',
      amount: paid,
      at: Date.now()
    });
    this.saveState(state);
    notifyBankAndCoins();
    return {
      ok: true,
      paid,
      fromBank,
      fromWallet,
      remainingDebt: state.debt,
      bankBalance: state.bankBalance,
      wallet: ShopManager.getCoins()
    };
  },

  withdrawToWallet(amount) {
    const req = Math.max(0, Math.floor(amount || 0));
    if (req <= 0) return { ok: false, reason: 'invalid' };
    const state = this.getState();
    if (state.bankBalance < req) {
      return { ok: false, reason: 'insufficient_bank', available: state.bankBalance };
    }
    state.bankBalance -= req;
    state.transactions.unshift({
      id: `tx_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      kind: 'out',
      label: '🏧 Geld abgehoben (Portemonnaie)',
      amount: req,
      at: Date.now()
    });
    this.saveState(state);
    const wallet = ShopManager.addCoins(req);
    notifyBankAndCoins();
    return { ok: true, amount: req, bankBalance: state.bankBalance, wallet };
  },

  depositFromWallet(amount) {
    const req = Math.max(0, Math.floor(amount || 0));
    if (req <= 0) return { ok: false, reason: 'invalid' };
    const wallet = ShopManager.getCoins();
    if (wallet < req) {
      return { ok: false, reason: 'insufficient_wallet', available: wallet };
    }
    const newWallet = ShopManager.setCoins(wallet - req);
    const state = this.getState();
    state.bankBalance += req;
    state.transactions.unshift({
      id: `tx_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      kind: 'in',
      label: '💵 Bargeld eingezahlt',
      amount: req,
      at: Date.now()
    });
    this.saveState(state);
    notifyBankAndCoins();
    return { ok: true, amount: req, bankBalance: state.bankBalance, wallet: newWallet };
  },

  resetMoneyForChallenge(walletAmount = 15, bankAmount = 0) {
    const safeWallet = Math.max(0, Math.floor(walletAmount));
    const safeBank = Math.max(0, Math.floor(bankAmount));
    ShopManager.setCoins(safeWallet);
    const state = {
      bankBalance: safeBank,
      debt: 0,
      transactions: [
        {
          id: `tx_${Date.now()}`,
          kind: 'reset',
          label: `🔄 Neu gestartet (${safeWallet} 🪙 Bargeld, ${safeBank} 🪙 Bank)`,
          amount: safeWallet + safeBank,
          at: Date.now()
        }
      ],
      rebalancedV1: true,
      rebalancedV2: true
    };
    this.saveState(state);
    notifyBankAndCoins();
    return { ok: true, wallet: safeWallet, bankBalance: safeBank, debt: 0 };
  },

  getAccountMeta() {
    try {
      const raw = localStorage.getItem(ACCOUNT_META_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') {
          return {
            name: typeof parsed.name === 'string' && parsed.name.trim() ? parsed.name.trim().slice(0, 24) : 'Spieler-Konto',
            createdAt: parsed.createdAt || Date.now(),
            lastBackupAt: parsed.lastBackupAt || 0
          };
        }
      }
    } catch {
      // fall through
    }
    return { name: 'Spieler-Konto', createdAt: Date.now(), lastBackupAt: 0 };
  },

  setAccountName(name) {
    const clean = String(name || '').trim().slice(0, 24) || 'Spieler-Konto';
    const meta = this.getAccountMeta();
    meta.name = clean;
    try {
      localStorage.setItem(ACCOUNT_META_KEY, JSON.stringify(meta));
    } catch {
      // ignore storage errors
    }
    return meta;
  },

  exportAccountBackup() {
    const meta = this.getAccountMeta();
    meta.lastBackupAt = Date.now();
    try {
      localStorage.setItem(ACCOUNT_META_KEY, JSON.stringify(meta));
    } catch {
      // ignore storage errors
    }

    const data = {};
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key && key.startsWith('runner_')) {
        data[key] = localStorage.getItem(key);
      }
    }

    return {
      format: 'traumstadt-konto-v1',
      accountName: meta.name,
      exportedAt: new Date().toISOString(),
      data
    };
  },

  importAccountBackup(jsonText) {
    let parsed;
    try {
      parsed = JSON.parse(jsonText);
    } catch {
      return { ok: false, reason: 'invalid_json' };
    }

    if (!parsed || typeof parsed !== 'object' || parsed.format !== 'traumstadt-konto-v1' || !parsed.data || typeof parsed.data !== 'object') {
      return { ok: false, reason: 'invalid_format' };
    }

    const safeEntries = [];
    for (const [key, value] of Object.entries(parsed.data)) {
      if (key === '__proto__' || key === 'constructor' || key === 'prototype') continue;
      if (!key.startsWith('runner_') || key.length > 64) continue;
      if (typeof value !== 'string' || value.length > 500000) continue;
      safeEntries.push([key, value]);
    }

    if (safeEntries.length === 0) {
      return { ok: false, reason: 'empty_backup' };
    }

    try {
      const existingKeys = [];
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k && k.startsWith('runner_')) existingKeys.push(k);
      }
      existingKeys.forEach((k) => localStorage.removeItem(k));
      safeEntries.forEach(([k, v]) => localStorage.setItem(k, v));
    } catch {
      return { ok: false, reason: 'storage_error' };
    }

    let finalMeta = this.getAccountMeta();
    if (typeof parsed.accountName === 'string' && parsed.accountName.trim()) {
      finalMeta = this.setAccountName(parsed.accountName);
    }
    notifyBankAndCoins();
    return { ok: true, accountName: finalMeta.name, keysRestored: safeEntries.length };
  }
};

// Ensure level-up bonuses automatically deposit into the Bank account
ShopManager.setLevelUpPayoutHandler((bonusCoins, newLevel) => {
  if (bonusCoins > 0) {
    BankManager.depositEarned(bonusCoins, `🏆 Level ${newLevel} Bonus`);
  }
});
