export type OfferStatus = "draft" | "sent" | "accepted" | "rejected";

export interface Customer {
  id: string;
  name: string;
  email?: string;
  phone?: string;
  address?: string;
  createdAt: string;
}

export interface CatalogItem {
  id: string;
  name: string;
  unit: string;
  pricePerUnit: number;
  description?: string;
  createdAt: string;
}

export interface OfferItem {
  id: string;
  description: string;
  quantity: number;
  unit: string;
  pricePerUnit: number;
}

export interface Offer {
  id: string;
  number: string;
  title: string;
  customerName: string;
  customerAddress?: string;
  items: OfferItem[];
  vatRate: number;
  notes?: string;
  status: OfferStatus;
  createdAt: string;
}

export interface Settings {
  companyName: string;
  owner: string;
  address: string;
  email: string;
  phone: string;
  vatId: string;
  bankDetails: string;
  hourlyRate: number;
  vatRate: number;
}

export interface DbData {
  customers: Customer[];
  catalog: CatalogItem[];
  offers: Offer[];
  settings: Settings;
}

export interface ExtractedOffer {
  title: string;
  customerName: string;
  customerAddress: string;
  items: OfferItem[];
  vatRate: number;
  notes: string;
  usedLlm: boolean;
}
