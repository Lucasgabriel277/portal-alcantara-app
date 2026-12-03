import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Share } from '@capacitor/share';
import './design-system.css';
import { INITIAL_EVENTS, INITIAL_NEWS, INITIAL_PLACES } from './data/alcantaraData';
import { fetchAlcantaraWeather, loadOfflineData, smartSearch } from './utils/portalUtils';
import {
  DEFAULT_CROSSINGS,
  fetchCrossingsAndTide,
  submitProviderSelfRegistration,
  syncPortalData,
  uploadPortalImage,
} from './utils/supabaseSync';
import {
  calculateDistanceKm,
  formatDistanceLabel,
  getCurrentUserCoords,
  useNativeBridge,
} from './utils/useNativeBridge';
import { WeatherFullPanel, WeatherPill } from './components/WeatherWidget';
import { PlaceDetailModal } from './components/PlaceDetailModal';
import { TravessiasTab } from './components/TravessiasTab';
import AdminPanel from './AdminPanel';
import { getDictionary, SUPPORTED_LANGS, translateItemsList, translateText } from './i18n';

function getWeekBounds(mode) {
  const now = new Date();
  const startToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const day = startToday.getDay();

  if (mode === 'weekend') {
    const diffToFriday = day === 0 ? -2 : 5 - day;
    const friday = new Date(startToday);
    friday.setDate(startToday.getDate() + diffToFriday);
    const sunday = new Date(friday);
    sunday.setDate(friday.getDate() + 2);
    return { start: friday, end: sunday };
  }

  const nextWeek = new Date(startToday);
  nextWeek.setDate(startToday.getDate() + 7);
  return { start: startToday, end: nextWeek };
}

function parseIsoDateLocal(isoStr) {
  if (!isoStr || !/^\d{4}-\d{2}-\d{2}$/.test(String(isoStr))) return null;
  const [y, m, d] = String(isoStr).split('-').map(Number);
  return new Date(y, m - 1, d);
}

