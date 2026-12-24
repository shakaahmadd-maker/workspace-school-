import { Camera, ChevronLeft, ChevronRight, Upload, X } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { EditorialImage } from '../../components/EditorialImage.tsx';
import { PageBanner } from '../../components/PageBanner.tsx';
import { PublicLayout } from '../../components/PublicLayout.tsx';
import { useAuth, usePageMeta } from '../../lib/auth.tsx';
import { resolvePublicMediaUrl } from '../../lib/media.ts';
import type { GalleryAlbumItem, GalleryPhotoItem } from '../../shared/types.ts';

interface FlatGalleryPhoto extends GalleryPhotoItem {
  albumTitle: string;
  albumCategory: string;
}

function formatEventDate(iso?: string): string {
  if (!iso) return '2026–2027 Session';
  const parsed = new Date(`${iso}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return iso;
  return parsed.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
}

export function GalleryPage() {
  usePageMeta(
    'Event Gallery | Cornerstone School',
    'Explore photography organized by Cornerstone School campus events — Sports Day, Science & Robotics Expo, Founders’ Day Convocation, Arts & Drama Festival, Debate & MUN, and Outdoor Expeditions.',
  );

  const { user } = useAuth();
  const [albums, setAlbums] = useState<GalleryAlbumItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeAlbumSlug, setActiveAlbumSlug] = useState<string>('ALL');
  const [lightboxPhotoId, setLightboxPhotoId] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetch('/api/public/gallery')
      .then((res) => (res.ok ? res.json() : { albums: [] }))
      .then((data: { albums: GalleryAlbumItem[] }) => {
        if (active) setAlbums(data.albums || []);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const totalPhotos = useMemo(
    () => albums.reduce((sum, album) => sum + album.items.length, 0),
    [albums],
  );

  const visibleAlbums = useMemo(
    () => (activeAlbumSlug === 'ALL' ? albums : albums.filter((a) => a.slug === activeAlbumSlug)),
    [albums, activeAlbumSlug],
  );

  const visiblePhotos = useMemo<FlatGalleryPhoto[]>(() => {
    return visibleAlbums.flatMap((album) =>
      album.items.map((item) => ({
        ...item,
        albumTitle: album.title,
        albumCategory: album.category,
      })),
    );
  }, [visibleAlbums]);

  const lightboxIdx = useMemo(() => {
    if (!lightboxPhotoId) return null;
    const found = visiblePhotos.findIndex((p) => p.id === lightboxPhotoId);
    return found >= 0 ? found : null;
  }, [lightboxPhotoId, visiblePhotos]);

  useEffect(() => {
    if (lightboxIdx === null || visiblePhotos.length === 0) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightboxPhotoId(null);
      if (e.key === 'ArrowRight') {
        const next = visiblePhotos[(lightboxIdx + 1) % visiblePhotos.length];
        if (next) setLightboxPhotoId(next.id);
      }
      if (e.key === 'ArrowLeft') {
        const prev = visiblePhotos[(lightboxIdx - 1 + visiblePhotos.length) % visiblePhotos.length];
        if (prev) setLightboxPhotoId(prev.id);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [lightboxIdx, visiblePhotos]);

  const activePhoto = lightboxIdx !== null ? visiblePhotos[lightboxIdx] : null;
  const isAdminUser = user?.role === 'SUPER_ADMIN' || user?.role === 'SUB_ADMIN';

  return (
    <PublicLayout>
      <PageBanner
        eyebrow="Campus Event Gallery"
        title="Moments from every major event across Cornerstone School."
        description="Explore photography organized by event—from Mountain & Nature Trail Expeditions and STEM Robotics Workshops to Active Farm Field Trips, Coach Journeys, Annual Fun Day, and Student Leadership."
        backgroundImage="/assets/aistudio/6007D555-8E34-4474-A78E-B2347803654C_8a46eeb7.webp"
      >
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-1.5 p-1 bg-[#132E54] border border-white/15 rounded-md">
            <button
              type="button"
              onClick={() => {
                setActiveAlbumSlug('ALL');
                setLightboxPhotoId(null);
              }}
              className={`px-3.5 py-2 text-xs font-medium rounded transition-colors cursor-pointer whitespace-nowrap tabular-nums ${
                activeAlbumSlug === 'ALL'
                  ? 'bg-[#F4B41A] text-[#002157] font-semibold'
                  : 'text-slate-200 hover:text-white'
              }`}
            >
              All Events ({totalPhotos})
            </button>
            {albums.map((album) => (
              <button
                key={album.id}
                type="button"
                onClick={() => {
                  setActiveAlbumSlug(album.slug);
                  setLightboxPhotoId(null);
                }}
                className={`px-3.5 py-2 text-xs font-medium rounded transition-colors cursor-pointer whitespace-nowrap tabular-nums ${
                  activeAlbumSlug === album.slug
                    ? 'bg-[#F4B41A] text-[#002157] font-semibold'
                    : 'text-slate-200 hover:text-white'
                }`}
              >
                {album.title.split('&')[0].trim()} ({album.items.length})
              </button>
            ))}
          </div>

          {isAdminUser && (
            <Link
              to="/admin/cms?tab=gallery"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-sm bg-white text-[#002157] hover:bg-[#F4B41A] text-xs font-semibold transition-colors whitespace-nowrap"
            >
              <Upload className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Upload Event Images</span>
            </Link>
          )}
        </div>
      </PageBanner>

      {/* Event Sections Directory Strip */}
      {!loading && albums.length > 0 && activeAlbumSlug === 'ALL' && (
        <div className="bg-[#F6F8FB] border-b border-[#DCE3EC]">
          <div className="max-w-7xl mx-auto px-6 py-4 flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-2 text-[#002157] font-semibold">
              <Camera className="w-4 h-4 text-[#8A6710]" aria-hidden="true" />
              <span className="tabular-nums">
                {albums.length} Event Sections · {totalPhotos} Photographs Archived
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[#475569]">
              {albums.map((album, idx) => (
                <a
                  key={album.id}
                  href={`#event-${album.slug}`}
                  className="hover:text-[#002157] hover:underline transition-colors"
                >
                  <span className="font-mono text-[#8A6710] mr-1 tabular-nums">
                    {String(idx + 1).padStart(2, '0')}.
                  </span>
                  {album.title.split('&')[0].trim()}
                </a>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Event-by-Event Sections */}
      <div className="max-w-7xl mx-auto px-6 py-16">
        {loading ? (
          <div className="space-y-12">
            {[1, 2].map((section) => (
              <div key={section} className="space-y-6">
                <div className="h-8 w-80 bg-[#E7EDF5] rounded" />
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <div key={n} className="aspect-[4/3] rounded-md bg-[#E7EDF5]" />
                  ))}
                </div>
              </div>
            ))}
          </div>
        ) : visibleAlbums.length === 0 ? (
          <div className="py-16 text-center space-y-2 border border-dashed border-[#CBD5E1] rounded-md">
            <p className="font-serif text-xl text-[#002157]">No event sections found.</p>
            <p className="text-sm text-[#475569]">
              Administrators can create event sections and upload photographs inside Website CMS.
            </p>
          </div>
        ) : (
          <div className="space-y-20">
            {visibleAlbums.map((album, sectionIndex) => {
              const [leadPhoto, ...restPhotos] = album.items;
              return (
                <section
                  key={album.id}
                  id={`event-${album.slug}`}
                  className={
                    sectionIndex > 0 ? 'pt-16 border-t border-[#DCE3EC] scroll-mt-24' : 'scroll-mt-24'
                  }
                >
                  {/* Clean Editorial Section Header */}
                  <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 mb-8">
                    <div className="space-y-2 max-w-3xl">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-[#475569]">
                        <span className="font-mono font-bold text-[#8A6710] tabular-nums">
                          {String(sectionIndex + 1).padStart(2, '0')}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="font-medium text-[#002157]">{album.category}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums">{formatEventDate(album.eventDate)}</span>
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums">
                          {album.items.length} {album.items.length === 1 ? 'Photograph' : 'Photographs'}
                        </span>
                      </div>
                      <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-[#002157] tracking-tight">
                        {album.title}
                      </h2>
                      <p className="text-sm text-[#475569] leading-relaxed">{album.description}</p>
                    </div>

                    {activeAlbumSlug === 'ALL' && (
                      <button
                        type="button"
                        onClick={() => setActiveAlbumSlug(album.slug)}
                        className="text-xs font-semibold text-[#002157] hover:text-[#CE1126] transition-colors shrink-0 self-start lg:self-end cursor-pointer"
                      >
                        Focus this event only →
                      </button>
                    )}
                  </div>

                  {/* Adaptive Editorial Layout: Wide Landscape Lead + Natural-Aspect Masonry Grid */}
                  {album.items.length === 0 ? (
                    <p className="p-8 text-center text-xs text-[#64748B] border border-dashed border-[#CBD5E1] rounded-md">
                      No photographs uploaded to this event section yet.
                    </p>
                  ) : (
                    <div className="space-y-6">
                      {/* Feature Lead Photograph (Wide Landscape Split Card) */}
                      {leadPhoto && (
                        <button
                          type="button"
                          onClick={() => setLightboxPhotoId(leadPhoto.id)}
                          className="group w-full text-left bg-white border border-[#DCE3EC] rounded-md overflow-hidden grid grid-cols-1 lg:grid-cols-12 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#002157] cursor-pointer hover:border-[#002157]/50 transition-colors"
                        >
                          <div className="lg:col-span-8 aspect-[16/10] sm:aspect-[16/9] lg:aspect-auto lg:min-h-[340px] lg:max-h-[430px] overflow-hidden bg-[#E7EDF5]">
                            <EditorialImage
                              src={leadPhoto.imageUrl}
                              alt={leadPhoto.title}
                              className="w-full h-full object-cover object-center transition-transform duration-300 group-hover:scale-[1.02]"
                            />
                          </div>
                          <div className="lg:col-span-4 p-6 sm:p-8 flex flex-col justify-between gap-4 bg-white">
                            <div className="space-y-3">
                              <div className="flex items-center gap-2 text-xs text-[#64748B]">
                                <span className="font-mono text-[#8A6710] font-semibold tabular-nums">
                                  Featured · Photo 01
                                </span>
                                <span aria-hidden="true">·</span>
                                <span className="font-mono tabular-nums">{leadPhoto.takenAt}</span>
                              </div>
                              <h3 className="font-serif text-xl sm:text-2xl font-semibold text-[#002157] group-hover:text-[#8A6710] transition-colors leading-snug">
                                {leadPhoto.title}
                              </h3>
                              <p className="text-sm text-[#475569] leading-relaxed">
                                {leadPhoto.caption}
                              </p>
                            </div>
                            <span className="text-xs font-semibold text-[#002157] group-hover:text-[#CE1126] transition-colors">
                              Open full-size photograph →
                            </span>
                          </div>
                        </button>
                      )}

                      {/* Natural-Aspect Masonry Grid for Portrait, Square & Landscape Photos */}
                      {restPhotos.length > 0 && (
                        <div className="columns-1 sm:columns-2 lg:columns-3 gap-6">
                          {restPhotos.map((photo, idx) => (
                            <button
                              key={photo.id}
                              type="button"
                              onClick={() => setLightboxPhotoId(photo.id)}
                              className="group break-inside-avoid mb-6 w-full text-left bg-white border border-[#DCE3EC] rounded-md overflow-hidden block focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#002157] cursor-pointer hover:border-[#002157]/50 transition-colors"
                            >
                              <div className="w-full overflow-hidden bg-[#E7EDF5]">
                                <img
                                  src={resolvePublicMediaUrl(photo.imageUrl)}
                                  alt={photo.title}
                                  loading="lazy"
                                  referrerPolicy="no-referrer"
                                  className="w-full h-auto max-h-[460px] object-cover object-top block transition-transform duration-300 group-hover:scale-[1.03]"
                                />
                              </div>
                              <div className="p-4 sm:p-5 space-y-1.5">
                                <div className="flex items-center gap-2 text-xs text-[#64748B]">
                                  <span className="font-mono text-[#8A6710] font-semibold tabular-nums">
                                    Photo {String(idx + 2).padStart(2, '0')}
                                  </span>
                                  <span aria-hidden="true">·</span>
                                  <span className="font-mono tabular-nums">{photo.takenAt}</span>
                                </div>
                                <h3 className="font-serif text-base sm:text-lg font-semibold text-[#002157] group-hover:text-[#8A6710] transition-colors">
                                  {photo.title}
                                </h3>
                                <p className="text-xs text-[#475569] leading-relaxed">
                                  {photo.caption}
                                </p>
                              </div>
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </section>
              );
            })}
          </div>
        )}
      </div>

      {/* Full-Screen Lightbox Viewer */}
      {activePhoto && lightboxIdx !== null && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={activePhoto.title}
          className="fixed inset-0 z-50 bg-[#002157]/92 flex items-center justify-center p-4 sm:p-8"
          onClick={() => setLightboxPhotoId(null)}
        >
          <div
            className="relative max-w-5xl w-full bg-white rounded-md overflow-hidden shadow-2xl border-t-4 border-[#F4B41A]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-6 py-4 bg-[#002157] text-white">
              <div className="text-xs text-slate-300 flex items-center gap-2">
                <span className="font-mono text-[#F4B41A] tabular-nums">
                  {lightboxIdx + 1} / {visiblePhotos.length}
                </span>
                <span aria-hidden="true">·</span>
                <span>{activePhoto.albumTitle}</span>
                <span aria-hidden="true">·</span>
                <span className="hidden sm:inline">{activePhoto.albumCategory}</span>
              </div>
              <button
                type="button"
                onClick={() => setLightboxPhotoId(null)}
                aria-label="Close lightbox"
                className="inline-flex items-center justify-center w-9 h-9 rounded hover:bg-white/10 text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="relative bg-[#071527] aspect-[16/10] max-h-[68vh] flex items-center justify-center">
              <img
                src={resolvePublicMediaUrl(activePhoto.imageUrl)}
                alt={activePhoto.title}
                referrerPolicy="no-referrer"
                className="w-full h-full object-contain"
              />

              {visiblePhotos.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      const prev =
                        visiblePhotos[(lightboxIdx - 1 + visiblePhotos.length) % visiblePhotos.length];
                      if (prev) setLightboxPhotoId(prev.id);
                    }}
                    aria-label="Previous photograph"
                    className="absolute left-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-white/95 text-[#002157] hover:bg-[#F4B41A] flex items-center justify-center shadow cursor-pointer transition-colors"
                  >
                    <ChevronLeft className="w-5 h-5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const next = visiblePhotos[(lightboxIdx + 1) % visiblePhotos.length];
                      if (next) setLightboxPhotoId(next.id);
                    }}
                    aria-label="Next photograph"
                    className="absolute right-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-white/95 text-[#002157] hover:bg-[#F4B41A] flex items-center justify-center shadow cursor-pointer transition-colors"
                  >
                    <ChevronRight className="w-5 h-5" />
                  </button>
                </>
              )}
            </div>

            <div className="px-6 py-5 bg-white flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="font-serif text-xl font-semibold text-[#002157]">
                  {activePhoto.title}
                </h3>
                <p className="text-sm text-[#475569] mt-1">{activePhoto.caption}</p>
              </div>
              <span className="font-mono text-xs text-[#64748B] tabular-nums shrink-0">
                {activePhoto.takenAt}
              </span>
            </div>
          </div>
        </div>
      )}
    </PublicLayout>
  );
}
