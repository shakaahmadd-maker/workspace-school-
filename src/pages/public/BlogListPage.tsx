import { Search } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { EditorialImage } from '../../components/EditorialImage.tsx';
import { PageBanner } from '../../components/PageBanner.tsx';
import { PublicLayout } from '../../components/PublicLayout.tsx';
import { usePageMeta } from '../../lib/auth.tsx';
import { CAMPUS_MEDIA } from '../../lib/media.ts';
import type { BlogPostItem } from '../../shared/types.ts';

export function BlogListPage() {
  usePageMeta(
    'News, Events & School Journal | Cornerstone School',
    'Read essays, Principal letters, faculty dispatches, academic milestones, and campus exhibitions from Cornerstone School.',
  );

  const [posts, setPosts] = useState<BlogPostItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [category, setCategory] = useState('All');
  const [query, setQuery] = useState('');

  useEffect(() => {
    let active = true;
    fetch('/api/public/blog')
      .then((res) => (res.ok ? res.json() : { posts: [] }))
      .then((data: { posts: BlogPostItem[] }) => {
        if (active) setPosts(data.posts || []);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const categories = useMemo(() => {
    return ['All', ...Array.from(new Set(posts.map((p) => p.category)))];
  }, [posts]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return posts.filter((post) => {
      if (category !== 'All' && post.category !== category) return false;
      if (
        q &&
        !post.title.toLowerCase().includes(q) &&
        !post.excerpt.toLowerCase().includes(q) &&
        !post.authorName.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [posts, category, query]);

  const leadPost = filtered[0];
  const secondaryPosts = filtered.slice(1);

  return (
    <PublicLayout>
      <PageBanner
        eyebrow="News, Events & Cornerstone Journal"
        title="Letters, faculty essays, and dispatches from campus life."
        description="Reflections on inquiry-led pedagogy, laboratory milestones, Olympiad honors, and seasonal exhibitions."
        backgroundImage={CAMPUS_MEDIA.heroCourtyard}
        action={
          <div className="relative w-full lg:w-72">
            <Search
              className="w-4 h-4 text-slate-300 absolute left-3.5 top-1/2 -translate-y-1/2"
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search articles or authors..."
              aria-label="Search school journal"
              className="w-full pl-10 pr-4 py-2.5 text-sm rounded border border-white/25 bg-[#132E54] text-white placeholder:text-slate-300"
            />
          </div>
        }
      >
        <div className="flex flex-wrap items-center gap-1.5 p-1 bg-[#132E54] border border-white/15 rounded-md w-fit">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`px-3.5 py-2 text-xs font-medium rounded transition-colors cursor-pointer whitespace-nowrap ${
                category === cat
                  ? 'bg-[#C59B27] text-[#0B1F3A] font-semibold'
                  : 'text-slate-200 hover:text-white'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </PageBanner>

      <section className="max-w-7xl mx-auto px-6 py-16">
        {loading ? (
          <div className="h-96 rounded-md bg-[#E7EDF5]" />
        ) : !leadPost ? (
          <div className="text-center py-20 bg-white border border-[#DCE3EC] rounded-md">
            <p className="font-serif text-xl text-[#0B1F3A]">No articles matched your search.</p>
            <button
              type="button"
              onClick={() => {
                setCategory('All');
                setQuery('');
              }}
              className="mt-4 px-4 py-2 text-xs font-semibold rounded bg-[#0B1F3A] text-white cursor-pointer"
            >
              Show All Articles
            </button>
          </div>
        ) : (
          <div className="space-y-14">
            {/* Lead Featured Story */}
            <article className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch bg-white border border-[#DCE3EC] border-t-4 border-t-[#0B1F3A] rounded-md p-6 sm:p-8">
              <Link
                to={`/blog/${leadPost.slug}`}
                className="lg:col-span-7 block aspect-[16/10] overflow-hidden rounded"
              >
                <EditorialImage
                  src={leadPost.coverImage}
                  alt={leadPost.title}
                  className="w-full h-full object-cover hover:scale-[1.02] transition-transform duration-300"
                />
              </Link>
              <div className="lg:col-span-5 flex flex-col justify-between py-2">
                <div className="space-y-4">
                  <div className="flex items-center gap-2 text-xs text-[#475569]">
                    <span className="font-semibold text-[#8A6710]">{leadPost.category}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">{leadPost.publishedAt}</span>
                    <span aria-hidden="true">·</span>
                    <span>{leadPost.readMinutes} min read</span>
                  </div>
                  <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-[#0B1F3A] leading-snug hover:text-[#8A6710] transition-colors">
                    <Link to={`/blog/${leadPost.slug}`}>{leadPost.title}</Link>
                  </h2>
                  <p className="text-sm sm:text-base text-[#475569] leading-relaxed">
                    {leadPost.excerpt}
                  </p>
                </div>

                <div className="pt-6 mt-6 border-t border-[#EEF2F7] flex items-center justify-between gap-4">
                  <div className="text-xs">
                    <p className="font-semibold text-[#0B1F3A]">{leadPost.authorName}</p>
                    <p className="text-[#475569]">{leadPost.authorRole}</p>
                  </div>
                  <Link
                    to={`/blog/${leadPost.slug}`}
                    className="text-xs font-semibold text-[#0B1F3A] hover:text-[#8A6710] whitespace-nowrap"
                  >
                    Read article →
                  </Link>
                </div>
              </div>
            </article>

            {/* Secondary Stories */}
            {secondaryPosts.length > 0 && (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                {secondaryPosts.map((post) => (
                  <article
                    key={post.id}
                    className="group bg-white border border-[#DCE3EC] rounded-md overflow-hidden flex flex-col"
                  >
                    <Link to={`/blog/${post.slug}`} className="block aspect-[4/3] overflow-hidden">
                      <EditorialImage
                        src={post.coverImage}
                        alt={post.title}
                        className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                      />
                    </Link>
                    <div className="p-6 flex-1 flex flex-col justify-between gap-4">
                      <div>
                        <div className="flex items-center gap-2 text-xs text-[#475569] mb-2">
                          <span className="font-semibold text-[#8A6710]">{post.category}</span>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono tabular-nums">{post.publishedAt}</span>
                          <span aria-hidden="true">·</span>
                          <span>{post.readMinutes} min read</span>
                        </div>
                        <h3 className="font-serif text-xl font-semibold text-[#0B1F3A] leading-snug mb-2 group-hover:text-[#8A6710] transition-colors">
                          <Link to={`/blog/${post.slug}`}>{post.title}</Link>
                        </h3>
                        <p className="text-sm text-[#475569] leading-relaxed">{post.excerpt}</p>
                      </div>
                      <p className="text-xs text-[#475569] pt-3 border-t border-[#EEF2F7]">
                        By <span className="font-semibold text-[#0B1F3A]">{post.authorName}</span>
                      </p>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </div>
        )}
      </section>
    </PublicLayout>
  );
}
