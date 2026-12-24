import {
  Camera,
  ExternalLink,
  FolderPlus,
  ImagePlus,
  Plus,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  AdminLoadingSkeleton,
  hasModuleAccess,
  ModuleAccessDenied,
} from '../../components/admin/AdminPrimitives.tsx';
import { useToast } from '../../components/ToastProvider.tsx';
import { WorkspaceShell } from '../../components/WorkspaceShell.tsx';
import { useAuth, usePageMeta } from '../../lib/auth.tsx';
import { CAMPUS_MEDIA, EVENT_MEDIA, resolvePublicMediaUrl } from '../../lib/media.ts';
import type {
  AchievementCategory,
  AchievementItem,
  AnnouncementItem,
  BlogPostItem,
  GalleryAlbumItem,
} from '../../shared/types.ts';

interface CmsPayload {
  blogPosts: BlogPostItem[];
  galleryAlbums: GalleryAlbumItem[];
  achievements: AchievementItem[];
  announcements: AnnouncementItem[];
}

const IMAGE_PRESETS = [
  { label: 'Annual Sports Day Track', url: '/src/assets/images/event_sports_day_1798111477083.jpg' },
  { label: 'Science & Robotics Expo', url: '/src/assets/images/event_science_expo_1798111478720.jpg' },
  { label: 'Founders’ Day Convocation', url: '/src/assets/images/event_founders_convocation_1798111479017.jpg' },
  { label: 'Arts, Music & Drama Festival', url: '/src/assets/images/event_arts_drama_1798111479533.jpg' },
  { label: 'Debate & Model UN Hall', url: '/src/assets/images/event_debate_mun_1798111482350.jpg' },
  { label: 'Outdoor Field Expedition', url: '/src/assets/images/event_field_trip_1798111481736.jpg' },
  { label: 'Campus Courtyard', url: '/src/assets/images/campus_hero_architecture_1798102095148.jpg' },
  { label: 'Science & Robotics Lab', url: '/src/assets/images/science_innovation_lab_1798102096442.jpg' },
  { label: 'Archival Library Hall', url: '/src/assets/images/library_reading_hall_1798102097597.jpg' },
  { label: 'Sports Complex & Track', url: '/src/assets/images/sports_athletics_complex_1798102098255.jpg' },
  { label: 'Fine Arts Atelier', url: '/src/assets/images/arts_auditorium_studio_1798102099691.jpg' },
];

type CmsTab = 'blogs' | 'gallery' | 'achievements' | 'announcements';

