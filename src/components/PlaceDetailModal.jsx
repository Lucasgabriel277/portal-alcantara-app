import React, { useEffect, useState } from 'react';
import { Share } from '@capacitor/share';
import { fetchApprovedReviews, submitPlaceReview } from '../utils/supabaseSync';
import {
  cancelEventReminder,
  getSavedReminders,
  scheduleEventReminder,
} from '../utils/useNativeBridge';
import { getDictionary } from '../i18n';

export function PlaceDetailModal({
  item,
  onClose,
  onShowToast,
  lang = 'pt',
  isFavorite = false,
  onToggleFavorite,
}) {
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [sending, setSending] = useState(false);
  const [reviews, setReviews] = useState([]);
  const [hasReminder, setHasReminder] = useState(false);

  const isPlace = Boolean(item?.name);
  const isEvent = Boolean(item?.location && !item?.name);

  useEffect(() => {
    let active = true;
    if (isPlace && item?.id) {
      fetchApprovedReviews(item.id).then((list) => {
        if (active) setReviews(list);
      });
    } else {
      setReviews([]);
    }
    return () => {
      active = false;
    };
  }, [isPlace, item?.id]);

  useEffect(() => {
    if (isEvent && item?.id) {
      const saved = getSavedReminders();
      setHasReminder(Boolean(saved[String(item.id)]));
    } else {
      setHasReminder(false);
    }
  }, [isEvent, item?.id]);

  if (!item) return null;

  const t = getDictionary(lang);
  const isNews = !isPlace && !isEvent;
  const canShowRoute = isPlace || isEvent;
  const shareUrl = item.sourceUrl || 'https://www.portalalcantara.com.br';
  const coverSrc = item.coverImage || item.cover_image;
  const priceText = item.price_info || item.priceInfo;

  const handleToggleReminder = async () => {
    if (hasReminder) {
      await cancelEventReminder(item.id);
      setHasReminder(false);
      onShowToast(t.reminderCanceledToast);
    } else {
      const res = await scheduleEventReminder(item);
      if (res.ok) {
        setHasReminder(true);
        onShowToast(t.reminderScheduledToast);
      }
    }
  };

  const handleShare = async () => {
    const shareText = `${item.name || item.title} — Portal Alcântara`;
    try {
      await Share.share({
        title: item.name || item.title,
        text: shareText,
        url: shareUrl,
        dialogTitle: t.share,
      });
    } catch {
      if (navigator.clipboard) {
        await navigator.clipboard.writeText(`${shareText} - ${shareUrl}`);
        onShowToast('Link copiado para compartilhar!');
      }
    }
  };

  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    if (!comment.trim() || sending) return;
    setSending(true);
    const res = await submitPlaceReview({
      placeId: item.id,
      rating,
      comment,
    });
    setSending(false);
    setComment('');
    onShowToast(
      res.ok
        ? 'Avaliação enviada para moderação!'
        : 'Salva localmente! Será enviada assim que houver sinal.'
    );
  };

  const whatsappUrl = item.phone
    ? `https://wa.me/${item.phone.replace(/\D/g, '')}?text=${encodeURIComponent(
        `Olá! Vi o perfil de ${item.name} no app Portal Alcântara.`
      )}`
    : null;

  const routeDestination = item.address || item.location || item.name || item.title;
  const mapsUrl =
    item.lat && item.lng
      ? `https://www.google.com/maps/search/?api=1&query=${item.lat},${item.lng}`
      : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
          `${routeDestination}, Alcântara - MA`
        )}`;

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: 'rgba(9, 13, 22, 0.75)',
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
            marginBottom: '12px',
            paddingBottom: '10px',
            borderBottom: '1px solid var(--border-color)',
          }}
        >
          <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', alignItems: 'center' }}>
            <span className="pa-badge pa-badge-ok">{item.category}</span>
            {item.date && (
              <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)', fontWeight: 600 }}>
                • {item.date} {item.time ? `• ${item.time}` : ''}
              </span>
            )}
            {item.isPartner && <span className="pa-badge pa-badge-partner">{t.partnerBadge}</span>}
          </div>
          <div style={{ display: 'flex', gap: '6px' }}>
            {isPlace && onToggleFavorite && (
              <button
                type="button"
                className="pa-icon-btn"
                onClick={() => onToggleFavorite(item.id)}
                aria-label="Favoritar"
                style={{ color: isFavorite ? 'var(--brand-accent)' : 'var(--text-muted)' }}
              >
                {isFavorite ? '★' : '☆'}
              </button>
            )}
            <button type="button" className="pa-icon-btn" onClick={onClose} aria-label="Fechar">
              ✕
            </button>
          </div>
        </div>

        {coverSrc && (
          <img
            src={coverSrc}
            alt={item.title || item.name}
            style={{
              width: '100%',
              maxHeight: '230px',
              objectFit: 'cover',
              borderRadius: '12px',
              marginBottom: '14px',
              border: '1px solid var(--border-color)',
            }}
          />
        )}

        <h2 style={{ fontSize: '1.3rem', lineHeight: 1.35, marginBottom: '10px' }}>
          {item.name || item.title}
        </h2>

        {item.rating && (
          <div style={{ fontSize: '0.85rem', color: 'var(--brand-accent)', fontWeight: 700, marginBottom: '10px' }}>
            ★ {item.rating.toFixed(1)} ({item.reviewsCount + reviews.length} {t.reviewsLabel})
          </div>
        )}

        <p style={{ color: 'var(--text-secondary)', fontSize: '0.96rem', lineHeight: 1.6, margin: '8px 0 16px' }}>
          {isNews ? item.summary || item.content : item.description || item.content}
        </p>

        {(item.address || item.location) && (
          <div style={{ fontSize: '0.86rem', color: 'var(--text-secondary)', marginBottom: '6px' }}>
            📍 <strong>{t.addressLabel}</strong> {item.address || item.location}
          </div>
        )}

        {item.hours && (
          <div style={{ fontSize: '0.86rem', color: 'var(--text-secondary)', marginBottom: '6px' }}>
            🕒 <strong>{t.hoursLabel}</strong> {item.hours}
          </div>
        )}

        {priceText && (
          <div style={{ fontSize: '0.86rem', color: 'var(--status-ok)', fontWeight: 700, marginBottom: '16px' }}>
            💰 {priceText}
          </div>
        )}

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))',
            gap: '8px',
            marginTop: '14px',
            marginBottom: isPlace ? '18px' : '4px',
          }}
        >
          {isNews && (
            <a
              href={shareUrl}
              target="_blank"
              rel="noreferrer"
              className="pa-chip active"
              style={{ textAlign: 'center', textDecoration: 'none', padding: '11px' }}
            >
              {t.readFullBlog}
            </a>
          )}
          {isEvent && (
            <button
              type="button"
              className={`pa-chip ${hasReminder ? 'active' : ''}`}
              onClick={handleToggleReminder}
              style={{ padding: '10px' }}
            >
              {hasReminder ? t.reminderActive : t.remindEvent}
            </button>
          )}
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
          {canShowRoute && (
            <a
              href={mapsUrl}
              target="_blank"
              rel="noreferrer"
              className="pa-chip"
              style={{ textAlign: 'center', textDecoration: 'none', padding: '10px' }}
            >
              {t.viewRoute}
            </a>
          )}
          <button type="button" className="pa-chip" onClick={handleShare} style={{ padding: '10px' }}>
            {t.share}
          </button>
        </div>

        {isPlace && (
          <>
            <form onSubmit={handleReviewSubmit} style={{ borderTop: '1px solid var(--border-color)', paddingTop: '14px' }}>
              <h3 style={{ fontSize: '0.95rem', marginBottom: '8px' }}>{t.ratePlace}</h3>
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
                  placeholder={t.ratePlaceholder}
                  className="pa-search-input"
                  style={{
                    border: '1px solid var(--border-color)',
                    borderRadius: '10px',
                    padding: '8px 12px',
                  }}
                />
                <button type="submit" className="pa-chip active" disabled={sending}>
                  {sending ? '...' : t.send}
                </button>
              </div>
            </form>

            <div style={{ borderTop: '1px solid var(--border-color)', marginTop: '16px', paddingTop: '14px' }}>
              <h3 style={{ fontSize: '0.95rem', marginBottom: '8px' }}>
                {t.approvedReviewsTitle} ({reviews.length})
              </h3>
              {reviews.length === 0 ? (
                <p style={{ margin: 0, fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                  {t.noReviewsYet}
                </p>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  {reviews.map((rev) => (
                    <div
                      key={rev.id}
                      style={{
                        padding: '10px 12px',
                        borderRadius: '10px',
                        backgroundColor: 'var(--bg-subtle)',
                        fontSize: '0.84rem',
                      }}
                    >
                      <div style={{ color: 'var(--brand-accent)', fontWeight: 700, marginBottom: '2px' }}>
                        {'★'.repeat(rev.rating)}
                      </div>
                      <div style={{ color: 'var(--text-secondary)' }}>{rev.comment}</div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}