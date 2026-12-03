import { supabase } from '../supabaseClient';
import { fetchBloggerPosts } from './bloggerSync';
import { INITIAL_EVENTS, INITIAL_NEWS, INITIAL_PLACES } from '../data/alcantaraData';

export const DEFAULT_CROSSINGS = [
  {
    id: 'tr-bahia-star',
    name: 'Lancha Bahia Star',
    company: 'Bahia Star Transporte Marítimo',
    type: 'lancha',
    route: 'Cais da Praia Grande (São Luís) ↔ Porto do Jacaré (Alcântara)',
    duration: '1h10 a 1h25',
    price_info: 'R$ 20,00 por passageiro',
    schedules: ['07:00', '15:00'],
    schedules_to_alc: ['07:00 (Saída São Luís → Alcântara)'],
    schedules_to_slz: ['15:00 (Retorno Alcântara → São Luís)'],
    daily_calendar: {
      '2026-12-01': { to_alc: ['09:00 (Saída São Luís → Alcântara)'], to_slz: ['13:30 (Retorno Alcântara → São Luís)'] },
      '2026-12-02': { to_alc: ['10:00 (Saída São Luís → Alcântara)'], to_slz: ['14:30 (Retorno Alcântara → São Luís)'] },
      '2026-12-03': { to_alc: ['11:30 (Saída São Luís → Alcântara)'], to_slz: ['15:30 (Retorno Alcântara → São Luís)'] },
      '2026-12-04': { to_alc: ['12:30 (Saída São Luís → Alcântara)'], to_slz: ['16:30 (Retorno Alcântara → São Luís)'] },
      '2026-12-05': { to_alc: ['06:00 (Saída São Luís → Alcântara)'], to_slz: ['15:00 (Retorno Alcântara → São Luís)'] },
      '2026-12-06': { to_alc: ['07:00 (Saída São Luís → Alcântara)'], to_slz: ['15:00 (Retorno Alcântara → São Luís)'] },
      '2026-12-07': { to_alc: ['07:00 (Saída São Luís → Alcântara)'], to_slz: ['15:00 (Retorno Alcântara → São Luís)'] },
      '2026-12-08': { to_alc: ['07:00 (Saída São Luís → Alcântara)'], to_slz: ['15:00 (Retorno Alcântara → São Luís)'] },
      '2026-12-09': { to_alc: ['07:00 (Saída São Luís → Alcântara)'], to_slz: ['15:00 (Retorno Alcântara → São Luís)'] },
      '2026-12-10': { to_alc: ['07:00 (Saída São Luís → Alcântara)'], to_slz: ['15:30 (Retorno Alcântara → São Luís)'] },
      '2026-12-11': { to_alc: ['07:00 (Saída São Luís → Alcântara)'], to_slz: ['16:00 (Retorno Alcântara → São Luís)'] },
      '2026-12-12': { to_alc: ['07:00 (Saída São Luís → Alcântara)'], to_slz: ['16:30 (Retorno Alcântara → São Luís)'] },
      '2026-12-13': { to_alc: ['07:00 (Saída São Luís → Alcântara)'], to_slz: ['10:30 (Retorno Alcântara → São Luís)'] },
      '2026-12-14': { to_alc: ['07:00 (Saída São Luís → Alcântara)'], to_slz: ['11:00 (Retorno Alcântara → São Luís)'] },
      '2026-12-15': { to_alc: ['07:30 (Saída São Luís → Alcântara)'], to_slz: ['11:30 (Retorno Alcântara → São Luís)'] },
      '2026-12-16': { to_alc: ['08:00 (Saída São Luís → Alcântara)'], to_slz: ['12:30 (Retorno Alcântara → São Luís)'] },
      '2026-12-17': { to_alc: ['09:00 (Saída São Luís → Alcântara)'], to_slz: ['13:30 (Retorno Alcântara → São Luís)'] },
      '2026-12-18': { to_alc: ['10:00 (Saída São Luís → Alcântara)'], to_slz: ['14:30 (Retorno Alcântara → São Luís)'] },
      '2026-12-19': { to_alc: ['11:30 (Saída São Luís → Alcântara)'], to_slz: ['15:30 (Retorno Alcântara → São Luís)'] },
      '2026-12-20': { to_alc: ['12:30 (Saída São Luís → Alcântara)'], to_slz: ['16:30 (Retorno Alcântara → São Luís)'] },
      '2026-12-21': { to_alc: ['06:00 (Saída São Luís → Alcântara)'], to_slz: ['15:00 (Retorno Alcântara → São Luís)'] },
      '2026-12-22': { to_alc: ['07:00 (Saída São Luís → Alcântara)'], to_slz: ['15:00 (Retorno Alcântara → São Luís)'] },
      '2026-12-23': { to_alc: ['07:00 (Saída São Luís → Alcântara)'], to_slz: ['15:00 (Retorno Alcântara → São Luís)'] },
      '2026-12-24': { to_alc: ['07:00 (Saída São Luís → Alcântara)'], to_slz: ['15:00 (Retorno Alcântara → São Luís)'] },
      '2026-12-25': { to_alc: ['08:00 (Saída São Luís → Alcântara)'], to_slz: ['15:30 (Retorno Alcântara → São Luís)'] },
      '2026-12-26': { to_alc: ['07:00 (Saída São Luís → Alcântara)'], to_slz: ['16:30 (Retorno Alcântara → São Luís)'] },
      '2026-12-27': { to_alc: ['07:00 (Saída São Luís → Alcântara)'], to_slz: ['10:30 (Retorno Alcântara → São Luís)'] },
      '2026-12-28': { to_alc: ['07:00 (Saída São Luís → Alcântara)'], to_slz: ['11:00 (Retorno Alcântara → São Luís)'] },
      '2026-12-29': { to_alc: ['07:30 (Saída São Luís → Alcântara)'], to_slz: ['12:00 (Retorno Alcântara → São Luís)'] },
      '2026-12-30': { to_alc: ['08:30 (Saída São Luís → Alcântara)'], to_slz: ['13:00 (Retorno Alcântara → São Luís)'] },
      '2026-12-31': { to_alc: ['09:30 (Saída São Luís → Alcântara)'], to_slz: ['14:00 (Retorno Alcântara → São Luís)'] },
    },
    pier: 'Porto do Jacaré (Alcântara) / Cais da Praia Grande (SLZ)',
    lat: -2.4112,
    lng: -44.4125,
    phone: '5598999990005',
    instagram: 'https://www.instagram.com/lanchabahiastar',
    boarding_info:
      'A lancha sai de São Luís rumo a Alcântara e realiza o retorno de Alcântara para São Luís no período da tarde. Chegue com pelo menos 30 minutos de antecedência.',
    notes: 'Programação oficial de Dezembro/2026 conforme a tábua de marés da Baía de São Marcos.',
    active: true,
  },
  {
    id: 'tr-iate-barraqueiro',
    name: 'Iate Barraqueiro',
    company: 'Iate Barraqueiro',
    type: 'iate',
    route: "Alcântara (Ponta d'Areia / Cais) ↔ São Luís",
    duration: '1h20 a 1h40',
    price_info: 'R$ 20,00 por passageiro',
    schedules: ['05:00', '15:00'],
    schedules_to_slz: ['05:00 (Saída de Alcântara)'],
    schedules_to_alc: ['15:00 (Saída de São Luís)'],
    daily_calendar: {
      '2026-11-30': { to_slz: ['Sem viagem (Saída de Alcântara)'], to_alc: ['13:00 (Saída de São Luís)'] },
      '2026-12-01': { to_slz: ["05:00 – Ponta d'Areia"], to_alc: ['13:40 (Saída de São Luís)'] },
      '2026-12-02': { to_slz: ["05:00 – Ponta d'Areia"], to_alc: ['14:30 (Saída de São Luís)'] },
      '2026-12-03': { to_slz: ["05:00 – Ponta d'Areia"], to_alc: ['15:00 (Saída de São Luís)'] },
      '2026-12-04': { to_slz: ["05:00 – Ponta d'Areia"], to_alc: ['16:00 (Saída de São Luís)'] },
      '2026-12-05': { to_slz: ['05:00 – Cais'], to_alc: ['16:30 (Saída de São Luís)'] },
      '2026-12-06': { to_slz: ['Sem viagem'], to_alc: ['Sem viagem'] },
      '2026-12-07': { to_slz: ['05:00 – Cais'], to_alc: ['15:30 (Saída de São Luís)'] },
    },
    pier: "Ponta d'Areia / Cais de Alcântara - MA",
    lat: -2.4112,
    lng: -44.4125,
    phone: '5598999990007',
    instagram: 'https://www.instagram.com/iate_barraqueiro',
    boarding_info:
      "Atenção ao ponto de embarque em Alcântara (Ponta d'Areia ou Cais) conforme a data. Chegar com 30 minutos de antecedência.",
    notes: 'Consulte sempre o Instagram oficial @iate_barraqueiro para atualizações semanais.',
    active: true,
  },
  {
    id: 'tr-ferry-serviporto',
    name: 'Ferry-Boat — Servi Porto (Cidade Araioses)',
    company: 'Servi Porto',
    type: 'ferry',
    route: 'Terminal Ponta da Espera (SLZ) ↔ Terminal do Cujupe (Alcântara)',
    duration: '1h20 de travessia + 45 a 50 min via MA-106 até a sede',
    price_info: 'Passageiro: R$ 13,50 • Moto: R$ 45,00 • Carro passeio: R$ 105,00',
    schedules: ['03:00', '10:00', '15:30'],
    schedules_to_alc: ['03:00 (Segunda a sábado)', '10:00 (Diário)', '15:30 (Diário)'],
    schedules_to_slz: [
      '05:50 (Segunda a sábado — não opera domingo)',
      '12:30 (Diário)',
      '18:30 (Diário)',
    ],
    daily_calendar: {},
    pier: 'Terminal do Cujupe, Alcântara - MA',
    lat: -2.3564,
    lng: -44.6215,
    phone: '',
    instagram: '',
    boarding_info:
      'Aos domingos não ocorre a primeira viagem das 05h50 saindo do Cujupe. Passageiros devem chegar com 30 min de antecedência e veículos com 45 min. Vans e táxis fazem o trajeto Cujupe ↔ Sede (45 a 50 min).',
    notes: 'Operado pela Servi Porto (Embarcação Cidade Araioses).',
    active: true,
  },
  {
    id: 'tr-ferry-henvil-miguel',
    name: 'Ferry-Boat — Henvil (São Miguel)',
    company: 'Henvil Transportes',
    type: 'ferry',
    route: 'Terminal Ponta da Espera (SLZ) ↔ Terminal do Cujupe (Alcântara)',
    duration: '1h20 de travessia + 45 a 50 min via MA-106 até a sede',
    price_info: 'Passageiro: R$ 13,50 • Moto: R$ 45,00 • Carro passeio: R$ 105,00',
    schedules: ['04:00', '11:00', '17:00'],
    schedules_to_alc: ['04:00 (Diário)', '11:00 (Diário)', '17:00 (Diário)'],
    schedules_to_slz: ['06:30 (Diário)', '13:30 (Diário)', '19:30 (Diário)'],
    daily_calendar: {},
    pier: 'Terminal do Cujupe, Alcântara - MA',
    lat: -2.3564,
    lng: -44.6215,
    phone: '',
    instagram: '',
    boarding_info:
      'Chegada com 30 minutos de antecedência para passageiros a pé e 45 minutos para embarque de veículos. No Cujupe há conexão com vans e táxis até a sede de Alcântara.',
    notes: 'Operado pela Henvil (Embarcação São Miguel) — saídas diárias.',
    active: true,
  },
  {
    id: 'tr-ferry-henvil-gabriel',
    name: 'Ferry-Boat — Henvil (São Gabriel)',
    company: 'Henvil Transportes',
    type: 'ferry',
    route: 'Terminal Ponta da Espera (SLZ) ↔ Terminal do Cujupe (Alcântara)',
    duration: '1h20 de travessia + 45 a 50 min via MA-106 até a sede',
    price_info: 'Passageiro: R$ 13,50 • Moto: R$ 45,00 • Carro passeio: R$ 105,00',
    schedules: ['05:00', '12:00', '18:00'],
    schedules_to_alc: ['05:00 (Diário)', '12:00 (Diário)', '18:00 (Diário)'],
    schedules_to_slz: ['07:50 (Diário)', '14:50 (Diário)', '20:50 (Diário)'],
    daily_calendar: {},
    pier: 'Terminal do Cujupe, Alcântara - MA',
    lat: -2.3564,
    lng: -44.6215,
    phone: '',
    instagram: '',
    boarding_info:
      'Chegada com 30 minutos de antecedência para passageiros a pé e 45 minutos para veículos com documentação (CRLV e CNH).',
    notes: 'Operado pela Henvil (Embarcação São Gabriel) — saídas diárias.',
    active: true,
  },
  {
    id: 'tr-ferry-internacional',
    name: 'Ferry-Boat — Internacional Marítima',
    company: 'Internacional Marítima',
    type: 'ferry',
    route: 'Terminal Ponta da Espera (SLZ) ↔ Terminal do Cujupe (Alcântara)',
    duration: '1h20 de travessia + 45 a 50 min via MA-106 até a sede',
    price_info: 'Passageiro: R$ 13,50 • Moto: R$ 45,00 • Carro passeio: R$ 105,00',
    schedules: ['07:00', '08:00', '13:30', '14:30', '20:00'],
    schedules_to_alc: [
      '07:00 (Diário)',
      '08:00 (Diário)',
      '13:30 (Diário)',
      '14:30 (Diário)',
      '20:00 (Diário)',
    ],
    schedules_to_slz: [
      '09:30 (Diário)',
      '10:30 (Diário)',
      '16:00 (Diário)',
      '17:00 (Diário)',
      '22:30 (Diário)',
    ],
    daily_calendar: {},
    pier: 'Terminal do Cujupe, Alcântara - MA',
    lat: -2.3564,
    lng: -44.6215,
    phone: '',
    instagram: '',
    boarding_info:
      'Chegada mínima de 30 min para passageiros e 45 min para veículos. Em feriados e fins de semana prolongados, recomenda-se compra antecipada.',
    notes: 'Operado pela Internacional Marítima — 5 horários diários em cada sentido.',
    active: true,
  },
  {
    id: 'tr-cidade-alcantara-suspenso',
    name: 'Iate Cidade de Alcântara (Sem viagens)',
    company: 'Navegação Cidade de Alcântara',
    type: 'iate',
    route: 'Porto do Jacaré (Alcântara) ↔ São Luís',
    duration: 'Operação suspensa no momento',
    price_info: 'Sem viagens no momento',
    schedules: ['Sem viagens'],
    schedules_to_alc: ['Sem viagem no momento'],
    schedules_to_slz: ['Sem viagem no momento'],
    daily_calendar: {},
    pier: 'Porto do Jacaré, Alcântara - MA',
    lat: -2.4112,
    lng: -44.4125,
    phone: '',
    instagram: 'https://www.instagram.com/barco_cidade_dealcantara',
    boarding_info:
      'O Iate Cidade de Alcântara não está realizando viagens no momento. Utilize a Lancha Bahia Star, o Iate Barraqueiro ou os Ferry-Boats.',
    notes: 'Aviso informativo atualizado no Portal Alcântara.',
    active: true,
    suspended: true,
  },
];

