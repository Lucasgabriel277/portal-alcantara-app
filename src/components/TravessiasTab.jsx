import React, { useEffect, useMemo, useState } from 'react';
import { getDictionary, translateItemsList, translateText } from '../i18n';
import { smartSearch } from '../utils/portalUtils';
import {
  DEFAULT_CROSSINGS,
  DEFAULT_TIDE_ALERT,
  fetchCrossingsAndTide,
} from '../utils/supabaseSync';

function getTodayDeviceIso() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function isSundayIso(isoDate) {
  if (!isoDate) return false;
  const [y, m, d] = isoDate.split('-').map(Number);
  return new Date(y, m - 1, d).getDay() === 0;
}

function formatDeviceDateLabel(isoDate) {
  if (!isoDate) return '';
  const [y, m, d] = isoDate.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  return dt.toLocaleDateString('pt-BR', {
    weekday: 'long',
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  });
}

function resolveVesselDaySchedules(vessel, isoDate) {
  if (!vessel) return { toAlc: [], toSlz: [], fromCalendar: false };

  const cal = vessel.daily_calendar || {};
  if (cal[isoDate]) {
    return {
      toAlc: cal[isoDate].to_alc || [],
      toSlz: cal[isoDate].to_slz || [],
      fromCalendar: true,
    };
  }

  let toAlc = vessel.schedules_to_alc || vessel.schedules || [];
  let toSlz = vessel.schedules_to_slz || vessel.schedules || [];

  if (vessel.type === 'ferry' && isSundayIso(isoDate)) {
    toAlc = toAlc.map((s) =>
      s.includes('03:00') ? '03:00 — Não opera aos domingos' : s
    );
    toSlz = toSlz.map((s) =>
      s.includes('05:50') ? '05:50 — Não opera aos domingos' : s
    );
  }

  return { toAlc, toSlz, fromCalendar: false };
}

