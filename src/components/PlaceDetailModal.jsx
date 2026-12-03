import React, { useState } from 'react';
import { Share } from '@capacitor/share';

export function PlaceDetailModal({ item, onClose, onShowToast }) {
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');

  if (!item) return null;

  const handleShare = async () => {
    const shareText = `${item.name || item.title} — Portal Alcântara`;
    try {
      await Share.share({
        title: item.name || item.title,
        text: shareText,
        url: 'https://www.portalalcantara.com.br',
        dialogTitle: 'Compartilhar',
      });
    } catch {
      if (navigator.clipboard) {
        await navigator.clipboard.writeText(`${shareText} - https://www.portalalcantara.com.br`);
        onShowToast('Link copiado para compartilhar!');
      }
    }
  };

  const handleReviewSubmit = (e) => {
    e.preventDefault();
    if (!comment.trim()) return;
    setComment('');
    onShowToast('Avaliação enviada para moderação!');
  };

  const whatsappUrl = item.phone
    ? `https://wa.me/${item.phone.replace(/\D/g, '')}?text=${encodeURIComponent(
        `Olá! Vi o perfil de ${item.name} no app Portal Alcântara.`
      )}`
    : null;

  const mapsUrl =
    item.lat && item.lng
      ? `https://www.google.com/maps/search/?api=1&query=${item.lat},${item.lng}`
      : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
          `${item.name || item.title} Alcântara MA`
        )}`;

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: 'rgba(9, 13, 22, 0.72)',
        zIndex: 55,
        display: 'flex',
        alignItems: 'flex-end',
        justifyContent: 'center',
      }}
      onClick={onClose}
    >
      <div
        className="pa-card"
        onClick={(e) => e.stopPropagation()}
        style={{
          width: '100%',
          maxWidth: '680px',
          maxHeight: '88vh',
          overflowY: 'auto',
          borderBottomLeftRadius: 0,
          borderBottomRightRadius: 0,
          padding: '20px 18px 28px',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
          <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
            <span className="pa-badge pa-badge-ok">{item.category}</span>
            {item.isPartner && <span className="pa-badge pa-badge-partner">★ Parceiro Oficial</span>}
          </div>
          <button type="button" className="pa-icon-btn" onClick={onClose} aria-label="Fechar">
            ✕
          </button>
        </div>

        <h2 style={{ fontSize: '1.3rem', marginBottom: '8px' }}>{item.name || item.title}</h2>

        {item.rating && (
          <div style={{ fontSize: '0.85rem', color: 'var(--brand-accent)', fontWeight: 700, marginBottom: '8px' }}>
            ★ {item.rating.toFixed(1)} ({item.reviewsCount} avaliações)
          </div>
        )}

        <p style={{ color: 'var(--text-secondary)', fontSize: '0.94rem', lineHeight: 1.55, margin: '8px 0 14px' }}>
          {item.content || item.description}
        </p>

        {item.address && (
          <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '6px' }}>
            📍 <strong>Endereço:</strong> {item.address}
          </div>
        )}

        {item.hours && (
          <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '14px' }}>
            🕒 <strong>Horário:</strong> {item.hours}
          </div>
        )}

        {/* Ações Rápidas */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(120px, 1fr))', gap: '8px', marginBottom: '18px' }}>
          {whatsappUrl && (
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noreferrer"
              className="pa-chip active"
              style={{ textAlign: 'center', textDecoration: 'none', padding: '10px' }}
            >
              💬 WhatsApp
            </a>
          )}
          <a
            href={mapsUrl}
            target="_blank"
            rel="noreferrer"
            className="pa-chip"
            style={{ textAlign: 'center', textDecoration: 'none', padding: '10px' }}
          >
            🗺️ Ver Rota
          </a>
          <button type="button" className="pa-chip" onClick={handleShare} style={{ padding: '10px' }}>
            📤 Compartilhar
          </button>
        </div>

        {/* Avaliação Moderada para Locais e Serviços */}
        {item.name && (
          <form onSubmit={handleReviewSubmit} style={{ borderTop: '1px solid var(--border-color)', paddingTop: '14px' }}>
            <h3 style={{ fontSize: '0.95rem', marginBottom: '8px' }}>Avaliar este local</h3>
            <div style={{ display: 'flex', gap: '6px', marginBottom: '8px' }}>
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onClick={() => setRating(star)}
                  className={`pa-chip ${rating >= star ? 'active' : ''}`}
                  style={{ padding: '4px 10px' }}
                >
                  ★ {star}
                </button>
              ))}
            </div>
            <div style={{ display: 'flex', gap: '8px' }}>
              <input
                type="text"
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="Conte sua experiência..."
                className="pa-search-input"
                style={{
                  border: '1px solid var(--border-color)',
                  borderRadius: '10px',
                  padding: '8px 12px',
                }}
              />
              <button type="submit" className="pa-chip active">
                Enviar
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}