export const DEFAULT_TIDE_ALERT = {
  high_tide: '06:45 (5.4m) • 19:10 (5.2m)',
  low_tide: '00:30 (1.1m) • 12:55 (1.3m)',
  bay_note: 'Horários sincronizados automaticamente com o calendário do aparelho.',
};

function normalizePlace(row) {
  return {
    ...row,
    isPartner: Boolean(row.is_partner ?? row.isPartner),
    reviewsCount: Number(row.reviews_count ?? row.reviewsCount ?? 1),
    rating: Number(row.rating ?? 5.0),
    coverImage: row.cover_image || row.coverImage || '',
    logoUrl: row.logo_url || row.logoUrl || row.cover_image || row.coverImage || '',
    priceInfo: row.price_info || row.priceInfo || '',
  };
}

export async function syncPortalData() {
  let blogPosts = [];
  try {
    blogPosts = await fetchBloggerPosts(15);
  } catch {
    blogPosts = [];
  }

  let cloudNews = [];
  let cloudEvents = [];
  let cloudPlaces = [];
  let fromCloud = false;

  if (supabase) {
    try {
      const [nRes, eRes, pRes] = await Promise.all([
        supabase.from('news').select('*').order('created_at', { ascending: false }).limit(20),
        supabase.from('events').select('*').order('date', { ascending: true }).limit(40),
        supabase
          .from('places')
          .select('*')
          .eq('approved', true)
          .order('is_partner', { ascending: false })
          .order('created_at', { ascending: false })
          .limit(80),
      ]);

      if (!nRes.error && Array.isArray(nRes.data)) {
        cloudNews = nRes.data.map((item) => ({
          ...item,
          coverImage: item.cover_image || item.coverImage || '',
        }));
        fromCloud = true;
      }

      if (!eRes.error && Array.isArray(eRes.data)) {
        cloudEvents = eRes.data.map((item) => ({
          ...item,
          coverImage: item.cover_image || item.coverImage || '',
          priceInfo: item.price_info || item.priceInfo || '',
        }));
        fromCloud = true;
      }

      if (!pRes.error && Array.isArray(pRes.data)) {
        cloudPlaces = pRes.data.map(normalizePlace);
        fromCloud = true;
      }
    } catch {
      fromCloud = false;
    }
  }

  const mergedNews = [...cloudNews, ...blogPosts];
  const finalNews = mergedNews.length > 0 ? mergedNews : INITIAL_NEWS;
  const finalEvents = cloudEvents.length > 0 ? cloudEvents : INITIAL_EVENTS;
  const basePlaces = INITIAL_PLACES.map(normalizePlace);
  const finalPlaces = cloudPlaces.length > 0 ? [...cloudPlaces, ...basePlaces] : basePlaces;

  try {
    localStorage.setItem('pa_offline_news', JSON.stringify(finalNews));
    localStorage.setItem('pa_offline_events', JSON.stringify(finalEvents));
    localStorage.setItem('pa_offline_places', JSON.stringify(finalPlaces));
  } catch {
    // Ignora quota
  }

  return {
    news: finalNews,
    events: finalEvents,
    places: finalPlaces,
    fromCloud: fromCloud || blogPosts.length > 0,
  };
}

