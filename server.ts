import express from 'express';
import dotenv from 'dotenv';
import { GoogleGenAI } from '@google/genai';
import path from 'path';

dotenv.config();

const app = express();
app.use(express.json({ limit: '50mb' }));

// Server-side Gemini client with aistudio-build telemetry header
const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

// AI Optimization & Legal Justification Endpoint
app.post('/api/gemini/optimize', async (req, res) => {
  try {
    const { parcels, heirs, scenarioMode, assignments, equalizationData } = req.body;

    if (!parcels || !heirs || parcels.length === 0 || heirs.length === 0) {
      return res.status(400).json({
        error: 'Optimizasyon için en az 1 parsel ve 1 mirasçı verisi gereklidir.',
      });
    }

    const prompt = `
Sen Türk Miras Hukuku, Gayrimenkul Değerleme ve Kadastro Taksimi konularında uzman bir kıdemli hukuk ve finans danışmanısın.
Aşağıda miras intikaline konu taşınmazlar, mirasçılar ve yapılan matematiksel taksim (bin-packing) sonuçları yer almaktadır.

UYARI VE KESİN KURAL: Hiçbir çıktında, analizinde veya başlığında "resmi" sözcüğünü KESİNLİKLE KULLANMA. Mirasçılar arasında özel hukuk sözleşmesi, mutabakat metni ve ön protokol esas alınmalıdır.

=== VERİLER ===
Taksim Modu: ${scenarioMode === 'pure_independent' ? 'Tam Müstakil Taksim (Her parsele tek malik)' : 'Veraset Kolu Ortaklı Taksim (Aynı koldaki paydaşlar gerekirse ortak)'}
Toplam Parsel Sayısı: ${parcels.length}
Toplam Mirasçı Sayısı: ${heirs.length}

Parseller Özeti:
${parcels.slice(0, 30).map((p: any) => `- Ada/Parsel: ${p.ada}/${p.parselNo}, Alan: ${p.alanM2} m², Nitelik: ${p.nitelik || 'Belirtilmemiş'}, Değer: ${Number(p.toplamDegerTL || 0).toLocaleString('tr-TR')} TL`).join('\n')}

Mirasçılar ve Hak Edişleri:
${heirs.slice(0, 30).map((h: any) => `- ${h.adSoyad} (${h.kusak}. Kuşak, Kök Kol: ${h.kokMurisKolId || 'Kök'}), Hisse Oranı: ${h.hisseOrani}, Hak Edilen: ${Number(h.hakEdilenTL || 0).toLocaleString('tr-TR')} TL`).join('\n')}

Dağıtım ve İvaz (Denkleştirme) Özeti:
${equalizationData ? JSON.stringify(equalizationData, null, 2) : 'Hesaplanan dağılım'}

Lütfen aşağıdaki başlıklar altında Markdown formatında Türkçe detaylı, yapıcı ve tarafsız bir Taksim Değerlendirme Raporu oluştur:
1. Dağıtım Adaleti ve Hak Dengesi Analizi (Mirasçıların hak edişleri ile aldıkları taşınmazların orantısı)
2. Kök Mirasçılar (2. Kuşak ve Varsa Alt Kuşaklar) Bazında Coğrafi ve Mülkiyet Bütünlüğü (Koldan gelen paydaşlık ve mülkiyet bütünlüğü mantığı)
3. İvaz (Nakit Denkleştirme) Süreci ve Ödeme Güvenliği Önerileri (Borçlu ve alacaklıların mahsuplaşma ve ödeme takvimi)
4. Aile İçi Uzlaşma ve Noter Süreci Tavsiyeleri (Şarta bağlı vekalet ve ön mutabakat zaptının imza aşamaları)
5. Varsa Çekişme Riski Taşıyan Noktalar ve Çözüm Yolları

Rapor profesyonel, güven verici, uzlaştırıcı ve analitik bir dille hazırlanmalıdır.
`;

    const response = await ai.models.generateContent({
      model: 'gemini-3.8-flash',
      contents: prompt,
      config: {
        systemInstruction: 'Tarafsız, uzman gayrimenkul ve miras hukuku danışmanı olarak hareket et. Asla "resmi" kelimesini kullanma. Tamamen Türkçe ve anlaşılır yaz.',
      },
    });

    const reportText = response.text || 'Taksim analizi başarıyla tamamlandı.';
    return res.json({ report: reportText });
  } catch (error: any) {
    console.error('Gemini Optimization Error:', error);
    return res.status(500).json({
      error: error.message || 'Yapay zeka optimizasyon raporu oluşturulurken bir hata oluştu.',
    });
  }
});

