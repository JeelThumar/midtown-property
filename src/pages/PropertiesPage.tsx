import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowLeft, ArrowUpRight, Check, Layers, MapPin, Plus } from 'lucide-react';
import { getPropertyImages, type PropertyItem } from '../data/midtownData';
import type { InquiryPrefill } from '../components/ContactSection';
import { PropertyPhotoSlider } from '../components/PropertyPhotoSlider';

type PropertyCategoryTab = 'All' | 'Residential' | 'Commercial' | 'Land & Plots';

const CATEGORY_TABS: { key: PropertyCategoryTab; label: string }[] = [
  { key: 'All', label: 'All' },
  { key: 'Residential', label: 'Residential' },
  { key: 'Commercial', label: 'Business' },
  { key: 'Land & Plots', label: 'Land / Plot' },
];

interface PropertiesPageProps {
  properties: PropertyItem[];
  shortlistIds: string[];
  onToggleShortlist: (id: string) => void;
  onClearShortlist: () => void;
  onSelectProperty: (property: PropertyItem) => void;
  onRequestConsultation: (prefill: Omit<InquiryPrefill, 'key'>) => void;
}

export function PropertiesPage({
  properties,
  shortlistIds,
  onToggleShortlist,
  onClearShortlist,
  onSelectProperty,
  onRequestConsultation,
}: PropertiesPageProps) {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialParam = searchParams.get('category') as PropertyCategoryTab | null;
  const validInitial =
    initialParam && CATEGORY_TABS.some((t) => t.key === initialParam) ? initialParam : 'All';

  const [activeTab, setActiveTab] = useState<PropertyCategoryTab>(validInitial);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  useEffect(() => {
    if (initialParam && CATEGORY_TABS.some((t) => t.key === initialParam)) {
      setActiveTab(initialParam);
    }
  }, [initialParam]);

  const handleTabChange = (tab: PropertyCategoryTab) => {
    setActiveTab(tab);
    if (tab === 'All') {
      setSearchParams({});
    } else {
      setSearchParams({ category: tab });
    }
  };

  const categoryCounts = useMemo(() => {
    return {
      All: properties.length,
      Residential: properties.filter((p) => p.category === 'Residential').length,
      Commercial: properties.filter((p) => p.category === 'Commercial').length,
      'Land & Plots': properties.filter((p) => p.category === 'Land & Plots').length,
    };
  }, [properties]);

  const filteredProperties = useMemo(() => {
    if (activeTab === 'All') return properties;
    return properties.filter((p) => p.category === activeTab);
  }, [activeTab, properties]);

  const shortlistedNames = useMemo(
    () =>
      properties.filter((p) => shortlistIds.includes(p.id)).map((p) => p.name),
    [shortlistIds, properties],
  );

  return (
    <section className="bg-[#0A0A0A] pt-32 pb-24 sm:pt-36 sm:pb-32 text-white min-h-[85vh]">
      <div className="mx-auto max-w-[1440px] px-5 sm:px-8 lg:px-12">
        {/* Top Return Breadcrumb */}
        <div className="mb-8">
          <Link
            to="/"
            className="inline-flex items-center gap-2 border border-white/20 bg-[#121214] px-4 py-2 font-mono text-[11px] uppercase tracking-[0.14em] text-white/80 hover:border-[#84C44C] hover:text-[#84C44C] transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Back to Home</span>
          </Link>
        </div>

        {/* Header + Category Filter Tabs */}
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between mb-12 pb-8 border-b border-white/15">
          <div>
            <p className="font-mono text-xs uppercase tracking-[0.2em] text-[#84C44C]">
              Complete Portfolio Directory
            </p>
            <h1 className="mt-4 font-serif text-4xl sm:text-6xl font-normal leading-[1.03] tracking-tight text-white">
              All Ahmedabad{' '}
              <span className="italic text-[#84C44C]">properties.</span>
            </h1>
            <p className="mt-4 max-w-2xl text-sm sm:text-base leading-relaxed text-white/70">
              Explore our full collection of RERA-verified residential landmarks, commercial
              towers, and vetted land &amp; plot mandates across Ahmedabad and Gujarat.
            </p>
          </div>

          <div
            className="grid grid-cols-2 sm:inline-flex sm:flex-nowrap shrink-0 border border-white/15 bg-[#121214] p-1 self-start lg:self-end"
            role="group"
            aria-label="Filter all properties by category"
          >
            {CATEGORY_TABS.map((tab) => {
              const active = activeTab === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => handleTabChange(tab.key)}
                  aria-pressed={active}
                  className={`whitespace-nowrap px-3 sm:px-4 py-2 text-[11px] sm:text-xs font-semibold uppercase tracking-[0.1em] sm:tracking-[0.12em] transition-colors cursor-pointer ${
                    active
                      ? 'bg-white text-[#0A0A0A]'
                      : 'text-white/70 hover:text-white'
                  }`}
                >
                  {tab.label}{' '}
                  <span className={active ? 'text-[#4B7F1E]' : 'text-white/45'}>
                    ({categoryCounts[tab.key]})
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Property Cards Grid */}
        {filteredProperties.length > 0 ? (
          <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-3">
            {filteredProperties.map((prop) => {
              const isSaved = shortlistIds.includes(prop.id);
              return (
                <article
                  key={prop.id}
                  className="group flex flex-col justify-between border border-white/15 bg-[#121214] overflow-hidden"
                >
                  <div>
                    <div className="relative aspect-[16/10] overflow-hidden bg-[#18181b]">
                      <PropertyPhotoSlider
                        images={getPropertyImages(prop)}
                        altBase={`${prop.name} — ${prop.location}`}
                        className="h-full w-full"
                        imgClassName="group-hover:scale-[1.04]"
                      />
                      {prop.availability && (
                        <span className="pointer-events-none absolute left-4 top-4 bg-[#0A0A0A]/85 px-3 py-1 font-mono text-[10px] uppercase tracking-[0.14em] text-[#84C44C]">
                          {prop.availability}
                        </span>
                      )}
                      {prop.imageNote && (
                        <span className="pointer-events-none absolute bottom-2 left-2 right-2 bg-[#0A0A0A]/80 px-2.5 py-1 text-[10px] text-white/75">
                          {prop.imageNote}
                        </span>
                      )}
                    </div>

                    <div className="p-6 sm:p-7">
                      <div className="flex items-start justify-between gap-4">
                        <div>
                          <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#84C44C]">
                            {prop.category} · {prop.propertyType}
                          </p>
                          <h2 className="mt-2 font-serif text-2xl sm:text-3xl text-white">
                            {prop.name}
                          </h2>
                          <p className="mt-1 flex items-center gap-1.5 text-xs text-white/65">
                            <MapPin className="h-3.5 w-3.5 text-[#84C44C] shrink-0" aria-hidden="true" />
                            <span>{prop.location}</span>
                          </p>
                        </div>
                      </div>

                      {prop.price && (
                        <p className="mt-4 font-mono text-sm font-medium text-[#84C44C]">
                          {prop.price}
                        </p>
                      )}

                      <p className="mt-3 text-xs leading-relaxed text-white/70 line-clamp-3">
                        {prop.summary}
                      </p>

                      <dl className="mt-5 grid grid-cols-2 gap-4 border-t border-white/10 pt-4 text-xs">
                        <div>
                          <dt className="font-mono text-[10px] uppercase tracking-[0.12em] text-white/45">
                            Configuration
                          </dt>
                          <dd className="mt-1 text-white/90">{prop.configuration}</dd>
                        </div>
                        <div>
                          <dt className="font-mono text-[10px] uppercase tracking-[0.12em] text-white/45">
                            Area
                          </dt>
                          <dd className="mt-1 text-white/90">{prop.area}</dd>
                        </div>
                      </dl>
                    </div>
                  </div>

                  <div className="px-6 pb-6 sm:px-7 sm:pb-7 flex gap-2.5">
                    <button
                      type="button"
                      onClick={() => onSelectProperty(prop)}
                      className="inline-flex flex-1 items-center justify-between gap-2 whitespace-nowrap border border-white/25 px-5 py-3 text-xs font-semibold uppercase tracking-[0.12em] text-white hover:border-[#84C44C] hover:text-[#84C44C] transition-colors cursor-pointer"
                    >
                      <span>Explore Property</span>
                      <ArrowUpRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onToggleShortlist(prop.id)}
                      aria-pressed={isSaved}
                      aria-label={
                        isSaved
                          ? `Remove ${prop.name} from shortlist`
                          : `Add ${prop.name} to shortlist`
                      }
                      className={`inline-flex items-center justify-center border px-3.5 py-3 font-mono text-[11px] uppercase transition-colors cursor-pointer ${
                        isSaved
                          ? 'border-[#84C44C] bg-[#84C44C]/15 text-[#84C44C]'
                          : 'border-white/20 text-white/75 hover:border-white'
                      }`}
                    >
                      {isSaved ? <Check className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          <div className="border border-white/15 bg-[#121214] p-10 sm:p-14 text-center">
            <p className="font-mono text-xs uppercase tracking-[0.18em] text-[#84C44C]">
              Off-Market &amp; Bespoke Mandates
            </p>
            <h2 className="mt-3 font-serif text-3xl sm:text-4xl text-white">
              {activeTab} opportunities are shared privately on request.
            </h2>
            <p className="mx-auto mt-3 max-w-xl text-sm text-white/70 leading-relaxed">
              Many NA plots, agricultural estates, and plotted developments are curated privately
              for title clarity. Share your size, corridor, and budget requirements with our
              advisory desk.
            </p>
            <button
              type="button"
              onClick={() =>
                onRequestConsultation({
                  interestedIn: 'Buy',
                  propertyType: activeTab === 'All' ? 'Residential' : activeTab,
                  message: `I would like to explore ${activeTab} opportunities in Ahmedabad & Gujarat.`,
                })
              }
              className="mt-7 inline-flex items-center gap-2 bg-[#84C44C] px-6 py-3.5 text-xs font-semibold uppercase tracking-[0.14em] text-[#0A0A0A] hover:bg-white transition-colors cursor-pointer"
            >
              <span>Request Private {activeTab} Dossier</span>
              <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        )}

        {/* Interactive Shortlist Bar */}
        {shortlistedNames.length > 0 && (
          <div className="mt-14 border border-[#84C44C]/50 bg-[#141416] p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="flex items-start gap-3">
              <Layers className="mt-0.5 h-5 w-5 text-[#84C44C] shrink-0" aria-hidden="true" />
              <div>
                <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#84C44C]">
                  Your Curated Shortlist ({shortlistedNames.length})
                </p>
                <p className="mt-1 text-sm text-white/90">
                  {shortlistedNames.join(' · ')}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={onClearShortlist}
                className="px-3 py-2 font-mono text-[11px] uppercase tracking-[0.12em] text-white/60 hover:text-white cursor-pointer"
              >
                Clear
              </button>
              <button
                type="button"
                onClick={() =>
                  onRequestConsultation({
                    interestedIn: 'Buy',
                    propertyType: 'Residential',
                    message: `I would like floor plans, availability, and site visit scheduling for my shortlisted properties: ${shortlistedNames.join(', ')}.`,
                  })
                }
                className="inline-flex items-center gap-2 bg-[#84C44C] px-5 py-3 text-xs font-semibold uppercase tracking-[0.14em] text-[#0A0A0A] hover:bg-white transition-colors cursor-pointer"
              >
                <span>Request Combined Dossier</span>
                <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
