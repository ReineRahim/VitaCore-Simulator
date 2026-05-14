const SEARCH_PROVIDER = process.env.SEARCH_PROVIDER || 'serpapi';
const SERPAPI_KEY = process.env.SERPAPI_KEY;
const GOOGLE_API_KEY = process.env.GOOGLE_SEARCH_API_KEY;
const GOOGLE_SEARCH_ENGINE_ID = process.env.GOOGLE_SEARCH_ENGINE_ID;

// Whitelist of trusted first-aid and medical education sources
const TRUSTED_SOURCES = [
  'redcross.org',
  'mayoclinic.org',
  'nhs.uk',
  'medlineplus.gov',
  'clevelandclinic.org',
  'stjohn.org',
  'youtube.com',
];

// Block inappropriate search terms to keep results safe for learners
const UNSAFE_TERMS = [
  'adult', 'sex', 'porn', 'nude', 'naked', 'erotic', 'xxx', 'nsfw',
  'gambling', 'casino', 'drugs', 'weed', 'cocaine', 'heroin',
  'violence', 'murder', 'rape', 'abuse', 'suicide',
];

function getSearchConfig() {
  if (SEARCH_PROVIDER === 'serpapi') {
    if (!SERPAPI_KEY) {
      throw new Error('SERPAPI_KEY is not configured');
    }
    return { provider: 'serpapi', serpapiKey: SERPAPI_KEY };
  }

  if (!GOOGLE_API_KEY || !GOOGLE_SEARCH_ENGINE_ID) {
    throw new Error('Google search API key or search engine ID is not configured');
  }
  return { provider: 'google', apiKey: GOOGLE_API_KEY, searchEngineId: GOOGLE_SEARCH_ENGINE_ID };
}

function enhanceQuery(query) {
  const baseTerms = 'first aid health education training';
  return `${query} ${baseTerms}`;
}

function isSafeContent(title, snippet, link) {
  const content = `${title} ${snippet} ${link}`.toLowerCase();
  return !UNSAFE_TERMS.some(term => content.includes(term));
}

function isTrustedSource(link) {
  const normalized = (link || '').toLowerCase();
  return TRUSTED_SOURCES.some(domain => normalized.includes(domain));
}

function normalizeResultType(item, defaultType = 'article') {
  if (item.type) {
    return item.type;
  }
  if (/youtube\.com|youtu\.be/.test(item.link || '')) {
    return 'video';
  }
  if (item.thumbnail) {
    return 'image';
  }
  return defaultType;
}

function normalizeSearchItem(item, defaultType = 'article') {
  const link = item.link || item.url || item.source || item.domain || '';
  const title = item.title || item.name || item.heading || item.snippet || 'Untitled result';
  const snippet = item.snippet || item.description || item.preview || '';

  return {
    title,
    snippet,
    link,
    displayLink: item.displayed_link || item.displayLink || item.domain || item.source || link,
    type: normalizeResultType({ ...item, link }, defaultType),
    thumbnail: item.thumbnail || item.thumbnail_link || item.image || item.thumbnail_src || null,
    trusted: isTrustedSource(link),
  };
}

async function fetchJson(url) {
  const response = await fetch(url);
  if (!response.ok) {
    const bodyText = await response.text().catch(() => '');
    throw new Error(`Search request failed: ${response.status} ${response.statusText} ${bodyText}`);
  }
  return response.json();
}

async function searchSerpApiWeb(query) {
  const { serpapiKey } = getSearchConfig();
  const encodedQuery = encodeURIComponent(enhanceQuery(query));
  const url = `https://serpapi.com/search.json?engine=google&q=${encodedQuery}&safe=active&num=10&gl=us&hl=en&api_key=${serpapiKey}`;
  const data = await fetchJson(url);
  const items = Array.isArray(data.organic_results) ? data.organic_results : [];

  return items
    .map(item => normalizeSearchItem(item, 'article'))
    .filter(item => isSafeContent(item.title, item.snippet, item.link));
}

