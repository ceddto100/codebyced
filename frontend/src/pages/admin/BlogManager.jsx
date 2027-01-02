import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import PageLayout from '../../components/PageLayout';
import Button from '../../components/Button';
import { apiRequest } from '../../hooks/useApi';
import { getApiUrl } from '../../utils/api';
import Pagination from '../../components/Pagination';

const PAGE_SIZE = 10;

const emptyPost = { title: '', slug: '', excerpt: '', content: '', tags: '', coverImage: '', cedsTake: '', published: false };

const FILTERS = [
  { id: 'all', label: 'All posts', query: '' },
  { id: 'needsTake', label: 'Waiting for my take', query: '&needsTake=true' },
  { id: 'drafts', label: 'All drafts', query: '&published=false' },
  { id: 'published', label: 'Published', query: '&published=true' },
];

const hasTake = (post) => !!(post.cedsTake || '').trim();

const BlogManager = () => {
  const navigate = useNavigate();
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyPost);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [page, setPage] = useState(1);
  const [pageInfo, setPageInfo] = useState({ pages: 1, total: 0 });
  const [filter, setFilter] = useState('all');
  const token = localStorage.getItem('admin_token');

  const fetchPosts = useCallback(async () => {
    if (!token) { navigate('/admin/login'); return; }
    try {
      const { query } = FILTERS.find((f) => f.id === filter);
      const res = await fetch(getApiUrl(`/blog?page=${page}&limit=${PAGE_SIZE}${query}`), {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.status === 401) { navigate('/admin/login'); return; }
      const json = await res.json();
      const items = json.data || [];
      const pages = Math.max(json.pagination?.pages || 1, 1);
      // If the current page no longer exists (e.g. last item on it was deleted), step back.
      if (page > pages) { setPage(pages); return; }
      setPosts(items);
      setPageInfo({ pages, total: json.total ?? items.length });
    } catch (err) { setError(err.message); }
    finally { setLoading(false); }
  }, [token, navigate, page, filter]);

  useEffect(() => { fetchPosts(); }, [fetchPosts]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    // The button that was clicked decides; Enter in a field uses the first one.
    const action = e.nativeEvent.submitter?.value;
    const published = action === 'publish' || (form.published && action !== 'draft');
    setSaving(true);
    setError('');
    try {
      const payload = {
        ...form,
        published,
        tags: typeof form.tags === 'string' ? form.tags.split(',').map(t => t.trim()).filter(Boolean) : form.tags,
      };
      if (editing === 'new') {
        await apiRequest('/blog', 'POST', payload);
      } else {
        await apiRequest(`/blog/${editing}`, 'PUT', payload);
      }
      setEditing(null);
      setForm(emptyPost);
      await fetchPosts();
    } catch (err) {
      setError(err.message);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
    finally { setSaving(false); }
  };

  const handleEdit = (post) => {
    setEditing(post._id);
    setForm({
      title: post.title,
      slug: post.slug || '',
      excerpt: post.excerpt || '',
      content: post.content,
      tags: (post.tags || []).join(', '),
      coverImage: post.coverImage || '',
      cedsTake: post.cedsTake || '',
      published: post.published,
    });
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this post?')) return;
    try {
      await apiRequest(`/blog/${id}`, 'DELETE');
      await fetchPosts();
    } catch (err) { setError(err.message); }
  };

  const togglePublished = async (post) => {
    // A draft needs Ced's Take first, so open it instead.
    if (!post.published && !hasTake(post)) {
      handleEdit(post);
      return;
    }
    setError('');
    try {
      await apiRequest(`/blog/${post._id}`, 'PUT', { published: !post.published });
      await fetchPosts();
    } catch (err) { setError(err.message); }
  };

  if (editing !== null) {
    return (
      <PageLayout>
        <div className="max-w-3xl mx-auto px-4 py-12 md:py-16">
          <button onClick={() => { setEditing(null); setForm(emptyPost); setError(''); }} className="text-cyan-400 hover:underline text-sm mb-6 inline-block">&larr; Back to Posts</button>
          <h1 className="text-2xl font-bold text-white mb-6">{editing === 'new' ? 'Create New Post' : 'Edit Post'}</h1>
          {error && <div className="bg-red-500/10 border border-red-500/30 text-red-400 px-4 py-3 rounded-lg mb-6 text-sm">{error}</div>}
          <form onSubmit={handleSubmit} className="space-y-6">
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">Title</label>
              <input name="title" value={form.title} onChange={handleChange} className="w-full px-4 py-3 bg-gray-800/60 border border-gray-700 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-blue-500" required />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">URL slug</label>
              <div className="flex items-center rounded-lg bg-gray-800/60 border border-gray-700 focus-within:ring-2 focus-within:ring-blue-500">
                <span className="pl-4 text-gray-500 text-sm whitespace-nowrap">codebyced.com/blog/</span>
                <input name="slug" value={form.slug} onChange={handleChange} placeholder="auto-generated-from-title" className="w-full px-2 py-3 bg-transparent text-white focus:outline-none" />
              </div>
              <p className="text-xs text-gray-500 mt-1">Leave blank to create one from the title. Changing it on a published post breaks existing links.</p>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">Excerpt</label>
              <textarea name="excerpt" value={form.excerpt} onChange={handleChange} rows={2} className="w-full px-4 py-3 bg-gray-800/60 border border-gray-700 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-blue-500" required />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">Content (Markdown)</label>
              <textarea name="content" value={form.content} onChange={handleChange} rows={12} className="w-full px-4 py-3 bg-gray-800/60 border border-gray-700 rounded-lg text-white font-mono text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" required />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">Tags (comma-separated)</label>
              <input name="tags" value={form.tags} onChange={handleChange} className="w-full px-4 py-3 bg-gray-800/60 border border-gray-700 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-blue-500" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">Cover Image URL</label>
              <input name="coverImage" value={form.coverImage} onChange={handleChange} className="w-full px-4 py-3 bg-gray-800/60 border border-gray-700 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-blue-500" />
            </div>
            <div className="rounded-lg border border-cyan-500/30 bg-cyan-500/5 p-4">
              <label htmlFor="cedsTake" className="block text-sm font-medium text-cyan-300 mb-2">Ced&apos;s Take</label>
              <textarea id="cedsTake" name="cedsTake" value={form.cedsTake} onChange={handleChange} rows={8} placeholder="Your own view on this story..." className="w-full px-4 py-3 bg-gray-800/60 border border-gray-700 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-blue-500" />
              <p className="text-xs text-gray-400 mt-1">
                Shown in its own box after the intro. Leave a blank line between paragraphs.
                {!form.published && ' Needed before the post can be published.'}
              </p>
            </div>
            <div className="flex flex-col sm:flex-row gap-3">
              {form.published ? (
                <>
                  <Button type="submit" value="update" disabled={saving} fullWidth>{saving ? 'Saving...' : 'Update Post'}</Button>
                  <Button type="submit" value="draft" variant="ghost" disabled={saving} fullWidth>Unpublish to Draft</Button>
                </>
              ) : (
                <>
                  <Button type="submit" value="draft" variant="ghost" disabled={saving} fullWidth>{saving ? 'Saving...' : 'Save Draft'}</Button>
                  <Button type="submit" value="publish" disabled={saving || !hasTake(form)} fullWidth>Publish</Button>
                </>
              )}
            </div>
            {form.published && !hasTake(form) && (
              <p className="text-xs text-gray-400">This post is live without a take and can stay that way. If you unpublish it, it will need one before it can go live again.</p>
            )}
          </form>
        </div>
      </PageLayout>
    );
  }

  return (
    <PageLayout>
      <div className="max-w-5xl mx-auto px-4 py-12 md:py-16">
        <div className="flex items-center justify-between mb-8">
          <div>
            <Button to="/admin/dashboard" variant="ghost" size="sm" className="mb-4">&larr; Dashboard</Button>
            <h1 className="text-2xl font-bold text-white">Blog Manager</h1>
          </div>
          <Button onClick={() => { setEditing('new'); setForm(emptyPost); }} size="sm">+ New Post</Button>
        </div>
        {error && <div className="bg-red-500/10 border border-red-500/30 text-red-400 px-4 py-3 rounded-lg mb-6 text-sm">{error}</div>}
        <div className="flex flex-wrap gap-2 mb-6" role="group" aria-label="Filter posts">
          {FILTERS.map((f) => (
            <button
              key={f.id}
              type="button"
              aria-pressed={filter === f.id}
              onClick={() => { setFilter(f.id); setPage(1); }}
              className={`px-4 py-2 text-sm rounded-lg border transition-colors ${filter === f.id ? 'bg-cyan-500/10 border-cyan-500/40 text-cyan-300' : 'bg-gray-800/60 border-gray-700 text-gray-400 hover:text-white'}`}
            >
              {f.label}
            </button>
          ))}
        </div>
        {loading ? <p className="text-gray-400">Loading...</p> : posts.length === 0 ? <p className="text-gray-500">{filter === 'all' ? 'No posts yet. Create your first one!' : filter === 'needsTake' ? 'No drafts are waiting for your take.' : 'No posts here.'}</p> : (
          <div className="backdrop-blur-sm bg-gray-900/80 rounded-xl border border-gray-800 overflow-hidden">
            <table className="w-full text-left">
              <thead className="border-b border-gray-800">
                <tr>
                  <th className="px-6 py-4 text-sm font-medium text-gray-400">Title</th>
                  <th className="px-6 py-4 text-sm font-medium text-gray-400 hidden md:table-cell">Date</th>
                  <th className="px-6 py-4 text-sm font-medium text-gray-400">Status</th>
                  <th className="px-6 py-4 text-sm font-medium text-gray-400 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-800">
                {posts.map((post) => (
                  <tr key={post._id} className="hover:bg-gray-800/40 transition-colors">
                    <td className="px-6 py-4 text-white font-medium">
                      {post.title}
                      {post.slug && (
                        <a href={`/blog/${post.slug}`} target="_blank" rel="noreferrer" className="block text-xs text-gray-500 hover:text-cyan-400 font-normal">/blog/{post.slug}</a>
                      )}
                    </td>
                    <td className="px-6 py-4 text-gray-400 text-sm hidden md:table-cell">
                      {new Date(post.createdAt).toLocaleDateString()}
                    </td>
                    <td className="px-6 py-4">
                      <button onClick={() => togglePublished(post)} className={`text-xs px-3 py-1 rounded-full cursor-pointer transition-colors ${post.published ? 'bg-green-500/10 text-green-400 hover:bg-green-500/20' : 'bg-yellow-500/10 text-yellow-400 hover:bg-yellow-500/20'}`}>
                        {post.published ? 'Published' : 'Draft'}
                      </button>
                      {!post.published && !hasTake(post) && (
                        <span className="block mt-1 text-xs text-gray-400">Needs your take</span>
                      )}
                    </td>
                    <td className="px-6 py-4 text-right space-x-2">
                      <button onClick={() => handleEdit(post)} className="text-cyan-400 hover:text-cyan-300 text-sm">Edit</button>
                      <button onClick={() => handleDelete(post._id)} className="text-red-400 hover:text-red-300 text-sm">Delete</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {!loading && (
          <Pagination
            page={page}
            totalPages={pageInfo.pages}
            total={pageInfo.total}
            pageSize={PAGE_SIZE}
            itemLabel="posts"
            onPageChange={(p) => { setPage(p); window.scrollTo({ top: 0, behavior: 'smooth' }); }}
          />
        )}
      </div>
    </PageLayout>
  );
};

export default BlogManager;
