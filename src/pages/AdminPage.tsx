import { useEffect, useMemo, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowUpRight,
  Building2,
  Check,
  Copy,
  Download,
  ImagePlus,
  LogOut,
  Mail,
  MessageSquare,
  Pencil,
  Phone,
  Plus,
  RotateCcw,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import type { PropertyItem } from '../data/midtownData';
import type { EnquiryLog, EnquiryStatus } from '../data/adminStore';
import {
  clearAdminSession,
  loadAdminSession,
  type AdminSession,
} from '../data/adminAuth';
import { AdminLoginGate } from '../components/AdminLoginGate';

interface AdminPageProps {
  properties: PropertyItem[];
  onUpdateProperties: (next: PropertyItem[]) => boolean;
  onResetProperties: () => void;
  enquiries: EnquiryLog[];
  onUpdateEnquiries: (next: EnquiryLog[]) => void;
}

type AdminTab = 'properties' | 'enquiries';

interface PropertyFormState {
  id: string;
  name: string;
  location: string;
  areaKey: string;
  category: PropertyItem['category'];
  propertyType: string;
  configuration: string;
  area: string;
  price: string;
  priceNote: string;
  availability: string;
  developer: string;
  possession: string;
  featured: boolean;
  images: string[];
  imageNote: string;
  summary: string;
  highlightsText: string;
}

const EMPTY_FORM: PropertyFormState = {
  id: '',
  name: '',
  location: '',
  areaKey: '',
  category: 'Residential',
  propertyType: '',
  configuration: '',
  area: '',
  price: '',
  priceNote: '',
  availability: '',
  developer: '',
  possession: '',
  featured: false,
  images: [],
  imageNote: '',
  summary: '',
  highlightsText: '',
};

function propertyToForm(prop: PropertyItem): PropertyFormState {
  const gallery = prop.images && prop.images.length > 0 ? prop.images : prop.image ? [prop.image] : [];
  return {
    id: prop.id,
    name: prop.name,
    location: prop.location,
    areaKey: prop.areaKey,
    category: prop.category,
    propertyType: prop.propertyType,
    configuration: prop.configuration,
    area: prop.area,
    price: prop.price ?? '',
    priceNote: prop.priceNote ?? '',
    availability: prop.availability ?? '',
    developer: prop.developer ?? '',
    possession: prop.possession ?? '',
    featured: Boolean(prop.featured),
    images: gallery,
    imageNote: prop.imageNote ?? '',
    summary: prop.summary,
    highlightsText: prop.highlights.join('\n'),
  };
}

function compressImageFile(file: File, maxWidth = 1200, quality = 0.78): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read image file'));
    reader.onload = () => {
      const dataUrl = reader.result;
      if (typeof dataUrl !== 'string') {
        reject(new Error('Invalid image result'));
        return;
      }
      const img = new Image();
      img.onerror = () => resolve(dataUrl);
      img.onload = () => {
        const scale = img.width > maxWidth ? maxWidth / img.width : 1;
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(dataUrl);
          return;
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
  });
}

