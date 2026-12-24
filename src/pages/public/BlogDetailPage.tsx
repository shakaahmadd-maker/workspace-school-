import { ArrowLeft } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { EditorialImage } from '../../components/EditorialImage.tsx';
import { PublicLayout } from '../../components/PublicLayout.tsx';
import { usePageMeta } from '../../lib/auth.tsx';
import type { BlogPostItem } from '../../shared/types.ts';

export function BlogDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const [post, setPost] = useState<BlogPostItem | null>(null);
  const [related, setRelated] = useState<BlogPostItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    if (!slug) return;
    let active = true;
    setLoading(true);
    setNotFound(false);

    fetch(`/api/public/blog/${encodeURIComponent(slug)}`)
      .then(async (res) => {
        if (!res.ok) {
          if (active) setNotFound(true);
          return;
        }
        const data = (await res.json()) as { post: BlogPostItem; related: BlogPostItem[] };
        if (active) {
          setPost(data.post);
          setRelated(data.related || []);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [slug]);

  usePageMeta(
    post ? post.seoTitle || `${post.title} | Cornerstone School` : 'Cornerstone School Journal',
    post?.seoDescription || post?.excerpt,
  );

  return (
    <PublicLayout>
      <div className="max-w-7xl mx-auto px-6 pt-10 pb-20">
        <Link
          to="/blog"
          className="inline-flex items-center gap-2 text-xs font-semibold text-[#0B1F3A] hover:text-[#8A6710] mb-8"
        >
          <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Back to News &amp; Journal</span>
        </Link>

        {loading ? (
          <div className="space-y-6 max-w-3xl">
            <div className="h-10 bg-[#E7EDF5] rounded w-3/4" />
            <div className="h-72 bg-[#E7EDF5] rounded-md" />
          </div>
        ) : notFound || !post ? (
          <div className="py-20 text-center bg-white border border-[#DCE3EC] rounded-md">
            <h1 className="font-serif text-3xl text-[#0B1F3A]">Article Not Found</h1>
            <p className="text-sm text-[#475569] mt-2">
              The requested journal dispatch could not be located.
            </p>
            <Link
              to="/blog"
              className="inline-block mt-6 px-5 py-2.5 text-sm font-semibold rounded bg-[#0B1F3A] text-white"
            >
              Return to News &amp; Journal
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
            {/* Main Reading Column */}
            <article className="lg:col-span-8 bg-white border border-[#DCE3EC] border-t-4 border-t-[#0B1F3A] rounded-md p-7 sm:p-10 space-y-8">
              <header className="space-y-4 border-b border-[#DCE3EC] pb-8">
                <div className="flex flex-wrap items-center gap-2 text-xs text-[#475569]">
                  <span className="font-semibold text-[#8A6710]">{post.category}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums">{post.publishedAt}</span>
                  <span aria-hidden="true">·</span>
                  <span>{post.readMinutes} min read</span>
                </div>
                <h1 className="font-serif text-3xl sm:text-5xl font-medium text-[#0B1F3A] leading-[1.12]">
                  {post.title}
                </h1>
                <p className="text-lg text-[#475569] leading-relaxed">{post.excerpt}</p>
                <div className="pt-2 text-xs text-[#475569]">
                  Written by <strong className="text-[#0B1F3A]">{post.authorName}</strong> ·{' '}
                  {post.authorRole}
                </div>
              </header>

              <div className="aspect-[16/9] overflow-hidden rounded border border-[#DCE3EC]">
                <EditorialImage
                  src={post.coverImage}
                  alt={post.title}
                  className="w-full h-full object-cover"
                />
              </div>

              <div className="max-w-[68ch] space-y-6 text-base text-[#1E293B] leading-[1.82]">
                {post.content.split('\n\n').map((paragraph, idx) => (
                  <p
                    key={idx}
                    className={
                      idx === 0
                        ? 'first-letter:text-5xl first-letter:font-serif first-letter:font-medium first-letter:float-left first-letter:mr-3 first-letter:leading-none first-letter:text-[#0B1F3A]'
                        : ''
                    }
                  >
                    {paragraph}
                  </p>
                ))}
              </div>
            </article>

            {/* Sticky Related Articles Sidebar */}
            <aside className="lg:col-span-4 lg:sticky lg:top-24 space-y-6">
              <div className="bg-white border border-[#DCE3EC] rounded-md p-6 space-y-5">
                <h2 className="text-xs font-mono text-[#8A6710] uppercase tracking-wider">
                  Related Dispatches
                </h2>
                <div className="divide-y divide-[#EEF2F7]">
                  {related.map((item) => (
                    <article key={item.id} className="py-4 first:pt-0 last:pb-0 space-y-1.5">
                      <div className="flex items-center gap-2 text-xs text-[#475569]">
                        <span className="text-[#8A6710] font-semibold">{item.category}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums">{item.publishedAt}</span>
                      </div>
                      <h3 className="font-serif text-base font-semibold text-[#0B1F3A] leading-snug hover:text-[#8A6710]">
                        <Link to={`/blog/${item.slug}`}>{item.title}</Link>
                      </h3>
                    </article>
                  ))}
                </div>
              </div>

              <div className="bg-[#0B1F3A] text-white border-t-4 border-[#C59B27] rounded-md p-6 space-y-3">
                <h2 className="font-serif text-xl font-medium">Admissions 2027–2028</h2>
                <p className="text-sm text-slate-300 leading-relaxed">
                  Applications are open across Pre-School, Junior, Preparatory, and Senior O-Level
                  and Matric streams.
                </p>
                <Link
                  to="/admissions"
                  className="inline-block mt-2 px-4 py-2 text-xs font-semibold rounded bg-[#C59B27] text-[#0B1F3A] hover:bg-[#D8B041]"
                >
                  Begin Online Application
                </Link>
              </div>
            </aside>
          </div>
        )}
      </div>
    </PublicLayout>
  );
}
