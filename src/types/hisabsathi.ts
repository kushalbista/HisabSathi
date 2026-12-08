export type Language = 'en' | 'ne';

export type WorkspaceMode = 'retailer' | 'b2b';

export type RetailerTab = 'home' | 'khata' | 'voice' | 'sales' | 'reports';

export type B2BSection =
  | 'overview'
  | 'sales-trends'
  | 'product-intelligence'
  | 'regional-intelligence'
  | 'purchase-patterns'
  | 'reports'
  | 'settings';

export type B2BTimeframe = '30d' | '90d' | 'fy2082';

export type TransactionType =
  | 'credit_sale'
  | 'cash_sale'
  | 'repayment'
  | 'expense'
  | 'purchase';

export interface StoreProfile {
  ownerId: string;
  shopName: string;
  ownerName: string;
  language: Language;
  b2bConsent: boolean;
  seeded: boolean;
}

export interface CustomerRecord {
  id: string;
  ownerId: string;
  name: string;
  phone: string;
  creditDue: number;
  status: 'due' | 'paid';
  lastActivityLabel: string;
}

export interface TransactionRecord {
  id: string;
  ownerId: string;
  customerId: string;
  customerName: string;
  type: TransactionType;
  amount: number;
  receivedAmount: number;
  itemsSummary: string;
  source: 'voice' | 'manual';
  timeLabel: string;
  sortOrder?: number;
}

export interface RecordedProductRecord {
  id: string;
  ownerId: string;
  name: string;
  unitLabel: string;
  quantitySold: number;
  totalAmount: number;
}

export interface ParsedTransactionDraft {
  customerName: string;
  transactionType: TransactionType;
  amount: number;
  receivedAmount: number;
  itemsSummary: string;
  productName: string;
  quantitySold: number;
  unitLabel: string;
  assistantReply: string;
}