async function searchSerpApiImages(query) {
  const { serpapiKey } = getSearchConfig();
  const encodedQuery = encodeURIComponent(enhanceQuery(query));
  const url = `https://serpapi.com/search.json?engine=google&q=${encodedQuery}&tbm=isch&safe=active&num=12&gl=us&hl=en&api_key=${serpapiKey}`;
  const data = await fetchJson(url);
  const items = Array.isArray(data.image_results) ? data.image_results : [];

  return items
    .map(item => normalizeSearchItem(item, 'image'))
    .filter(item => isSafeContent(item.title, item.snippet, item.link));
}

async function searchSerpApiVideos(query) {
  const { serpapiKey } = getSearchConfig();
  const encodedQuery = encodeURIComponent(enhanceQuery(query) + ' video YouTube');
  const url = `https://serpapi.com/search.json?engine=google&q=${encodedQuery}&tbm=vid&safe=active&num=10&gl=us&hl=en&api_key=${serpapiKey}`;
  const data = await fetchJson(url);
  const items = Array.isArray(data.video_results) ? data.video_results : [];

  return items
    .map(item => normalizeSearchItem(item, 'video'))
    .filter(item => isSafeContent(item.title, item.snippet, item.link));
}

async function searchGoogle(query, searchType = null, extraQuery = '') {
  const { apiKey, searchEngineId } = getSearchConfig();
  const enhancedQuery = enhanceQuery(query);
  const fullQuery = `${enhancedQuery} ${extraQuery}`.trim();
  const encodedQuery = encodeURIComponent(fullQuery);
  let url = `https://www.googleapis.com/customsearch/v1?key=${apiKey}&cx=${searchEngineId}&q=${encodedQuery}&num=10&safe=active`;
  if (searchType) {
    url += `&searchType=${searchType}`;
  }

  const data = await fetchJson(url);
  const items = Array.isArray(data.items) ? data.items : [];

  return items
    .map(item => normalizeSearchItem(item))
    .filter(item => isSafeContent(item.title, item.snippet, item.link));
}

async function safeSearchCall(fn, categoryName) {
  try {
    return await fn();
  } catch (error) {
    console.error(`Search category failed (${categoryName}):`, error.message || error);
    return [];
  }
}

// Main search function: fetches articles, images, and videos from SerpAPI (or Google fallback)
// Filters results for safe content and prioritizes trusted sources
async function searchAll(query) {
  try {
    const provider = getSearchConfig().provider;
    let articles = [];
    let images = [];
    let videos = [];

    if (provider === 'serpapi') {
      [articles, images, videos] = await Promise.all([
        safeSearchCall(() => searchSerpApiWeb(query), 'web'),
        safeSearchCall(() => searchSerpApiImages(query), 'images'),
        safeSearchCall(() => searchSerpApiVideos(query), 'videos'),
      ]);
    } else {
      [articles, images, videos] = await Promise.all([
        safeSearchCall(() => searchGoogle(query), 'web'),
        safeSearchCall(() => searchGoogle(query, 'image'), 'images'),
        safeSearchCall(() => searchGoogle(query, null, 'first aid training video YouTube'), 'videos'),
      ]);
    }

    const results = {
      articles: articles.filter(item => item.type === 'article'),
      images: images.filter(item => item.type === 'image'),
      videos: videos.filter(item => item.type === 'video'),
    };

    results.articles.sort((a, b) => {
      if (a.trusted && !b.trusted) return -1;
      if (!a.trusted && b.trusted) return 1;
      return 0;
    });

    results.videos.sort((a, b) => {
      if (a.trusted && !b.trusted) return -1;
      if (!a.trusted && b.trusted) return 1;
      return 0;
    });

    const totalResults = results.articles.length + results.images.length + results.videos.length;
    if (totalResults === 0) {
      return {
        articles: [],
        images: [],
        videos: [],
        message: 'No safe learning results found. Try a more specific first-aid topic.'
      };
    }
    return results;
  } catch (error) {
    console.error('Search error:', error);
    return {
      articles: [],
      images: [],
      videos: [],
      message: 'Search service temporarily unavailable. Please try again later.'
    };
  }
}

module.exports = {
  searchAll,
};