// TKGM Parcel Proxy Architecture (from ACB-Soft/GPS-Plus)
const TKGM_HEADERS = {
  'User-Agent':
    'Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Mobile Safari/537.36',
  Referer: 'https://parselsorgu.tkgm.gov.tr/',
  Origin: 'https://parselsorgu.tkgm.gov.tr',
  Accept: 'application/json, text/plain, */*',
};

interface AdminItem {
  id: number;
  text: string;
}

interface CacheEntry<T> {
  data: T;
  expiresAt: number;
}

const adminCache = new Map<string, CacheEntry<AdminItem[]>>();
const CACHE_TTL_ILLER = 12 * 60 * 60 * 1000;
const CACHE_TTL_SUB = 6 * 60 * 60 * 1000;

function getCached(key: string): AdminItem[] | null {
  const entry = adminCache.get(key);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    adminCache.delete(key);
    return null;
  }
  return entry.data;
}

function setCached(key: string, data: AdminItem[], ttlMs: number): void {
  adminCache.set(key, { data, expiresAt: Date.now() + ttlMs });
}

function extractAdminItems(rawJson: unknown): AdminItem[] {
  const items: AdminItem[] = [];
  const obj = rawJson as {
    features?: Array<{ properties?: { id?: unknown; text?: unknown }; id?: unknown; text?: unknown }>;
  };
  const list = Array.isArray(obj?.features) ? obj.features : Array.isArray(rawJson) ? rawJson : [];
  for (const entry of list) {
    const props = entry?.properties ?? entry;
    const rawId = props?.id;
    const rawText = props?.text;
    const idNum = typeof rawId === 'number' ? rawId : Number(rawId);
    const textStr = typeof rawText === 'string' ? rawText.trim() : '';
    if (Number.isFinite(idNum) && idNum > 0 && textStr) {
      items.push({ id: idNum, text: textStr });
    }
  }
  items.sort((a, b) => a.text.localeCompare(b.text, 'tr'));
  return items;
}

function extractPolygonRing(geometry: unknown): { lat: number; lng: number }[] {
  const geom = geometry as { type?: string; coordinates?: unknown };
  if (!geom || !geom.coordinates) return [];
  let ring: unknown[] = [];
  if (geom.type === 'Polygon' && Array.isArray(geom.coordinates)) {
    const rings = geom.coordinates as unknown[][];
    if (Array.isArray(rings[0])) {
      ring = rings[0];
    }
  } else if (geom.type === 'MultiPolygon' && Array.isArray(geom.coordinates)) {
    const polygons = geom.coordinates as unknown[][][];
    let bestRing: unknown[] = [];
    for (const poly of polygons) {
      if (Array.isArray(poly) && Array.isArray(poly[0]) && poly[0].length > bestRing.length) {
        bestRing = poly[0];
      }
    }
    ring = bestRing;
  }
  const coords: { lat: number; lng: number }[] = [];
  for (const pt of ring) {
    if (Array.isArray(pt) && pt.length >= 2) {
      const lng = Number(pt[0]);
      const lat = Number(pt[1]);
      if (Number.isFinite(lat) && Number.isFinite(lng)) {
        coords.push({ lat, lng });
      }
    }
  }
  // Remove closing point if identical to the first point
  if (coords.length > 2) {
    const first = coords[0];
    const last = coords[coords.length - 1];
    if (Math.abs(first.lat - last.lat) < 1e-9 && Math.abs(first.lng - last.lng) < 1e-9) {
      coords.pop();
    }
  }
  return coords;
}

function normalizeParcelResponse(rawJson: unknown) {
  const collection = rawJson as { type?: string; features?: unknown[] };
  const feature = (
    collection?.type === 'FeatureCollection' && Array.isArray(collection.features)
      ? collection.features[0]
      : rawJson
  ) as {
    type?: string;
    geometry?: unknown;
    properties?: Record<string, unknown>;
  };

  if (!feature || !feature.geometry) {
    return null;
  }
  const coordinates = extractPolygonRing(feature.geometry);
  if (coordinates.length < 3) {
    return null;
  }
  const p = feature.properties ?? {};
  const str = (val: unknown): string =>
    typeof val === 'string' ? val.trim() : typeof val === 'number' ? String(val) : '';

  return {
    ilAd: str(p.ilAd || p.ilAdi),
    ilceAd: str(p.ilceAd || p.ilceAdi),
    mahalleAd: str(p.mahalleAd || p.mahalleAdi),
    mahalleId: Number(p.mahalleId || p.mahalleKodu || 0) || undefined,
    adaNo: str(p.adaNo || p.ada),
    parselNo: str(p.parselNo || p.parsel),
    alan: str(p.alan || p.tapuAlani || p.yuzolcumu),
    nitelik: str(p.nitelik),
    mevkii: str(p.mevkii || p.mevki),
    pafta: str(p.pafta),
    zeminKmdurum: str(p.zeminKmdurum || p.zeminTip),
    ozet: str(p.ozet),
    coordinates,
  };
}

