import React from 'react';

export function WeatherPill({ weather, onClick }) {
  if (!weather) return null;

  return (
    <div style={{ padding: '10px 16px 2px' }}>
      <button
        type="button"
        onClick={onClick}
        className="pa-card"
        style={{
          width: '100%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          textAlign: 'left',
          cursor: 'pointer',
          borderColor: weather.bayAlert ? 'var(--status-warn)' : 'var(--border-color)',
          backgroundColor: weather.bayAlert ? 'var(--status-warn-bg)' : 'var(--bg-surface)',
          padding: '10px 14px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <span style={{ fontSize: '1.45rem' }}>{weather.icon}</span>
          <div>
            <div style={{ fontWeight: 700, fontSize: '0.9rem', color: 'var(--text-primary)' }}>
              Alcântara • {weather.temp}°C ({weather.condition})
            </div>
            <div style={{ fontSize: '0.76rem', color: 'var(--text-secondary)' }}>
              Vento {weather.wind} km/h • {weather.bayStatus}
            </div>
          </div>
        </div>
        <span style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--brand-primary)' }}>
          Ver →
        </span>
      </button>
    </div>
  );
}

export function WeatherFullPanel({ weather, isOffline, onRefresh }) {
  if (!weather) {
    return (
      <div className="pa-card" style={{ margin: '12px 16px', textAlign: 'center' }}>
        <p style={{ color: 'var(--text-secondary)', marginBottom: '10px' }}>
          Não foi possível carregar a previsão do tempo agora.
        </p>
        <button type="button" className="pa-chip active" onClick={onRefresh}>
          Tentar novamente
        </button>
      </div>
    );
  }

  return (
    <div style={{ padding: '10px 16px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
      <div className="pa-card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <div>
            <span className="pa-badge pa-badge-ok">Alcântara - MA</span>
            <h2 style={{ fontSize: '2rem', marginTop: '6px' }}>
              {weather.icon} {weather.temp}°C
            </h2>
            <p style={{ margin: '2px 0', color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
              {weather.condition} • Sensação de {weather.feelsLike}°C
            </p>
          </div>
          <button type="button" className="pa-chip" onClick={onRefresh}>
            ↻ Atualizar
          </button>
        </div>

        <div
          style={{
            marginTop: '12px',
            padding: '10px 12px',
            borderRadius: '12px',
            backgroundColor: weather.bayAlert ? 'var(--status-warn-bg)' : 'var(--bg-subtle)',
            color: weather.bayAlert ? 'var(--status-warn)' : 'var(--text-primary)',
            fontSize: '0.84rem',
            fontWeight: 600,
          }}
        >
          ⛵ {weather.bayStatus} • Vento: {weather.wind} km/h • Chuva: {weather.rainChance}%
        </div>

        <div style={{ marginTop: '8px', fontSize: '0.74rem', color: 'var(--text-muted)' }}>
          Atualizado às {weather.updatedAt} {isOffline ? '(dados salvos offline)' : ''}
        </div>
      </div>

      <div className="pa-card">
        <h3 style={{ fontSize: '0.98rem', marginBottom: '10px' }}>Previsão para os próximos 5 dias</h3>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          {weather.daily.map((day) => {
            const labelDate = new Date(`${day.date}T12:00:00`).toLocaleDateString('pt-BR', {
              weekday: 'short',
              day: '2-digit',
              month: '2-digit',
            });
            return (
              <div
                key={day.date}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '8px 0',
                  borderBottom: '1px solid var(--border-color)',
                  fontSize: '0.86rem',
                }}
              >
                <span style={{ fontWeight: 600, textTransform: 'capitalize', width: '90px' }}>{labelDate}</span>
                <span>
                  {day.icon} {day.rain}% chuva
                </span>
                <span style={{ fontWeight: 700 }}>
                  {day.min}° / {day.max}°C
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}