export async function fetchCrossingsAndTide() {
  let crossings = DEFAULT_CROSSINGS;
  let tide = DEFAULT_TIDE_ALERT;

  try {
    const cachedCrossings = JSON.parse(localStorage.getItem('pa_offline_crossings_v2') || 'null');
    if (Array.isArray(cachedCrossings) && cachedCrossings.length > 0) {
      crossings = cachedCrossings;
    }
    const cachedTide = JSON.parse(localStorage.getItem('pa_offline_tide') || 'null');
    if (cachedTide && cachedTide.high_tide) {
      tide = cachedTide;
    }
  } catch {
    // Segue com padrão
  }

  if (!supabase) return { crossings, tide };

  try {
    const [{ data: cData }, { data: tData }] = await Promise.all([
      supabase
        .from('crossings')
        .select('*')
        .eq('active', true)
        .order('sort_order', { ascending: true }),
      supabase
        .from('tide_alerts')
        .select('*')
        .order('updated_at', { ascending: false })
        .limit(1),
    ]);

    if (Array.isArray(cData) && cData.length > 0) {
      crossings = cData;
      localStorage.setItem('pa_offline_crossings_v2', JSON.stringify(cData));
    }

    if (Array.isArray(tData) && tData.length > 0) {
      tide = tData[0];
      localStorage.setItem('pa_offline_tide', JSON.stringify(tData[0]));
    }
  } catch {
    // Mantém cache offline
  }

  return { crossings, tide };
}

