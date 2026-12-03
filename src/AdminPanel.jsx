import React, { useCallback, useEffect, useState } from 'react';
import { supabase } from './supabaseClient';
import { uploadPortalImage } from './utils/supabaseSync';

export default function AdminPanel({ onClose, onDataUpdated, onShowToast }) {
  const [session, setSession] = useState(null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authLoading, setAuthLoading] = useState(false);

  const [tab, setTab] = useState('guia');
  const [loadingData, setLoadingData] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);

  const [newsList, setNewsList] = useState([]);
  const [eventsList, setEventsList] = useState([]);
  const [placesList, setPlacesList] = useState([]);
  const [crossingsList, setCrossingsList] = useState([]);
  const [pendingReviews, setPendingReviews] = useState([]);

  // Tábua de Marés
  const [highTide, setHighTide] = useState('06:45 (5.4m) • 19:10 (5.2m)');
  const [lowTide, setLowTide] = useState('00:30 (1.1m) • 12:55 (1.3m)');
  const [bayNote, setBayNote] = useState('Horários sincronizados conforme calendário do aparelho.');

  // Travessia (Criar / Editar)
  const [editingCrossingId, setEditingCrossingId] = useState(null);
  const [crossName, setCrossName] = useState('');
  const [crossType, setCrossType] = useState('lancha');
  const [crossRoute, setCrossRoute] = useState('');
  const [crossDuration, setCrossDuration] = useState('1h15');
  const [crossPrice, setCrossPrice] = useState('');
  const [crossToAlc, setCrossToAlc] = useState('');
  const [crossToSlz, setCrossToSlz] = useState('');
  const [crossPhone, setCrossPhone] = useState('');
  const [crossBoarding, setCrossBoarding] = useState(
    'Chegar com 30 minutos de antecedência portando documento oficial com foto.'
  );

  // Notícia (Criar / Editar)
  const [editingNewsId, setEditingNewsId] = useState(null);
  const [newsTitle, setNewsTitle] = useState('');
  const [newsCategory, setNewsCategory] = useState('Alcântara MA');
  const [newsSummary, setNewsSummary] = useState('');
  const [newsCover, setNewsCover] = useState('');

  // Evento (Criar / Editar)
  const [editingEventId, setEditingEventId] = useState(null);
  const [evTitle, setEvTitle] = useState('');
  const [evCategory, setEvCategory] = useState('Cultura & Lazer');
  const [evDate, setEvDate] = useState('');
  const [evTime, setEvTime] = useState('19:00');
  const [evLocation, setEvLocation] = useState('');
  const [evPrice, setEvPrice] = useState('');
  const [evCover, setEvCover] = useState('');
  const [evDesc, setEvDesc] = useState('');

  // Local / Parceiro (Criar / Editar / Aprovar)
  const [editingPlaceId, setEditingPlaceId] = useState(null);
  const [plName, setPlName] = useState('');
  const [plType, setPlType] = useState('servico');
  const [plCategory, setPlCategory] = useState('Serviços');
  const [plAddress, setPlAddress] = useState('');
  const [plHours, setPlHours] = useState('08:00 - 22:00');
  const [plPhone, setPlPhone] = useState('');
  const [plPrice, setPlPrice] = useState('');
  const [plCover, setPlCover] = useState('');
  const [plDesc, setPlDesc] = useState('');
  const [plPartner, setPlPartner] = useState(false);

  useEffect(() => {
    if (!supabase) return;
    supabase.auth.getSession().then(({ data }) => {
      setSession(data?.session || null);
    });
    const { data: listener } = supabase.auth.onAuthStateChange((_event, newSession) => {
      setSession(newSession);
    });
    return () => {
      listener?.subscription?.unsubscribe();
    };
  }, []);

  const loadAllAdminData = useCallback(async () => {
    if (!supabase || !session) return;
    setLoadingData(true);
    try {
      const [nRes, eRes, pRes, cRes, tRes, rRes] = await Promise.all([
        supabase.from('news').select('*').order('created_at', { ascending: false }).limit(30),
        supabase.from('events').select('*').order('date', { ascending: true }).limit(40),
        supabase
          .from('places')
          .select('*')
          .order('approved', { ascending: true })
          .order('created_at', { ascending: false })
          .limit(80),
        supabase.from('crossings').select('*').order('sort_order', { ascending: true }),
        supabase.from('tide_alerts').select('*').order('updated_at', { ascending: false }).limit(1),
        supabase.from('place_reviews').select('*').order('created_at', { ascending: false }).limit(40),
      ]);

      if (nRes.data) setNewsList(nRes.data);
      if (eRes.data) setEventsList(eRes.data);
      if (pRes.data) setPlacesList(pRes.data);
      if (cRes.data) setCrossingsList(cRes.data);
      if (tRes.data?.[0]) {
        setHighTide(tRes.data[0].high_tide || '');
        setLowTide(tRes.data[0].low_tide || '');
        setBayNote(tRes.data[0].bay_note || '');
      }
      if (rRes.data) setPendingReviews(rRes.data);
    } finally {
      setLoadingData(false);
    }
  }, [session]);

  useEffect(() => {
    if (session) {
      loadAllAdminData();
    }
  }, [session, loadAllAdminData]);

  const handleLogin = async (e) => {
    e.preventDefault();
    if (!supabase) return onShowToast('Supabase não configurado.');
    setAuthLoading(true);
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    setAuthLoading(false);
    if (error) onShowToast('Credenciais inválidas: ' + error.message);
    else onShowToast('Login administrativo realizado!');
  };

  const handleLogout = async () => {
    if (supabase) await supabase.auth.signOut();
    setSession(null);
    onShowToast('Sessão encerrada.');
  };

  const notifyAndRefresh = async (msg) => {
    onShowToast(msg);
    await loadAllAdminData();
    if (onDataUpdated) await onDataUpdated();
  };

  const handleFileUpload = async (e, folder, onUrlReady) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingPhoto(true);
    const res = await uploadPortalImage(file, folder);
    setUploadingPhoto(false);
    e.target.value = '';
    if (res.ok && res.url) {
      onUrlReady(res.url);
      onShowToast('Imagem enviada com sucesso!');
    } else {
      onShowToast('Erro no upload: ' + (res.error || 'tente novamente'));
    }
  };

  // --- TRAVESSIAS & MARÉS ---
  const handleSaveTide = async (e) => {
    e.preventDefault();
    const { error } = await supabase
      .from('tide_alerts')
      .insert([{ high_tide: highTide, low_tide: lowTide, bay_note: bayNote }]);
    if (error) return onShowToast('Erro ao salvar maré: ' + error.message);
    await notifyAndRefresh('Tábua de marés atualizada!');
  };

  const resetCrossingForm = () => {
    setEditingCrossingId(null);
    setCrossName('');
    setCrossType('lancha');
    setCrossRoute('');
    setCrossDuration('1h15');
    setCrossPrice('');
    setCrossToAlc('');
    setCrossToSlz('');
    setCrossPhone('');
    setCrossBoarding('Chegar com 30 minutos de antecedência portando documento oficial com foto.');
  };

  const startEditCrossing = (c) => {
    setEditingCrossingId(c.id);
    setCrossName(c.name || '');
    setCrossType(c.type || 'lancha');
    setCrossRoute(c.route || '');
    setCrossDuration(c.duration || '1h15');
    setCrossPrice(c.price_info || '');
    setCrossToAlc(Array.isArray(c.schedules_to_alc) ? c.schedules_to_alc.join(', ') : '');
    setCrossToSlz(Array.isArray(c.schedules_to_slz) ? c.schedules_to_slz.join(', ') : '');
    setCrossPhone(c.phone || '');
    setCrossBoarding(c.boarding_info || '');
  };

  const handleSaveCrossing = async (e) => {
    e.preventDefault();
    if (!crossName.trim() || !crossRoute.trim()) return;
    const toAlcArr = crossToAlc.split(',').map((s) => s.trim()).filter(Boolean);
    const toSlzArr = crossToSlz.split(',').map((s) => s.trim()).filter(Boolean);

    const payload = {
      name: crossName,
      type: crossType,
      route: crossRoute,
      duration: crossDuration,
      price_info: crossPrice,
      schedules_to_alc: toAlcArr.length ? toAlcArr : ['Conforme programação diária'],
      schedules_to_slz: toSlzArr.length ? toSlzArr : ['Conforme programação diária'],
      schedules: [...toAlcArr, ...toSlzArr],
      phone: crossPhone,
      boarding_info: crossBoarding,
    };

    if (editingCrossingId) {
      const { error } = await supabase.from('crossings').update(payload).eq('id', editingCrossingId);
      if (error) return onShowToast('Erro ao atualizar travessia: ' + error.message);
      resetCrossingForm();
      await notifyAndRefresh('Travessia atualizada!');
    } else {
      const { error } = await supabase.from('crossings').insert([
        {
          ...payload,
          company: crossName,
          pier: 'Porto do Jacaré / Cujupe, Alcântara - MA',
          lat: -2.4112,
          lng: -44.4125,
          active: true,
          sort_order: crossingsList.length + 1,
        },
      ]);
      if (error) return onShowToast('Erro ao criar linha: ' + error.message);
      resetCrossingForm();
      await notifyAndRefresh('Linha de travessia adicionada!');
    }
  };

  // --- GUIA, PARCEIROS & APROVAÇÃO ---
  const resetPlaceForm = () => {
    setEditingPlaceId(null);
    setPlName('');
    setPlType('servico');
    setPlCategory('Serviços');
    setPlAddress('');
    setPlHours('08:00 - 22:00');
    setPlPhone('');
    setPlPrice('');
    setPlCover('');
    setPlDesc('');
    setPlPartner(false);
  };

  const startEditPlace = (p) => {
    setEditingPlaceId(p.id);
    setPlName(p.name || '');
    setPlType(p.type || 'servico');
    setPlCategory(p.category || 'Serviços');
    setPlAddress(p.address || '');
    setPlHours(p.hours || '08:00 - 22:00');
    setPlPhone(p.phone || '');
    setPlPrice(p.price_info || '');
    setPlCover(p.logo_url || p.cover_image || '');
    setPlDesc(p.description || '');
    setPlPartner(Boolean(p.is_partner ?? p.isPartner));
  };

  const handleSavePlace = async (e) => {
    e.preventDefault();
    if (!plName.trim()) return;

    const payload = {
      name: plName,
      type: plType,
      category: plCategory,
      address: plAddress || 'Alcântara - MA',
      hours: plHours,
      phone: plPhone,
      price_info: plPrice,
      logo_url: plCover || null,
      cover_image: plCover || null,
      description: plDesc,
      is_partner: plPartner,
      approved: true,
    };

    if (editingPlaceId) {
      const { error } = await supabase.from('places').update(payload).eq('id', editingPlaceId);
      if (error) return onShowToast('Erro ao atualizar perfil: ' + error.message);
      resetPlaceForm();
      await notifyAndRefresh('Perfil atualizado e aprovado!');
    } else {
      const { error } = await supabase.from('places').insert([
        {
          ...payload,
          rating: 5.0,
          reviews_count: 1,
          lat: -2.4085,
          lng: -44.4152,
        },
      ]);
      if (error) return onShowToast('Erro ao cadastrar: ' + error.message);
      resetPlaceForm();
      await notifyAndRefresh('Perfil publicado no Guia!');
    }
  };

  const handleApprovePlace = async (placeId) => {
    const { error } = await supabase.from('places').update({ approved: true }).eq('id', placeId);
    if (!error) await notifyAndRefresh('Cadastro aprovado e publicado no Guia!');
  };

  const handleTogglePartner = async (place) => {
    const currentVal = Boolean(place.is_partner ?? place.isPartner);
    const { error } = await supabase
      .from('places')
      .update({ is_partner: !currentVal })
      .eq('id', place.id);
    if (!error) await notifyAndRefresh(!currentVal ? 'Destacado como Parceiro Oficial!' : 'Selo removido.');
  };

  // --- EVENTOS ---
  const resetEventForm = () => {
    setEditingEventId(null);
    setEvTitle('');
    setEvCategory('Cultura & Lazer');
    setEvDate('');
    setEvTime('19:00');
    setEvLocation('');
    setEvPrice('');
    setEvCover('');
    setEvDesc('');
  };

  const startEditEvent = (ev) => {
    setEditingEventId(ev.id);
    setEvTitle(ev.title || '');
    setEvCategory(ev.category || 'Cultura & Lazer');
    setEvDate(ev.date || '');
    setEvTime(ev.time || '19:00');
    setEvLocation(ev.location || '');
    setEvPrice(ev.price_info || '');
    setEvCover(ev.cover_image || '');
    setEvDesc(ev.description || '');
  };

  const handleSaveEvent = async (e) => {
    e.preventDefault();
    if (!evTitle.trim() || !evDate.trim()) return;

    const payload = {
      title: evTitle,
      category: evCategory,
      date: evDate,
      time: evTime,
      location: evLocation || 'Centro Histórico, Alcântara - MA',
      price_info: evPrice,
      cover_image: evCover || null,
      description: evDesc,
    };

    if (editingEventId) {
      const { error } = await supabase.from('events').update(payload).eq('id', editingEventId);
      if (error) return onShowToast('Erro ao atualizar evento: ' + error.message);
      resetEventForm();
      await notifyAndRefresh('Evento atualizado!');
    } else {
      const { error } = await supabase.from('events').insert([payload]);
      if (error) return onShowToast('Erro ao criar evento: ' + error.message);
      resetEventForm();
      await notifyAndRefresh('Evento publicado na Agenda Cultural!');
    }
  };

  // --- NOTÍCIAS ---
  const resetNewsForm = () => {
    setEditingNewsId(null);
    setNewsTitle('');
    setNewsCategory('Alcântara MA');
    setNewsSummary('');
    setNewsCover('');
  };

  const startEditNews = (n) => {
    setEditingNewsId(n.id);
    setNewsTitle(n.title || '');
    setNewsCategory(n.category || 'Alcântara MA');
    setNewsSummary(n.summary || '');
    setNewsCover(n.cover_image || '');
  };

  const handleSaveNews = async (e) => {
    e.preventDefault();
    if (!newsTitle.trim()) return;

    const payload = {
      title: newsTitle,
      category: newsCategory,
      summary: newsSummary,
      content: newsSummary,
      cover_image: newsCover || null,
    };

    if (editingNewsId) {
      const { error } = await supabase.from('news').update(payload).eq('id', editingNewsId);
      if (error) return onShowToast('Erro ao atualizar notícia: ' + error.message);
      resetNewsForm();
      await notifyAndRefresh('Notícia atualizada!');
    } else {
      const { error } = await supabase.from('news').insert([
        {
          ...payload,
          date: new Date().toLocaleDateString('pt-BR'),
        },
      ]);
      if (error) return onShowToast('Erro ao publicar notícia: ' + error.message);
      resetNewsForm();
      await notifyAndRefresh('Notícia publicada!');
    }
  };

  const handleApproveReview = async (revId, approved) => {
    if (approved) {
      await supabase.from('place_reviews').update({ approved: true }).eq('id', revId);
      await notifyAndRefresh('Avaliação aprovada!');
    } else {
      await supabase.from('place_reviews').delete().eq('id', revId);
      await notifyAndRefresh('Avaliação removida.');
    }
  };

  const handleDeleteRow = async (table, id) => {
    const { error } = await supabase.from(table).delete().eq('id', id);
    if (!error) await notifyAndRefresh('Registro excluído.');
  };

  const pendingProvidersCount = placesList.filter((p) => p.approved === false).length;

  const inputStyle = {
    border: '1px solid var(--border-color)',
    borderRadius: '10px',
    padding: '9px 12px',
  };

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: 'rgba(9, 13, 22, 0.85)',
        zIndex: 70,
        overflowY: 'auto',
        padding: '16px',
      }}
    >
      <div className="pa-card" style={{ maxWidth: '680px', margin: '0 auto 40px', padding: '18px' }}>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            paddingBottom: '12px',
            borderBottom: '1px solid var(--border-color)',
            marginBottom: '14px',
          }}
        >
          <div>
            <h2 style={{ fontSize: '1.15rem' }}>🔐 Painel Administrativo — Portal Alcântara</h2>
            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
              {session ? `Conectado como ${session.user.email}` : 'Acesso restrito'}
            </div>
          </div>
          <div style={{ display: 'flex', gap: '6px' }}>
            {session && (
              <button type="button" className="pa-chip" onClick={handleLogout}>
                Sair
              </button>
            )}
            <button type="button" className="pa-icon-btn" onClick={onClose}>
              ✕
            </button>
          </div>
        </div>

        {!session ? (
          <form onSubmit={handleLogin} style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="E-mail do administrador"
              className="pa-search-input"
              style={inputStyle}
            />
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Senha"
              className="pa-search-input"
              style={inputStyle}
            />
            <button type="submit" className="pa-chip active" disabled={authLoading} style={{ padding: '11px' }}>
              {authLoading ? 'Autenticando...' : 'Entrar no Painel'}
            </button>
          </form>
        ) : (
          <>
            <div className="pa-chips" style={{ paddingLeft: 0, paddingRight: 0 }}>
              {[
                {
                  id: 'guia',
                  label: pendingProvidersCount
                    ? `🏪 Guia (${pendingProvidersCount} pendente)`
                    : '🏪 Guia & Parceiros',
                },
                { id: 'travessias', label: '⛵ Travessias & Marés' },
                { id: 'eventos', label: '📅 Eventos' },
                { id: 'noticias', label: '📰 Notícias App' },
                {
                  id: 'avaliacoes',
                  label: `⭐ Avaliações (${pendingReviews.filter((r) => !r.approved).length})`,
                },
              ].map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className={`pa-chip ${tab === item.id ? 'active' : ''}`}
                  onClick={() => setTab(item.id)}
                >
                  {item.label}
                </button>
              ))}
            </div>

            {loadingData && (
              <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)', marginBottom: '10px' }}>
                Sincronizando registros...
              </div>
            )}

            {/* MÓDULO GUIA, PERFIS & APROVAÇÃO DE PRESTADORES */}
            {tab === 'guia' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                <form onSubmit={handleSavePlace} style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <h3 style={{ fontSize: '0.98rem' }}>
                      {editingPlaceId ? '✏️ Editando Perfil' : '➕ Cadastrar Perfil no Guia'}
                    </h3>
                    {editingPlaceId && (
                      <button type="button" className="pa-chip" onClick={resetPlaceForm}>
                        Cancelar edição
                      </button>
                    )}
                  </div>

                  <input
                    type="text"
                    required
                    value={plName}
                    onChange={(e) => setPlName(e.target.value)}
                    placeholder="Nome do estabelecimento ou prestador"
                    className="pa-search-input"
                    style={inputStyle}
                  />
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                    <select
                      value={plType}
                      onChange={(e) => setPlType(e.target.value)}
                      className="pa-search-input"
                      style={inputStyle}
                    >
                      <option value="saude">Saúde / Farmácia</option>
                      <option value="gastronomia">Bares & Restaurantes</option>
                      <option value="hospedagem">Hospedagem / Pousada</option>
                      <option value="transporte">Transportes / Táxi / Van</option>
                      <option value="esporte">Esporte & Lazer</option>
                      <option value="servico">Serviços Gerais</option>
                      <option value="turismo">Ponto Turístico</option>
                    </select>
                    <input
                      type="text"
                      value={plCategory}
                      onChange={(e) => setPlCategory(e.target.value)}
                      placeholder="Subcategoria / Ramo"
                      className="pa-search-input"
                      style={inputStyle}
                    />
                  </div>
                  <input
                    type="text"
                    value={plAddress}
                    onChange={(e) => setPlAddress(e.target.value)}
                    placeholder="Endereço completo"
                    className="pa-search-input"
                    style={inputStyle}
                  />
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                    <input
                      type="text"
                      value={plHours}
                      onChange={(e) => setPlHours(e.target.value)}
                      placeholder="Horário"
                      className="pa-search-input"
                      style={inputStyle}
                    />
                    <input
                      type="text"
                      value={plPhone}
                      onChange={(e) => setPlPhone(e.target.value)}
                      placeholder="WhatsApp (5598...)"
                      className="pa-search-input"
                      style={inputStyle}
                    />
                  </div>
                  <input
                    type="text"
                    value={plPrice}
                    onChange={(e) => setPlPrice(e.target.value)}
                    placeholder="Preços / Faixa de valor"
                    className="pa-search-input"
                    style={inputStyle}
                  />

                  <label
                    className="pa-chip"
                    style={{ textAlign: 'center', cursor: 'pointer', display: 'block', padding: '10px' }}
                  >
                    {uploadingPhoto ? '⏳ Enviando logomarca...' : '📸 Enviar Logomarca / Foto de Perfil'}
                    <input
                      type="file"
                      accept="image/*"
                      disabled={uploadingPhoto}
                      onChange={(e) => handleFileUpload(e, 'logos', setPlCover)}
                      style={{ display: 'none' }}
                    />
                  </label>
                  {plCover && (
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <img
                        src={plCover}
                        alt="Logo"
                        style={{ width: '56px', height: '56px', objectFit: 'cover', borderRadius: '10px' }}
                      />
                      <button type="button" className="pa-chip" onClick={() => setPlCover('')}>
                        Remover foto
                      </button>
                    </div>
                  )}

                  <textarea
                    rows={2}
                    value={plDesc}
                    onChange={(e) => setPlDesc(e.target.value)}
                    placeholder="Descrição do perfil"
                    className="pa-search-input"
                    style={inputStyle}
                  />
                  <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.85rem' }}>
                    <input
                      type="checkbox"
                      checked={plPartner}
                      onChange={(e) => setPlPartner(e.target.checked)}
                    />
                    Destacar como <strong>★ Parceiro Oficial</strong>
                  </label>
                  <button type="submit" className="pa-chip active" disabled={uploadingPhoto} style={{ padding: '10px' }}>
                    {editingPlaceId ? 'Salvar Alterações e Aprovar' : 'Publicar Perfil'}
                  </button>
                </form>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  {placesList.map((p) => {
                    const isP = Boolean(p.is_partner ?? p.isPartner);
                    const isPending = p.approved === false;
                    return (
                      <div
                        key={p.id}
                        style={{
                          padding: '10px',
                          borderRadius: '10px',
                          backgroundColor: isPending ? 'var(--status-warn-bg)' : 'var(--bg-subtle)',
                          border: isPending ? '1px solid var(--status-warn)' : 'none',
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          gap: '8px',
                        }}
                      >
                        <div>
                          <strong style={{ fontSize: '0.9rem' }}>
                            {p.name} {isPending ? '⏳ (Aguardando Aprovação)' : ''}
                          </strong>
                          <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>
                            {p.category} • {p.phone || 'Sem tel'}
                          </div>
                        </div>
                        <div style={{ display: 'flex', gap: '5px', flexWrap: 'wrap' }}>
                          {isPending && (
                            <button
                              type="button"
                              className="pa-chip active"
                              onClick={() => handleApprovePlace(p.id)}
                            >
                              ✅ Aprovar
                            </button>
                          )}
                          <button type="button" className="pa-chip" onClick={() => startEditPlace(p)}>
                            ✏️ Editar
                          </button>
                          <button type="button" className="pa-chip" onClick={() => handleTogglePartner(p)}>
                            {isP ? '★' : '☆'}
                          </button>
                          <button type="button" className="pa-chip" onClick={() => handleDeleteRow('places', p.id)}>
                            🗑️
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* MÓDULO TRAVESSIAS & MARÉS */}
            {tab === 'travessias' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                <form onSubmit={handleSaveTide} style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  <h3 style={{ fontSize: '0.98rem' }}>🌊 Atualizar Tábua de Marés do Dia</h3>
                  <input
                    type="text"
                    value={highTide}
                    onChange={(e) => setHighTide(e.target.value)}
                    placeholder="Maré Alta"
                    className="pa-search-input"
                    style={inputStyle}
                  />
                  <input
                    type="text"
                    value={lowTide}
                    onChange={(e) => setLowTide(e.target.value)}
                    placeholder="Maré Baixa"
                    className="pa-search-input"
                    style={inputStyle}
                  />
                  <input
                    type="text"
                    value={bayNote}
                    onChange={(e) => setBayNote(e.target.value)}
                    placeholder="Aviso da Baía"
                    className="pa-search-input"
                    style={inputStyle}
                  />
                  <button type="submit" className="pa-chip active" style={{ padding: '10px' }}>
                    Salvar Tábua de Marés
                  </button>
                </form>

                <form
                  onSubmit={handleSaveCrossing}
                  style={{
                    borderTop: '1px solid var(--border-color)',
                    paddingTop: '14px',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '8px',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <h3 style={{ fontSize: '0.98rem' }}>
                      {editingCrossingId ? '✏️ Editando Embarcação / Operadora' : '➕ Nova Embarcação / Operadora'}
                    </h3>
                    {editingCrossingId && (
                      <button type="button" className="pa-chip" onClick={resetCrossingForm}>
                        Cancelar edição
                      </button>
                    )}
                  </div>
                  <input
                    type="text"
                    required
                    value={crossName}
                    onChange={(e) => setCrossName(e.target.value)}
                    placeholder="Nome da embarcação / operadora"
                    className="pa-search-input"
                    style={inputStyle}
                  />
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                    <select
                      value={crossType}
                      onChange={(e) => setCrossType(e.target.value)}
                      className="pa-search-input"
                      style={inputStyle}
                    >
                      <option value="lancha">Lancha</option>
                      <option value="iate">Iate / Barco</option>
                      <option value="ferry">Ferry-Boat</option>
                    </select>
                    <input
                      type="text"
                      value={crossPrice}
                      onChange={(e) => setCrossPrice(e.target.value)}
                      placeholder="Valores e tarifas"
                      className="pa-search-input"
                      style={inputStyle}
                    />
                  </div>
                  <input
                    type="text"
                    required
                    value={crossRoute}
                    onChange={(e) => setCrossRoute(e.target.value)}
                    placeholder="Rota"
                    className="pa-search-input"
                    style={inputStyle}
                  />
                  <input
                    type="text"
                    value={crossToAlc}
                    onChange={(e) => setCrossToAlc(e.target.value)}
                    placeholder="Horários São Luís → Alcântara (separados por vírgula)"
                    className="pa-search-input"
                    style={inputStyle}
                  />
                  <input
                    type="text"
                    value={crossToSlz}
                    onChange={(e) => setCrossToSlz(e.target.value)}
                    placeholder="Horários Alcântara → São Luís (separados por vírgula)"
                    className="pa-search-input"
                    style={inputStyle}
                  />
                  <input
                    type="text"
                    value={crossBoarding}
                    onChange={(e) => setCrossBoarding(e.target.value)}
                    placeholder="Informativo de embarque e antecedência"
                    className="pa-search-input"
                    style={inputStyle}
                  />
                  <button type="submit" className="pa-chip active" style={{ padding: '10px' }}>
                    {editingCrossingId ? 'Salvar Alterações' : 'Adicionar Embarcação'}
                  </button>
                </form>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  {crossingsList.map((c) => (
                    <div
                      key={c.id}
                      style={{
                        padding: '10px',
                        borderRadius: '10px',
                        backgroundColor: 'var(--bg-subtle)',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: '8px',
                      }}
                    >
                      <div>
                        <strong style={{ fontSize: '0.9rem' }}>{c.name}</strong>
                        <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>
                          {c.price_info}
                        </div>
                      </div>
                      <div style={{ display: 'flex', gap: '5px' }}>
                        <button type="button" className="pa-chip" onClick={() => startEditCrossing(c)}>
                          ✏️ Editar
                        </button>
                        <button type="button" className="pa-chip" onClick={() => handleDeleteRow('crossings', c.id)}>
                          🗑️
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* MÓDULO EVENTOS */}
            {tab === 'eventos' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                <form onSubmit={handleSaveEvent} style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <h3 style={{ fontSize: '0.98rem' }}>
                      {editingEventId ? '✏️ Editando Evento' : '➕ Novo Evento'}
                    </h3>
                    {editingEventId && (
                      <button type="button" className="pa-chip" onClick={resetEventForm}>
                        Cancelar edição
                      </button>
                    )}
                  </div>
                  <input
                    type="text"
                    required
                    value={evTitle}
                    onChange={(e) => setEvTitle(e.target.value)}
                    placeholder="Título do evento"
                    className="pa-search-input"
                    style={inputStyle}
                  />
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                    <input
                      type="date"
                      required
                      value={evDate}
                      onChange={(e) => setEvDate(e.target.value)}
                      className="pa-search-input"
                      style={inputStyle}
                    />
                    <input
                      type="time"
                      value={evTime}
                      onChange={(e) => setEvTime(e.target.value)}
                      className="pa-search-input"
                      style={inputStyle}
                    />
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                    <input
                      type="text"
                      value={evCategory}
                      onChange={(e) => setEvCategory(e.target.value)}
                      placeholder="Categoria"
                      className="pa-search-input"
                      style={inputStyle}
                    />
                    <input
                      type="text"
                      value={evPrice}
                      onChange={(e) => setEvPrice(e.target.value)}
                      placeholder="Entrada / Valor"
                      className="pa-search-input"
                      style={inputStyle}
                    />
                  </div>
                  <input
                    type="text"
                    value={evLocation}
                    onChange={(e) => setEvLocation(e.target.value)}
                    placeholder="Local"
                    className="pa-search-input"
                    style={inputStyle}
                  />
                  <label
                    className="pa-chip"
                    style={{ textAlign: 'center', cursor: 'pointer', display: 'block', padding: '10px' }}
                  >
                    {uploadingPhoto ? '⏳ Enviando cartaz...' : '📸 Enviar Cartaz do Evento'}
                    <input
                      type="file"
                      accept="image/*"
                      disabled={uploadingPhoto}
                      onChange={(e) => handleFileUpload(e, 'events', setEvCover)}
                      style={{ display: 'none' }}
                    />
                  </label>
                  <textarea
                    rows={2}
                    value={evDesc}
                    onChange={(e) => setEvDesc(e.target.value)}
                    placeholder="Descrição"
                    className="pa-search-input"
                    style={inputStyle}
                  />
                  <button type="submit" className="pa-chip active" disabled={uploadingPhoto} style={{ padding: '10px' }}>
                    {editingEventId ? 'Salvar Alterações' : 'Publicar Evento'}
                  </button>
                </form>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  {eventsList.map((ev) => (
                    <div
                      key={ev.id}
                      style={{
                        padding: '10px',
                        borderRadius: '10px',
                        backgroundColor: 'var(--bg-subtle)',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                      }}
                    >
                      <div>
                        <strong style={{ fontSize: '0.9rem' }}>{ev.title}</strong>
                        <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>
                          {ev.date} • {ev.time} • {ev.location}
                        </div>
                      </div>
                      <div style={{ display: 'flex', gap: '5px' }}>
                        <button type="button" className="pa-chip" onClick={() => startEditEvent(ev)}>
                          ✏️ Editar
                        </button>
                        <button type="button" className="pa-chip" onClick={() => handleDeleteRow('events', ev.id)}>
                          🗑️
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* MÓDULO NOTÍCIAS */}
            {tab === 'noticias' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                <form onSubmit={handleSaveNews} style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <h3 style={{ fontSize: '0.98rem' }}>
                      {editingNewsId ? '✏️ Editando Notícia' : '➕ Publicar Notícia'}
                    </h3>
                    {editingNewsId && (
                      <button type="button" className="pa-chip" onClick={resetNewsForm}>
                        Cancelar edição
                      </button>
                    )}
                  </div>
                  <input
                    type="text"
                    required
                    value={newsTitle}
                    onChange={(e) => setNewsTitle(e.target.value)}
                    placeholder="Título"
                    className="pa-search-input"
                    style={inputStyle}
                  />
                  <input
                    type="text"
                    value={newsCategory}
                    onChange={(e) => setNewsCategory(e.target.value)}
                    placeholder="Categoria"
                    className="pa-search-input"
                    style={inputStyle}
                  />
                  <label
                    className="pa-chip"
                    style={{ textAlign: 'center', cursor: 'pointer', display: 'block', padding: '10px' }}
                  >
                    {uploadingPhoto ? '⏳ Enviando capa...' : '📸 Enviar Capa'}
                    <input
                      type="file"
                      accept="image/*"
                      disabled={uploadingPhoto}
                      onChange={(e) => handleFileUpload(e, 'news', setNewsCover)}
                      style={{ display: 'none' }}
                    />
                  </label>
                  <textarea
                    rows={3}
                    required
                    value={newsSummary}
                    onChange={(e) => setNewsSummary(e.target.value)}
                    placeholder="Resumo"
                    className="pa-search-input"
                    style={inputStyle}
                  />
                  <button type="submit" className="pa-chip active" disabled={uploadingPhoto} style={{ padding: '10px' }}>
                    {editingNewsId ? 'Salvar Alterações' : 'Publicar Notícia'}
                  </button>
                </form>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  {newsList.map((n) => (
                    <div
                      key={n.id}
                      style={{
                        padding: '10px',
                        borderRadius: '10px',
                        backgroundColor: 'var(--bg-subtle)',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                      }}
                    >
                      <div>
                        <strong style={{ fontSize: '0.9rem' }}>{n.title}</strong>
                        <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>{n.category}</div>
                      </div>
                      <div style={{ display: 'flex', gap: '5px' }}>
                        <button type="button" className="pa-chip" onClick={() => startEditNews(n)}>
                          ✏️ Editar
                        </button>
                        <button type="button" className="pa-chip" onClick={() => handleDeleteRow('news', n.id)}>
                          🗑️
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* MÓDULO AVALIAÇÕES */}
            {tab === 'avaliacoes' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                <h3 style={{ fontSize: '0.98rem' }}>⭐ Moderação de Avaliações</h3>
                {pendingReviews.length === 0 ? (
                  <p style={{ fontSize: '0.84rem', color: 'var(--text-muted)' }}>
                    Nenhuma avaliação registrada.
                  </p>
                ) : (
                  pendingReviews.map((rev) => (
                    <div
                      key={rev.id}
                      style={{
                        padding: '10px 12px',
                        borderRadius: '10px',
                        backgroundColor: 'var(--bg-subtle)',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: '10px',
                      }}
                    >
                      <div>
                        <div style={{ color: 'var(--brand-accent)', fontWeight: 700, fontSize: '0.84rem' }}>
                          {'★'.repeat(rev.rating)} • {rev.approved ? 'Publicada' : 'Pendente'}
                        </div>
                        <div style={{ fontSize: '0.85rem', marginTop: '2px' }}>{rev.comment}</div>
                      </div>
                      <div style={{ display: 'flex', gap: '6px' }}>
                        {!rev.approved && (
                          <button
                            type="button"
                            className="pa-chip active"
                            onClick={() => handleApproveReview(rev.id, true)}
                          >
                            Aprovar
                          </button>
                        )}
                        <button
                          type="button"
                          className="pa-chip"
                          onClick={() => handleApproveReview(rev.id, false)}
                        >
                          Excluir
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}