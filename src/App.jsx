import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Geolocation } from '@capacitor/geolocation';
import './design-system.css';
import { INITIAL_EVENTS, INITIAL_NEWS, INITIAL_PLACES } from './data/alcantaraData';
import { fetchAlcantaraWeather, loadOfflineData, saveOfflineData, smartSearch } from './utils/portalUtils';
import { useNativeBridge } from './utils/useNativeBridge';
import { WeatherFullPanel, WeatherPill } from './components/WeatherWidget';
import { PlaceDetailModal } from './components/PlaceDetailModal';

function calcDistanceKm(lat1, lon1, lat2, lon2) {
  const toRad = (v) => (v * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export default function App() {
  const [theme, setTheme] = useState(() => localStorage.getItem('pa_theme') || 'light');
  const [activeTab, setActiveTab] = useState('inicio');
  const [searchQuery, setSearchQuery] = useState('');
  const [guiaFilter, setGuiaFilter] = useState('todos');
  const [explorarSubtab, setExplorarSubtab] = useState('eventos');
  const [selectedItem, setSelectedItem] = useState(null);
  const [toast, setToast] = useState('');

  const [news] = useState(() => loadOfflineData('news', INITIAL_NEWS));
  const [events] = useState(() => loadOfflineData('events', INITIAL_EVENTS));
  const [places] = useState(() => loadOfflineData('places', INITIAL_PLACES));
  const [weather, setWeather] = useState(null);
  const [userCoords, setUserCoords] = useState(null);

  const showToast = useCallback((msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 2400);
  }, []);

  const { isOffline } = useNativeBridge({
    hasOpenModal: Boolean(selectedItem),
    closeModal: () => setSelectedItem(null),
    activeTab,
    setActiveTab,
    showToast,
  });

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('pa_theme', theme);
  }, [theme]);

  useEffect(() => {
    saveOfflineData('news', news);
    saveOfflineData('events', events);
    saveOfflineData('places', places);
  }, [news, events, places]);

  const loadWeather = useCallback(async () => {
    const res = await fetchAlcantaraWeather();
    if (res.data) setWeather(res.data);
  }, []);

  useEffect(() => {
    loadWeather();
  }, [loadWeather]);

  const handleLocateMe = async () => {
    try {
      const pos = await Geolocation.getCurrentPosition({ enableHighAccuracy: true, timeout: 8000 });
      setUserCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude });
      showToast('Localização atualizada!');
    } catch {
      showToast('Ative o GPS para ordenar por distância.');
    }
  };

  // Listas filtradas com busca tolerante
  const filteredNews = useMemo(() => smartSearch(news, searchQuery), [news, searchQuery]);
  const filteredEvents = useMemo(() => smartSearch(events, searchQuery), [events, searchQuery]);
  const filteredPlaces = useMemo(() => {
    let list = smartSearch(places, searchQuery);
    if (guiaFilter !== 'todos') {
      list = list.filter((p) => p.type === guiaFilter);
    }
    if (userCoords) {
      list = [...list].sort(
        (a, b) =>
          calcDistanceKm(userCoords.lat, userCoords.lng, a.lat, a.lng) -
          calcDistanceKm(userCoords.lat, userCoords.lng, b.lat, b.lng)
      );
    }
    return list;
  }, [places, searchQuery, guiaFilter, userCoords]);

  return (
    <div className="pa-shell">
      {/* Cabeçalho Fixo */}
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
              {isOffline ? '● Modo Offline Ativo' : 'Alcântara • Maranhão'}
            </div>
          </div>
        </div>

        <button
          type="button"
          className="pa-icon-btn"
          onClick={() => setTheme((prev) => (prev === 'light' ? 'dark' : 'light'))}
          aria-label="Alternar tema"
          title="Alternar tema Claro/Escuro"
        >
          {theme === 'light' ? '🌙' : '☀️'}
        </button>
      </header>

      {/* Busca Global Tolerante */}
      <div className="pa-search-box">
        <span>🔍</span>
        <input
          type="text"
          className="pa-search-input"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Buscar notícias, lanchas, pousadas, serviços..."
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

          {/* Últimas Notícias */}
          <section style={{ padding: '12px 16px 4px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
              <h2 style={{ fontSize: '1.05rem' }}>Últimas Notícias</h2>
              <span style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>{filteredNews.length} matérias</span>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {filteredNews.map((item) => (
                <article
                  key={item.id}
                  className="pa-card"
                  onClick={() => setSelectedItem(item)}
                  style={{ cursor: 'pointer' }}
                >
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

          {/* Destaques do Guia */}
          <section style={{ padding: '14px 16px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
              <h2 style={{ fontSize: '1.05rem' }}>Destaques da Cidade</h2>
              <button
                type="button"
                onClick={() => setActiveTab('guia')}
                style={{ border: 'none', background: 'none', color: 'var(--brand-primary)', fontWeight: 700, cursor: 'pointer' }}
              >
                Ver guia →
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
                      {place.isPartner && <span className="pa-badge pa-badge-partner">★ Parceiro</span>}
                    </div>
                    <h3 style={{ fontSize: '0.95rem' }}>{place.name}</h3>
                    <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: '2px' }}>{place.hours}</div>
                  </div>
                  <span style={{ color: 'var(--brand-primary)', fontWeight: 700 }}>→</span>
                </div>
              ))}
            </div>
          </section>
        </main>
      )}

      {/* ABA 2: EXPLORAR (Agenda Cultural, Turismo e Clima/Marés) */}
      {activeTab === 'explorar' && (
        <main>
          <div className="pa-chips">
            <button
              type="button"
              className={`pa-chip ${explorarSubtab === 'eventos' ? 'active' : ''}`}
              onClick={() => setExplorarSubtab('eventos')}
            >
              📅 Agenda Cultural
            </button>
            <button
              type="button"
              className={`pa-chip ${explorarSubtab === 'turismo' ? 'active' : ''}`}
              onClick={() => setExplorarSubtab('turismo')}
            >
              🏛️ Turismo
            </button>
            <button
              type="button"
              className={`pa-chip ${explorarSubtab === 'clima' ? 'active' : ''}`}
              onClick={() => setExplorarSubtab('clima')}
            >
              ⛅ Clima & Baía
            </button>
          </div>

          {explorarSubtab === 'clima' && (
            <WeatherFullPanel weather={weather} isOffline={isOffline} onRefresh={loadWeather} />
          )}

          {explorarSubtab === 'eventos' && (
            <div style={{ padding: '6px 16px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {filteredEvents.map((ev) => (
                <div key={ev.id} className="pa-card" onClick={() => setSelectedItem(ev)} style={{ cursor: 'pointer' }}>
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
              {places
                .filter((p) => p.type === 'turismo')
                .map((spot) => (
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

      {/* ABA 3: GUIA (Comércio, Serviços e Transportes) */}
      {activeTab === 'guia' && (
        <main>
          <div className="pa-chips">
            {[
              { id: 'todos', label: 'Todos' },
              { id: 'comercio', label: 'Comércio' },
              { id: 'servico', label: 'Serviços' },
              { id: 'transporte', label: 'Lanchas & Ferry' },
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

          <div style={{ padding: '6px 16px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {filteredPlaces.map((place) => (
              <div key={place.id} className="pa-card" onClick={() => setSelectedItem(place)} style={{ cursor: 'pointer' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                  <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                    <span className="pa-badge pa-badge-ok">{place.category}</span>
                    {place.isPartner && <span className="pa-badge pa-badge-partner">★ Parceiro</span>}
                  </div>
                  <span style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--brand-accent)' }}>
                    ★ {place.rating.toFixed(1)}
                  </span>
                </div>
                <h3 style={{ fontSize: '1rem', marginBottom: '4px' }}>{place.name}</h3>
                <p style={{ margin: '0 0 8px', fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
                  {place.description}
                </p>
                <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                  📍 {place.address} • 🕒 {place.hours}
                </div>
              </div>
            ))}
          </div>
        </main>
      )}

      {/* ABA 4: MAPA & PERTO DE MIM */}
      {activeTab === 'mapa' && (
        <main style={{ padding: '12px 16px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <div className="pa-card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '10px' }}>
            <div>
              <h2 style={{ fontSize: '1rem' }}>Locais em Alcântara</h2>
              <p style={{ margin: '2px 0 0', fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                {userCoords ? 'Ordenado pela sua distância atual' : 'Ative o GPS para ver o que está mais perto'}
              </p>
            </div>
            <button type="button" className="pa-chip active" onClick={handleLocateMe}>
              📍 Perto de mim
            </button>
          </div>

          {filteredPlaces.map((place) => {
            const dist =
              userCoords && place.lat && place.lng
                ? `${calcDistanceKm(userCoords.lat, userCoords.lng, place.lat, place.lng).toFixed(1)} km`
                : null;

            return (
              <div
                key={place.id}
                className="pa-card"
                onClick={() => setSelectedItem(place)}
                style={{ cursor: 'pointer', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}
              >
                <div>
                  <h3 style={{ fontSize: '0.95rem' }}>{place.name}</h3>
                  <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '2px' }}>{place.address}</div>
                </div>
                {dist ? (
                  <span className="pa-badge pa-badge-ok">{dist}</span>
                ) : (
                  <span style={{ color: 'var(--brand-primary)', fontWeight: 700 }}>Mapa →</span>
                )}
              </div>
            );
          })}
        </main>
      )}

      {/* Modal de Detalhes */}
      <PlaceDetailModal item={selectedItem} onClose={() => setSelectedItem(null)} onShowToast={showToast} />

      {/* Toast Nativo */}
      {toast && <div className="pa-toast">{toast}</div>}

      {/* Barra Inferior Fixa (4 Abas) */}
      <nav className="pa-bottom-nav" aria-label="Navegação principal">
        <button
          type="button"
          className={`pa-nav-btn ${activeTab === 'inicio' ? 'active' : ''}`}
          onClick={() => setActiveTab('inicio')}
        >
          <span style={{ fontSize: '1.15rem' }}>🏠</span>
          <span>Início</span>
        </button>
        <button
          type="button"
          className={`pa-nav-btn ${activeTab === 'explorar' ? 'active' : ''}`}
          onClick={() => setActiveTab('explorar')}
        >
          <span style={{ fontSize: '1.15rem' }}>🧭</span>
          <span>Explorar</span>
        </button>
        <button
          type="button"
          className={`pa-nav-btn ${activeTab === 'guia' ? 'active' : ''}`}
          onClick={() => setActiveTab('guia')}
        >
          <span style={{ fontSize: '1.15rem' }}>🏪</span>
          <span>Guia</span>
        </button>
        <button
          type="button"
          className={`pa-nav-btn ${activeTab === 'mapa' ? 'active' : ''}`}
          onClick={() => setActiveTab('mapa')}
        >
          <span style={{ fontSize: '1.15rem' }}>🗺️</span>
          <span>Mapa</span>
        </button>
      </nav>
    </div>
  );
}