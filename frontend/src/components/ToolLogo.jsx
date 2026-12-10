import React, { useState } from 'react';

// Derive a logo URL from the tool's website: the favicon of its link domain.
export const getAutoLogo = (link) => {
  try {
    const { hostname } = new URL(link);
    return `https://www.google.com/s2/favicons?domain=${hostname}&sz=128`;
  } catch {
    return '';
  }
};

// Shows the tool's logo: the Logo URL set in the admin first, otherwise the
// site's favicon, otherwise a letter badge.
const ToolLogo = ({
  tool,
  imgClassName = 'w-10 h-10 rounded-lg bg-white p-1 object-contain shrink-0',
  fallbackClassName = 'w-10 h-10 rounded-lg bg-gradient-to-br from-blue-600 to-cyan-500 flex items-center justify-center text-white font-bold shrink-0',
}) => {
  const sources = [tool.logo, tool.image, getAutoLogo(tool.link)].filter(Boolean);
  const [index, setIndex] = useState(0);
  const src = sources[index];

  if (!src) {
    return (
      <div className={fallbackClassName}>
        {tool.name?.charAt(0)?.toUpperCase() || '?'}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={`${tool.name} logo`}
      loading="lazy"
      onError={() => setIndex(i => i + 1)}
      className={imgClassName}
    />
  );
};

export default ToolLogo;
