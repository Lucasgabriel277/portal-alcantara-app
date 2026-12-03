// 1. Busca Tolerante a Acentos, Maiúsculas e Sinônimos
export function normalizeText(text = '') {
  return String(text)
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
}

const SYNONYMS = {
  barco: ['lancha', 'iate', 'ferry', 'travessia', 'embarcacao'],
  lancha: ['barco', 'iate', 'travessia'],
  ferry: ['balsa', 'travessia', 'carro'],
  hotel: ['pousada', 'hospedagem', 'dormir'],
  pousada: ['hotel', 'hospedagem'],
  comida: ['restaurante', 'lanchonete', 'almoco', 'jantar', 'pizza'],
  remedio: ['farmacia', 'drogaria', 'medicamento'],
  medico: ['hospital', 'posto', 'saude', 'upa'],
  conserto: ['eletricista', 'encanador', 'pedreiro', 'tecnico', 'manutencao'],
};

export function smartSearch(items, query, fields = ['title', 'name', 'category', 'description', 'tags']) {
  const cleanQuery = normalizeText(query);
  if (!cleanQuery) return items;

  const terms = cleanQuery.split(/\s+/);

  return items.filter((item) => {
    const searchableText = normalizeText(
      fields.map((f) => (Array.isArray(item[f]) ? item[f].join(' ') : item[f] || '')).join(' ')
    );

    return terms.every((term) => {
      if (searchableText.includes(term)) return true;
      const related = SYNONYMS[term] || [];
      return related.some((syn) => searchableText.includes(syn));
    });
  });
}

// 2. Clima e Ventos de Alcântara - MA (Open-Meteo + Cache Offline)
const WEATHER_CACHE_KEY = 'pa_weather_cache_v1';

function describeWeatherCode(code) {
  if (code === 0) return { label: 'Céu limpo', icon: '☀️', alert: false };
  if ([1, 2, 3].includes(code)) return { label: 'Parcialmente nublado', icon: '⛅', alert: false };
  if ([45, 48].includes(code)) return { label: 'Neblina', icon: '🌫️', alert: false };
  if ([51, 53, 55, 61, 63, 80, 81].includes(code)) return { label: 'Chuva leve a moderada', icon: '🌦️', alert: false };
  if ([65, 82, 95, 96, 99].includes(code)) return { label: 'Chuva forte / Trovoadas', icon: '⛈️', alert: true };
  return { label: 'Tempo estável', icon: '🌤️', alert: false };
}

export async function fetchAlcantaraWeather() {
  const url =
    'https://api.open-meteo.com/v1/forecast?latitude=-2.4083&longitude=-44.4150' +
    '&current=temperature_2m,apparent_temperature,weather_code,wind_speed_10m,precipitation_probability' +
    '&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max' +
    '&timezone=America%2FFortaleza&forecast_days=5';

  try {
    const res = await fetch(url);
    if (!res.ok) throw new Error('Falha na API de clima');
    const raw = await res.json();

    const currentInfo = describeWeatherCode(raw.current.weather_code);
    const wind = Math.round(raw.current.wind_speed_10m);
    const bayAlert = currentInfo.alert || wind >= 35;

    const formatted = {
      updatedAt: new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }),
      temp: Math.round(raw.current.temperature_2m),
      feelsLike: Math.round(raw.current.apparent_temperature),
      wind,
      rainChance: raw.current.precipitation_probability ?? 0,
      condition: currentInfo.label,
      icon: currentInfo.icon,
      bayAlert,
      bayStatus: bayAlert
        ? 'Atenção na Baía de São Marcos (vento/chuva)'
        : 'Baía de São Marcos favorável para travessia',
      daily: raw.daily.time.map((dateStr, idx) => {
        const info = describeWeatherCode(raw.daily.weather_code[idx]);
        return {
          date: dateStr,
          icon: info.icon,
          label: info.label,
          max: Math.round(raw.daily.temperature_2m_max[idx]),
          min: Math.round(raw.daily.temperature_2m_min[idx]),
          rain: raw.daily.precipitation_probability_max[idx] ?? 0,
        };
      }),
    };

    localStorage.setItem(WEATHER_CACHE_KEY, JSON.stringify(formatted));
    return { data: formatted, offline: false };
  } catch {
    const cached = localStorage.getItem(WEATHER_CACHE_KEY);
    if (cached) {
      return { data: JSON.parse(cached), offline: true };
    }
    return { data: null, offline: true };
  }
}

// 3. Cache Offline Genérico para Dados do Supabase
export function saveOfflineData(key, value) {
  try {
    localStorage.setItem(`pa_cache_${key}`, JSON.stringify({ ts: Date.now(), value }));
  } catch {
    // Ignora limite de armazenamento
  }
}

export function loadOfflineData(key, fallback = []) {
  try {
    const raw = localStorage.getItem(`pa_cache_${key}`);
    return raw ? JSON.parse(raw).value : fallback;
  } catch {
    return fallback;
  }
}