async function fetchTkgmJson(url: string): Promise<{ status: number; data: unknown }> {
  const response = await fetch(url, {
    headers: TKGM_HEADERS,
    signal: AbortSignal.timeout(12000),
  });
  const text = await response.text();
  let parsed: unknown = null;
  try {
    parsed = text ? JSON.parse(text) : null;
  } catch {
    parsed = { Message: text };
  }
  return { status: response.status, data: parsed };
}

app.get('/api/parsel/iller', async (_req, res) => {
  try {
    const cached = getCached('iller');
    if (cached) {
      res.json({ items: cached });
      return;
    }
    const { status, data } = await fetchTkgmJson(
      'https://cbsapi.tkgm.gov.tr/megsiswebapi.v3.1/api/idariYapi/ilListe'
    );
    if (status < 200 || status >= 300) {
      res.status(502).json({ error: 'TKGM il listesi servisine erişilemedi.' });
      return;
    }
    const items = extractAdminItems(data);
    if (items.length > 0) setCached('iller', items, CACHE_TTL_ILLER);
    res.json({ items });
  } catch (err) {
    console.error('TKGM ilListe error:', err);
    res.status(502).json({ error: 'İl listesi yüklenirken bağlantı hatası oluştu.' });
  }
});

app.get('/api/parsel/ilceler/:ilId', async (req, res) => {
  const ilId = String(req.params.ilId || '').trim();
  if (!/^\d{1,6}$/.test(ilId)) {
    res.status(400).json({ error: 'Geçersiz il kimliği.' });
    return;
  }
  try {
    const cacheKey = `ilceler:${ilId}`;
    const cached = getCached(cacheKey);
    if (cached) {
      res.json({ items: cached });
      return;
    }
    const { status, data } = await fetchTkgmJson(
      `https://cbsapi.tkgm.gov.tr/megsiswebapi.v3.1/api/idariYapi/ilceListe/${encodeURIComponent(ilId)}`
    );
    if (status === 404) {
      res.status(404).json({ error: 'Seçilen il için ilçe bulunamadı.' });
      return;
    }
    if (status < 200 || status >= 300) {
      res.status(502).json({ error: 'TKGM ilçe listesi servisine erişilemedi.' });
      return;
    }
    const items = extractAdminItems(data);
    setCached(cacheKey, items, CACHE_TTL_SUB);
    res.json({ items });
  } catch (err) {
    console.error('TKGM ilceListe error:', err);
    res.status(502).json({ error: 'İlçe listesi yüklenirken bağlantı hatası oluştu.' });
  }
});

app.get('/api/parsel/mahalleler/:ilceId', async (req, res) => {
  const ilceId = String(req.params.ilceId || '').trim();
  if (!/^\d{1,8}$/.test(ilceId)) {
    res.status(400).json({ error: 'Geçersiz ilçe kimliği.' });
    return;
  }
  try {
    const cacheKey = `mahalleler:${ilceId}`;
    const cached = getCached(cacheKey);
    if (cached) {
      res.json({ items: cached });
      return;
    }
    const { status, data } = await fetchTkgmJson(
      `https://cbsapi.tkgm.gov.tr/megsiswebapi.v3.1/api/idariYapi/mahalleListe/${encodeURIComponent(ilceId)}`
    );
    if (status === 404) {
      res.status(404).json({ error: 'Seçilen ilçe için mahalle/köy bulunamadı.' });
      return;
    }
    if (status < 200 || status >= 300) {
      res.status(502).json({ error: 'TKGM mahalle listesi servisine erişilemedi.' });
      return;
    }
    const items = extractAdminItems(data);
    setCached(cacheKey, items, CACHE_TTL_SUB);
    res.json({ items });
  } catch (err) {
    console.error('TKGM mahalleListe error:', err);
    res.status(502).json({ error: 'Mahalle listesi yüklenirken bağlantı hatası oluştu.' });
  }
});