function slugify(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function AdminPage({
  properties,
  onUpdateProperties,
  onResetProperties,
  enquiries,
  onUpdateEnquiries,
}: AdminPageProps) {
  const [session, setSession] = useState<AdminSession | null>(() => loadAdminSession());
  const [activeTab, setActiveTab] = useState<AdminTab>('properties');
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<PropertyFormState>(EMPTY_FORM);
  const [newPhotoUrl, setNewPhotoUrl] = useState('');
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);
  const [copiedJson, setCopiedJson] = useState(false);
  const [statusNotice, setStatusNotice] = useState<{ type: 'ok' | 'warn'; text: string } | null>(
    null,
  );

  const [enquiryFilter, setEnquiryFilter] = useState<'All' | EnquiryStatus>('All');
  const [enquirySearch, setEnquirySearch] = useState('');

  const formRef = useRef<HTMLFormElement | null>(null);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  const featuredCount = useMemo(
    () => properties.filter((p) => p.featured).length,
    [properties],
  );

  const newEnquiryCount = useMemo(
    () => enquiries.filter((e) => e.status === 'New').length,
    [enquiries],
  );

  const filteredEnquiries = useMemo(() => {
    const q = enquirySearch.trim().toLowerCase();
    return enquiries.filter((item) => {
      const matchesStatus = enquiryFilter === 'All' || item.status === enquiryFilter;
      const matchesQuery =
        !q ||
        item.name.toLowerCase().includes(q) ||
        item.phone.toLowerCase().includes(q) ||
        item.email.toLowerCase().includes(q) ||
        item.propertyType.toLowerCase().includes(q) ||
        item.message.toLowerCase().includes(q);
      return matchesStatus && matchesQuery;
    });
  }, [enquiries, enquiryFilter, enquirySearch]);

  const openAddForm = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setNewPhotoUrl('');
    setShowForm(true);
    setTimeout(() => formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50);
  };

  const openEditForm = (prop: PropertyItem) => {
    setEditingId(prop.id);
    setForm(propertyToForm(prop));
    setNewPhotoUrl('');
    setShowForm(true);
    setTimeout(() => formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50);
  };

  const handleAddPhotoUrl = () => {
    const trimmed = newPhotoUrl.trim();
    if (!trimmed) return;
    setForm((prev) => ({ ...prev, images: [...prev.images, trimmed] }));
    setNewPhotoUrl('');
  };

  const handleUploadPhotos = async (e: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    if (files.length === 0) return;
    const compressed = await Promise.all(
      files.map((file) => compressImageFile(file).catch(() => null)),
    );
    const valid = compressed.filter((item): item is string => Boolean(item));
    if (valid.length > 0) {
      setForm((prev) => ({
        ...prev,
        images: [...prev.images, ...valid],
      }));
    }
    e.target.value = '';
  };

  const handleRemovePhoto = (index: number) => {
    setForm((prev) => ({
      ...prev,
      images: prev.images.filter((_, idx) => idx !== index),
    }));
  };

  const handleSetPrimaryPhoto = (index: number) => {
    setForm((prev) => {
      if (index === 0 || index >= prev.images.length) return prev;
      const picked = prev.images[index];
      const rest = prev.images.filter((_, idx) => idx !== index);
      return { ...prev, images: [picked, ...rest] };
    });
  };

  const handleSaveProperty = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const gallery =
      form.images.length > 0 ? form.images : ['./images/prop-anantara-abode.jpg'];
    const id = editingId || slugify(form.name) || `property-${Date.now()}`;
    const highlights = form.highlightsText
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean);

    const nextItem: PropertyItem = {
      id,
      name: form.name.trim(),
      location: form.location.trim(),
      areaKey: form.areaKey.trim() || form.location.split(',')[0].trim(),
      category: form.category,
      propertyType: form.propertyType.trim() || form.category,
      configuration: form.configuration.trim(),
      area: form.area.trim(),
      price: form.price.trim() || undefined,
      priceNote: form.priceNote.trim() || undefined,
      availability: form.availability.trim() || undefined,
      developer: form.developer.trim() || undefined,
      possession: form.possession.trim() || undefined,
      image: gallery[0],
      images: gallery,
      imageNote: form.imageNote.trim() || undefined,
      featured: form.featured,
      summary: form.summary.trim(),
      highlights: highlights.length > 0 ? highlights : [`Located in ${form.location.trim()}`],
    };

    const nextList = editingId
      ? properties.map((p) => (p.id === editingId ? nextItem : p))
      : [nextItem, ...properties];

    const saved = onUpdateProperties(nextList);
    if (!saved) {
      setStatusNotice({
        type: 'warn',
        text: 'Browser storage limit reached — try using fewer/smaller uploaded photos or image URLs so changes persist across reloads.',
      });
    } else {
      setStatusNotice({
        type: 'ok',
        text: nextItem.featured
          ? `"${nextItem.name}" saved and featured on the Homepage + Properties page.`
          : `"${nextItem.name}" saved! View it on the Properties page (or toggle Feature to show it on the Homepage).`,
      });
    }

    setShowForm(false);
    setEditingId(null);
    setForm(EMPTY_FORM);
  };

  const handleToggleFeatured = (id: string) => {
    const target = properties.find((p) => p.id === id);
    if (!target) return;
    if (!target.featured && featuredCount >= 3) {
      // Allow toggling by unfeaturing? Inform gently or swap — let's allow toggling up to 3 and show note
      return;
    }
    onUpdateProperties(
      properties.map((p) => (p.id === id ? { ...p, featured: !p.featured } : p)),
    );
  };

  const handleDeleteProperty = (id: string) => {
    onUpdateProperties(properties.filter((p) => p.id !== id));
    setDeleteConfirmId(null);
    if (editingId === id) {
      setShowForm(false);
      setEditingId(null);
    }
  };

  const handleCopyJson = async () => {
    try {
      await navigator.clipboard.writeText(JSON.stringify(properties, null, 2));
      setCopiedJson(true);
      setTimeout(() => setCopiedJson(false), 2500);
    } catch {
      // Ignore clipboard failure
    }
  };

  const handleEnquiryStatusChange = (id: string, status: EnquiryStatus) => {
    onUpdateEnquiries(
      enquiries.map((item) => (item.id === id ? { ...item, status } : item)),
    );
  };

  const handleDeleteEnquiry = (id: string) => {
    onUpdateEnquiries(enquiries.filter((item) => item.id !== id));
  };

  const handleExportEnquiriesCsv = () => {
    const headers = ['Date', 'Name', 'Phone', 'Email', 'Interested In', 'Property Type', 'Status', 'Message'];
    const rows = enquiries.map((e) => [
      new Date(e.createdAt).toLocaleString(),
      e.name,
      e.phone,
      e.email,
      e.interestedIn,
      e.propertyType,
      e.status,
      e.message.replace(/\r?\n/g, ' '),
    ]);
    const csv = [headers, ...rows]
      .map((row) => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(','))
      .join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `midtown-enquiries-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (!session) {
    return <AdminLoginGate onAuthenticated={setSession} />;
  }

  return (
    <section className="bg-[#F8F8F6] pt-28 pb-24 sm:pt-32 sm:pb-32 min-h-[85vh] text-[#0A0A0A]">
      <div className="mx-auto max-w-[1440px] px-5 sm:px-8 lg:px-12">
        {/* Top Navigation Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 mb-8">
          <Link
            to="/"
            className="inline-flex items-center gap-2 border border-[#D6D2C8] bg-white px-4 py-2 font-mono text-[11px] uppercase tracking-[0.14em] text-[#0A0A0A] hover:border-[#0A0A0A] transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Back to Home</span>
          </Link>

          <div className="flex flex-wrap items-center gap-2.5">
            <span className="border border-[#D6D2C8] bg-white px-3.5 py-2 font-mono text-[11px] text-[#57575C]">
              Signed in: <strong className="text-[#0A0A0A]">{session.email}</strong>
            </span>
            <Link
              to="/properties"
              className="inline-flex items-center gap-2 border border-[#0A0A0A] bg-[#0A0A0A] px-4 py-2 font-mono text-[11px] uppercase tracking-[0.14em] text-white hover:bg-[#4B7F1E] hover:border-[#4B7F1E] transition-colors"
            >
              <span>View Live Properties Page</span>
              <ArrowUpRight className="h-3.5 w-3.5 text-[#84C44C]" aria-hidden="true" />
            </Link>
            <button
              type="button"
              onClick={() => {
                clearAdminSession();
                setSession(null);
              }}
              className="inline-flex items-center gap-1.5 border border-[#D6D2C8] bg-white px-3.5 py-2 font-mono text-[11px] uppercase tracking-[0.12em] text-[#57575C] hover:border-[#0A0A0A] hover:text-[#0A0A0A] cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>

        {/* Header & KPI Strip */}
        <div className="grid gap-6 lg:grid-cols-12 lg:items-end pb-8 border-b border-[#D6D2C8]">
          <div className="lg:col-span-6">
            <p className="font-mono text-xs uppercase tracking-[0.2em] text-[#4B7F1E]">
              Management Console
            </p>
            <h1 className="mt-3 font-serif text-4xl sm:text-5xl font-normal tracking-tight text-[#0A0A0A]">
              Midtown <span className="italic text-[#4B7F1E]">Admin Panel</span>
            </h1>
            <p className="mt-2 text-sm text-[#57575C]">
              Add, edit, or remove property listings, manage homepage featured slots, and review
              incoming client enquiries. Changes sync live in this browser.
            </p>
          </div>

          <div className="lg:col-span-6 grid grid-cols-3 gap-3">
            <div className="border border-[#D6D2C8] bg-white p-4">
              <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#6E6E73]">
                Total Listings
              </p>
              <p className="mt-1 font-serif text-3xl text-[#0A0A0A]">{properties.length}</p>
            </div>
            <div className="border border-[#D6D2C8] bg-white p-4">
              <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#6E6E73]">
                Homepage Slots
              </p>
              <p className="mt-1 font-serif text-3xl text-[#4B7F1E]">{featuredCount} / 3</p>
            </div>
            <div className="border border-[#D6D2C8] bg-white p-4">
              <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#6E6E73]">
                Enquiries
              </p>
              <p className="mt-1 font-serif text-3xl text-[#0A0A0A]">
                {enquiries.length}{' '}
                {newEnquiryCount > 0 && (
                  <span className="font-mono text-xs text-[#4B7F1E]">
                    ({newEnquiryCount} new)
                  </span>
                )}
              </p>
            </div>
          </div>
        </div>

        {/* Section Switcher Tabs */}
        <div className="mt-8 flex flex-wrap items-center justify-between gap-4">
          <div className="inline-flex border border-[#D6D2C8] bg-white p-1" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'properties'}
              onClick={() => setActiveTab('properties')}
              className={`inline-flex items-center gap-2 px-5 py-2.5 font-mono text-xs uppercase tracking-[0.14em] transition-colors cursor-pointer ${
                activeTab === 'properties'
                  ? 'bg-[#0A0A0A] text-white'
                  : 'text-[#57575C] hover:text-[#0A0A0A]'
              }`}
            >
              <Building2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Properties ({properties.length})</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'enquiries'}
              onClick={() => setActiveTab('enquiries')}
              className={`inline-flex items-center gap-2 px-5 py-2.5 font-mono text-xs uppercase tracking-[0.14em] transition-colors cursor-pointer ${
                activeTab === 'enquiries'
                  ? 'bg-[#0A0A0A] text-white'
                  : 'text-[#57575C] hover:text-[#0A0A0A]'
              }`}
            >
              <MessageSquare className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Enquiry Logs ({enquiries.length})</span>
            </button>
          </div>

          {activeTab === 'properties' ? (
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={handleCopyJson}
                className="inline-flex items-center gap-2 border border-[#D6D2C8] bg-white px-4 py-2.5 font-mono text-[11px] uppercase tracking-[0.12em] text-[#0A0A0A] hover:border-[#0A0A0A] cursor-pointer"
              >
                {copiedJson ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-[#4B7F1E]" aria-hidden="true" />
                    <span>Copied JSON</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Export JSON</span>
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={onResetProperties}
                className="inline-flex items-center gap-2 border border-[#D6D2C8] bg-white px-4 py-2.5 font-mono text-[11px] uppercase tracking-[0.12em] text-[#57575C] hover:border-[#0A0A0A] hover:text-[#0A0A0A] cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Reset Defaults</span>
              </button>
              <button
                type="button"
                onClick={openAddForm}
                className="inline-flex items-center gap-2 bg-[#0A0A0A] px-5 py-2.5 font-mono text-[11px] uppercase tracking-[0.14em] text-white hover:bg-[#4B7F1E] transition-colors cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5 text-[#84C44C]" aria-hidden="true" />
                <span>Add New Property</span>
              </button>
            </div>
          ) : (
            <div className="flex flex-wrap items-center gap-2.5">
              {enquiries.length > 0 && (
                <button
                  type="button"
                  onClick={handleExportEnquiriesCsv}
                  className="inline-flex items-center gap-2 border border-[#D6D2C8] bg-white px-4 py-2.5 font-mono text-[11px] uppercase tracking-[0.12em] text-[#0A0A0A] hover:border-[#0A0A0A] cursor-pointer"
                >
                  <Download className="h-3.5 w-3.5 text-[#4B7F1E]" aria-hidden="true" />
                  <span>Export CSV</span>
                </button>
              )}
            </div>
          )}
        </div>

        {/* ================================================================
            TAB 1: PROPERTIES MANAGER
            ================================================================ */}
        {activeTab === 'properties' && (
          <div className="mt-8 space-y-8">
            {statusNotice && (
              <div
                role="status"
                className={`flex items-center justify-between gap-4 border px-4 py-3 text-xs ${
                  statusNotice.type === 'warn'
                    ? 'border-amber-400 bg-amber-50 text-amber-900'
                    : 'border-[#4B7F1E] bg-[#84C44C]/15 text-[#0A0A0A]'
                }`}
              >
                <span>{statusNotice.text}</span>
                <button
                  type="button"
                  onClick={() => setStatusNotice(null)}
                  aria-label="Dismiss notice"
                  className="text-[#57575C] hover:text-[#0A0A0A] cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            )}

            {/* Add / Edit Form */}
            {showForm && (
              <form
                ref={formRef}
                onSubmit={handleSaveProperty}
                className="border border-[#0A0A0A] bg-white p-6 sm:p-8 shadow-sm"
              >
                <div className="flex items-center justify-between gap-4 pb-5 mb-6 border-b border-[#E2E2DD]">
                  <div>
                    <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#4B7F1E]">
                      {editingId ? 'Edit Listing' : 'New Listing'}
                    </p>
                    <h2 className="mt-1 font-serif text-2xl sm:text-3xl text-[#0A0A0A]">
                      {editingId ? `Updating ${form.name}` : 'Add Property to Portfolio'}
                    </h2>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setShowForm(false);
                      setEditingId(null);
                    }}
                    aria-label="Close property form"
                    className="inline-flex h-9 w-9 items-center justify-center border border-[#D6D2C8] text-[#0A0A0A] hover:border-[#0A0A0A] cursor-pointer"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                  <div>
                    <label className="block font-mono text-[10px] uppercase tracking-[0.14em] text-[#57575C] mb-1.5">
                      Property Name *
                    </label>
                    <input
                      type="text"
                      required
                      value={form.name}
                      onChange={(e) => setForm({ ...form, name: e.target.value })}
                      placeholder="e.g. Anantara Abode"
                      className="w-full border border-[#D6D2C8] bg-[#F8F8F6] px-3.5 py-2.5 text-sm focus:border-[#0A0A0A] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block font-mono text-[10px] uppercase tracking-[0.14em] text-[#57575C] mb-1.5">
                      Location *
                    </label>
                    <input
                      type="text"
                      required
                      value={form.location}
                      onChange={(e) => setForm({ ...form, location: e.target.value })}
                      placeholder="e.g. Science City, Ahmedabad"
                      className="w-full border border-[#D6D2C8] bg-[#F8F8F6] px-3.5 py-2.5 text-sm focus:border-[#0A0A0A] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block font-mono text-[10px] uppercase tracking-[0.14em] text-[#57575C] mb-1.5">
                      Micro-Market / Area Key
                    </label>
                    <input
                      type="text"
                      value={form.areaKey}
                      onChange={(e) => setForm({ ...form, areaKey: e.target.value })}
                      placeholder="e.g. Thaltej"
                      className="w-full border border-[#D6D2C8] bg-[#F8F8F6] px-3.5 py-2.5 text-sm focus:border-[#0A0A0A] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block font-mono text-[10px] uppercase tracking-[0.14em] text-[#57575C] mb-1.5">
                      Category *
                    </label>
                    <select
                      value={form.category}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          category: e.target.value as PropertyItem['category'],
                        })
                      }
                      className="w-full border border-[#D6D2C8] bg-[#F8F8F6] px-3.5 py-2.5 text-sm focus:border-[#0A0A0A] focus:outline-none"
                    >
                      <option value="Residential">Residential</option>
                      <option value="Commercial">Commercial / Business</option>
                      <option value="Land & Plots">Land / Plots</option>
                    </select>
                  </div>

                  <div>
                    <label className="block font-mono text-[10px] uppercase tracking-[0.14em] text-[#57575C] mb-1.5">
                      Property Type *
                    </label>
                    <input
                      type="text"
                      required
                      value={form.propertyType}
                      onChange={(e) => setForm({ ...form, propertyType: e.target.value })}
                      placeholder="e.g. High-Rise Residential"
                      className="w-full border border-[#D6D2C8] bg-[#F8F8F6] px-3.5 py-2.5 text-sm focus:border-[#0A0A0A] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block font-mono text-[10px] uppercase tracking-[0.14em] text-[#57575C] mb-1.5">
                      Configuration *
                    </label>
                    <input
                      type="text"
                      required
                      value={form.configuration}
                      onChange={(e) => setForm({ ...form, configuration: e.target.value })}
                      placeholder="e.g. 3 & 4 BHK Apartments"
                      className="w-full border border-[#D6D2C8] bg-[#F8F8F6] px-3.5 py-2.5 text-sm focus:border-[#0A0A0A] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block font-mono text-[10px] uppercase tracking-[0.14em] text-[#57575C] mb-1.5">
                      Area *
                    </label>
                    <input
                      type="text"
                      required
                      value={form.area}
                      onChange={(e) => setForm({ ...form, area: e.target.value })}
                      placeholder="e.g. 2,480 – 3,791 Sq.Ft"
                      className="w-full border border-[#D6D2C8] bg-[#F8F8F6] px-3.5 py-2.5 text-sm focus:border-[#0A0A0A] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block font-mono text-[10px] uppercase tracking-[0.14em] text-[#57575C] mb-1.5">
                      Price Range
                    </label>
                    <input
                      type="text"
                      value={form.price}
                      onChange={(e) => setForm({ ...form, price: e.target.value })}
                      placeholder="e.g. ₹1.61 Cr – ₹2.50 Cr"
                      className="w-full border border-[#D6D2C8] bg-[#F8F8F6] px-3.5 py-2.5 text-sm focus:border-[#0A0A0A] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block font-mono text-[10px] uppercase tracking-[0.14em] text-[#57575C] mb-1.5">
                      Price Note
                    </label>
                    <input
                      type="text"
                      value={form.priceNote}
                      onChange={(e) => setForm({ ...form, priceNote: e.target.value })}
                      placeholder="e.g. Price on consultation"
                      className="w-full border border-[#D6D2C8] bg-[#F8F8F6] px-3.5 py-2.5 text-sm focus:border-[#0A0A0A] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block font-mono text-[10px] uppercase tracking-[0.14em] text-[#57575C] mb-1.5">
                      Availability Badge
                    </label>
                    <input
                      type="text"
                      value={form.availability}
                      onChange={(e) => setForm({ ...form, availability: e.target.value })}
                      placeholder="e.g. Ready Possession"
                      className="w-full border border-[#D6D2C8] bg-[#F8F8F6] px-3.5 py-2.5 text-sm focus:border-[#0A0A0A] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block font-mono text-[10px] uppercase tracking-[0.14em] text-[#57575C] mb-1.5">
                      Developer
                    </label>
                    <input
                      type="text"
                      value={form.developer}
                      onChange={(e) => setForm({ ...form, developer: e.target.value })}
                      placeholder="e.g. A. Shridhar Group"
                      className="w-full border border-[#D6D2C8] bg-[#F8F8F6] px-3.5 py-2.5 text-sm focus:border-[#0A0A0A] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block font-mono text-[10px] uppercase tracking-[0.14em] text-[#57575C] mb-1.5">
                      Possession
                    </label>
                    <input
                      type="text"
                      value={form.possession}
                      onChange={(e) => setForm({ ...form, possession: e.target.value })}
                      placeholder="e.g. Dec 2027"
                      className="w-full border border-[#D6D2C8] bg-[#F8F8F6] px-3.5 py-2.5 text-sm focus:border-[#0A0A0A] focus:outline-none"
                    />
                  </div>
                </div>

                {/* Feature on Homepage Toggle */}
                <div className="mt-5 flex flex-wrap items-center justify-between gap-4 border border-[#E2E2DD] bg-[#F8F8F6] p-4">
                  <div>
                    <p className="text-sm font-medium text-[#0A0A0A]">
                      Feature on Homepage
                    </p>
                    <p className="text-xs text-[#57575C]">
                      Up to 3 featured properties are showcased on the homepage ({featuredCount} of
                      3 currently active).
                    </p>
                  </div>
                  <label className="inline-flex items-center gap-2.5 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={form.featured}
                      onChange={(e) => setForm({ ...form, featured: e.target.checked })}
                      className="h-4 w-4 accent-[#4B7F1E]"
                    />
                    <span className="font-mono text-xs uppercase tracking-[0.12em] text-[#0A0A0A]">
                      {form.featured ? 'Featured on Home' : 'Subpage Only'}
                    </span>
                  </label>
                </div>

                {/* Multi-Photo Gallery Manager */}
                <div className="mt-5 border border-[#E2E2DD] p-4">
                  <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
                    <div>
                      <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#4B7F1E]">
                        Property Photos ({form.images.length})
                      </p>
                      <p className="text-xs text-[#57575C]">
                        Add multiple image URLs or upload photos from your device. First photo is
                        the cover.
                      </p>
                    </div>
                    <label className="inline-flex items-center gap-2 border border-[#0A0A0A] bg-white px-3.5 py-2 font-mono text-[10px] uppercase tracking-[0.12em] text-[#0A0A0A] hover:bg-[#0A0A0A] hover:text-white transition-colors cursor-pointer">
                      <ImagePlus className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Upload Photos</span>
                      <input
                        type="file"
                        accept="image/*"
                        multiple
                        onChange={handleUploadPhotos}
                        className="hidden"
                      />
                    </label>
                  </div>

                  <div className="flex gap-2 mb-4">
                    <input
                      type="text"
                      value={newPhotoUrl}
                      onChange={(e) => setNewPhotoUrl(e.target.value)}
                      placeholder="Paste image path or URL (e.g. ./images/prop-anantara-abode.jpg)"
                      className="flex-1 border border-[#D6D2C8] bg-[#F8F8F6] px-3.5 py-2 text-sm focus:border-[#0A0A0A] focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={handleAddPhotoUrl}
                      className="border border-[#0A0A0A] bg-[#0A0A0A] px-4 py-2 font-mono text-[11px] uppercase tracking-[0.12em] text-white hover:bg-[#4B7F1E] hover:border-[#4B7F1E] cursor-pointer"
                    >
                      Add URL
                    </button>
                  </div>

                  {form.images.length > 0 && (
                    <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-3">
                      {form.images.map((src, idx) => (
                        <div
                          key={`${src.slice(0, 24)}-${idx}`}
                          className="group relative border border-[#D6D2C8] bg-[#F8F8F6] overflow-hidden"
                        >
                          <img
                            src={src}
                            alt={`Gallery item ${idx + 1}`}
                            className="aspect-[4/3] w-full object-cover"
                          />
                          <div className="flex items-center justify-between gap-1 p-1.5 bg-white border-t border-[#E2E2DD]">
                            <button
                              type="button"
                              onClick={() => handleSetPrimaryPhoto(idx)}
                              disabled={idx === 0}
                              className="font-mono text-[9px] uppercase tracking-wider text-[#4B7F1E] disabled:text-[#6E6E73] cursor-pointer"
                            >
                              {idx === 0 ? 'Cover' : 'Make Cover'}
                            </button>
                            <button
                              type="button"
                              onClick={() => handleRemovePhoto(idx)}
                              aria-label={`Remove photo ${idx + 1}`}
                              className="text-[#57575C] hover:text-red-600 cursor-pointer"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Summary & Highlights */}
                <div className="mt-5 grid gap-5 sm:grid-cols-2">
                  <div>
                    <label className="block font-mono text-[10px] uppercase tracking-[0.14em] text-[#57575C] mb-1.5">
                      Summary *
                    </label>
                    <textarea
                      required
                      rows={4}
                      value={form.summary}
                      onChange={(e) => setForm({ ...form, summary: e.target.value })}
                      placeholder="Editorial overview of the property..."
                      className="w-full border border-[#D6D2C8] bg-[#F8F8F6] px-3.5 py-2.5 text-sm focus:border-[#0A0A0A] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block font-mono text-[10px] uppercase tracking-[0.14em] text-[#57575C] mb-1.5">
                      Key Highlights (one per line)
                    </label>
                    <textarea
                      rows={4}
                      value={form.highlightsText}
                      onChange={(e) => setForm({ ...form, highlightsText: e.target.value })}
                      placeholder={'Prime Thaltej location\nRERA approved project\nPrivate site visits arranged'}
                      className="w-full border border-[#D6D2C8] bg-[#F8F8F6] px-3.5 py-2.5 text-sm focus:border-[#0A0A0A] focus:outline-none"
                    />
                  </div>
                </div>

                <div className="mt-6 flex items-center justify-end gap-3 pt-5 border-t border-[#E2E2DD]">
                  <button
                    type="button"
                    onClick={() => {
                      setShowForm(false);
                      setEditingId(null);
                    }}
                    className="border border-[#D6D2C8] bg-white px-5 py-2.5 font-mono text-[11px] uppercase tracking-[0.12em] text-[#57575C] hover:text-[#0A0A0A] cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="bg-[#0A0A0A] px-6 py-2.5 font-mono text-[11px] uppercase tracking-[0.14em] text-white hover:bg-[#4B7F1E] transition-colors cursor-pointer"
                  >
                    {editingId ? 'Save Changes' : 'Create Property'}
                  </button>
                </div>
              </form>
            )}

            {/* Existing Properties List */}
            <div className="grid gap-4">
              {properties.map((prop) => {
                const galleryCount =
                  prop.images && prop.images.length > 0 ? prop.images.length : 1;
                const isConfirmingDelete = deleteConfirmId === prop.id;

                return (
                  <div
                    key={prop.id}
                    className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border border-[#D6D2C8] bg-white p-4 sm:p-5"
                  >
                    <div className="flex items-start sm:items-center gap-4">
                      <img
                        src={prop.image}
                        alt={prop.name}
                        className="h-20 w-28 shrink-0 object-cover border border-[#E2E2DD]"
                      />
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#4B7F1E]">
                            {prop.category}
                          </span>
                          <span className="font-mono text-[10px] text-[#6E6E73]">
                            · {galleryCount} {galleryCount === 1 ? 'photo' : 'photos'}
                          </span>
                          {prop.featured && (
                            <span className="bg-[#0A0A0A] px-2 py-0.5 font-mono text-[9px] uppercase tracking-[0.12em] text-[#84C44C]">
                              Homepage
                            </span>
                          )}
                        </div>
                        <h3 className="mt-1 font-serif text-2xl text-[#0A0A0A]">{prop.name}</h3>
                        <p className="text-xs text-[#57575C]">
                          {prop.location} · {prop.configuration}
                          {prop.price ? ` · ${prop.price}` : ''}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleToggleFeatured(prop.id)}
                        disabled={!prop.featured && featuredCount >= 3}
                        title={
                          !prop.featured && featuredCount >= 3
                            ? 'Maximum 3 properties can be featured on homepage. Unfeature one first.'
                            : 'Toggle homepage showcase'
                        }
                        className={`inline-flex items-center gap-1.5 border px-3 py-2 font-mono text-[10px] uppercase tracking-[0.12em] transition-colors cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${
                          prop.featured
                            ? 'border-[#4B7F1E] bg-[#4B7F1E]/10 text-[#4B7F1E]'
                            : 'border-[#D6D2C8] bg-white text-[#57575C] hover:border-[#0A0A0A]'
                        }`}
                      >
                        <Star className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{prop.featured ? 'Featured' : 'Feature'}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => openEditForm(prop)}
                        className="inline-flex items-center gap-1.5 border border-[#D6D2C8] bg-white px-3 py-2 font-mono text-[10px] uppercase tracking-[0.12em] text-[#0A0A0A] hover:border-[#0A0A0A] cursor-pointer"
                      >
                        <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Edit</span>
                      </button>

                      {isConfirmingDelete ? (
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleDeleteProperty(prop.id)}
                            className="bg-red-600 px-3 py-2 font-mono text-[10px] uppercase tracking-[0.12em] text-white hover:bg-red-700 cursor-pointer"
                          >
                            Confirm Delete
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteConfirmId(null)}
                            className="border border-[#D6D2C8] px-2.5 py-2 font-mono text-[10px] uppercase text-[#57575C] cursor-pointer"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setDeleteConfirmId(prop.id)}
                          className="inline-flex items-center gap-1.5 border border-[#D6D2C8] bg-white px-3 py-2 font-mono text-[10px] uppercase tracking-[0.12em] text-red-600 hover:border-red-600 cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Remove</span>
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* ================================================================
            TAB 2: ENQUIRY LOGS
            ================================================================ */}
        {activeTab === 'enquiries' && (
          <div className="mt-8 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="inline-flex flex-wrap border border-[#D6D2C8] bg-white p-1">
                {(['All', 'New', 'Contacted', 'Closed'] as const).map((status) => (
                  <button
                    key={status}
                    type="button"
                    onClick={() => setEnquiryFilter(status)}
                    className={`px-3.5 py-1.5 font-mono text-[11px] uppercase tracking-[0.12em] cursor-pointer ${
                      enquiryFilter === status
                        ? 'bg-[#0A0A0A] text-white'
                        : 'text-[#57575C] hover:text-[#0A0A0A]'
                    }`}
                  >
                    {status}
                  </button>
                ))}
              </div>

              <input
                type="search"
                value={enquirySearch}
                onChange={(e) => setEnquirySearch(e.target.value)}
                placeholder="Search by name, phone, email, or property..."
                className="w-full sm:w-80 border border-[#D6D2C8] bg-white px-3.5 py-2 text-sm focus:border-[#0A0A0A] focus:outline-none"
              />
            </div>

            {filteredEnquiries.length > 0 ? (
              <div className="grid gap-4">
                {filteredEnquiries.map((item) => (
                  <article
                    key={item.id}
                    className="border border-[#D6D2C8] bg-white p-5 sm:p-6 flex flex-col gap-4"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-4">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="bg-[#0A0A0A] px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-[0.12em] text-[#84C44C]">
                            {item.interestedIn} · {item.propertyType}
                          </span>
                          <span className="font-mono text-[11px] text-[#6E6E73]">
                            {new Date(item.createdAt).toLocaleString()}
                          </span>
                        </div>
                        <h3 className="mt-2 font-serif text-2xl text-[#0A0A0A]">{item.name}</h3>
                        <div className="mt-1 flex flex-wrap items-center gap-4 text-xs text-[#57575C]">
                          <a
                            href={`tel:${item.phone}`}
                            className="inline-flex items-center gap-1.5 hover:text-[#0A0A0A]"
                          >
                            <Phone className="h-3.5 w-3.5 text-[#4B7F1E]" aria-hidden="true" />
                            <span>{item.phone}</span>
                          </a>
                          <a
                            href={`mailto:${item.email}`}
                            className="inline-flex items-center gap-1.5 hover:text-[#0A0A0A]"
                          >
                            <Mail className="h-3.5 w-3.5 text-[#4B7F1E]" aria-hidden="true" />
                            <span>{item.email}</span>
                          </a>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <select
                          aria-label={`Status for ${item.name}`}
                          value={item.status}
                          onChange={(e) =>
                            handleEnquiryStatusChange(item.id, e.target.value as EnquiryStatus)
                          }
                          className="border border-[#D6D2C8] bg-[#F8F8F6] px-3 py-1.5 font-mono text-[11px] uppercase tracking-[0.1em] text-[#0A0A0A] focus:border-[#0A0A0A] focus:outline-none"
                        >
                          <option value="New">New</option>
                          <option value="Contacted">Contacted</option>
                          <option value="Closed">Closed</option>
                        </select>
                        <button
                          type="button"
                          onClick={() => handleDeleteEnquiry(item.id)}
                          aria-label={`Delete enquiry from ${item.name}`}
                          className="inline-flex h-8 w-8 items-center justify-center border border-[#D6D2C8] text-[#57575C] hover:border-red-600 hover:text-red-600 cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>

                    {item.message && (
                      <p className="border-t border-[#E2E2DD] pt-3 text-sm leading-relaxed text-[#3F3F44]">
                        {item.message}
                      </p>
                    )}
                  </article>
                ))}
              </div>
            ) : (
              <div className="border border-[#D6D2C8] bg-white p-12 text-center">
                <p className="font-mono text-xs uppercase tracking-[0.16em] text-[#4B7F1E]">
                  No Enquiries Logged Yet
                </p>
                <p className="mt-2 text-sm text-[#57575C]">
                  Whenever a visitor submits the consultation form on the homepage, their name,
                  contact details, and message will appear here automatically.
                </p>
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