export function AdminCmsPage() {
  usePageMeta('Public Website CMS & Event Gallery | Cornerstone School ERP');
  const { user, apiFetch } = useAuth();
  const { pushToast } = useToast();
  const [searchParams, setSearchParams] = useSearchParams();

  const canRead = hasModuleAccess(user, 'CMS', 'read');
  const canWrite = hasModuleAccess(user, 'CMS', 'write');
  const canDelete = hasModuleAccess(user, 'CMS', 'delete');

  const initialTab = ((): CmsTab => {
    const q = searchParams.get('tab');
    if (q === 'gallery' || q === 'achievements' || q === 'announcements' || q === 'blogs') {
      return q;
    }
    return 'gallery';
  })();

  const [data, setData] = useState<CmsPayload | null>(null);
  const [tab, setTab] = useState<CmsTab>(initialTab);

  // Sync tab when URL query changes (e.g. clicking sidebar "Event Gallery Upload")
  useEffect(() => {
    const q = searchParams.get('tab');
    if (q === 'gallery' || q === 'achievements' || q === 'announcements' || q === 'blogs') {
      setTab(q);
    }
  }, [searchParams]);

  const handleTabChange = (next: CmsTab) => {
    setTab(next);
    setSearchParams({ tab: next }, { replace: true });
  };

  // Blog Form
  const [blogForm, setBlogForm] = useState({
    title: '',
    excerpt: '',
    content: '',
    category: 'Academics',
    authorName: user?.fullName || 'Office of Academic Affairs',
    authorRole: 'School Administration',
    coverImage: CAMPUS_MEDIA.heroCourtyard as string,
    isFeatured: false,
  });

  // Event Gallery Upload & Album Management state
  const [selectedAlbumFilter, setSelectedAlbumFilter] = useState<string>('ALL');
  const [uploadAlbumId, setUploadAlbumId] = useState<string>('');
  const [uploadTitle, setUploadTitle] = useState('');
  const [uploadCaption, setUploadCaption] = useState('');
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [previewUrls, setPreviewUrls] = useState<string[]>([]);
  const [uploadingImages, setUploadingImages] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // New Event Section Form
  const [showNewAlbumForm, setShowNewAlbumForm] = useState(false);
  const [newAlbumForm, setNewAlbumForm] = useState({
    title: '',
    category: 'Campus Event',
    eventDate: new Date().toISOString().slice(0, 10),
    description: '',
  });
  const [creatingAlbum, setCreatingAlbum] = useState(false);

  // Preset Quick-Add fallback
  const [presetOpen, setPresetOpen] = useState(false);
  const [galleryPresetForm, setGalleryPresetForm] = useState({
    albumId: '',
    title: '',
    caption: '',
    imageUrl: IMAGE_PRESETS[0].url,
  });

  // Achievement & Announcement Forms
  const [achForm, setAchForm] = useState({
    title: '',
    recipientName: '',
    category: 'ACADEMIC' as AchievementCategory,
    year: 2026,
    awardLevel: 'National Distinction',
    summary: '',
    imageUrl: EVENT_MEDIA.scienceExpo as string,
    isHighlighted: true,
  });

  const [annForm, setAnnForm] = useState({
    title: '',
    body: '',
    category: 'Admissions',
    targetRole: 'ALL',
    isPinned: false,
  });

  const loadData = useCallback(async () => {
    if (!canRead) return;
    const res = await apiFetch('/api/admin/cms');
    if (res.ok) {
      const json = (await res.json()) as CmsPayload;
      setData(json);
      if (json.galleryAlbums[0]) {
        setUploadAlbumId((prev) =>
          prev && json.galleryAlbums.some((a) => a.id === prev) ? prev : json.galleryAlbums[0].id,
        );
        setGalleryPresetForm((prev) => ({
          ...prev,
          albumId:
            prev.albumId && json.galleryAlbums.some((a) => a.id === prev.albumId)
              ? prev.albumId
              : json.galleryAlbums[0].id,
        }));
      }
    }
  }, [apiFetch, canRead]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  // Clean up Object URLs when selectedFiles change
  useEffect(() => {
    const urls = selectedFiles.map((file) => URL.createObjectURL(file));
    setPreviewUrls(urls);
    return () => {
      urls.forEach((u) => URL.revokeObjectURL(u));
    };
  }, [selectedFiles]);

  const appendImageFiles = (files: FileList | File[]) => {
    const incoming = Array.from(files).filter((f) => /^image\/(png|jpeg|jpg|webp|gif)$/i.test(f.type));
    if (incoming.length === 0) {
      pushToast({
        tone: 'error',
        title: 'Unsupported file type',
        description: 'Please select PNG, JPG, WEBP, or GIF image files.',
      });
      return;
    }
    setSelectedFiles((prev) => [...prev, ...incoming].slice(0, 10));
  };

  const handleUploadEventImages = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!uploadAlbumId) {
      pushToast({ tone: 'error', title: 'Select an event section first.' });
      return;
    }
    if (selectedFiles.length === 0) {
      pushToast({ tone: 'error', title: 'Choose at least one image file to upload.' });
      return;
    }
    setUploadingImages(true);
    try {
      const fd = new FormData();
      fd.append('albumId', uploadAlbumId);
      if (uploadTitle.trim()) fd.append('title', uploadTitle.trim());
      if (uploadCaption.trim()) fd.append('caption', uploadCaption.trim());
      selectedFiles.forEach((file) => fd.append('images', file));

      const res = await apiFetch('/api/admin/cms/gallery/upload', {
        method: 'POST',
        body: fd,
      });
      const json = (await res.json()) as { uploadedCount?: number; error?: string };
      if (!res.ok) throw new Error(json.error || 'Image upload failed.');

      pushToast({
        tone: 'success',
        title: `Uploaded ${json.uploadedCount || selectedFiles.length} event image(s)`,
        description: 'Live immediately on the public Event Gallery page.',
      });
      setSelectedFiles([]);
      setUploadTitle('');
      setUploadCaption('');
      await loadData();
    } catch (err) {
      pushToast({
        tone: 'error',
        title: 'Upload failed',
        description: err instanceof Error ? err.message : 'Unable to upload images.',
      });
    } finally {
      setUploadingImages(false);
    }
  };

  const handleCreateEventAlbum = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreatingAlbum(true);
    try {
      const res = await apiFetch('/api/admin/cms/gallery/albums', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newAlbumForm),
      });
      const json = (await res.json()) as { album?: GalleryAlbumItem; error?: string };
      if (!res.ok || !json.album) throw new Error(json.error || 'Could not create event section.');
      pushToast({
        tone: 'success',
        title: `Event section "${json.album.title}" created`,
        description: 'You can now upload photos directly into this section.',
      });
      setUploadAlbumId(json.album.id);
      setNewAlbumForm({
        title: '',
        category: 'Campus Event',
        eventDate: new Date().toISOString().slice(0, 10),
        description: '',
      });
      setShowNewAlbumForm(false);
      await loadData();
    } catch (err) {
      pushToast({
        tone: 'error',
        title: 'Could not create event section',
        description: err instanceof Error ? err.message : 'Failed.',
      });
    } finally {
      setCreatingAlbum(false);
    }
  };

  const handleCreate = async (
    e: React.FormEvent,
    endpoint: string,
    payload: unknown,
    label: string,
    onSuccess: () => void,
  ) => {
    e.preventDefault();
    const res = await apiFetch(endpoint, { method: 'POST', body: JSON.stringify(payload) });
    const body = (await res.json()) as { error?: string };
    if (!res.ok) {
      pushToast({ tone: 'error', title: `Could not publish ${label}`, description: body.error });
      return;
    }
    pushToast({
      tone: 'success',
      title: `${label} published live`,
      description: 'Changes are immediately visible on the public Cornerstone website.',
    });
    onSuccess();
    await loadData();
  };

  const handleDelete = async (endpoint: string, label: string) => {
    const res = await apiFetch(endpoint, { method: 'DELETE' });
    const body = (await res.json()) as { error?: string };
    if (!res.ok) {
      pushToast({ tone: 'error', title: 'Delete failed', description: body.error });
      return;
    }
    pushToast({ tone: 'info', title: `${label} removed` });
    await loadData();
  };

  const totalGalleryImages = useMemo(
    () => (data ? data.galleryAlbums.reduce((s, a) => s + a.items.length, 0) : 0),
    [data],
  );

  const visibleAlbums = useMemo(() => {
    if (!data) return [];
    if (selectedAlbumFilter === 'ALL') return data.galleryAlbums;
    return data.galleryAlbums.filter((a) => a.id === selectedAlbumFilter);
  }, [data, selectedAlbumFilter]);

  return (
    <WorkspaceShell sectionTitle="Public Website CMS & Event Gallery" breadcrumb="Admin ERP / Website CMS">
      {!canRead ? (
        <ModuleAccessDenied moduleName="Public Website CMS" />
      ) : !data ? (
        <AdminLoadingSkeleton rows={6} />
      ) : (
        <div className="space-y-6">
          {/* CMS Top Tabs + Live Public Gallery Link */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#DCE3EC] pb-3">
            <div className="flex flex-wrap gap-2">
              {[
                {
                  id: 'gallery',
                  label: `Event Gallery & Uploads (${totalGalleryImages})`,
                },
                { id: 'blogs', label: `Journal & Blog (${data.blogPosts.length})` },
                { id: 'achievements', label: `Hall of Fame (${data.achievements.length})` },
                { id: 'announcements', label: `Announcements (${data.announcements.length})` },
              ].map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => handleTabChange(t.id as CmsTab)}
                  className={`px-4 py-2 text-xs font-semibold rounded cursor-pointer tabular-nums ${
                    tab === t.id
                      ? 'bg-[#002157] text-white'
                      : 'bg-white border border-[#DCE3EC] text-[#002157] hover:bg-[#EEF2F7]'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            <Link
              to="/gallery"
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded border border-[#002157] text-[#002157] hover:bg-[#EEF2F7]"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span>View Public Event Gallery</span>
            </Link>
          </div>

          {/* ================================================================ */}
          {/* TAB 1: EVENT GALLERY & IMAGE UPLOADER                            */}
          {/* ================================================================ */}
          {tab === 'gallery' && (
            <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
              {/* Left 5 Cols: Real File Uploader + Create Event Section */}
              {canWrite && (
                <div className="xl:col-span-5 space-y-5">
                  {/* Direct Multi-Image Upload Form */}
                  <form
                    onSubmit={handleUploadEventImages}
                    className="bg-white border border-[#DCE3EC] rounded-lg p-5 space-y-4 text-xs"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <h2 className="font-serif text-lg font-semibold text-[#002157] flex items-center gap-2">
                          <Upload className="w-4 h-4 text-[#8A6710]" />
                          <span>Upload Event Images</span>
                        </h2>
                        <p className="text-[11px] text-[#64748B] mt-0.5">
                          Upload up to 10 photos at once (PNG, JPG, WEBP · max 8MB each). Stored in persistent uploads volume.
                        </p>
                      </div>
                    </div>

                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <label className="font-semibold text-[#002157]">
                          Target Event Section *
                        </label>
                        <button
                          type="button"
                          onClick={() => setShowNewAlbumForm((v) => !v)}
                          className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#8A6710] hover:text-[#002157] cursor-pointer"
                        >
                          <FolderPlus className="w-3.5 h-3.5" />
                          <span>{showNewAlbumForm ? 'Close New Event' : '+ New Event Section'}</span>
                        </button>
                      </div>
                      <select
                        required
                        value={uploadAlbumId}
                        onChange={(e) => setUploadAlbumId(e.target.value)}
                        className="w-full px-3 py-2 border border-[#DCE3EC] rounded bg-white text-[#002157] font-medium"
                      >
                        {data.galleryAlbums.map((a) => (
                          <option key={a.id} value={a.id}>
                            {a.title} ({a.items.length} photos)
                          </option>
                        ))}
                      </select>
                    </div>

                    {/* Drag-and-Drop / Click File Picker */}
                    <div
                      onDragOver={(e) => {
                        e.preventDefault();
                        setDragActive(true);
                      }}
                      onDragLeave={() => setDragActive(false)}
                      onDrop={(e) => {
                        e.preventDefault();
                        setDragActive(false);
                        if (e.dataTransfer.files?.length) {
                          appendImageFiles(e.dataTransfer.files);
                        }
                      }}
                      onClick={() => fileInputRef.current?.click()}
                      className={`border-2 border-dashed rounded-lg p-5 text-center cursor-pointer transition-colors ${
                        dragActive
                          ? 'border-[#002157] bg-[#EEF2F7]'
                          : 'border-[#CBD5E1] bg-[#F8FAFC] hover:border-[#002157]'
                      }`}
                    >
                      <input
                        ref={fileInputRef}
                        type="file"
                        accept="image/png,image/jpeg,image/webp,image/gif"
                        multiple
                        onChange={(e) => {
                          if (e.target.files?.length) appendImageFiles(e.target.files);
                          e.target.value = '';
                        }}
                        className="hidden"
                      />
                      <ImagePlus className="w-7 h-7 text-[#002157] mx-auto mb-2" />
                      <p className="font-semibold text-[#002157]">
                        Drop event photos here or click to browse
                      </p>
                      <p className="text-[11px] text-[#64748B] mt-1">
                        Supports batch upload (up to 10 images) · JPG, PNG, WEBP
                      </p>
                    </div>

                    {/* Selected Files Live Thumbnail Previews */}
                    {selectedFiles.length > 0 && (
                      <div className="space-y-2">
                        <div className="flex items-center justify-between text-[11px] text-[#475569]">
                          <span className="font-semibold text-[#002157] tabular-nums">
                            {selectedFiles.length} image(s) ready to upload
                          </span>
                          <button
                            type="button"
                            onClick={() => setSelectedFiles([])}
                            className="text-[#991B1B] hover:underline cursor-pointer"
                          >
                            Clear all
                          </button>
                        </div>
                        <div className="grid grid-cols-3 gap-2">
                          {selectedFiles.map((file, idx) => (
                            <div
                              key={`${file.name}-${idx}`}
                              className="relative rounded border border-[#DCE3EC] overflow-hidden bg-[#F8FAFC] aspect-[4/3]"
                            >
                              {previewUrls[idx] && (
                                <img
                                  src={previewUrls[idx]}
                                  alt={file.name}
                                  className="w-full h-full object-cover"
                                />
                              )}
                              <button
                                type="button"
                                onClick={(ev) => {
                                  ev.stopPropagation();
                                  setSelectedFiles((prev) => prev.filter((_, i) => i !== idx));
                                }}
                                aria-label={`Remove ${file.name}`}
                                className="absolute top-1 right-1 w-5 h-5 rounded-full bg-[#002157]/85 text-white flex items-center justify-center hover:bg-[#CE1126] cursor-pointer"
                              >
                                <X className="w-3 h-3" />
                              </button>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    <div className="space-y-2.5">
                      <div>
                        <label className="block font-semibold text-[#475569] mb-1">
                          Photo Title (optional — auto-uses filename if blank)
                        </label>
                        <input
                          type="text"
                          value={uploadTitle}
                          onChange={(e) => setUploadTitle(e.target.value)}
                          placeholder="e.g. Senior Relay Medal Ceremony"
                          className="w-full px-3 py-2 border border-[#DCE3EC] rounded"
                        />
                      </div>
                      <div>
                        <label className="block font-semibold text-[#475569] mb-1">
                          Caption / Event Note (optional)
                        </label>
                        <textarea
                          rows={2}
                          value={uploadCaption}
                          onChange={(e) => setUploadCaption(e.target.value)}
                          placeholder="Brief description shown beneath the photograph on the Event Gallery..."
                          className="w-full px-3 py-2 border border-[#DCE3EC] rounded"
                        />
                      </div>
                    </div>

                    <button
                      type="submit"
                      disabled={uploadingImages || selectedFiles.length === 0}
                      className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded bg-[#002157] text-white font-semibold hover:bg-[#0B2D6B] cursor-pointer disabled:opacity-50"
                    >
                      <Upload className="w-4 h-4 text-[#F4B41A]" />
                      <span>
                        {uploadingImages
                          ? 'Uploading to Event Gallery...'
                          : `Upload ${selectedFiles.length || ''} Image${selectedFiles.length === 1 ? '' : 's'} to Event`}
                      </span>
                    </button>
                  </form>

                  {/* Collapsible Create New Event Section Form */}
                  {showNewAlbumForm && (
                    <form
                      onSubmit={handleCreateEventAlbum}
                      className="bg-white border border-[#002157] rounded-lg p-5 space-y-3 text-xs"
                    >
                      <div className="flex items-center justify-between">
                        <h3 className="font-serif text-base font-semibold text-[#002157]">
                          Create New Event Section
                        </h3>
                        <button
                          type="button"
                          onClick={() => setShowNewAlbumForm(false)}
                          className="p-1 text-[#64748B] hover:text-[#002157] cursor-pointer"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                      <input
                        required
                        placeholder="Event Title (e.g. Winter Robotics Invitational 2026)"
                        value={newAlbumForm.title}
                        onChange={(e) => setNewAlbumForm({ ...newAlbumForm, title: e.target.value })}
                        className="w-full px-3 py-2 border border-[#DCE3EC] rounded"
                      />
                      <div className="grid grid-cols-2 gap-2.5">
                        <input
                          required
                          placeholder="Category (e.g. STEM, Sports)"
                          value={newAlbumForm.category}
                          onChange={(e) =>
                            setNewAlbumForm({ ...newAlbumForm, category: e.target.value })
                          }
                          className="px-3 py-2 border border-[#DCE3EC] rounded"
                        />
                        <input
                          type="date"
                          required
                          value={newAlbumForm.eventDate}
                          onChange={(e) =>
                            setNewAlbumForm({ ...newAlbumForm, eventDate: e.target.value })
                          }
                          className="px-3 py-2 border border-[#DCE3EC] rounded font-mono"
                        />
                      </div>
                      <textarea
                        required
                        rows={2}
                        placeholder="Short event summary shown at the top of this event section..."
                        value={newAlbumForm.description}
                        onChange={(e) =>
                          setNewAlbumForm({ ...newAlbumForm, description: e.target.value })
                        }
                        className="w-full px-3 py-2 border border-[#DCE3EC] rounded"
                      />
                      <button
                        type="submit"
                        disabled={creatingAlbum}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded bg-[#002157] text-white font-semibold cursor-pointer disabled:opacity-60"
                      >
                        <FolderPlus className="w-3.5 h-3.5 text-[#F4B41A]" />
                        <span>{creatingAlbum ? 'Creating...' : 'Create Event Section'}</span>
                      </button>
                    </form>
                  )}

                  {/* Quick-Add from Stock Campus Library */}
                  <div className="bg-white border border-[#DCE3EC] rounded-lg p-4 text-xs">
                    <button
                      type="button"
                      onClick={() => setPresetOpen((v) => !v)}
                      className="w-full flex items-center justify-between font-semibold text-[#002157] cursor-pointer"
                    >
                      <span>Or Add from Built-In Campus Stock Library</span>
                      <span className="text-[#8A6710]">{presetOpen ? 'Hide' : 'Expand'}</span>
                    </button>
                    {presetOpen && (
                      <form
                        onSubmit={(e) =>
                          void handleCreate(
                            e,
                            '/api/admin/cms/gallery',
                            galleryPresetForm,
                            'Gallery photo',
                            () => setGalleryPresetForm((f) => ({ ...f, title: '', caption: '' })),
                          )
                        }
                        className="mt-3 pt-3 border-t border-[#EEF2F7] space-y-2.5"
                      >
                        <select
                          value={galleryPresetForm.albumId}
                          onChange={(e) =>
                            setGalleryPresetForm({ ...galleryPresetForm, albumId: e.target.value })
                          }
                          className="w-full px-2.5 py-2 border border-[#DCE3EC] rounded bg-white"
                        >
                          {data.galleryAlbums.map((a) => (
                            <option key={a.id} value={a.id}>
                              {a.title}
                            </option>
                          ))}
                        </select>
                        <input
                          required
                          placeholder="Photo title"
                          value={galleryPresetForm.title}
                          onChange={(e) =>
                            setGalleryPresetForm({ ...galleryPresetForm, title: e.target.value })
                          }
                          className="w-full px-3 py-2 border border-[#DCE3EC] rounded"
                        />
                        <input
                          required
                          placeholder="Caption"
                          value={galleryPresetForm.caption}
                          onChange={(e) =>
                            setGalleryPresetForm({ ...galleryPresetForm, caption: e.target.value })
                          }
                          className="w-full px-3 py-2 border border-[#DCE3EC] rounded"
                        />
                        <select
                          value={galleryPresetForm.imageUrl}
                          onChange={(e) =>
                            setGalleryPresetForm({ ...galleryPresetForm, imageUrl: e.target.value })
                          }
                          className="w-full px-2.5 py-2 border border-[#DCE3EC] rounded bg-white"
                        >
                          {IMAGE_PRESETS.map((img) => (
                            <option key={img.url} value={img.url}>
                              {img.label}
                            </option>
                          ))}
                        </select>
                        <button
                          type="submit"
                          className="px-4 py-2 rounded bg-[#002157] text-white font-semibold cursor-pointer"
                        >
                          Add Stock Photo
                        </button>
                      </form>
                    )}
                  </div>
                </div>
              )}

              {/* Right 7 Cols: Visual Event Sections & 30+ Thumbnail Archive */}
              <div className={`${canWrite ? 'xl:col-span-7' : 'xl:col-span-12'} bg-white border border-[#DCE3EC] rounded-lg p-5 space-y-5`}>
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <h2 className="font-serif text-lg font-semibold text-[#002157] flex items-center gap-2">
                      <Camera className="w-4 h-4 text-[#8A6710]" />
                      <span>
                        Event Sections ({data.galleryAlbums.length}) · {totalGalleryImages} Images
                      </span>
                    </h2>
                    <p className="text-xs text-[#64748B] mt-0.5">
                      Every event section below renders directly on the public Event Gallery header tab.
                    </p>
                  </div>
                  <select
                    value={selectedAlbumFilter}
                    onChange={(e) => setSelectedAlbumFilter(e.target.value)}
                    className="px-3 py-1.5 text-xs border border-[#DCE3EC] rounded bg-white text-[#002157] font-medium"
                  >
                    <option value="ALL">All Event Sections ({data.galleryAlbums.length})</option>
                    {data.galleryAlbums.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.title} ({a.items.length})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-6">
                  {visibleAlbums.map((alb, idx) => (
                    <div
                      key={alb.id}
                      className={idx > 0 ? 'pt-5 border-t border-[#EEF2F7] space-y-3' : 'space-y-3'}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <p className="text-[11px] font-mono text-[#64748B]">
                            {alb.category} · {alb.eventDate || '2026'} ·{' '}
                            <strong className="text-[#8A6710] tabular-nums">
                              {alb.items.length} photos
                            </strong>
                          </p>
                          <h3 className="font-serif text-base font-semibold text-[#002157]">
                            {alb.title}
                          </h3>
                        </div>
                        {canDelete && (
                          <button
                            type="button"
                            onClick={() =>
                              void handleDelete(
                                `/api/admin/cms/gallery/albums/${alb.id}`,
                                `Event section "${alb.title}"`,
                              )
                            }
                            title="Delete event section"
                            className="p-1.5 rounded text-[#991B1B] hover:bg-[#FEF2F2] cursor-pointer shrink-0"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>

                      {alb.items.length === 0 ? (
                        <p className="text-xs text-[#64748B] italic py-2">
                          No images uploaded yet — select this event in the uploader on the left.
                        </p>
                      ) : (
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                          {alb.items.map((item) => (
                            <div
                              key={item.id}
                              className="rounded-md border border-[#DCE3EC] overflow-hidden bg-[#F8FAFC] flex flex-col"
                            >
                              <div className="relative aspect-[4/3] bg-[#E7EDF5] overflow-hidden">
                                <img
                                  src={resolvePublicMediaUrl(item.imageUrl)}
                                  alt={item.title}
                                  loading="lazy"
                                  className="w-full h-full object-cover"
                                />
                                {canDelete && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      void handleDelete(`/api/admin/cms/gallery/${item.id}`, 'Photo')
                                    }
                                    title="Delete photograph"
                                    className="absolute top-1.5 right-1.5 w-7 h-7 rounded bg-white/95 text-[#991B1B] hover:bg-[#CE1126] hover:text-white flex items-center justify-center shadow cursor-pointer"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                )}
                              </div>
                              <div className="p-2.5 text-xs">
                                <p className="font-semibold text-[#002157] truncate">{item.title}</p>
                                <p className="text-[11px] text-[#64748B] line-clamp-1 mt-0.5">
                                  {item.caption}
                                </p>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* ================================================================ */}
          {/* TAB 2: JOURNAL & BLOG                                            */}
          {/* ================================================================ */}
          {tab === 'blogs' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-7 bg-white border border-[#DCE3EC] rounded-md p-5 space-y-3">
                <h2 className="font-serif text-lg font-semibold text-[#002157]">Published Articles</h2>
                <div className="divide-y divide-[#EEF2F7] text-xs">
                  {data.blogPosts.map((p) => (
                    <div key={p.id} className="py-3 flex items-start justify-between gap-4">
                      <div className="min-w-0">
                        <p className="font-semibold text-[#002157]">{p.title}</p>
                        <p className="text-[#64748B] mt-0.5">
                          {p.category} · {p.authorName} · {p.publishedAt}
                        </p>
                      </div>
                      {canDelete && (
                        <button
                          type="button"
                          onClick={() => void handleDelete(`/api/admin/cms/blogs/${p.id}`, 'Article')}
                          className="p-1.5 rounded text-[#991B1B] hover:bg-[#FEF2F2] cursor-pointer shrink-0"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              {canWrite && (
                <form
                  onSubmit={(e) =>
                    void handleCreate(e, '/api/admin/cms/blogs', blogForm, 'Blog article', () =>
                      setBlogForm((f) => ({ ...f, title: '', excerpt: '', content: '' })),
                    )
                  }
                  className="lg:col-span-5 bg-white border border-[#DCE3EC] rounded-md p-5 space-y-3 text-xs"
                >
                  <h3 className="font-serif text-lg font-semibold text-[#002157]">Publish News Article</h3>
                  <input
                    required
                    placeholder="Headline (min 5 chars)"
                    value={blogForm.title}
                    onChange={(e) => setBlogForm({ ...blogForm, title: e.target.value })}
                    className="w-full px-3 py-2 border border-[#DCE3EC] rounded"
                  />
                  <div className="grid grid-cols-2 gap-2.5">
                    <input
                      required
                      placeholder="Category"
                      value={blogForm.category}
                      onChange={(e) => setBlogForm({ ...blogForm, category: e.target.value })}
                      className="px-3 py-2 border border-[#DCE3EC] rounded"
                    />
                    <select
                      value={blogForm.coverImage}
                      onChange={(e) => setBlogForm({ ...blogForm, coverImage: e.target.value })}
                      className="px-2.5 py-2 border border-[#DCE3EC] rounded bg-white"
                    >
                      {IMAGE_PRESETS.map((img) => (
                        <option key={img.url} value={img.url}>
                          {img.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <input
                    required
                    placeholder="Short excerpt (min 10 chars)"
                    value={blogForm.excerpt}
                    onChange={(e) => setBlogForm({ ...blogForm, excerpt: e.target.value })}
                    className="w-full px-3 py-2 border border-[#DCE3EC] rounded"
                  />
                  <textarea
                    required
                    rows={5}
                    placeholder="Full article body (min 30 chars)..."
                    value={blogForm.content}
                    onChange={(e) => setBlogForm({ ...blogForm, content: e.target.value })}
                    className="w-full px-3 py-2 border border-[#DCE3EC] rounded"
                  />
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded bg-[#002157] text-white font-semibold cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" /> Publish to Website
                  </button>
                </form>
              )}
            </div>
          )}

          {/* ================================================================ */}
          {/* TAB 3: HALL OF FAME                                              */}
          {/* ================================================================ */}
          {tab === 'achievements' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-7 bg-white border border-[#DCE3EC] rounded-md p-5 space-y-3">
                <h2 className="font-serif text-lg font-semibold text-[#002157]">Hall of Fame Entries</h2>
                <div className="divide-y divide-[#EEF2F7] text-xs">
                  {data.achievements.map((ach) => (
                    <div key={ach.id} className="py-3 flex items-start justify-between gap-4">
                      <div>
                        <p className="font-semibold text-[#002157]">{ach.title}</p>
                        <p className="text-[#475569]">
                          {ach.recipientName} ·{' '}
                          <span className="font-mono text-[#8A6710]">
                            {ach.category} {ach.year}
                          </span>
                        </p>
                      </div>
                      {canDelete && (
                        <button
                          type="button"
                          onClick={() =>
                            void handleDelete(`/api/admin/cms/achievements/${ach.id}`, 'Achievement')
                          }
                          className="p-1.5 rounded text-[#991B1B] hover:bg-[#FEF2F2] cursor-pointer shrink-0"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              {canWrite && (
                <form
                  onSubmit={(e) =>
                    void handleCreate(e, '/api/admin/cms/achievements', achForm, 'Hall of Fame honor', () =>
                      setAchForm((f) => ({ ...f, title: '', recipientName: '', summary: '' })),
                    )
                  }
                  className="lg:col-span-5 bg-white border border-[#DCE3EC] rounded-md p-5 space-y-3 text-xs"
                >
                  <h3 className="font-serif text-lg font-semibold text-[#002157]">Add Achievement</h3>
                  <input
                    required
                    placeholder="Honor / Award Title"
                    value={achForm.title}
                    onChange={(e) => setAchForm({ ...achForm, title: e.target.value })}
                    className="w-full px-3 py-2 border border-[#DCE3EC] rounded"
                  />
                  <input
                    required
                    placeholder="Recipient (e.g. Amina Farooq · Grade 10)"
                    value={achForm.recipientName}
                    onChange={(e) => setAchForm({ ...achForm, recipientName: e.target.value })}
                    className="w-full px-3 py-2 border border-[#DCE3EC] rounded"
                  />
                  <div className="grid grid-cols-2 gap-2.5">
                    <select
                      value={achForm.category}
                      onChange={(e) =>
                        setAchForm({ ...achForm, category: e.target.value as AchievementCategory })
                      }
                      className="px-2.5 py-2 border border-[#DCE3EC] rounded bg-white"
                    >
                      <option value="ACADEMIC">Academic</option>
                      <option value="OLYMPIAD">Olympiad</option>
                      <option value="SPORTS">Sports</option>
                      <option value="ALUMNI">Alumni</option>
                    </select>
                    <input
                      type="number"
                      value={achForm.year}
                      onChange={(e) => setAchForm({ ...achForm, year: Number(e.target.value) })}
                      className="px-3 py-2 border border-[#DCE3EC] rounded font-mono"
                    />
                  </div>
                  <textarea
                    required
                    rows={3}
                    placeholder="Achievement summary..."
                    value={achForm.summary}
                    onChange={(e) => setAchForm({ ...achForm, summary: e.target.value })}
                    className="w-full px-3 py-2 border border-[#DCE3EC] rounded"
                  />
                  <button
                    type="submit"
                    className="px-4 py-2 rounded bg-[#002157] text-white font-semibold cursor-pointer"
                  >
                    Add to Hall of Fame
                  </button>
                </form>
              )}
            </div>
          )}

          {/* ================================================================ */}
          {/* TAB 4: ANNOUNCEMENTS                                             */}
          {/* ================================================================ */}
          {tab === 'announcements' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-7 bg-white border border-[#DCE3EC] rounded-md p-5 space-y-3">
                <h2 className="font-serif text-lg font-semibold text-[#002157]">
                  Active Announcements &amp; Public Banners
                </h2>
                <div className="divide-y divide-[#EEF2F7] text-xs">
                  {data.announcements.map((ann) => (
                    <div key={ann.id} className="py-3 flex items-start justify-between gap-4">
                      <div>
                        <p className="font-semibold text-[#002157]">{ann.title}</p>
                        <p className="text-[#475569] mt-0.5">{ann.body}</p>
                        <p className="font-mono text-[10px] text-[#8A6710] mt-1">
                          {ann.category} · Scope: {ann.targetRole || 'PUBLIC & ALL'} · {ann.publishedAt}
                        </p>
                      </div>
                      {canDelete && (
                        <button
                          type="button"
                          onClick={() =>
                            void handleDelete(`/api/admin/cms/announcements/${ann.id}`, 'Announcement')
                          }
                          className="p-1.5 rounded text-[#991B1B] hover:bg-[#FEF2F2] cursor-pointer shrink-0"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              {canWrite && (
                <form
                  onSubmit={(e) =>
                    void handleCreate(
                      e,
                      '/api/admin/cms/announcements',
                      annForm,
                      'Announcement',
                      () => setAnnForm((f) => ({ ...f, title: '', body: '' })),
                    )
                  }
                  className="lg:col-span-5 bg-white border border-[#DCE3EC] rounded-md p-5 space-y-3 text-xs"
                >
                  <h3 className="font-serif text-lg font-semibold text-[#002157]">
                    Publish Targeted Announcement
                  </h3>
                  <input
                    required
                    placeholder="Announcement title"
                    value={annForm.title}
                    onChange={(e) => setAnnForm({ ...annForm, title: e.target.value })}
                    className="w-full px-3 py-2 border border-[#DCE3EC] rounded"
                  />
                  <div className="grid grid-cols-2 gap-2.5">
                    <input
                      required
                      placeholder="Category (Event, Admissions)"
                      value={annForm.category}
                      onChange={(e) => setAnnForm({ ...annForm, category: e.target.value })}
                      className="px-3 py-2 border border-[#DCE3EC] rounded"
                    />
                    <select
                      value={annForm.targetRole}
                      onChange={(e) => setAnnForm({ ...annForm, targetRole: e.target.value })}
                      className="px-2.5 py-2 border border-[#DCE3EC] rounded bg-white"
                    >
                      <option value="ALL">Public Website + All</option>
                      <option value="STUDENT">Students Only</option>
                      <option value="TEACHER">Teachers Only</option>
                    </select>
                  </div>
                  <textarea
                    required
                    rows={4}
                    placeholder="Announcement details..."
                    value={annForm.body}
                    onChange={(e) => setAnnForm({ ...annForm, body: e.target.value })}
                    className="w-full px-3 py-2 border border-[#DCE3EC] rounded"
                  />
                  <button
                    type="submit"
                    className="px-4 py-2 rounded bg-[#002157] text-white font-semibold cursor-pointer"
                  >
                    Publish Announcement
                  </button>
                </form>
              )}
            </div>
          )}
        </div>
      )}
    </WorkspaceShell>
  );
}
