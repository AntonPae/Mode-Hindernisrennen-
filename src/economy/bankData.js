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
            debt: Math.max(0, Math.floor(parsed.debt || 0)),
            debtStartedAt: Number(parsed.debtStartedAt || 0),
            debtStoreName: typeof parsed.debtStoreName === 'string' ? parsed.debtStoreName : '',
            debtStage: Math.max(0, Math.floor(parsed.debtStage || 0)),
            compromiseActive: parsed.compromiseActive || null,
            compromiseUsedCycle: Boolean(parsed.compromiseUsedCycle),
            jailCount: Math.max(0, Math.floor(parsed.jailCount || 0)),
            jailUntil: Math.max(0, Number(parsed.jailUntil || 0)),
            jailTotalSeconds: Math.max(0, Math.floor(parsed.jailTotalSeconds || 0)),
            lastJailReadAt: Math.max(0, Number(parsed.lastJailReadAt || 0)),
            policeVerdict: parsed.policeVerdict || null,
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
            debtStartedAt: parsed.debt > 0 ? Date.now() : 0,
            debtStoreName: '',
            debtStage: 0,
            compromiseActive: null,
            compromiseUsedCycle: false,
            jailCount: 0,
            jailUntil: 0,
            jailTotalSeconds: 0,
            lastJailReadAt: 0,
            policeVerdict: null,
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

    const migrated = {
      ...createMigratedState(),
      debt: 0,
      debtStartedAt: 0,
      debtStoreName: '',
      debtStage: 0,
      compromiseActive: null,
      compromiseUsedCycle: false,
      jailCount: 0,
      jailUntil: 0,
      jailTotalSeconds: 0,
      lastJailReadAt: 0,
      policeVerdict: null
    };
    this.saveState(migrated);
    return migrated;
  },

  saveState(state) {
    try {
      const debt = Math.max(0, Math.floor(state.debt || 0));
      const trimmed = {
        bankBalance: Math.max(0, Math.floor(state.bankBalance || 0)),
        debt,
        debtStartedAt: debt > 0 ? (Number(state.debtStartedAt) || Date.now()) : 0,
        debtStoreName: debt > 0 ? (state.debtStoreName || '') : '',
        debtStage: debt > 0 ? Math.max(0, Math.floor(state.debtStage || 0)) : 0,
        compromiseActive: debt > 0 ? (state.compromiseActive || null) : null,
        compromiseUsedCycle: debt > 0 ? Boolean(state.compromiseUsedCycle) : false,
        jailCount: Math.max(0, Math.floor(state.jailCount || 0)),
        jailUntil: Math.max(0, Number(state.jailUntil || 0)),
        jailTotalSeconds: Math.max(0, Math.floor(state.jailTotalSeconds || 0)),
        lastJailReadAt: Math.max(0, Number(state.lastJailReadAt || 0)),
        policeVerdict: debt > 0 ? (state.policeVerdict || null) : null,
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

  getDebtInfo() {
    const st = this.getState();
    return {
      debt: st.debt || 0,
      debtStartedAt: st.debtStartedAt || 0,
      debtStoreName: st.debtStoreName || 'Stadt-Laden',
      debtStage: st.debtStage || 0,
      compromiseActive: st.compromiseActive || null,
      compromiseUsedCycle: Boolean(st.compromiseUsedCycle),
      jailCount: st.jailCount || 0,
      policeVerdict: st.debt > 0 ? (st.policeVerdict || null) : null
    };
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

  recordDebt(amount, label = '🧾 Einkauf auf Schulden', storeName = '') {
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
    if (state.debt <= 0 || !state.debtStartedAt) {
      state.debtStartedAt = Date.now();
      state.debtStage = 0;
      state.compromiseUsedCycle = false;
      state.compromiseActive = null;
    }
    if (storeName) {
      state.debtStoreName = storeName;
    } else if (!state.debtStoreName) {
      state.debtStoreName = label.replace(/^[^\wÄÖÜäöüß]+/, '').slice(0, 28) || 'Stadt-Laden';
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
    if (state.debt <= 0 || !state.debtStartedAt) {
      state.debtStartedAt = Date.now();
      state.debtStage = 0;
      state.compromiseUsedCycle = false;
      state.compromiseActive = null;
    }
    if (!state.debtStoreName) {
      state.debtStoreName = 'Traum-Bank Kredit';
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

  applyDebtReduction(amount, label = '💼 Schulden abgearbeitet') {
    const state = this.getState();
    if (state.debt <= 0) return { ok: false, reason: 'no_debt', reduced: 0, remainingDebt: 0 };
    const cut = Math.min(state.debt, Math.max(1, Math.floor(amount || 0)));
    state.debt -= cut;
    state.debtStartedAt = Date.now();
    if (state.debt <= 0) {
      state.compromiseActive = null;
      state.policeVerdict = null;
    } else if (state.compromiseActive?.type === 'praktikum') {
      state.compromiseActive.expiresAt = Date.now() + 180000;
    }
    state.transactions.unshift({
      id: `tx_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      kind: 'repay',
      label,
      amount: cut,
      at: Date.now()
    });
    this.saveState(state);
    notifyBankAndCoins();
    return { ok: true, reduced: cut, remainingDebt: state.debt };
  },

  getSuggestedInstallment() {
    const debt = this.getDebt();
    if (debt <= 0) return 0;
    return Math.min(debt, Math.max(5, Math.round(debt * 0.25)));
  },

  makeCompromise(mode = 'installment') {
    const state = this.getState();
    if (state.debt <= 0) return { ok: false, reason: 'no_debt' };

    if (mode === 'installment') {
      const installment = Math.min(state.debt, Math.max(5, Math.round(state.debt * 0.25)));
      const totalFunds = state.bankBalance + ShopManager.getCoins();
      if (totalFunds < installment) {
        return {
          ok: false,
          reason: 'insufficient_funds',
          needed: installment,
          missing: installment - totalFunds
        };
      }
      const fromBank = Math.min(state.bankBalance, installment);
      const fromWallet = installment - fromBank;
      state.bankBalance -= fromBank;
      if (fromWallet > 0) {
        ShopManager.setCoins(ShopManager.getCoins() - fromWallet);
      }
      state.debt -= installment;
      state.debtStartedAt = Date.now();
      state.debtStage = Math.min(state.debtStage, 1);
      state.compromiseUsedCycle = true;
      state.compromiseActive = state.debt > 0
        ? { type: 'installment', expiresAt: Date.now() + 90000, storeName: state.debtStoreName || 'Stadt-Laden' }
        : null;
      state.transactions.unshift({
        id: `tx_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        kind: 'repay',
        label: '🤝 Kompromiss-Rate gezahlt',
        amount: installment,
        at: Date.now()
      });
      this.saveState(state);
      notifyBankAndCoins();
      return {
        ok: true,
        mode: 'installment',
        paid: installment,
        remainingDebt: state.debt
      };
    }

    if (mode === 'praktikum') {
      if (state.compromiseUsedCycle) {
        return { ok: false, reason: 'already_used' };
      }
      state.compromiseUsedCycle = true;
      state.debtStartedAt = Date.now();
      state.debtStage = Math.min(state.debtStage, 1);
      state.compromiseActive = {
        type: 'praktikum',
        targetReduction: 15,
        expiresAt: Date.now() + 150000,
        storeName: state.debtStoreName || 'Stadt-Laden'
      };
      this.saveState(state);
      notifyBankAndCoins();
      return {
        ok: true,
        mode: 'praktikum',
        targetReduction: 15,
        remainingDebt: state.debt
      };
    }

    return { ok: false, reason: 'invalid_mode' };
  },

  calculateJailSeconds(debt = 0, jailCount = 0) {
    const safeDebt = Math.max(0, Math.floor(debt || 0));
    const safeJails = Math.max(0, Math.floor(jailCount || 0));
    return Math.min(180, Math.max(90, 90 + Math.floor(safeDebt / 4) * 5 + safeJails * 20));
  },

  decidePoliceDebtOutcome(fineAmount = 5) {
    const state = this.getState();
    const debt = state.debt || 0;
    if (debt <= 0) return null;

    const existing = state.policeVerdict;
    if (existing && existing.debtAtDecision === debt && (existing.decision === 'pay' || existing.decision === 'jail')) {
      return existing;
    }

    const fine = Math.max(0, Math.floor(fineAmount || 0));
    const totalDue = debt + fine;
    const totalFunds = state.bankBalance + ShopManager.getCoins();
    const jailSeconds = this.calculateJailSeconds(debt, state.jailCount || 0);

    let decision = 'pay';
    let reason = '';
    if (totalFunds < totalDue) {
      decision = 'jail';
      reason = `Auf Konto & Hand sind nur ${totalFunds} 🪙 statt ${totalDue} 🪙 — Kommissarin Paula ordnet eine lange Haftstrafe an!`;
    } else {
      const jailChance = (state.jailCount > 0 || debt >= 60 || state.debtStage >= 2) ? 0.65 : 0.45;
      if (Math.random() < jailChance) {
        decision = 'jail';
        reason = state.jailCount > 0
          ? 'Wiederholte Schulden! Kommissarin Paula entscheidet: Diesmal gibt es keine Geldstrafe, sondern eine lange Zeit in der Zelle!'
          : 'Kommissarin Paula prüft die Akte und entscheidet: Heute reicht Bezahlen nicht — ab ins Gefängnis!';
      } else {
        decision = 'pay';
        reason = `Kommissarin Paula entscheidet: Du kommst diesmal mit ${totalDue} 🪙 (Schulden + ${fine} 🪙 Strafe) davon — bitte sofort zahlen!`;
      }
    }

    const verdict = {
      decision,
      reason,
      fineCoins: fine,
      totalDue,
      jailSeconds,
      debtAtDecision: debt,
      decidedAt: Date.now()
    };
    state.policeVerdict = verdict;
    this.saveState(state);
    return verdict;
  },

  startJailSentence(seconds = 90) {
    const state = this.getState();
    const dur = Math.max(90, Math.floor(seconds || 90));
    state.jailTotalSeconds = dur;
    state.jailUntil = Date.now() + dur * 1000;
    state.lastJailReadAt = 0;
    this.saveState(state);
    notifyBankAndCoins();
    return { until: state.jailUntil, totalSeconds: dur };
  },

  getJailStatus() {
    const state = this.getState();
    const until = Number(state.jailUntil || 0);
    if (!until) {
      return { inJail: false, remainingSec: 0, totalSec: 0, expiredUnclaimed: false };
    }
    const diff = until - Date.now();
    if (diff > 0) {
      return {
        inJail: true,
        remainingSec: Math.ceil(diff / 1000),
        totalSec: Math.max(90, state.jailTotalSeconds || 90),
        expiredUnclaimed: false
      };
    }
    return {
      inJail: false,
      remainingSec: 0,
      totalSec: Math.max(90, state.jailTotalSeconds || 90),
      expiredUnclaimed: true
    };
  },

  getJailRemainingSec() {
    return this.getJailStatus().remainingSec;
  },

  useJailBookCooldown() {
    const state = this.getState();
    const status = this.getJailStatus();
    if (!status.inJail) return { ok: false, reason: 'not_in_jail' };
    const now = Date.now();
    const cooldownMs = 15000;
    const elapsed = now - Number(state.lastJailReadAt || 0);
    if (elapsed < cooldownMs) {
      return { ok: false, reason: 'cooldown', waitSec: Math.ceil((cooldownMs - elapsed) / 1000) };
    }
    state.lastJailReadAt = now;
    if (status.remainingSec > 6) {
      state.jailUntil = Math.max(now + 3000, Number(state.jailUntil) - 3000);
    }
    this.saveState(state);
    return { ok: true, reduced: 3, remainingSec: this.getJailRemainingSec() };
  },

  payPoliceFine(fineAmount = 5) {
    const state = this.getState();
    const debt = state.debt || 0;
    const fine = Math.max(0, Math.floor(fineAmount || 0));
    const totalDue = debt + fine;
    const wallet = ShopManager.getCoins();
    const totalFunds = state.bankBalance + wallet;
    if (totalFunds < totalDue) {
      return {
        ok: false,
        reason: 'insufficient_funds',
        totalDue,
        missing: totalDue - totalFunds
      };
    }
    const fromBank = Math.min(state.bankBalance, totalDue);
    const fromWallet = totalDue - fromBank;
    state.bankBalance -= fromBank;
    if (fromWallet > 0) {
      ShopManager.setCoins(wallet - fromWallet);
    }
    state.debt = 0;
    state.policeVerdict = null;
    state.jailUntil = 0;
    state.jailTotalSeconds = 0;
    state.lastJailReadAt = 0;
    state.transactions.unshift({
      id: `tx_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      kind: 'repay',
      label: `🚓 Geldstrafe + Schulden bezahlt (${fine} 🪙 Strafe)`,
      amount: totalDue,
      at: Date.now()
    });
    this.saveState(state);
    notifyBankAndCoins();
    return { ok: true, paid: totalDue, debtCleared: debt, finePaid: fine };
  },

  serveJailTime() {
    const state = this.getState();
    const clearedDebt = state.debt || 0;
    state.debt = 0;
    state.policeVerdict = null;
    state.jailUntil = 0;
    state.jailTotalSeconds = 0;
    state.lastJailReadAt = 0;
    state.jailCount = (state.jailCount || 0) + 1;
    state.transactions.unshift({
      id: `tx_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      kind: 'reset',
      label: '🔒 Gefängnis-Strafe abgesessen (Schulden getilgt)',
      amount: clearedDebt,
      at: Date.now()
    });
    this.saveState(state);
    notifyBankAndCoins();
    return { ok: true, clearedDebt, jailCount: state.jailCount };
  },

  checkDebtEscalation() {
    const state = this.getState();
    if (state.debt <= 0) return null;
    if (!state.debtStartedAt) {
      state.debtStartedAt = Date.now();
      this.saveState(state);
      return null;
    }
    const now = Date.now();
    const elapsed = now - state.debtStartedAt;

    if (state.debtStage === 0 && elapsed >= 32000) {
      state.debtStage = 1;
      this.saveState(state);
      return { event: 'stage_1', storeName: state.debtStoreName || 'Stadt-Laden', debt: state.debt };
    }

    const compromiseExpired = !state.compromiseActive || now > (state.compromiseActive.expiresAt || 0);
    if (state.debtStage === 1 && compromiseExpired && elapsed >= 80000) {
      state.debtStage = 2;
      this.saveState(state);
      return { event: 'stage_2', storeName: state.debtStoreName || 'Stadt-Laden', debt: state.debt };
    }

    return null;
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