export default function App() {
  const [theme, setTheme] = useState(() => localStorage.getItem('pa_theme') || 'light');
  const [lang, setLang] = useState(() => localStorage.getItem('pa_lang') || 'pt');
  const [activeTab, setActiveTab] = useState('inicio');
  const [searchQuery, setSearchQuery] = useState('');
  const [guiaFilter, setGuiaFilter] = useState('todos');
  const [sortByNearest, setSortByNearest] = useState(false);
  const [userCoords, setUserCoords] = useState(null);
  const [loadingGps, setLoadingGps] = useState(false);
  const [explorarSubtab, setExplorarSubtab] = useState('eventos');
  const [eventRangeFilter, setEventRangeFilter] = useState('todos');
  const [selectedItem, setSelectedItem] = useState(null);

  const [registerOpen, setRegisterOpen] = useState(false);
  const [regName, setRegName] = useState('');
  const [regType, setRegType] = useState('servico');
  const [regCategory, setRegCategory] = useState('Serviços');
  const [regAddress, setRegAddress] = useState('');
  const [regHours, setRegHours] = useState('08:00 - 18:00');
  const [regPhone, setRegPhone] = useState('');
  const [regPrice, setRegPrice] = useState('');
  const [regLogo, setRegLogo] = useState('');
  const [regDesc, setRegDesc] = useState('');
  const [regUploading, setRegUploading] = useState(false);
  const [regSubmitting, setRegSubmitting] = useState(false);

  const [adminOpen, setAdminOpen] = useState(
    () => typeof window !== 'undefined' && window.location.hash === '#admin-portal'
  );
  const [toast, setToast] = useState('');

  const secretTapRef = useRef({ count: 0, timer: null });

  const [favorites, setFavorites] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('pa_favorites') || '[]');
    } catch {
      return [];
    }
  });

  const [baseNews, setBaseNews] = useState(() => loadOfflineData('news', INITIAL_NEWS));
  const [baseEvents, setBaseEvents] = useState(() => loadOfflineData('events', INITIAL_EVENTS));
  const [basePlaces, setBasePlaces] = useState(() => loadOfflineData('places', INITIAL_PLACES));
  const [baseCrossings, setBaseCrossings] = useState(DEFAULT_CROSSINGS);
  const [baseWeather, setBaseWeather] = useState(null);

  const [news, setNews] = useState(baseNews);
  const [events, setEvents] = useState(baseEvents);
  const [places, setPlaces] = useState(basePlaces);
  const [weather, setWeather] = useState(null);
  const [cloudSynced, setCloudSynced] = useState(false);

  const t = useMemo(() => getDictionary(lang), [lang]);

  const showToast = useCallback((msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 2600);
  }, []);

  const handleSecretBoatTap = useCallback(() => {
    setActiveTab('travessias');
    const ref = secretTapRef.current;
    ref.count += 1;
    clearTimeout(ref.timer);
    if (ref.count >= 5) {
      ref.count = 0;
      setAdminOpen(true);
    } else {
      ref.timer = setTimeout(() => {
        ref.count = 0;
      }, 2000);
    }
  }, []);

  useEffect(() => {
    const onHashChange = () => {
      if (window.location.hash === '#admin-portal') {
        setAdminOpen(true);
      }
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const toggleFavorite = useCallback(
    (placeId) => {
      const idStr = String(placeId);
      setFavorites((prev) => {
        const exists = prev.includes(idStr);
        const next = exists ? prev.filter((id) => id !== idStr) : [...prev, idStr];
        localStorage.setItem('pa_favorites', JSON.stringify(next));
        showToast(exists ? t.removedFavorite : t.savedFavorite);
        return next;
      });
    },
    [showToast, t]
  );

  const handleToggleNearMe = useCallback(async () => {
    if (sortByNearest) {
      setSortByNearest(false);
      return;
    }
    setLoadingGps(true);
    const res = await getCurrentUserCoords();
    setLoadingGps(false);
    if (res.ok) {
      setUserCoords({ lat: res.lat, lng: res.lng });
      setSortByNearest(true);
    } else {
      showToast(t.gpsUnavailable);
    }
  }, [sortByNearest, showToast, t]);

  const { isOffline } = useNativeBridge({
    hasOpenModal: Boolean(selectedItem || adminOpen || registerOpen),
    closeModal: () => {
      if (adminOpen) setAdminOpen(false);
      else if (registerOpen) setRegisterOpen(false);
      else setSelectedItem(null);
    },
    activeTab,
    setActiveTab,
    showToast,
  });

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('pa_theme', theme);
  }, [theme]);

  useEffect(() => {
    document.documentElement.setAttribute('lang', lang);
    localStorage.setItem('pa_lang', lang);
  }, [lang]);

  const loadCloudData = useCallback(async () => {
    const [synced, cRes] = await Promise.all([syncPortalData(), fetchCrossingsAndTide()]);
    setBaseNews(synced.news);
    setBaseEvents(synced.events);
    setBasePlaces(synced.places);
    setCloudSynced(synced.fromCloud);
    if (cRes?.crossings) setBaseCrossings(cRes.crossings);
  }, []);

  const loadWeather = useCallback(async () => {
    const res = await fetchAlcantaraWeather();
    if (res.data) setBaseWeather(res.data);
  }, []);

  useEffect(() => {
    loadCloudData();
    loadWeather();
  }, [loadCloudData, loadWeather]);

  useEffect(() => {
    let cancelled = false;

    async function applyContentLanguage() {
      if (lang === 'pt') {
        setNews(baseNews);
        setEvents(baseEvents);
        setPlaces(basePlaces);
        setWeather(baseWeather);
        return;
      }

      const [tNews, tEvents, tPlaces] = await Promise.all([
        translateItemsList(baseNews, lang, ['title', 'category', 'summary']),
        translateItemsList(baseEvents, lang, ['title', 'category', 'description']),
        translateItemsList(basePlaces, lang, ['category', 'description']),
      ]);

      let tWeather = baseWeather;
      if (baseWeather) {
        const [condition, bayStatus] = await Promise.all([
          translateText(baseWeather.condition, lang),
          translateText(baseWeather.bayStatus, lang),
        ]);
        tWeather = { ...baseWeather, condition, bayStatus };
      }

      if (!cancelled) {
        setNews(tNews);
        setEvents(tEvents);
        setPlaces(tPlaces);
        setWeather(tWeather);
      }
    }

    applyContentLanguage();
    return () => {
      cancelled = true;
    };
  }, [lang, baseNews, baseEvents, basePlaces, baseWeather]);

  const featuredPartner = useMemo(
    () => places.find((p) => p.isPartner) || places[0],
    [places]
  );

  const filteredNews = useMemo(() => smartSearch(news, searchQuery), [news, searchQuery]);
  const filteredCrossings = useMemo(
    () => smartSearch(baseCrossings, searchQuery),
    [baseCrossings, searchQuery]
  );

  const filteredEvents = useMemo(() => {
    let list = smartSearch(events, searchQuery);
    if (eventRangeFilter === 'semana' || eventRangeFilter === 'fimdesemana') {
      const { start, end } = getWeekBounds(
        eventRangeFilter === 'fimdesemana' ? 'weekend' : 'week'
      );
      const ranged = list.filter((ev) => {
        const dt = parseIsoDateLocal(ev.date);
        if (!dt) return true;
        return dt >= start && dt <= end;
      });
      if (ranged.length > 0) list = ranged;
    }
    return list;
  }, [events, searchQuery, eventRangeFilter]);

  const handleShareEventsGuide = async () => {
    const label =
      eventRangeFilter === 'fimdesemana'
        ? 'GUIA DO FIM DE SEMANA EM ALCÂNTARA - MA'
        : 'AGENDA DA SEMANA EM ALCÂNTARA - MA';

    const lines = filteredEvents.map(
      (ev) =>
        `📅 *${ev.title}*\n🕒 ${ev.date}${ev.time ? ` às ${ev.time}` : ''}\n📍 ${ev.location}`
    );

    const fullText = `✨ *${label}* ✨\n\n${lines.join('\n\n')}\n\n📲 Confira completo no app *Portal Alcântara*:\nhttps://www.portalalcantara.com.br`;

    try {
      await Share.share({
        title: label,
        text: fullText,
        dialogTitle: 'Compartilhar Guia Cultural',
      });
    } catch {
      if (navigator.clipboard) {
        await navigator.clipboard.writeText(fullText);
        showToast('Guia formatado copiado para colar no WhatsApp/Instagram!');
      }
    }
  };

  const handleProviderLogoUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setRegUploading(true);
    const res = await uploadPortalImage(file, 'logos');
    setRegUploading(false);
    e.target.value = '';
    if (res.ok && res.url) {
      setRegLogo(res.url);
      showToast('Logomarca/foto carregada!');
    } else {
      showToast('Erro ao enviar imagem: ' + (res.error || 'tente novamente'));
    }
  };

  const handleSubmitProviderRegister = async (e) => {
    e.preventDefault();
    if (!regName.trim() || regSubmitting) return;
    setRegSubmitting(true);
    const res = await submitProviderSelfRegistration({
      name: regName,
      type: regType,
      category: regCategory,
      address: regAddress,
      hours: regHours,
      phone: regPhone,
      priceInfo: regPrice,
      logoUrl: regLogo,
      description: regDesc,
    });
    setRegSubmitting(false);
    if (res.ok) {
      setRegisterOpen(false);
      setRegName('');
      setRegAddress('');
      setRegPhone('');
      setRegPrice('');
      setRegLogo('');
      setRegDesc('');
      showToast('Cadastro enviado! Nossa equipe irá revisar e publicar no Guia.');
    } else {
      showToast(res.error || 'Não foi possível enviar o cadastro agora.');
    }
  };

  const filteredPlaces = useMemo(() => {
    let list = smartSearch(places, searchQuery);
    if (guiaFilter === 'favoritos') {
      list = list.filter((p) => favorites.includes(String(p.id)));
    } else if (guiaFilter !== 'todos') {
      list = list.filter((p) => p.type === guiaFilter);
    }

    const withDistance = list.map((p) => {
      const distKm = userCoords
        ? calculateDistanceKm(userCoords.lat, userCoords.lng, p.lat, p.lng)
        : null;
      return { ...p, _distanceKm: distKm };
    });

    if (sortByNearest && userCoords) {
      return [...withDistance].sort((a, b) => {
        const da = typeof a._distanceKm === 'number' ? a._distanceKm : Number.POSITIVE_INFINITY;
        const db = typeof b._distanceKm === 'number' ? b._distanceKm : Number.POSITIVE_INFINITY;
        return da - db;
      });
    }

    return withDistance;
  }, [places, searchQuery, guiaFilter, favorites, sortByNearest, userCoords]);

  const hasGlobalQuery = searchQuery.trim().length > 0;
  const globalPlacesMatches = useMemo(
    () => (hasGlobalQuery ? smartSearch(places, searchQuery) : []),
    [places, searchQuery, hasGlobalQuery]
  );

  const inputStyle = {
    border: '1px solid var(--border-color)',
    borderRadius: '10px',
    padding: '9px 12px',
  };

  return (
    <div className="pa-shell">
      <header className="pa-header">
        <div
          className="pa-brand"
          onClick={() => {
            setActiveTab('inicio');
            setSearchQuery('');
          }}
        >
          <img src="/icon.svg" alt="Logo Portal Alcântara" className="pa-logo" />
          <div>
            <div style={{ fontFamily: 'var(--font-heading)', fontWeight: 800, fontSize: '1.02rem' }}>
              Portal Alcântara
            </div>
            <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>
              {isOffline
                ? t.subtitleOffline
                : cloudSynced
                ? t.subtitleSynced
                : t.subtitleDefault}
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          <div
            style={{
              display: 'flex',
              backgroundColor: 'var(--bg-subtle)',
              borderRadius: '10px',
              padding: '2px',
              border: '1px solid var(--border-color)',
            }}
          >
            {SUPPORTED_LANGS.map((item) => (
              <button
                key={item.code}
                type="button"
                onClick={() => setLang(item.code)}
                style={{
                  border: 'none',
                  borderRadius: '8px',
                  padding: '5px 7px',
                  fontSize: '0.72rem',
                  fontWeight: 700,
                  cursor: 'pointer',
                  backgroundColor: lang === item.code ? 'var(--brand-primary)' : 'transparent',
                  color: lang === item.code ? 'var(--brand-primary-contrast)' : 'var(--text-secondary)',
                }}
              >
                {item.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            className="pa-icon-btn"
            onClick={() => setTheme((prev) => (prev === 'light' ? 'dark' : 'light'))}
            aria-label="Alternar tema"
          >
            {theme === 'light' ? '🌙' : '☀️'}
          </button>
        </div>
      </header>

      <div className="pa-search-box">
        <span>🔍</span>
        <input
          type="text"
          className="pa-search-input"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder={t.searchPlaceholder}
        />
        {searchQuery && (
          <button
            type="button"
            onClick={() => setSearchQuery('')}
            style={{ border: 'none', background: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}
          >
            ✕
          </button>
        )}
      </div>

      {/* PAINEL DE RESULTADOS GLOBAIS INSTANTÂNEOS QUANDO HÁ TEXTO NA BUSCA */}
      {hasGlobalQuery && activeTab !== 'travessias' && activeTab !== 'guia' && (
        <section style={{ padding: '6px 16px 4px' }}>
          <div
            className="pa-card"
            style={{
              borderColor: 'var(--brand-primary)',
              backgroundColor: 'var(--bg-surface)',
              display: 'flex',
              flexDirection: 'column',
              gap: '8px',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <strong style={{ fontSize: '0.84rem', color: 'var(--brand-primary)' }}>
                🔎 Resultados para "{searchQuery}"
              </strong>
              <span style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                {filteredCrossings.length + globalPlacesMatches.length + filteredEvents.length + filteredNews.length} encontrados
              </span>
            </div>

            {filteredCrossings.map((cr) => (
              <div
                key={`g-cr-${cr.id}`}
                onClick={() => setActiveTab('travessias')}
                style={{
                  padding: '8px 10px',
                  borderRadius: '8px',
                  backgroundColor: 'var(--bg-subtle)',
                  cursor: 'pointer',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                }}
              >
                <div>
                  <span className="pa-badge pa-badge-ok" style={{ marginRight: '6px' }}>⛵ Travessia</span>
                  <strong style={{ fontSize: '0.88rem' }}>{cr.name}</strong>
                </div>
                <span style={{ color: 'var(--brand-primary)', fontWeight: 700 }}>Ver →</span>
              </div>
            ))}

            {globalPlacesMatches.map((pl) => (
              <div
                key={`g-pl-${pl.id}`}
                onClick={() => setSelectedItem(pl)}
                style={{
                  padding: '8px 10px',
                  borderRadius: '8px',
                  backgroundColor: 'var(--bg-subtle)',
                  cursor: 'pointer',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                }}
              >
                <div>
                  <span className="pa-badge pa-badge-partner" style={{ marginRight: '6px' }}>🏪 {pl.category}</span>
                  <strong style={{ fontSize: '0.88rem' }}>{pl.name}</strong>
                </div>
                <span style={{ color: 'var(--brand-primary)', fontWeight: 700 }}>Abrir →</span>
              </div>
            ))}

            {filteredEvents.map((ev) => (
              <div
                key={`g-ev-${ev.id}`}
                onClick={() => setSelectedItem(ev)}
                style={{
                  padding: '8px 10px',
                  borderRadius: '8px',
                  backgroundColor: 'var(--bg-subtle)',
                  cursor: 'pointer',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                }}
              >
                <div>
                  <span className="pa-badge pa-badge-ok" style={{ marginRight: '6px' }}>📅 Evento</span>
                  <strong style={{ fontSize: '0.88rem' }}>{ev.title}</strong>
                </div>
                <span style={{ color: 'var(--brand-primary)', fontWeight: 700 }}>Abrir →</span>
              </div>
            ))}

            {filteredCrossings.length === 0 &&
              globalPlacesMatches.length === 0 &&
              filteredEvents.length === 0 &&
              filteredNews.length === 0 && (
                <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                  Nenhum resultado encontrado em notícias, travessias, guia ou eventos.
                </div>
              )}
          </div>
        </section>
      )}

      {/* ABA 1: INÍCIO */}
      {activeTab === 'inicio' && (
        <main>
          <WeatherPill
            weather={weather}
            onClick={() => {
              setActiveTab('explorar');
              setExplorarSubtab('clima');
            }}
          />

          {featuredPartner && !hasGlobalQuery && (
            <div style={{ padding: '6px 16px 2px' }}>
              <div
                className="pa-card"
                onClick={() => setSelectedItem(featuredPartner)}
                style={{
                  cursor: 'pointer',
                  borderColor: 'var(--brand-accent)',
                  background: 'linear-gradient(135deg, var(--bg-surface) 0%, var(--status-warn-bg) 100%)',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '12px',
                }}
              >
                {(featuredPartner.logoUrl || featuredPartner.coverImage) && (
                  <img
                    src={featuredPartner.logoUrl || featuredPartner.coverImage}
                    alt={featuredPartner.name}
                    style={{
                      width: '54px',
                      height: '54px',
                      borderRadius: '12px',
                      objectFit: 'cover',
                      flexShrink: 0,
                      border: '1px solid var(--brand-accent)',
                    }}
                  />
                )}
                <div style={{ flex: 1 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
                    <span className="pa-badge pa-badge-partner">{t.partnerBadge}</span>
                    <span style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--brand-accent)' }}>
                      ★ {featuredPartner.rating?.toFixed(1) || '5.0'}
                    </span>
                  </div>
                  <h3 style={{ fontSize: '0.98rem', marginBottom: '2px' }}>{featuredPartner.name}</h3>
                  <p style={{ margin: 0, fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                    {featuredPartner.description}
                  </p>
                </div>
              </div>
            </div>
          )}

          <section style={{ padding: '12px 16px 4px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
              <h2 style={{ fontSize: '1.05rem' }}>{t.latestNews}</h2>
              <span style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>
                {filteredNews.length} {t.articlesCount}
              </span>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {filteredNews.map((item) => (
                <article
                  key={item.id}
                  className="pa-card"
                  onClick={() => setSelectedItem(item)}
                  style={{ cursor: 'pointer', overflow: 'hidden' }}
                >
                  {item.coverImage && (
                    <img
                      src={item.coverImage}
                      alt={item.title}
                      style={{
                        width: '100%',
                        height: '165px',
                        objectFit: 'cover',
                        borderRadius: '10px',
                        marginBottom: '10px',
                      }}
                    />
                  )}
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px' }}>
                    <span className="pa-badge pa-badge-ok">{item.category}</span>
                    <span style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>{item.date}</span>
                  </div>
                  <h3 style={{ fontSize: '0.98rem', lineHeight: 1.35, marginBottom: '6px' }}>{item.title}</h3>
                  <p style={{ margin: 0, fontSize: '0.84rem', color: 'var(--text-secondary)', lineHeight: 1.45 }}>
                    {item.summary}
                  </p>
                </article>
              ))}
            </div>
          </section>

          {!hasGlobalQuery && (
            <section style={{ padding: '14px 16px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
                <h2 style={{ fontSize: '1.05rem' }}>{t.cityHighlights}</h2>
                <button
                  type="button"
                  onClick={() => setActiveTab('guia')}
                  style={{ border: 'none', background: 'none', color: 'var(--brand-primary)', fontWeight: 700, cursor: 'pointer' }}
                >
                  {t.seeGuide}
                </button>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                {places.slice(0, 3).map((place) => (
                  <div
                    key={place.id}
                    className="pa-card"
                    onClick={() => setSelectedItem(place)}
                    style={{ cursor: 'pointer', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '10px' }}
                  >
                    <div>
                      <div style={{ display: 'flex', gap: '6px', marginBottom: '4px' }}>
                        <span className="pa-badge pa-badge-ok">{place.category}</span>
                        {place.isPartner && <span className="pa-badge pa-badge-partner">{t.partnerShort}</span>}
                      </div>
                      <h3 style={{ fontSize: '0.95rem' }}>{place.name}</h3>
                      <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: '2px' }}>{place.hours}</div>
                    </div>
                    <span style={{ color: 'var(--brand-primary)', fontWeight: 700 }}>→</span>
                  </div>
                ))}
              </div>
            </section>
          )}
        </main>
      )}

      {/* ABA 2: EXPLORAR */}
      {activeTab === 'explorar' && (
        <main>
          <div className="pa-chips">
            <button
              type="button"
              className={`pa-chip ${explorarSubtab === 'eventos' ? 'active' : ''}`}
              onClick={() => setExplorarSubtab('eventos')}
            >
              {t.subEvents}
            </button>
            <button
              type="button"
              className={`pa-chip ${explorarSubtab === 'turismo' ? 'active' : ''}`}
              onClick={() => setExplorarSubtab('turismo')}
            >
              {t.subTourism}
            </button>
            <button
              type="button"
              className={`pa-chip ${explorarSubtab === 'clima' ? 'active' : ''}`}
              onClick={() => setExplorarSubtab('clima')}
            >
              {t.subWeather}
            </button>
          </div>

          {explorarSubtab === 'clima' && (
            <WeatherFullPanel weather={weather} isOffline={isOffline} onRefresh={loadWeather} />
          )}

          {explorarSubtab === 'eventos' && (
            <div style={{ padding: '4px 16px 14px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
              <div
                className="pa-card"
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '8px',
                  borderLeft: '4px solid var(--brand-accent)',
                }}
              >
                <div style={{ fontSize: '0.84rem', fontWeight: 800 }}>
                  🗓️ Gerador de Roteiro Cultural
                </div>
                <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    className={`pa-chip ${eventRangeFilter === 'todos' ? 'active' : ''}`}
                    onClick={() => setEventRangeFilter('todos')}
                  >
                    Todos os Eventos
                  </button>
                  <button
                    type="button"
                    className={`pa-chip ${eventRangeFilter === 'fimdesemana' ? 'active' : ''}`}
                    onClick={() => setEventRangeFilter('fimdesemana')}
                  >
                    🎉 Guia Fim de Semana
                  </button>
                  <button
                    type="button"
                    className={`pa-chip ${eventRangeFilter === 'semana' ? 'active' : ''}`}
                    onClick={() => setEventRangeFilter('semana')}
                  >
                    📆 Guia da Semana
                  </button>
                </div>
                <button
                  type="button"
                  className="pa-chip active"
                  onClick={handleShareEventsGuide}
                  style={{ textAlign: 'center', padding: '9px' }}
                >
                  📤 Compartilhar / Copiar Roteiro ({filteredEvents.length} eventos)
                </button>
              </div>

              {filteredEvents.map((ev) => (
                <div key={ev.id} className="pa-card" onClick={() => setSelectedItem(ev)} style={{ cursor: 'pointer' }}>
                  {(ev.coverImage || ev.cover_image) && (
                    <img
                      src={ev.coverImage || ev.cover_image}
                      alt={ev.title}
                      style={{
                        width: '100%',
                        height: '150px',
                        objectFit: 'cover',
                        borderRadius: '10px',
                        marginBottom: '8px',
                      }}
                    />
                  )}
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px' }}>
                    <span className="pa-badge pa-badge-partner">{ev.category}</span>
                    <span style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--brand-primary)' }}>
                      {ev.date} • {ev.time}
                    </span>
                  </div>
                  <h3 style={{ fontSize: '0.98rem', marginBottom: '4px' }}>{ev.title}</h3>
                  <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '6px' }}>📍 {ev.location}</div>
                  <p style={{ margin: 0, fontSize: '0.84rem', color: 'var(--text-secondary)' }}>{ev.description}</p>
                </div>
              ))}
            </div>
          )}

          {explorarSubtab === 'turismo' && (
            <div style={{ padding: '6px 16px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {smartSearch(
                places.filter((p) => p.type === 'turismo'),
                searchQuery
              ).map((spot) => (
                <div key={spot.id} className="pa-card" onClick={() => setSelectedItem(spot)} style={{ cursor: 'pointer' }}>
                  <span className="pa-badge pa-badge-ok">{spot.category}</span>
                  <h3 style={{ fontSize: '1rem', margin: '6px 0 4px' }}>{spot.name}</h3>
                  <p style={{ margin: 0, fontSize: '0.85rem', color: 'var(--text-secondary)' }}>{spot.description}</p>
                </div>
              ))}
            </div>
          )}
        </main>
      )}

      {/* ABA 3: GUIA */}
      {activeTab === 'guia' && (
        <main>
          <div className="pa-chips">
            <button
              type="button"
              className={`pa-chip ${sortByNearest ? 'active' : ''}`}
              onClick={handleToggleNearMe}
              disabled={loadingGps}
            >
              {loadingGps ? t.gpsLoading : sortByNearest ? t.nearMeActive : t.nearMeBtn}
            </button>
            {[
              { id: 'todos', label: t.filterAll },
              { id: 'favoritos', label: t.favoritesFilter },
              { id: 'saude', label: '🏥 Saúde' },
              { id: 'gastronomia', label: '🍽️ Bares & Restaurantes' },
              { id: 'hospedagem', label: '🏨 Hospedagem' },
              { id: 'transporte', label: '🚐 Transportes' },
              { id: 'esporte', label: '⚽ Esporte & Lazer' },
              { id: 'servico', label: '🛠️ Serviços' },
              { id: 'turismo', label: t.filterTourism },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                className={`pa-chip ${guiaFilter === tab.id ? 'active' : ''}`}
                onClick={() => setGuiaFilter(tab.id)}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div style={{ padding: '4px 16px 8px' }}>
            <button
              type="button"
              className="pa-chip"
              onClick={() => setRegisterOpen(true)}
              style={{
                width: '100%',
                textAlign: 'center',
                padding: '10px',
                borderColor: 'var(--brand-primary)',
                color: 'var(--brand-primary)',
              }}
            >
              ➕ É prestador de serviço ou comerciante? Cadastre seu perfil aqui
            </button>
          </div>

          <div style={{ padding: '4px 16px 16px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {filteredPlaces.map((place) => {
              const isFav = favorites.includes(String(place.id));
              const distLabel = formatDistanceLabel(place._distanceKm);
              const avatarUrl = place.logoUrl || place.coverImage;
              return (
                <div
                  key={place.id}
                  className="pa-card"
                  onClick={() => setSelectedItem(place)}
                  style={{ cursor: 'pointer', display: 'flex', gap: '12px', alignItems: 'flex-start' }}
                >
                  {avatarUrl ? (
                    <img
                      src={avatarUrl}
                      alt={place.name}
                      style={{
                        width: '56px',
                        height: '56px',
                        borderRadius: '12px',
                        objectFit: 'cover',
                        flexShrink: 0,
                        border: '1px solid var(--border-color)',
                      }}
                    />
                  ) : (
                    <div
                      style={{
                        width: '56px',
                        height: '56px',
                        borderRadius: '12px',
                        backgroundColor: 'var(--bg-subtle)',
                        color: 'var(--brand-primary)',
                        fontWeight: 800,
                        fontSize: '1.1rem',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0,
                        border: '1px solid var(--border-color)',
                      }}
                    >
                      {place.name?.slice(0, 2).toUpperCase()}
                    </div>
                  )}

                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px', gap: '6px' }}>
                      <div style={{ display: 'flex', gap: '5px', flexWrap: 'wrap' }}>
                        <span className="pa-badge pa-badge-ok">{place.category}</span>
                        {place.isPartner && <span className="pa-badge pa-badge-partner">{t.partnerShort}</span>}
                        {distLabel && <span className="pa-badge pa-badge-ok">🧭 {distLabel}</span>}
                      </div>
                      <span style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--brand-accent)', flexShrink: 0 }}>
                        {isFav ? '★ ' : ''}★ {place.rating.toFixed(1)}
                      </span>
                    </div>
                    <h3 style={{ fontSize: '1rem', marginBottom: '4px' }}>{place.name}</h3>
                    <p style={{ margin: '0 0 6px', fontSize: '0.83rem', color: 'var(--text-secondary)' }}>
                      {place.description}
                    </p>
                    <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>
                      📍 {place.address} • 🕒 {place.hours}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </main>
      )}

      {/* ABA 4: TRAVESSIAS & MARÉS */}
      {activeTab === 'travessias' && (
        <TravessiasTab
          weather={weather}
          lang={lang}
          searchQuery={searchQuery}
          onOpenWeather={() => {
            setActiveTab('explorar');
            setExplorarSubtab('clima');
          }}
        />
      )}

      <PlaceDetailModal
        item={selectedItem}
        lang={lang}
        isFavorite={selectedItem?.id ? favorites.includes(String(selectedItem.id)) : false}
        onToggleFavorite={toggleFavorite}
        onClose={() => setSelectedItem(null)}
        onShowToast={showToast}
      />

      {/* MODAL PÚBLICO: AUTOCADASTRO DE PRESTADOR DE SERVIÇO */}
      {registerOpen && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(9, 13, 22, 0.78)',
            zIndex: 65,
            display: 'flex',
            alignItems: 'flex-end',
            justifyContent: 'center',
          }}
          onClick={() => setRegisterOpen(false)}
        >
          <div
            className="pa-card"
            onClick={(e) => e.stopPropagation()}
            style={{
              width: '100%',
              maxWidth: '680px',
              maxHeight: '90vh',
              overflowY: 'auto',
              borderBottomLeftRadius: 0,
              borderBottomRightRadius: 0,
              padding: '20px 18px 28px',
            }}
          >
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                paddingBottom: '10px',
                borderBottom: '1px solid var(--border-color)',
                marginBottom: '12px',
              }}
            >
              <div>
                <h2 style={{ fontSize: '1.12rem' }}>🏪 Cadastrar Serviço ou Empresa</h2>
                <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>
                  Seu perfil passará pela revisão da nossa equipe antes de ficar visível no Guia.
                </div>
              </div>
              <button type="button" className="pa-icon-btn" onClick={() => setRegisterOpen(false)}>
                ✕
              </button>
            </div>

            <form onSubmit={handleSubmitProviderRegister} style={{ display: 'flex', flexDirection: 'column', gap: '9px' }}>
              <input
                type="text"
                required
                value={regName}
                onChange={(e) => setRegName(e.target.value)}
                placeholder="Nome da empresa, profissional ou serviço *"
                className="pa-search-input"
                style={inputStyle}
              />
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                <select
                  value={regType}
                  onChange={(e) => setRegType(e.target.value)}
                  className="pa-search-input"
                  style={inputStyle}
                >
                  <option value="servico">Serviços Gerais</option>
                  <option value="gastronomia">Bares & Restaurantes</option>
                  <option value="hospedagem">Hospedagem / Pousada</option>
                  <option value="saude">Saúde / Farmácia</option>
                  <option value="transporte">Transportes / Táxi / Van</option>
                  <option value="esporte">Esporte & Lazer</option>
                </select>
                <input
                  type="text"
                  value={regCategory}
                  onChange={(e) => setRegCategory(e.target.value)}
                  placeholder="Especialidade (ex: Eletricista, Pizzaria)"
                  className="pa-search-input"
                  style={inputStyle}
                />
              </div>
              <input
                type="text"
                value={regAddress}
                onChange={(e) => setRegAddress(e.target.value)}
                placeholder="Endereço ou bairro em Alcântara"
                className="pa-search-input"
                style={inputStyle}
              />
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                <input
                  type="text"
                  value={regHours}
                  onChange={(e) => setRegHours(e.target.value)}
                  placeholder="Horário de atendimento"
                  className="pa-search-input"
                  style={inputStyle}
                />
                <input
                  type="text"
                  required
                  value={regPhone}
                  onChange={(e) => setRegPhone(e.target.value)}
                  placeholder="WhatsApp com DDD (ex: 98999990000) *"
                  className="pa-search-input"
                  style={inputStyle}
                />
              </div>
              <input
                type="text"
                value={regPrice}
                onChange={(e) => setRegPrice(e.target.value)}
                placeholder="Faixa de preço ou serviço (opcional)"
                className="pa-search-input"
                style={inputStyle}
              />

              <label
                className="pa-chip"
                style={{ textAlign: 'center', cursor: 'pointer', display: 'block', padding: '10px' }}
              >
                {regUploading ? '⏳ Enviando logomarca...' : '📸 Enviar Logomarca ou Foto do Serviço'}
                <input
                  type="file"
                  accept="image/*"
                  disabled={regUploading}
                  onChange={handleProviderLogoUpload}
                  style={{ display: 'none' }}
                />
              </label>
              {regLogo && (
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <img
                    src={regLogo}
                    alt="Preview Logo"
                    style={{ width: '56px', height: '56px', objectFit: 'cover', borderRadius: '10px' }}
                  />
                  <button type="button" className="pa-chip" onClick={() => setRegLogo('')}>
                    Remover imagem
                  </button>
                </div>
              )}

              <textarea
                rows={3}
                required
                value={regDesc}
                onChange={(e) => setRegDesc(e.target.value)}
                placeholder="Descreva os serviços oferecidos *"
                className="pa-search-input"
                style={inputStyle}
              />

              <button
                type="submit"
                className="pa-chip active"
                disabled={regSubmitting || regUploading}
                style={{ padding: '11px' }}
              >
                {regSubmitting ? 'Enviando...' : 'Enviar Cadastro para Aprovação'}
              </button>
            </form>
          </div>
        </div>
      )}

      {adminOpen && (
        <AdminPanel
          onClose={() => {
            setAdminOpen(false);
            if (window.location.hash === '#admin-portal') {
              window.history.replaceState(null, '', window.location.pathname);
            }
          }}
          onDataUpdated={loadCloudData}
          onShowToast={showToast}
        />
      )}

      {toast && <div className="pa-toast">{toast}</div>}

      <nav className="pa-bottom-nav" aria-label="Navegação principal">
        <button
          type="button"
          className={`pa-nav-btn ${activeTab === 'inicio' ? 'active' : ''}`}
          onClick={() => setActiveTab('inicio')}
        >
          <span style={{ fontSize: '1.15rem' }}>🏠</span>
          <span>{t.tabInicio}</span>
        </button>
        <button
          type="button"
          className={`pa-nav-btn ${activeTab === 'explorar' ? 'active' : ''}`}
          onClick={() => setActiveTab('explorar')}
        >
          <span style={{ fontSize: '1.15rem' }}>🧭</span>
          <span>{t.tabExplorar}</span>
        </button>
        <button
          type="button"
          className={`pa-nav-btn ${activeTab === 'guia' ? 'active' : ''}`}
          onClick={() => setActiveTab('guia')}
        >
          <span style={{ fontSize: '1.15rem' }}>🏪</span>
          <span>{t.tabGuia}</span>
        </button>
        <button
          type="button"
          className={`pa-nav-btn ${activeTab === 'travessias' ? 'active' : ''}`}
          onClick={handleSecretBoatTap}
        >
          <span style={{ fontSize: '1.15rem' }}>⛵</span>
          <span>{t.tabTravessias}</span>
        </button>
      </nav>
    </div>
  );
}