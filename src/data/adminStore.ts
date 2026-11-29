import { FEATURED_PROPERTIES, type PropertyItem } from './midtownData';

export type EnquiryStatus = 'New' | 'Contacted' | 'Closed';

export interface EnquiryLog {
  id: string;
  name: string;
  phone: string;
  email: string;
  interestedIn: string;
  propertyType: string;
  message: string;
  status: EnquiryStatus;
  createdAt: string;
}

export const PROPERTIES_STORAGE_KEY = 'midtown_properties_v1';
export const ENQUIRIES_STORAGE_KEY = 'midtown_enquiries_v1';

export function loadProperties(): PropertyItem[] {
  try {
    const raw = window.localStorage.getItem(PROPERTIES_STORAGE_KEY);
    if (!raw) return FEATURED_PROPERTIES;
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return parsed as PropertyItem[];
    }
    return FEATURED_PROPERTIES;
  } catch {
    return FEATURED_PROPERTIES;
  }
}

export function saveProperties(items: PropertyItem[]): boolean {
  try {
    window.localStorage.setItem(PROPERTIES_STORAGE_KEY, JSON.stringify(items));
    return true;
  } catch {
    return false;
  }
}

export function resetPropertiesToDefault(): PropertyItem[] {
  try {
    window.localStorage.removeItem(PROPERTIES_STORAGE_KEY);
  } catch {
    // Ignore
  }
  return FEATURED_PROPERTIES;
}

export function loadEnquiries(): EnquiryLog[] {
  try {
    const raw = window.localStorage.getItem(ENQUIRIES_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as EnquiryLog[]) : [];
  } catch {
    return [];
  }
}

export function saveEnquiries(items: EnquiryLog[]): boolean {
  try {
    window.localStorage.setItem(ENQUIRIES_STORAGE_KEY, JSON.stringify(items));
    return true;
  } catch {
    return false;
  }
}

export function buildNewEnquiryLog(
  data: Omit<EnquiryLog, 'id' | 'status' | 'createdAt'>,
): EnquiryLog {
  return {
    ...data,
    id: `enq-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    status: 'New',
    createdAt: new Date().toISOString(),
  };
}