export function TravessiasTab({ weather, onOpenWeather, lang = 'pt', searchQuery = '' }) {
  const [filter, setFilter] = useState('todos');
  const [selectedDate, setSelectedDate] = useState(() => getTodayDeviceIso());
  const [selectedVessel, setSelectedVessel] = useState(null);

  const [baseLines, setBaseLines] = useState(DEFAULT_CROSSINGS);
  const [baseTide, setBaseTide] = useState(DEFAULT_TIDE_ALERT);

  const [lines, setLines] = useState(DEFAULT_CROSSINGS);
  const [tideNote, setTideNote] = useState(DEFAULT_TIDE_ALERT.bay_note);
  const [bayStatusText, setBayStatusText] = useState(weather?.bayStatus || '');

  const t = getDictionary(lang);
  const todayIso = useMemo(() => getTodayDeviceIso(), []);

  useEffect(() => {
    let active = true;
    fetchCrossingsAndTide().then(({ crossings, tide }) => {
      if (active) {
        setBaseLines(crossings);
        setBaseTide(tide);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    async function runTranslate() {
      if (lang === 'pt') {
        setLines(baseLines);
        setTideNote(baseTide.bay_note);
        setBayStatusText(weather?.bayStatus || '');
        return;
      }

      const translatedLines = await Promise.all(
        baseLines.map(async (line) => {
          const [base] = await translateItemsList([line], lang, [
            'route',
            'duration',
            'notes',
            'price_info',
            'boarding_info',
          ]);
          return base;
        })
      );

      const [status, note] = await Promise.all([
        weather?.bayStatus ? translateText(weather.bayStatus, lang) : Promise.resolve(''),
        baseTide?.bay_note ? translateText(baseTide.bay_note, lang) : Promise.resolve(''),
      ]);

      if (!cancelled) {
        setLines(translatedLines);
        setTideNote(note);
        setBayStatusText(status);
      }
    }

    runTranslate();
    return () => {
      cancelled = true;
    };
  }, [lang, baseLines, baseTide, weather]);

  const filtered = useMemo(() => {
    let list = smartSearch(lines, searchQuery);
    if (filter !== 'todos') {
      list = list.filter((item) => item.type === filter);
    }
    return list;
  }, [lines, filter, searchQuery]);

  const activeVessel = useMemo(() => {
    if (!selectedVessel) return null;
    return lines.find((l) => l.id === selectedVessel.id) || selectedVessel;
  }, [selectedVessel, lines]);

  const activeDaySchedules = useMemo(
    () => resolveVesselDaySchedules(activeVessel, selectedDate),
    [activeVessel, selectedDate]
  );

  return (
    <main style={{ paddingBottom: '16px' }}>
      {/* Seletor de Data do Calendário do Aparelho */}
      <div style={{ padding: '10px 16px 4px' }}>
        <div
          className="pa-card"
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '10px',
            flexWrap: 'wrap',
          }}
        >
          <div>
            <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)', fontWeight: 700 }}>
              📅 CALENDÁRIO DE VIAGENS ({selectedDate === todayIso ? 'HOJE' : 'DATA SELECIONADA'})
            </div>
            <div style={{ fontSize: '0.88rem', fontWeight: 700, textTransform: 'capitalize' }}>
              {formatDeviceDateLabel(selectedDate)}
            </div>
          </div>
          <input
            type="date"
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value || todayIso)}
            className="pa-search-input"
            style={{
              width: 'auto',
              border: '1px solid var(--border-color)',
              borderRadius: '10px',
              padding: '6px 10px',
              fontSize: '0.82rem',
            }}
          />
        </div>
      </div>

      {/* Card da Tábua de Marés */}
      <div style={{ padding: '6px 16px 4px' }}>
        <div
          className="pa-card"
          style={{
            borderLeft: '4px solid var(--brand-primary)',
            backgroundColor: 'var(--bg-surface)',
          }}
        >
          <div style={{ fontWeight: 800, fontSize: '0.9rem', marginBottom: '6px' }}>
            {t.tideTableTitle}
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '3px', fontSize: '0.8rem' }}>
            <div>
              <strong>{t.highTideLabel}</strong>{' '}
              <span style={{ color: 'var(--brand-primary)', fontWeight: 700 }}>
                {baseTide.high_tide}
              </span>
            </div>
            <div>
              <strong>{t.lowTideLabel}</strong>{' '}
              <span style={{ color: 'var(--text-secondary)', fontWeight: 600 }}>
                {baseTide.low_tide}
              </span>
            </div>
          </div>
          {tideNote && (
            <p style={{ margin: '6px 0 0', fontSize: '0.78rem', color: 'var(--text-muted)' }}>
              {tideNote}
            </p>
          )}
        </div>
      </div>

      {/* Card Climático da Baía */}
      {weather && (
        <div style={{ padding: '6px 16px 4px' }}>
          <div
            className="pa-card"
            onClick={onOpenWeather}
            style={{
              cursor: 'pointer',
              borderColor: weather.bayAlert ? 'var(--status-warn)' : 'var(--status-ok)',
              backgroundColor: weather.bayAlert ? 'var(--status-warn-bg)' : 'var(--bg-surface)',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: '10px',
            }}
          >
            <div>
              <div style={{ fontWeight: 700, fontSize: '0.88rem' }}>
                {weather.icon} {bayStatusText || weather.bayStatus}
              </div>
              <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', marginTop: '2px' }}>
                {weather.temp}°C • {weather.wind} km/h • {weather.rainChance}%
              </div>
            </div>
            <span style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--brand-primary)' }}>
              {t.weatherAction}
            </span>
          </div>
        </div>
      )}

      {/* Filtros de Modalidade */}
      <div className="pa-chips">
        {[
          { id: 'todos', label: t.crossingAll },
          { id: 'lancha', label: t.crossingSpeedboat },
          { id: 'iate', label: t.crossingYacht },
          { id: 'ferry', label: t.crossingFerry },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            className={`pa-chip ${filter === tab.id ? 'active' : ''}`}
            onClick={() => setFilter(tab.id)}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Lista Clicável por Embarcação / Operadora de Ferry */}
      <div style={{ padding: '6px 16px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
        {filtered.length === 0 ? (
          <div className="pa-card" style={{ textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.86rem' }}>
            Nenhuma embarcação ou travessia encontrada para "{searchQuery}".
          </div>
        ) : (
          filtered.map((line) => {
            const dayInfo = resolveVesselDaySchedules(line, selectedDate);
            const isSuspended =
              Boolean(line.suspended) ||
              line.name.toLowerCase().includes('suspenso') ||
              line.name.toLowerCase().includes('sem viagens');

            return (
              <article
                key={line.id}
                className="pa-card"
                onClick={() => setSelectedVessel(line)}
                style={{
                  cursor: 'pointer',
                  opacity: isSuspended ? 0.78 : 1,
                  borderColor: isSuspended ? 'var(--status-warn)' : undefined,
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                  <div style={{ display: 'flex', gap: '6px', alignItems: 'center', flexWrap: 'wrap' }}>
                    <span className="pa-badge pa-badge-ok" style={{ textTransform: 'uppercase' }}>
                      {line.type}
                    </span>
                    {line.company && (
                      <span style={{ fontSize: '0.76rem', color: 'var(--text-muted)', fontWeight: 600 }}>
                        {line.company}
                      </span>
                    )}
                  </div>
                  <span style={{ fontSize: '0.76rem', color: 'var(--text-muted)', fontWeight: 600 }}>
                    ⏱️ {line.duration}
                  </span>
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
                  <div>
                    <h3 style={{ fontSize: '1.04rem', marginBottom: '4px' }}>{line.name}</h3>
                    <div style={{ fontSize: '0.82rem', color: 'var(--brand-primary)', fontWeight: 600 }}>
                      {line.route}
                    </div>
                  </div>
                  <span style={{ color: 'var(--brand-primary)', fontWeight: 800, fontSize: '1.1rem' }}>→</span>
                </div>

                {!isSuspended && (
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginTop: '8px' }}>
                    {dayInfo.toAlc.slice(0, 2).map((s) => (
                      <span key={`a-${s}`} className="pa-badge pa-badge-partner">
                        SLZ→ALC: {s.split(' ')[0]}
                      </span>
                    ))}
                    {dayInfo.toSlz.slice(0, 2).map((s) => (
                      <span key={`s-${s}`} className="pa-badge pa-badge-ok">
                        ALC→SLZ: {s.split(' ')[0]}
                      </span>
                    ))}
                  </div>
                )}

                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginTop: '8px' }}>
                  {line.price_info && <span className="pa-badge pa-badge-partner">💰 {line.price_info}</span>}
                  <span className="pa-badge pa-badge-ok">
                    {isSuspended ? '⚠️ Aviso de operação' : '🕒 Toque para ver todos os horários'}
                  </span>
                </div>
              </article>
            );
          })
        )}
      </div>

      {/* Modal Detalhado da Embarcação / Operadora */}
      {activeVessel && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(9, 13, 22, 0.78)',
            zIndex: 60,
            display: 'flex',
            alignItems: 'flex-end',
            justifyContent: 'center',
          }}
          onClick={() => setSelectedVessel(null)}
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
                <span className="pa-badge pa-badge-ok" style={{ textTransform: 'uppercase' }}>
                  {activeVessel.type} {activeVessel.company ? `• ${activeVessel.company}` : ''}
                </span>
                <h2 style={{ fontSize: '1.22rem', marginTop: '6px' }}>{activeVessel.name}</h2>
              </div>
              <button
                type="button"
                className="pa-icon-btn"
                onClick={() => setSelectedVessel(null)}
                aria-label="Fechar"
              >
                ✕
              </button>
            </div>

            <div style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', marginBottom: '12px' }}>
              📅 <strong>Data selecionada:</strong> {formatDeviceDateLabel(selectedDate)}
              {!activeDaySchedules.fromCalendar && Object.keys(activeVessel.daily_calendar || {}).length > 0 && (
                <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)', marginTop: '2px' }}>
                  * Grade padrão exibida para esta data. Confirme nos canais oficiais antes de embarcar.
                </div>
              )}
            </div>

            {activeVessel.price_info && (
              <div
                style={{
                  padding: '10px 12px',
                  borderRadius: '10px',
                  backgroundColor: 'var(--status-warn-bg)',
                  border: '1px solid var(--brand-accent)',
                  marginBottom: '14px',
                  fontSize: '0.86rem',
                }}
              >
                <strong>💰 Valores e Tarifas:</strong> {activeVessel.price_info}
              </div>
            )}

            <div style={{ marginBottom: '14px' }}>
              <h3 style={{ fontSize: '0.94rem', marginBottom: '6px', color: 'var(--brand-primary)' }}>
                ➡️ Saídas de São Luís → Alcântara
              </h3>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                {activeDaySchedules.toAlc.map((sch) => (
                  <span key={sch} className="pa-badge pa-badge-partner">
                    🕒 {sch}
                  </span>
                ))}
              </div>
            </div>

            <div style={{ marginBottom: '14px' }}>
              <h3 style={{ fontSize: '0.94rem', marginBottom: '6px', color: 'var(--brand-primary)' }}>
                ⬅️ Saídas / Retorno de Alcântara → São Luís
              </h3>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                {activeDaySchedules.toSlz.map((sch) => (
                  <span key={sch} className="pa-badge pa-badge-ok">
                    🕒 {sch}
                  </span>
                ))}
              </div>
            </div>

            <div
              style={{
                padding: '12px',
                borderRadius: '10px',
                backgroundColor: 'var(--bg-subtle)',
                fontSize: '0.83rem',
                lineHeight: 1.5,
                marginBottom: '14px',
              }}
            >
              <div style={{ fontWeight: 800, marginBottom: '4px' }}>
                ℹ️ Informativo de Viagem & Chegada com Antecedência
              </div>
              <p style={{ margin: '0 0 6px', color: 'var(--text-secondary)' }}>
                {activeVessel.boarding_info ||
                  'Chegar com 30 minutos de antecedência portando documento oficial com foto.'}
              </p>
              {activeVessel.notes && (
                <p style={{ margin: 0, color: 'var(--text-muted)' }}>{activeVessel.notes}</p>
              )}
            </div>

            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
              <a
                href={`https://www.google.com/maps/search/?api=1&query=${activeVessel.lat},${activeVessel.lng}`}
                target="_blank"
                rel="noreferrer"
                className="pa-chip"
                style={{ textDecoration: 'none', flex: 1, textAlign: 'center', padding: '10px' }}
              >
                {t.viewPierMap}
              </a>

              {activeVessel.phone && (
                <a
                  href={`https://wa.me/${activeVessel.phone.replace(/\D/g, '')}?text=${encodeURIComponent(
                    `Olá! Gostaria de confirmar os horários de hoje (${formatDeviceDateLabel(
                      selectedDate
                    )}) da ${activeVessel.name} no Portal Alcântara.`
                  )}`}
                  target="_blank"
                  rel="noreferrer"
                  className="pa-chip active"
                  style={{ textDecoration: 'none', flex: 1, textAlign: 'center', padding: '10px' }}
                >
                  {t.confirmSchedule}
                </a>
              )}

              {activeVessel.instagram && (
                <a
                  href={activeVessel.instagram}
                  target="_blank"
                  rel="noreferrer"
                  className="pa-chip"
                  style={{ textDecoration: 'none', flex: 1, textAlign: 'center', padding: '10px' }}
                >
                  📸 Instagram Oficial
                </a>
              )}
            </div>
          </div>
        </div>
      )}
    </main>
  );
}