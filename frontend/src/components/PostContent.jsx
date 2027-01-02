import React, { useMemo } from 'react';
import DOMPurify from 'dompurify';

const TAKE_BOX = 'not-prose my-8 rounded-xl border border-cyan-500/30 border-l-4 border-l-cyan-400 bg-cyan-500/5 p-4 sm:p-6';
const TAKE_TITLE = 'mb-3 text-lg sm:text-xl font-bold text-cyan-300';
const TAKE_TEXT = 'mt-3 whitespace-pre-line break-words text-base sm:text-lg leading-relaxed text-gray-200';

const element = (doc, tag, className, text = '') => {
  const el = doc.createElement(tag);
  el.className = className;
  el.textContent = text;
  return el;
};

// Adds the "Ced's Take" box right after the intro: the first paragraph with text, or
// the top of the post if it has none. The take is plain text, so it is only ever set
// as text. frontend/server/html.js and backend/seo do the same for crawlers.
export const withTake = (html, take) => {
  const paragraphs = (take || '').split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);
  if (!paragraphs.length) return html;

  const doc = new DOMParser().parseFromString(html, 'text/html');
  const box = element(doc, 'aside', TAKE_BOX);
  box.setAttribute('aria-label', "Ced's Take");
  box.append(
    element(doc, 'h2', TAKE_TITLE, "Ced's Take"),
    ...paragraphs.map((p) => element(doc, 'p', TAKE_TEXT, p))
  );

  const intro = [...doc.body.querySelectorAll('p')].find((p) => p.textContent.trim());
  if (intro) intro.after(box);
  else doc.body.prepend(box);
  return doc.body.innerHTML;
};

const PostContent = ({ post }) => {
  const sanitizedContent = useMemo(
    () => withTake(DOMPurify.sanitize(post?.content ?? ''), post?.cedsTake),
    [post?.content, post?.cedsTake]
  );

  if (!sanitizedContent) {
    return <p>No content available.</p>;
  }

  return <div dangerouslySetInnerHTML={{ __html: sanitizedContent }} />;
};

export default PostContent;
