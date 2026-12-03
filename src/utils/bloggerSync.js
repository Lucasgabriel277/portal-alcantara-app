const BLOG_FEED_URL = 'https://www.portalalcantara.com.br/feeds/posts/default';

function stripPlainText(html = '') {
  const div = document.createElement('div');
  div.innerHTML = html;
  return (div.textContent || div.innerText || '').replace(/\s+/g, ' ').trim();
}

function extractFirstImage(rawHtml = '') {
  const div = document.createElement('div');
  div.innerHTML = rawHtml;
  const img = div.querySelector('img');
  return img ? img.getAttribute('src') : null;
}

function formatDatePt(isoString) {
  try {
    const d = new Date(isoString);
    return d.toLocaleDateString('pt-BR', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  } catch {
    return 'Recente';
  }
}

export function fetchBloggerPosts(maxResults = 15) {
  return new Promise((resolve) => {
    const callbackName = `paBloggerCb_${Date.now()}_${Math.floor(Math.random() * 1000)}`;
    const script = document.createElement('script');
    let settled = false;

    const cleanup = () => {
      if (window[callbackName]) delete window[callbackName];
      if (script.parentNode) script.parentNode.removeChild(script);
    };

    const timer = setTimeout(() => {
      if (!settled) {
        settled = true;
        cleanup();
        resolve([]);
      }
    }, 7000);

    window[callbackName] = (data) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      cleanup();

      const entries = data?.feed?.entry || [];
      const mapped = entries.map((entry, idx) => {
        const rawId = entry.id?.$t || `blog-${idx}`;
        const title = entry.title?.$t || 'Publicação Portal Alcântara';
        const rawHtml = entry.content?.$t || entry.summary?.$t || '';
        const cleanText = stripPlainText(rawHtml);
        const summary = cleanText.length > 180 ? `${cleanText.slice(0, 180)}...` : cleanText;
        const categories = (entry.category || []).map((c) => c.term).filter(Boolean);
        const altLink =
          (entry.link || []).find((l) => l.rel === 'alternate')?.href ||
          'https://www.portalalcantara.com.br';

        const mediaThumb = entry.media$thumbnail?.url
          ? entry.media$thumbnail.url.replace(/\/s\d+(-c)?\//, '/s800/')
          : null;
        const coverImage = mediaThumb || extractFirstImage(rawHtml);

        return {
          id: rawId,
          title,
          category: categories[0] || 'Portal Alcântara',
          date: formatDatePt(entry.published?.$t),
          summary,
          coverImage,
          sourceUrl: altLink,
          tags: categories,
          isNews: true,
        };
      });

      resolve(mapped);
    };

    script.src = `${BLOG_FEED_URL}?alt=json-in-script&max-results=${maxResults}&callback=${callbackName}`;
    script.onerror = () => {
      if (!settled) {
        settled = true;
        clearTimeout(timer);
        cleanup();
        resolve([]);
      }
    };

    document.body.appendChild(script);
  });
}