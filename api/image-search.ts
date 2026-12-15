export interface ImageResult {
  url: string;
  thumb: string;
  title: string;
}

async function searchGoogleCSE(query: string): Promise<ImageResult[]> {
  const apiKey = process.env.GOOGLE_CSE_API_KEY;
  const cx = process.env.GOOGLE_CSE_CX;
  if (!apiKey || !cx) return [];

  const endpoint = `https://www.googleapis.com/customsearch/v1?key=${encodeURIComponent(
    apiKey
  )}&cx=${encodeURIComponent(cx)}&searchType=image&num=10&safe=active&q=${encodeURIComponent(query)}`;

  const res = await fetch(endpoint, { signal: AbortSignal.timeout(5500) });
  if (!res.ok) return [];
  const data = (await res.json()) as {
    items?: Array<{ link?: string; title?: string; image?: { thumbnailLink?: string } }>;
  };

  return (data.items ?? [])
    .filter((i) => i.link && i.link.startsWith('https://'))
    .map((i) => ({
      url: i.link!,
      thumb: i.image?.thumbnailLink || i.link!,
      title: i.title || query
    }));
}

async function searchBingImages(query: string): Promise<ImageResult[]> {
  const url = `https://www.bing.com/images/async?q=${encodeURIComponent(
    query
  )}&first=1&count=16&mkt=pt-BR&adlt=moderate`;

  const res = await fetch(url, {
    headers: {
      'User-Agent':
        'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
      Accept: 'text/html,application/xhtml+xml',
      'Accept-Language': 'pt-BR,pt;q=0.9'
    },
    signal: AbortSignal.timeout(6000)
  });

  if (!res.ok) return [];
  const html = await res.text();

  const results: ImageResult[] = [];
  const seen = new Set<string>();

  // Extrai atributos m="{...}" dos cards do Bing Images
  const regex = /m="(\{[^"]+\})"/g;
  let match: RegExpExecArray | null;

  while ((match = regex.exec(html)) !== null && results.length < 14) {
    try {
      const decoded = match[1]
        .replace(/&quot;/g, '"')
        .replace(/&amp;/g, '&')
        .replace(/&#39;/g, "'");
      const meta = JSON.parse(decoded) as { murl?: string; turl?: string; t?: string };
      const imgUrl = meta.murl;
      if (!imgUrl || !imgUrl.startsWith('https://') || seen.has(imgUrl)) continue;
      seen.add(imgUrl);
      results.push({
        url: imgUrl,
        thumb: meta.turl || imgUrl,
        title: meta.t || query
      });
    } catch {
      // ignora entradas malformadas
    }
  }

  return results;
}

async function searchWikimedia(query: string): Promise<ImageResult[]> {
  const url = `https://commons.wikimedia.org/w/api.php?action=query&generator=search&gsrnamespace=6&gsrlimit=10&gsrsearch=${encodeURIComponent(
    query
  )}&prop=imageinfo&iiprop=url&iiurlwidth=400&format=json&origin=*`;

  const res = await fetch(url, { signal: AbortSignal.timeout(5000) });
  if (!res.ok) return [];
  const data = (await res.json()) as {
    query?: {
      pages?: Record<
        string,
        { title?: string; imageinfo?: Array<{ url?: string; thumburl?: string }> }
      >;
    };
  };

  const pages = Object.values(data.query?.pages ?? {});
  return pages
    .map((p) => ({
      url: p.imageinfo?.[0]?.url || '',
      thumb: p.imageinfo?.[0]?.thumburl || p.imageinfo?.[0]?.url || '',
      title: p.title?.replace(/^File:/, '') || query
    }))
    .filter((i) => i.url.startsWith('https://') && /\.(jpg|jpeg|png|webp)$/i.test(i.url));
}

export default async function handler(req: any, res: any) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  res.setHeader('Cache-Control', 's-maxage=3600, stale-while-revalidate=86400');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  const rawQuery = typeof req.query?.q === 'string' ? req.query.q.trim() : '';
  if (!rawQuery || rawQuery.length < 2) {
    return res.status(200).json({ images: [] });
  }

  try {
    let images = await searchGoogleCSE(rawQuery);
    if (images.length === 0) {
      images = await searchBingImages(rawQuery);
    }
    if (images.length === 0) {
      images = await searchWikimedia(rawQuery);
    }

    return res.status(200).json({ images });
  } catch (err) {
    return res.status(200).json({ images: [], error: 'Falha ao buscar imagens' });
  }
}