app.get('/api/parsel/sorgu/:mahalleId/:ada/:parsel', async (req, res) => {
  const mahalleId = String(req.params.mahalleId || '').trim();
  const ada = String(req.params.ada || '').trim();
  const parsel = String(req.params.parsel || '').trim();
  if (!/^\d{1,10}$/.test(mahalleId) || !/^\d{1,10}$/.test(ada) || !/^\d{1,10}$/.test(parsel)) {
    res.status(400).json({ error: 'Mahalle, ada ve parsel numaraları yalnızca rakamlardan oluşmalıdır.' });
    return;
  }
  try {
    const { status, data } = await fetchTkgmJson(
      `https://cbsapi.tkgm.gov.tr/megsiswebapi.v3.1/api/parsel/${encodeURIComponent(mahalleId)}/${encodeURIComponent(ada)}/${encodeURIComponent(parsel)}`
    );
    if (status === 404) {
      res.status(404).json({ error: 'Girilen ada ve parsel numarasıyla eşleşen bir kayıt bulunamadı.' });
      return;
    }
    if (status < 200 || status >= 300) {
      const msg = (data as { Message?: string })?.Message || 'TKGM parsel sorgusu başarısız oldu.';
      res.status(502).json({ error: msg });
      return;
    }
    const parcel = normalizeParcelResponse(data);
    if (!parcel) {
      res.status(404).json({ error: 'Parsel geometrisi alınamadı.' });
      return;
    }
    res.json({ parcel });
  } catch (err) {
    console.error('TKGM parsel query error:', err);
    res.status(502).json({ error: 'TKGM servisine bağlanılamadı. Lütfen tekrar deneyin.' });
  }
});

// Dev server or Production static serving
async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    // Provide a WebSocket-free /@vite/client shim when HMR is disabled so Vite 8's client does not throw WebSocket closed errors
    app.get('/@vite/client', (_req, res) => {
      res.type('application/javascript').send(`
const sheetsMap = new Map();
const linkSheetsMap = new Map();
if (typeof document !== 'undefined') {
  document.querySelectorAll('style[data-vite-dev-id]').forEach((el) => {
    sheetsMap.set(el.getAttribute('data-vite-dev-id'), el);
  });
  document.querySelectorAll('link[rel="stylesheet"][data-vite-dev-id]').forEach((el) => {
    linkSheetsMap.set(el.getAttribute('data-vite-dev-id'), el);
  });
}
let lastInsertedStyle;
export function updateStyle(id, content) {
  if (linkSheetsMap.has(id)) return;
  let style = sheetsMap.get(id);
  if (!style) {
    style = document.createElement('style');
    style.setAttribute('type', 'text/css');
    style.setAttribute('data-vite-dev-id', id);
    style.textContent = content;
    if (!lastInsertedStyle) {
      document.head.appendChild(style);
      setTimeout(() => { lastInsertedStyle = undefined; }, 0);
    } else {
      lastInsertedStyle.insertAdjacentElement('afterend', style);
    }
    lastInsertedStyle = style;
  } else if (style.textContent !== content) {
    style.textContent = content;
  }
  sheetsMap.set(id, style);
}
export function removeStyle(id) {
  if (linkSheetsMap.has(id)) {
    document.querySelectorAll('link[rel="stylesheet"][data-vite-dev-id="' + CSS.escape(id) + '"]').forEach((el) => el.remove());
    linkSheetsMap.delete(id);
  }
  const style = sheetsMap.get(id);
  if (style) {
    document.head.removeChild(style);
    sheetsMap.delete(id);
  }
}
export function createHotContext() {
  return {
    data: {},
    accept() {},
    acceptExports() {},
    dispose() {},
    prune() {},
    decline() {},
    invalidate() {},
    on() {},
    off() {},
    send() {},
  };
}
export function injectQuery(url, queryToInject) {
  if (url[0] !== '.' && url[0] !== '/') return url;
  const pathname = url.replace(/[?#].*$/, '');
  const { search, hash } = new URL(url, 'http://vite.dev');
  return pathname + '?' + queryToInject + (search ? '&' + search.slice(1) : '') + (hash || '');
}
export class ErrorOverlay {
  constructor(err) {
    if (err?.message) console.error(err.message);
  }
  close() {}
}
`);
    });

    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false, ws: false, watch: null },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static('dist'));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve('dist/index.html'));
    });
  }

  const PORT = 3000;
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running at http://0.0.0.0:${PORT}`);
  });
}

startServer();