export async function submitPlaceReview({ placeId, rating, comment }) {
  if (!supabase) return { ok: false };
  try {
    const { error } = await supabase.from('place_reviews').insert([
      {
        place_id: String(placeId),
        rating: Number(rating) || 5,
        comment: String(comment).trim(),
        approved: false,
      },
    ]);
    return { ok: !error };
  } catch {
    return { ok: false };
  }
}

export async function fetchApprovedReviews(placeId) {
  if (!supabase || !placeId) return [];
  try {
    const { data, error } = await supabase
      .from('place_reviews')
      .select('id, rating, comment, created_at')
      .eq('place_id', String(placeId))
      .eq('approved', true)
      .order('created_at', { ascending: false })
      .limit(20);

    if (error || !data) return [];
    return data;
  } catch {
    return [];
  }
}

export async function submitProviderSelfRegistration(payload) {
  if (!supabase) {
    return { ok: false, error: 'Sem conexão com o servidor no momento.' };
  }
  try {
    const { error } = await supabase.from('places').insert([
      {
        name: payload.name,
        type: payload.type,
        category: payload.category,
        address: payload.address || 'Alcântara - MA',
        hours: payload.hours || '08:00 - 18:00',
        phone: payload.phone || '',
        price_info: payload.priceInfo || '',
        logo_url: payload.logoUrl || null,
        cover_image: payload.logoUrl || null,
        description: payload.description || '',
        is_partner: false,
        approved: false,
        rating: 5.0,
        reviews_count: 1,
        lat: -2.4085,
        lng: -44.4152,
      },
    ]);
    return { ok: !error, error: error?.message };
  } catch (err) {
    return { ok: false, error: err?.message || 'Erro ao enviar cadastro.' };
  }
}

export async function uploadPortalImage(file, folder = 'geral') {
  if (!supabase || !file) {
    return { ok: false, error: 'Supabase não conectado ou arquivo inválido.' };
  }

  try {
    const ext = (file.name?.split('.').pop() || 'jpg').toLowerCase().replace(/[^a-z0-9]/g, '');
    const fileName = `${folder}/${Date.now()}_${Math.random().toString(36).slice(2, 8)}.${ext || 'jpg'}`;

    const { error: uploadError } = await supabase.storage
      .from('portal-media')
      .upload(fileName, file, {
        cacheControl: '3600',
        upsert: false,
      });

    if (uploadError) {
      return { ok: false, error: uploadError.message };
    }

    const { data } = supabase.storage.from('portal-media').getPublicUrl(fileName);
    return { ok: true, url: data?.publicUrl || '' };
  } catch (err) {
    return { ok: false, error: err?.message || 'Falha ao enviar imagem.' };
  }
}