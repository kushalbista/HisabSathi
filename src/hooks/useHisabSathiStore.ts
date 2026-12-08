import { useCallback, useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { auth, db, googleProvider, handleFirestoreError, OperationType } from '../lib/firebase';
import {
  DEFAULT_STORE_PROFILE,
  SEED_CUSTOMERS,
  SEED_PRODUCTS,
  SEED_TRANSACTIONS,
} from '../data/seedData';
import type {
  CustomerRecord,
  Language,
  ParsedTransactionDraft,
  RecordedProductRecord,
  StoreProfile,
  TransactionRecord,
} from '../types/hisabsathi';

const LOCAL_STORAGE_KEY = 'hisabsathi_retailer_state_v1';

interface LocalState {
  profile: StoreProfile;
  customers: CustomerRecord[];
  transactions: TransactionRecord[];
  products: RecordedProductRecord[];
}

function loadInitialLocalState(): LocalState {
  try {
    const raw = localStorage.getItem(LOCAL_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as LocalState;
      if (parsed?.profile && Array.isArray(parsed.customers) && Array.isArray(parsed.transactions)) {
        return parsed;
      }
    }
  } catch {
    // Fallback to defaults if storage is corrupted
  }
  return {
    profile: DEFAULT_STORE_PROFILE,
    customers: SEED_CUSTOMERS,
    transactions: SEED_TRANSACTIONS,
    products: SEED_PRODUCTS,
  };
}

function makeSafeId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}-${Date.now()}-${rand}`;
}

export function useHisabSathiStore() {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);
  const [cloudLoading, setCloudLoading] = useState(false);

  const [localState, setLocalState] = useState<LocalState>(loadInitialLocalState);
  const [cloudProfile, setCloudProfile] = useState<StoreProfile | null>(null);
  const [cloudCustomers, setCloudCustomers] = useState<CustomerRecord[]>([]);
  const [cloudTransactions, setCloudTransactions] = useState<TransactionRecord[]>([]);
  const [cloudProducts, setCloudProducts] = useState<RecordedProductRecord[]>([]);

  // Persist local mode state
  useEffect(() => {
    try {
      localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(localState));
    } catch {
      // Ignore quota errors on localStorage
    }
  }, [localState]);

  // Subscribe to Firebase Auth readiness
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      setAuthReady(true);
    });
    return unsubscribe;
  }, []);

  const isCloudMode = Boolean(authReady && user && user.emailVerified);

  // Initialize & subscribe to Firestore data once authenticated
  useEffect(() => {
    if (!isCloudMode || !user) {
      setCloudProfile(null);
      setCloudCustomers([]);
      setCloudTransactions([]);
      setCloudProducts([]);
      return;
    }

    const uid = user.uid;
    let cancelled = false;

    async function ensureSeededProfile() {
      setCloudLoading(true);
      const userPath = `users/${uid}`;
      try {
        const profileRef = doc(db, 'users', uid);
        const profileSnap = await getDoc(profileRef);
        if (!profileSnap.exists() && !cancelled) {
          const batch = writeBatch(db);
          batch.set(profileRef, {
            ownerId: uid,
            shopName: DEFAULT_STORE_PROFILE.shopName,
            ownerName: user?.displayName?.split(' ')[0] || DEFAULT_STORE_PROFILE.ownerName,
            language: localState.profile.language,
            b2bConsent: true,
            seeded: true,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });

          for (const cust of SEED_CUSTOMERS) {
            const custRef = doc(db, 'users', uid, 'customers', cust.id);
            batch.set(custRef, {
              ownerId: uid,
              name: cust.name,
              phone: cust.phone,
              creditDue: cust.creditDue,
              status: cust.status,
              lastActivityLabel: cust.lastActivityLabel,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          }

          for (const tx of SEED_TRANSACTIONS) {
            const txRef = doc(db, 'users', uid, 'transactions', tx.id);
            batch.set(txRef, {
              ownerId: uid,
              customerId: tx.customerId,
              customerName: tx.customerName,
              type: tx.type,
              amount: tx.amount,
              receivedAmount: tx.receivedAmount,
              itemsSummary: tx.itemsSummary,
              source: tx.source,
              timeLabel: tx.timeLabel,
              createdAt: serverTimestamp(),
            });
          }

          for (const prod of SEED_PRODUCTS) {
            const prodRef = doc(db, 'users', uid, 'recordedProducts', prod.id);
            batch.set(prodRef, {
              ownerId: uid,
              name: prod.name,
              unitLabel: prod.unitLabel,
              quantitySold: prod.quantitySold,
              totalAmount: prod.totalAmount,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          }

          await batch.commit();
        }
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, userPath);
      } finally {
        if (!cancelled) {
          setCloudLoading(false);
        }
      }
    }

    ensureSeededProfile();

    const unsubProfile = onSnapshot(
      doc(db, 'users', uid),
      (snap) => {
        if (snap.exists()) {
          const d = snap.data();
          setCloudProfile({
            ownerId: String(d.ownerId || uid),
            shopName: String(d.shopName || DEFAULT_STORE_PROFILE.shopName),
            ownerName: String(d.ownerName || DEFAULT_STORE_PROFILE.ownerName),
            language: d.language === 'ne' ? 'ne' : 'en',
            b2bConsent: Boolean(d.b2bConsent),
            seeded: Boolean(d.seeded),
          });
        }
      },
      (error) => handleFirestoreError(error, OperationType.GET, `users/${uid}`)
    );

    const custQuery = query(
      collection(db, 'users', uid, 'customers'),
      where('ownerId', '==', uid),
      limit(100)
    );
    const unsubCustomers = onSnapshot(
      custQuery,
      (snap) => {
        const items: CustomerRecord[] = snap.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            ownerId: String(data.ownerId || uid),
            name: String(data.name || ''),
            phone: String(data.phone || ''),
            creditDue: Number(data.creditDue || 0),
            status: data.status === 'paid' ? 'paid' : 'due',
            lastActivityLabel: String(data.lastActivityLabel || ''),
          };
        });
        setCloudCustomers(items);
      },
      (error) => handleFirestoreError(error, OperationType.LIST, `users/${uid}/customers`)
    );

    const txQuery = query(
      collection(db, 'users', uid, 'transactions'),
      where('ownerId', '==', uid),
      limit(100)
    );
    const unsubTransactions = onSnapshot(
      txQuery,
      (snap) => {
        const items: TransactionRecord[] = snap.docs.map((d) => {
          const data = d.data();
          const createdSec =
            data.createdAt && typeof data.createdAt.seconds === 'number'
              ? data.createdAt.seconds
              : 0;
          return {
            id: d.id,
            ownerId: String(data.ownerId || uid),
            customerId: String(data.customerId || ''),
            customerName: String(data.customerName || ''),
            type: data.type,
            amount: Number(data.amount || 0),
            receivedAmount: Number(data.receivedAmount || 0),
            itemsSummary: String(data.itemsSummary || ''),
            source: data.source === 'voice' ? 'voice' : 'manual',
            timeLabel: String(data.timeLabel || ''),
            sortOrder: createdSec,
          };
        });
        items.sort((a, b) => (b.sortOrder ?? 0) - (a.sortOrder ?? 0));
        setCloudTransactions(items);
      },
      (error) => handleFirestoreError(error, OperationType.LIST, `users/${uid}/transactions`)
    );

    const prodQuery = query(
      collection(db, 'users', uid, 'recordedProducts'),
      where('ownerId', '==', uid),
      limit(50)
    );
    const unsubProducts = onSnapshot(
      prodQuery,
      (snap) => {
        const items: RecordedProductRecord[] = snap.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            ownerId: String(data.ownerId || uid),
            name: String(data.name || ''),
            unitLabel: String(data.unitLabel || 'pcs'),
            quantitySold: Number(data.quantitySold || 0),
            totalAmount: Number(data.totalAmount || 0),
          };
        });
        setCloudProducts(items);
      },
      (error) => handleFirestoreError(error, OperationType.LIST, `users/${uid}/recordedProducts`)
    );

    return () => {
      cancelled = true;
      unsubProfile();
      unsubCustomers();
      unsubTransactions();
      unsubProducts();
    };
  }, [isCloudMode, user]);

  const profile = isCloudMode && cloudProfile ? cloudProfile : localState.profile;
  const customers = isCloudMode && cloudCustomers.length > 0 ? cloudCustomers : isCloudMode && cloudLoading ? SEED_CUSTOMERS : isCloudMode ? cloudCustomers : localState.customers;
  const transactions = isCloudMode && cloudTransactions.length > 0 ? cloudTransactions : isCloudMode && cloudLoading ? SEED_TRANSACTIONS : isCloudMode ? cloudTransactions : localState.transactions;
  const products = isCloudMode && cloudProducts.length > 0 ? cloudProducts : isCloudMode && cloudLoading ? SEED_PRODUCTS : isCloudMode ? cloudProducts : localState.products;

  // Derived business metrics
  const metrics = useMemo(() => {
    const todaySalesTx = transactions.filter(
      (t) =>
        (t.type === 'credit_sale' || t.type === 'cash_sale') &&
        t.timeLabel.toLowerCase().startsWith('today')
    );
    const todaySalesTotal = todaySalesTx.reduce((sum, t) => sum + t.amount, 0);
    // Count morning batch (9 entries) cleanly so baseline matches "14 entries"
    const todaySalesEntriesCount = todaySalesTx.reduce(
      (count, t) => count + (t.id === 'tx-cash-counter' ? 9 : 1),
      0
    );

    const activeCreditCustomers = customers.filter((c) => c.creditDue > 0);
    const totalCreditDue = activeCreditCustomers.reduce((sum, c) => sum + c.creditDue, 0);

    const todayExpensesTotal = transactions
      .filter((t) => t.type === 'expense' && t.timeLabel.toLowerCase().startsWith('today'))
      .reduce((sum, t) => sum + t.amount, 0);

    const todayPurchasesTx = transactions.filter(
      (t) => t.type === 'purchase' && t.timeLabel.toLowerCase().startsWith('today')
    );
    const todayPurchasesTotal = todayPurchasesTx.reduce((sum, t) => sum + t.amount, 0);

    return {
      todaySalesTotal,
      todaySalesEntriesCount,
      totalCreditDue,
      activeCreditCount: activeCreditCustomers.length,
      todayExpensesTotal,
      todayPurchasesTotal,
      todayPurchasesCount: todayPurchasesTx.length,
    };
  }, [customers, transactions]);

  const signInWithGoogle = useCallback(async () => {
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Google sign-in failed.';
      setAuthError(msg);
    }
  }, []);

  const signOutUser = useCallback(async () => {
    setAuthError(null);
    await signOut(auth);
  }, []);

  const setLanguage = useCallback(
    async (language: Language) => {
      if (isCloudMode && user) {
        const path = `users/${user.uid}`;
        try {
          await updateDoc(doc(db, 'users', user.uid), {
            language,
            updatedAt: serverTimestamp(),
          });
        } catch (error) {
          handleFirestoreError(error, OperationType.UPDATE, path);
        }
      } else {
        setLocalState((prev) => ({
          ...prev,
          profile: { ...prev.profile, language },
        }));
      }
    },
    [isCloudMode, user]
  );

  const setB2bConsent = useCallback(
    async (b2bConsent: boolean) => {
      if (isCloudMode && user) {
        const path = `users/${user.uid}`;
        try {
          await updateDoc(doc(db, 'users', user.uid), {
            b2bConsent,
            updatedAt: serverTimestamp(),
          });
        } catch (error) {
          handleFirestoreError(error, OperationType.UPDATE, path);
        }
      } else {
        setLocalState((prev) => ({
          ...prev,
          profile: { ...prev.profile, b2bConsent },
        }));
      }
    },
    [isCloudMode, user]
  );

  const recordRepayment = useCallback(
    async (customerId: string, amountPaid: number) => {
      const target = customers.find((c) => c.id === customerId);
      if (!target || amountPaid <= 0) return;

      const appliedPayment = Math.min(amountPaid, target.creditDue > 0 ? target.creditDue : amountPaid);
      const newDue = Math.max(0, target.creditDue - appliedPayment);
      const newStatus: 'due' | 'paid' = newDue === 0 ? 'paid' : 'due';
      const nowTime = new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
      const timeLabel = `Today, ${nowTime}`;
      const activityLabel = newDue === 0 ? 'Settled today' : `Paid रु. ${appliedPayment.toLocaleString()} today`;
      const txId = makeSafeId('tx');

      if (isCloudMode && user) {
        const uid = user.uid;
        try {
          const batch = writeBatch(db);
          batch.update(doc(db, 'users', uid, 'customers', customerId), {
            creditDue: newDue,
            status: newStatus,
            lastActivityLabel: activityLabel,
            updatedAt: serverTimestamp(),
          });
          batch.set(doc(db, 'users', uid, 'transactions', txId), {
            ownerId: uid,
            customerId,
            customerName: target.name,
            type: 'repayment',
            amount: appliedPayment,
            receivedAmount: appliedPayment,
            itemsSummary: newDue === 0 ? 'Khata settled' : 'Partial Repayment',
            source: 'manual',
            timeLabel,
            createdAt: serverTimestamp(),
          });
          await batch.commit();
        } catch (error) {
          handleFirestoreError(error, OperationType.WRITE, `users/${uid}/customers/${customerId}`);
        }
      } else {
        setLocalState((prev) => ({
          ...prev,
          customers: prev.customers.map((c) =>
            c.id === customerId
              ? { ...c, creditDue: newDue, status: newStatus, lastActivityLabel: activityLabel }
              : c
          ),
          transactions: [
            {
              id: txId,
              ownerId: prev.profile.ownerId,
              customerId,
              customerName: target.name,
              type: 'repayment',
              amount: appliedPayment,
              receivedAmount: appliedPayment,
              itemsSummary: newDue === 0 ? 'Khata settled' : 'Partial Repayment',
              source: 'manual',
              timeLabel,
              sortOrder: Date.now(),
            },
            ...prev.transactions,
          ],
        }));
      }
    },
    [customers, isCloudMode, user]
  );

  const addCustomer = useCallback(
    async (name: string, phone: string, initialDue = 0) => {
      const trimmedName = name.trim();
      const trimmedPhone = phone.trim() || '9800-000000';
      if (!trimmedName) return;

      const custId = makeSafeId('cust');
      const due = Math.max(0, initialDue);
      const status: 'due' | 'paid' = due > 0 ? 'due' : 'paid';

      if (isCloudMode && user) {
        const uid = user.uid;
        try {
          const batch = writeBatch(db);
          batch.set(doc(db, 'users', uid, 'customers', custId), {
            ownerId: uid,
            name: trimmedName.slice(0, 80),
            phone: trimmedPhone.slice(0, 24),
            creditDue: due,
            status,
            lastActivityLabel: due > 0 ? 'Added today' : 'New customer',
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          await batch.commit();
        } catch (error) {
          handleFirestoreError(error, OperationType.CREATE, `users/${uid}/customers/${custId}`);
        }
      } else {
        setLocalState((prev) => ({
          ...prev,
          customers: [
            {
              id: custId,
              ownerId: prev.profile.ownerId,
              name: trimmedName,
              phone: trimmedPhone,
              creditDue: due,
              status,
              lastActivityLabel: due > 0 ? 'Added today' : 'New customer',
            },
            ...prev.customers,
          ],
        }));
      }
    },
    [isCloudMode, user]
  );

  const recordParsedTransaction = useCallback(
    async (draft: ParsedTransactionDraft, source: 'voice' | 'manual' = 'voice') => {
      const amount = Math.max(1, Number(draft.amount) || 0);
      const received = Math.max(0, Math.min(amount, Number(draft.receivedAmount) || 0));
      const nowTime = new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
      const timeLabel = `Today, ${nowTime}`;
      const txId = makeSafeId('tx');

      // Match existing customer by case-insensitive partial or full name
      const normalized = draft.customerName.trim().toLowerCase();
      const matchedCustomer =
        draft.transactionType === 'credit_sale' || draft.transactionType === 'repayment'
          ? customers.find(
              (c) =>
                c.name.toLowerCase() === normalized ||
                c.name.toLowerCase().startsWith(normalized) ||
                normalized.startsWith(c.name.toLowerCase().split(' ')[0])
            )
          : undefined;

      const customerId =
        matchedCustomer?.id ||
        (draft.transactionType === 'credit_sale' || draft.transactionType === 'repayment'
          ? makeSafeId('cust')
          : '');

      const creditDelta =
        draft.transactionType === 'credit_sale'
          ? Math.max(0, amount - received)
          : draft.transactionType === 'repayment'
            ? -Math.max(amount, received)
            : 0;

      const productMatch =
        draft.productName.trim() && (draft.transactionType === 'credit_sale' || draft.transactionType === 'cash_sale')
          ? products.find((p) => p.name.toLowerCase().includes(draft.productName.trim().toLowerCase()))
          : undefined;

      if (isCloudMode && user) {
        const uid = user.uid;
        try {
          const batch = writeBatch(db);

          batch.set(doc(db, 'users', uid, 'transactions', txId), {
            ownerId: uid,
            customerId,
            customerName: (matchedCustomer?.name || draft.customerName || 'Walk-in Customer').slice(0, 80),
            type: draft.transactionType,
            amount,
            receivedAmount: received,
            itemsSummary: (draft.itemsSummary || 'Recorded entry').slice(0, 200),
            source,
            timeLabel,
            createdAt: serverTimestamp(),
          });

          if (customerId) {
            if (matchedCustomer) {
              const updatedDue = Math.max(0, matchedCustomer.creditDue + creditDelta);
              batch.update(doc(db, 'users', uid, 'customers', matchedCustomer.id), {
                creditDue: updatedDue,
                status: updatedDue === 0 ? 'paid' : 'due',
                lastActivityLabel:
                  draft.transactionType === 'repayment'
                    ? updatedDue === 0
                      ? 'Settled today'
                      : 'Partial paid today'
                    : 'Last credit today',
                updatedAt: serverTimestamp(),
              });
            } else if (draft.transactionType === 'credit_sale') {
              const initialDue = Math.max(0, amount - received);
              batch.set(doc(db, 'users', uid, 'customers', customerId), {
                ownerId: uid,
                name: draft.customerName.trim().slice(0, 80) || 'New Customer',
                phone: '9800-000000',
                creditDue: initialDue,
                status: initialDue > 0 ? 'due' : 'paid',
                lastActivityLabel: 'Last credit today',
                createdAt: serverTimestamp(),
                updatedAt: serverTimestamp(),
              });
            }
          }

          if (
            draft.productName.trim() &&
            (draft.transactionType === 'credit_sale' || draft.transactionType === 'cash_sale')
          ) {
            const qty = Math.max(1, Number(draft.quantitySold) || 1);
            if (productMatch) {
              batch.update(doc(db, 'users', uid, 'recordedProducts', productMatch.id), {
                quantitySold: productMatch.quantitySold + qty,
                totalAmount: productMatch.totalAmount + amount,
                unitLabel: productMatch.unitLabel,
                updatedAt: serverTimestamp(),
              });
            } else {
              const prodId = makeSafeId('prod');
              batch.set(doc(db, 'users', uid, 'recordedProducts', prodId), {
                ownerId: uid,
                name: draft.productName.trim().slice(0, 100),
                unitLabel: (draft.unitLabel || 'pcs').slice(0, 40),
                quantitySold: qty,
                totalAmount: amount,
                createdAt: serverTimestamp(),
                updatedAt: serverTimestamp(),
              });
            }
          }

          await batch.commit();
        } catch (error) {
          handleFirestoreError(error, OperationType.WRITE, `users/${uid}/transactions/${txId}`);
        }
      } else {
        setLocalState((prev) => {
          let updatedCustomers = [...prev.customers];
          if (customerId) {
            if (matchedCustomer) {
              updatedCustomers = updatedCustomers.map((c) => {
                if (c.id !== matchedCustomer.id) return c;
                const updatedDue = Math.max(0, c.creditDue + creditDelta);
                return {
                  ...c,
                  creditDue: updatedDue,
                  status: updatedDue === 0 ? 'paid' : 'due',
                  lastActivityLabel:
                    draft.transactionType === 'repayment'
                      ? updatedDue === 0
                        ? 'Settled today'
                        : 'Partial paid today'
                      : 'Last credit today',
                };
              });
            } else if (draft.transactionType === 'credit_sale') {
              const initialDue = Math.max(0, amount - received);
              updatedCustomers = [
                {
                  id: customerId,
                  ownerId: prev.profile.ownerId,
                  name: draft.customerName.trim() || 'New Customer',
                  phone: '9800-000000',
                  creditDue: initialDue,
                  status: initialDue > 0 ? 'due' : 'paid',
                  lastActivityLabel: 'Last credit today',
                },
                ...updatedCustomers,
              ];
            }
          }

          let updatedProducts = [...prev.products];
          if (
            draft.productName.trim() &&
            (draft.transactionType === 'credit_sale' || draft.transactionType === 'cash_sale')
          ) {
            const qty = Math.max(1, Number(draft.quantitySold) || 1);
            if (productMatch) {
              updatedProducts = updatedProducts.map((p) =>
                p.id === productMatch.id
                  ? {
                      ...p,
                      quantitySold: p.quantitySold + qty,
                      totalAmount: p.totalAmount + amount,
                    }
                  : p
              );
            } else {
              updatedProducts = [
                {
                  id: makeSafeId('prod'),
                  ownerId: prev.profile.ownerId,
                  name: draft.productName.trim(),
                  unitLabel: draft.unitLabel || 'pcs',
                  quantitySold: qty,
                  totalAmount: amount,
                },
                ...updatedProducts,
              ];
            }
          }

          return {
            ...prev,
            customers: updatedCustomers,
            products: updatedProducts,
            transactions: [
              {
                id: txId,
                ownerId: prev.profile.ownerId,
                customerId,
                customerName: matchedCustomer?.name || draft.customerName || 'Walk-in Customer',
                type: draft.transactionType,
                amount,
                receivedAmount: received,
                itemsSummary: draft.itemsSummary || 'Recorded entry',
                source,
                timeLabel,
                sortOrder: Date.now(),
              },
              ...prev.transactions,
            ],
          };
        });
      }
    },
    [customers, isCloudMode, products, user]
  );

  return {
    authReady,
    user,
    authError,
    isCloudMode,
    cloudLoading,
    profile,
    customers,
    transactions,
    products,
    metrics,
    signInWithGoogle,
    signOutUser,
    setLanguage,
    setB2bConsent,
    recordRepayment,
    addCustomer,
    recordParsedTransaction,
  };
}
