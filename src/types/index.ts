export interface UserProfile {
  id?: string;
  fullName: string;
  email: string;
  createdAt: number;
  updatedAt: number;
}

export interface Workshop {
  id?: string;
  name: string;
  responsibleName: string;
  document: string;
  phone: string;
  whatsapp: string;
  email: string;
  address: string;
  city: string;
  state: string;
  pix: string;
  logoUrl: string;
  defaultDeliveryTime: string;
  defaultWarranty: string;
  defaultTerms: string;
  commercialNotes: string;
  createdAt: number;
  updatedAt: number;
}

export interface CalculationSettings {
  id?: string;
  profitMargin: number;
  materialLossPercentage: number;
  taxPercentage: number;
  commissionPercentage: number;
  defaultLaborCost: number;
  administrativeCost: number;
  maxDiscountPercentage: number;
  minimumQuoteValue: number;
  roundingType: string;
  createdAt: number;
  updatedAt: number;
}

export interface Client {
  id?: string;
  name: string;
  phone: string;
  whatsapp: string;
  email: string;
  document: string;
  address: string;
  city: string;
  state: string;
  notes: string;
  status: string;
  createdAt: number;
  updatedAt: number;
}

export interface Material {
  id?: string;
  name: string;
  category: string;
  unit: string;
  unitCost: number;
  supplier: string;
  sku: string;
  color: string;
  thickness: string;
  notes: string;
  active: boolean;
  createdAt: number;
  updatedAt: number;
}

export interface InstallmentRate {
  id?: string;
  name: string;
  paymentMethod: string;
  installments: number;
  percentageRate: number;
  fixedRate: number;
  active: boolean;
  createdAt: number;
  updatedAt: number;
}

export interface InstallationCost {
  id?: string;
  name: string;
  type: string;
  value: number;
  unit: string;
  notes: string;
  active: boolean;
  createdAt: number;
  updatedAt: number;
}

export interface QuoteItem {
  id: string;
  itemType: string;
  materialId: string;
  name: string;
  environment: string;
  width: number;
  height: number;
  depth: number;
  quantity: number;
  unit: string;
  unitValue: number;
  lossPercentage: number;
  area: number;
  subtotal: number;
  notes: string;
}

export interface QuoteAdditionalCost {
  id: string;
  name: string;
  type: string;
  quantity: number;
  unitValue: number;
  subtotal: number;
  notes: string;
}

export interface Quote {
  id?: string;
  quoteNumber: number;
  clientId: string;
  clientName: string;
  date: number;
  validUntil: number;
  projectName: string;
  environment: string;
  description: string;
  status: string;
  
  subtotalItems: number;
  additionalCostsTotal: number;
  costTotal: number;
  materialLossPercentage: number;
  taxPercentage: number;
  commissionPercentage: number;
  materialLossValue: number;
  taxValue: number;
  commissionValue: number;
  profitMarginPercentage: number;
  profitMarginValue: number;
  discountValue: number;
  paymentFeeValue: number;
  finalValue: number;
  
  paymentMethod: string;
  installments: number;
  installmentValue: number;
  
  deliveryTime: string;
  warranty: string;
  notes: string;
  terms: string;
  
  items: QuoteItem[];
  additionalCosts: QuoteAdditionalCost[];
  
  createdAt: number;
  updatedAt: number;
}
