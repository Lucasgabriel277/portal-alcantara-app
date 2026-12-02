import { useEffect, useState } from 'react'
import { supabase } from './supabaseClient'
import {
  Lock,
  LogOut,
  PlusCircle,
  Trash2,
  Calendar,
  Ship,
  Briefcase,
  ImagePlus,
  X,
  MessageSquare,
  BarChart3,
  Globe,
} from 'lucide-react'

export default function AdminPanel({
  session,
  eventos,
  horarios,
  servicos,
  onAtualizar,
}) {
  const [email, setEmail] = useState('')
  const [senha, setSenha] = useState('')
  const [erroLogin, setErroLogin] = useState(null)
  const [carregandoLogin, setCarregandoLogin] = useState(false)

  const [abaAdmin, setAbaAdmin] = useState('servicos')
  const [salvando, setSalvando] = useState(false)
  const [mensagem, setMensagem] = useState(null)

  // Sugestões e Métricas de Acesso
  const [sugestoes, setSugestoes] = useState([])
  const [acessos, setAcessos] = useState([])

  // Campos de Serviços / Prestadores
  const [nomeServico, setNomeServico] = useState('')
  const [catServico, setCatServico] = useState('Transporte')
  const [descServico, setDescServico] = useState('')
  const [whatsappServico, setWhatsappServico] = useState('')
  const [instagramServico, setInstagramServico] = useState('')
  const [enderecoServico, setEnderecoServico] = useState('')
  const [mapaServico, setMapaServico] = useState('')
  const [arquivoLogoServico, setArquivoLogoServico] = useState(null)
  const [previewLogoServico, setPreviewLogoServico] = useState(null)

  // Campos de Eventos / Avisos
  const [titulo, setTitulo] = useState('')
  const [categoria, setCategoria] = useState('Eventos')
  const [resumo, setResumo] = useState('')
  const [conteudo, setConteudo] = useState('')
  const [arquivoImagem, setArquivoImagem] = useState(null)
  const [previewImagem, setPreviewImagem] = useState(null)

  // Campos de Horário
  const [embarcacao, setEmbarcacao] = useState('Lancha Bahia Star')
  const [rota, setRota] = useState('')
  const [horario, setHorario] = useState('')
  const [diasSemana, setDiasSemana] = useState('Todos os dias')
  const [valorPassagem, setValorPassagem] = useState('')
  const [localEmbarque, setLocalEmbarque] = useState('')
  const [contatoEmbarcacao, setContatoEmbarcacao] = useState('')
  const [mapaEmbarque, setMapaEmbarque] = useState('')
  const [observacao, setObservacao] = useState('')

  useEffect(() => {
    if (session) {
      carregarDadosExtrasAdmin()
    }
  }, [session])

  async function carregarDadosExtrasAdmin() {
    const [resSug, resAc] = await Promise.all([
      supabase
        .from('sugestoes_app')
        .select('*')
        .order('criado_em', { ascending: false }),
      supabase
        .from('acessos_app')
        .select('*')
        .order('criado_em', { ascending: false })
        .limit(200),
    ])
    if (!resSug.error) setSugestoes(resSug.data || [])
    if (!resAc.error) setAcessos(resAc.data || [])
  }

  async function fazerLogin(e) {
    e.preventDefault()
    setCarregandoLogin(true)
    setErroLogin(null)
    const { error } = await supabase.auth.signInWithPassword({
      email,
      password: senha,
    })
    if (error) setErroLogin('E-mail ou senha inválidos.')
    setCarregandoLogin(false)
  }

  async function fazerLogout() {
    await supabase.auth.signOut()
  }

  function selecionarLogoServico(e) {
    const file = e.target.files?.[0]
    if (!file) return
    if (file.size > 5 * 1024 * 1024) {
      setMensagem({ tipo: 'erro', texto: 'A imagem deve ter no máximo 5 MB.' })
      return
    }
    setArquivoLogoServico(file)
    setPreviewLogoServico(URL.createObjectURL(file))
    setMensagem(null)
  }

  function removerLogoServico() {
    setArquivoLogoServico(null)
    if (previewLogoServico) {
      URL.revokeObjectURL(previewLogoServico)
      setPreviewLogoServico(null)
    }
  }

  function selecionarImagem(e) {
    const file = e.target.files?.[0]
    if (!file) return
    if (file.size > 5 * 1024 * 1024) {
      setMensagem({ tipo: 'erro', texto: 'A imagem deve ter no máximo 5 MB.' })
      return
    }
    setArquivoImagem(file)
    setPreviewImagem(URL.createObjectURL(file))
    setMensagem(null)
  }

  function removerImagemSelecionada() {
    setArquivoImagem(null)
    if (previewImagem) {
      URL.revokeObjectURL(previewImagem)
      setPreviewImagem(null)
    }
  }

  async function uploadArquivoStorage(file, prefixo = '') {
    const extensao = file.name.split('.').pop() || 'jpg'
    const nomeUnico = `${prefixo}${Date.now()}-${Math.random()
      .toString(36)
      .substring(2, 8)}.${extensao}`
    const { error: uploadError } = await supabase.storage
      .from('noticias-imagens')
      .upload(nomeUnico, file)
    if (uploadError) throw uploadError
    const { data: urlData } = supabase.storage
      .from('noticias-imagens')
      .getPublicUrl(nomeUnico)
    return urlData.publicUrl
  }

  async function cadastrarServico(e) {
    e.preventDefault()
    setSalvando(true)
    setMensagem(null)
    try {
      let imagemUrlFinal = null
      if (arquivoLogoServico) {
        imagemUrlFinal = await uploadArquivoStorage(
          arquivoLogoServico,
          'servico-'
        )
      }

      const { error } = await supabase.from('servicos_locais').insert([
        {
          nome: nomeServico,
          categoria: catServico,
          descricao: descServico || null,
          telefone_whatsapp: whatsappServico || null,
          instagram: instagramServico.trim() || null,
          endereco: enderecoServico || null,
          mapa_url: mapaServico || null,
          imagem_url: imagemUrlFinal,
          ativo: true,
        },
      ])
      if (error) throw error

      setNomeServico('')
      setDescServico('')
      setWhatsappServico('')
      setInstagramServico('')
      setEnderecoServico('')
      setMapaServico('')
      removerLogoServico()
      setMensagem({ tipo: 'ok', texto: 'Serviço/contato cadastrado!' })
      onAtualizar()
    } catch (err) {
      setMensagem({ tipo: 'erro', texto: err.message })
    } finally {
      setSalvando(false)
    }
  }

  async function publicarEvento(e) {
    e.preventDefault()
    setSalvando(true)
    setMensagem(null)
    try {
      let imagemUrlFinal = null
      if (arquivoImagem) {
        imagemUrlFinal = await uploadArquivoStorage(arquivoImagem, 'evento-')
      }

      const { error } = await supabase.from('noticias').insert([
        {
          titulo,
          categoria,
          resumo: resumo || null,
          conteudo,
          imagem_url: imagemUrlFinal,
        },
      ])
      if (error) throw error

      setTitulo('')
      setResumo('')
      setConteudo('')
      removerImagemSelecionada()
      setMensagem({ tipo: 'ok', texto: 'Evento/aviso publicado no app!' })
      onAtualizar()
    } catch (err) {
      setMensagem({ tipo: 'erro', texto: err.message })
    } finally {
      setSalvando(false)
    }
  }

  async function cadastrarHorario(e) {
    e.preventDefault()
    setSalvando(true)
    setMensagem(null)
    const { error } = await supabase.from('horarios_travessia').insert([
      {
        embarcacao,
        rota,
        horario,
        dias_semana: diasSemana,
        valor: valorPassagem || null,
        local_embarque: localEmbarque || null,
        contato_whatsapp: contatoEmbarcacao || null,
        mapa_url: mapaEmbarque || null,
        observacao: observacao || null,
        ativo: true,
      },
    ])
    setSalvando(false)
    if (error) {
      setMensagem({ tipo: 'erro', texto: error.message })
    } else {
      setRota('')
      setHorario('')
      setValorPassagem('')
      setLocalEmbarque('')
      setContatoEmbarcacao('')
      setMapaEmbarque('')
      setObservacao('')
      setMensagem({ tipo: 'ok', texto: 'Horário adicionado com sucesso!' })
      onAtualizar()
    }
  }

  async function excluirServico(s) {
    if (!window.confirm('Remover este serviço/contato?')) return
    if (s.imagem_url) {
      const partes = s.imagem_url.split('/noticias-imagens/')
      if (partes[1]) {
        await supabase.storage.from('noticias-imagens').remove([partes[1]])
      }
    }
    await supabase.from('servicos_locais').delete().eq('id', s.id)
    onAtualizar()
  }

  async function excluirEvento(item) {
    if (!window.confirm('Apagar este evento/aviso?')) return
    if (item.imagem_url) {
      const partes = item.imagem_url.split('/noticias-imagens/')
      if (partes[1]) {
        await supabase.storage.from('noticias-imagens').remove([partes[1]])
      }
    }
    await supabase.from('noticias').delete().eq('id', item.id)
    onAtualizar()
  }

  async function excluirHorario(id) {
    if (!window.confirm('Apagar este horário?')) return
    await supabase.from('horarios_travessia').delete().eq('id', id)
    onAtualizar()
  }

  async function excluirSugestao(id) {
    await supabase.from('sugestoes_app').delete().eq('id', id)
    carregarDadosExtrasAdmin()
  }

  if (!session) {
    return (
      <section className="secao">
        <div className="card">
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
            <Lock size={20} />
            <h3>Painel Administrativo</h3>
          </div>
          <p className="resumo" style={{ marginBottom: '12px' }}>
            Acesso exclusivo para gerir serviços, eventos, horários, sugestões e métricas de acesso.
          </p>
          {erroLogin && <div className="alerta-erro">{erroLogin}</div>}
          <form onSubmit={fazerLogin} className="form-admin">
            <label>
              E-mail
              <input
                type="email"
                required
                placeholder="seu@email.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </label>
            <label>
              Senha
              <input
                type="password"
                required
                placeholder="••••••••"
                value={senha}
                onChange={(e) => setSenha(e.target.value)}
              />
            </label>
            <button
              type="submit"
              className="btn-primario"
              disabled={carregandoLogin}
            >
              {carregandoLogin ? 'Entrando...' : 'Entrar no Painel'}
            </button>
          </form>
        </div>
      </section>
    )
  }

  // Agrupamento de acessos por cidade
  const rankingCidades = Object.entries(
    acessos.reduce((acc, item) => {
      const chave = item.cidade
        ? `${item.cidade}${item.regiao ? ` - ${item.regiao}` : ''}`
        : 'Localização não identificada'
      acc[chave] = (acc[chave] || 0) + 1
      return acc
    }, {})
  ).sort((a, b) => b[1] - a[1])

  return (
    <section className="secao">
      <div className="secao-titulo">
        <h2>Gestão do App</h2>
        <button type="button" className="btn-sair" onClick={fazerLogout}>
          <LogOut size={14} /> Sair
        </button>
      </div>

      <div className="admin-abas">
        <button
          type="button"
          className={abaAdmin === 'servicos' ? 'ativo' : ''}
          onClick={() => {
            setAbaAdmin('servicos')
            setMensagem(null)
          }}
        >
          <Briefcase size={14} /> Serviços
        </button>
        <button
          type="button"
          className={abaAdmin === 'eventos' ? 'ativo' : ''}
          onClick={() => {
            setAbaAdmin('eventos')
            setMensagem(null)
          }}
        >
          <Calendar size={14} /> Eventos
        </button>
        <button
          type="button"
          className={abaAdmin === 'horarios' ? 'ativo' : ''}
          onClick={() => {
            setAbaAdmin('horarios')
            setMensagem(null)
          }}
        >
          <Ship size={14} /> Horários
        </button>
        <button
          type="button"
          className={abaAdmin === 'sugestoes' ? 'ativo' : ''}
          onClick={() => {
            setAbaAdmin('sugestoes')
            setMensagem(null)
            carregarDadosExtrasAdmin()
          }}
        >
          <MessageSquare size={14} /> Sugestões ({sugestoes.length})
        </button>
        <button
          type="button"
          className={abaAdmin === 'metricas' ? 'ativo' : ''}
          onClick={() => {
            setAbaAdmin('metricas')
            setMensagem(null)
            carregarDadosExtrasAdmin()
          }}
        >
          <BarChart3 size={14} /> Acessos
        </button>
      </div>

      {mensagem && (
        <div
          className={
            mensagem.tipo === 'erro' ? 'alerta-erro' : 'alerta-sucesso'
          }
        >
          {mensagem.texto}
        </div>
      )}

      {abaAdmin === 'servicos' && (
        <>
          <form onSubmit={cadastrarServico} className="card form-admin">
            <h3>Cadastrar Serviço ou Prestador</h3>

            <label>
              Logo ou Foto do Serviço (opcional)
              {!previewLogoServico ? (
                <div className="upload-box">
                  <ImagePlus size={22} />
                  <span>Escolher logo ou foto (até 5 MB)</span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={selecionarLogoServico}
                  />
                </div>
              ) : (
                <div className="preview-container">
                  <img src={previewLogoServico} alt="Prévia da logo" />
                  <button
                    type="button"
                    className="btn-remover-img"
                    onClick={removerLogoServico}
                  >
                    <X size={16} />
                  </button>
                </div>
              )}
            </label>

            <label>
              Categoria
              <select
                value={catServico}
                onChange={(e) => setCatServico(e.target.value)}
              >
                <option value="Transporte">Transporte (Mototáxi, Táxi, Barcos)</option>
                <option value="Serviços">Serviços Gerais / Guias</option>
                <option value="Hospedagem">Pousadas &amp; Hospedagem</option>
                <option value="Alimentação">Restaurantes &amp; Lanches</option>
                <option value="Comércio">Comércio Local</option>
                <option value="Emergência">Saúde &amp; Utilidade Pública</option>
              </select>
            </label>

            <label>
              Nome do Serviço ou Prestador
              <input
                type="text"
                required
                placeholder="Ex.: Mototáxi do Porto / Pousada..."
                value={nomeServico}
                onChange={(e) => setNomeServico(e.target.value)}
              />
            </label>

            <label>
              WhatsApp / Telefone (com DDD, opcional)
              <input
                type="tel"
                placeholder="Ex.: 98985403973"
                value={whatsappServico}
                onChange={(e) => setWhatsappServico(e.target.value)}
              />
            </label>

            <label>
              Instagram (@usuario ou link, opcional)
              <input
                type="text"
                placeholder="Ex.: @perfil ou https://instagram.com/..."
                value={instagramServico}
                onChange={(e) => setInstagramServico(e.target.value)}
              />
            </label>

            <label>
              Endereço ou Ponto de Referência
              <input
                type="text"
                placeholder="Ex.: Porto do Jacaré / Praça da Matriz"
                value={enderecoServico}
                onChange={(e) => setEnderecoServico(e.target.value)}
              />
            </label>

            <label>
              Link do Google Maps (opcional)
              <input
                type="url"
                placeholder="https://maps.google.com/..."
                value={mapaServico}
                onChange={(e) => setMapaServico(e.target.value)}
              />
            </label>

            <label>
              Descrição rápida
              <textarea
                rows={3}
                placeholder="Horário de atendimento, valores ou detalhes..."
                value={descServico}
                onChange={(e) => setDescServico(e.target.value)}
              />
            </label>

            <button type="submit" className="btn-primario" disabled={salvando}>
              <PlusCircle size={16} />
              {salvando ? 'Salvando...' : 'Salvar Serviço'}
            </button>
          </form>

          <div className="lista-gerenciar">
            <h4>Serviços Cadastrados ({servicos.length})</h4>
            {servicos.map((s) => (
              <div key={s.id} className="item-gerenciar">
                <div className="item-gerenciar-info">
                  {s.imagem_url && (
                    <img
                      src={s.imagem_url}
                      alt={s.nome}
                      className="thumb-gerenciar"
                    />
                  )}
                  <div>
                    <span className="tag-categoria">{s.categoria}</span>
                    <p>{s.nome}</p>
                  </div>
                </div>
                <button
                  type="button"
                  className="btn-excluir"
                  onClick={() => excluirServico(s)}
                >
                  <Trash2 size={16} />
                </button>
              </div>
            ))}
          </div>
        </>
      )}

      {abaAdmin === 'eventos' && (
        <>
          <form onSubmit={publicarEvento} className="card form-admin">
            <h3>Novo Evento ou Aviso</h3>

            <label>
              Tipo
              <select
                value={categoria}
                onChange={(e) => setCategoria(e.target.value)}
              >
                <option value="Eventos">Evento / Programação</option>
                <option value="Aviso">Aviso de Utilidade Pública</option>
                <option value="Turismo">Roteiro / Ponto Turístico</option>
              </select>
            </label>

            <label>
              Banner ou Foto (opcional)
              {!previewImagem ? (
                <div className="upload-box">
                  <ImagePlus size={22} />
                  <span>Escolher imagem (até 5 MB)</span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={selecionarImagem}
                  />
                </div>
              ) : (
                <div className="preview-container">
                  <img src={previewImagem} alt="Prévia" />
                  <button
                    type="button"
                    className="btn-remover-img"
                    onClick={removerImagemSelecionada}
                  >
                    <X size={16} />
                  </button>
                </div>
              )}
            </label>

            <label>
              Título
              <input
                type="text"
                required
                placeholder="Ex.: Festejo do Divino Espírito Santo"
                value={titulo}
                onChange={(e) => setTitulo(e.target.value)}
              />
            </label>

            <label>
              Data / Local resumido
              <input
                type="text"
                placeholder="Ex.: Sábado às 20h • Praça da Matriz"
                value={resumo}
                onChange={(e) => setResumo(e.target.value)}
              />
            </label>

            <label>
              Detalhes completos
              <textarea
                rows={4}
                required
                placeholder="Programação, atrações, contatos..."
                value={conteudo}
                onChange={(e) => setConteudo(e.target.value)}
              />
            </label>

            <button type="submit" className="btn-primario" disabled={salvando}>
              <PlusCircle size={16} />
              {salvando ? 'Publicando...' : 'Publicar Evento'}
            </button>
          </form>

          <div className="lista-gerenciar">
            <h4>Eventos &amp; Avisos Ativos ({eventos.length})</h4>
            {eventos.map((ev) => (
              <div key={ev.id} className="item-gerenciar">
                <div className="item-gerenciar-info">
                  {ev.imagem_url && (
                    <img
                      src={ev.imagem_url}
                      alt={ev.titulo}
                      className="thumb-gerenciar"
                    />
                  )}
                  <div>
                    <span className="tag-categoria">{ev.categoria}</span>
                    <p>{ev.titulo}</p>
                  </div>
                </div>
                <button
                  type="button"
                  className="btn-excluir"
                  onClick={() => excluirEvento(ev)}
                >
                  <Trash2 size={16} />
                </button>
              </div>
            ))}
          </div>
        </>
      )}

      {abaAdmin === 'horarios' && (
        <>
          <form onSubmit={cadastrarHorario} className="card form-admin">
            <h3>Adicionar Horário Extra / Aviso</h3>

            <label>
              Embarcação / Empresa
              <input
                type="text"
                required
                placeholder="Ex.: Lancha Bahia Star, Iate Barraqueiro..."
                value={embarcacao}
                onChange={(e) => setEmbarcacao(e.target.value)}
              />
            </label>

            <label>
              Rota
              <input
                type="text"
                required
                placeholder="Ex.: Alcântara → São Luís (Praia Grande)"
                value={rota}
                onChange={(e) => setRota(e.target.value)}
              />
            </label>

            <label>
              Horário
              <input
                type="time"
                required
                value={horario}
                onChange={(e) => setHorario(e.target.value)}
              />
            </label>

            <label>
              Dias da semana
              <input
                type="text"
                required
                value={diasSemana}
                onChange={(e) => setDiasSemana(e.target.value)}
              />
            </label>

            <label>
              Valor da Passagem (opcional)
              <input
                type="text"
                placeholder="Ex.: R$ 20,00"
                value={valorPassagem}
                onChange={(e) => setValorPassagem(e.target.value)}
              />
            </label>

            <label>
              Ponto de Embarque (opcional)
              <input
                type="text"
                placeholder="Ex.: Cais da Praia Grande / Porto do Jacaré"
                value={localEmbarque}
                onChange={(e) => setLocalEmbarque(e.target.value)}
              />
            </label>

            <label>
              WhatsApp da Embarcação (opcional)
              <input
                type="tel"
                placeholder="Ex.: 98988887777"
                value={contatoEmbarcacao}
                onChange={(e) => setContatoEmbarcacao(e.target.value)}
              />
            </label>

            <label>
              Observação (opcional)
              <input
                type="text"
                placeholder="Ex.: Viagem extra por conta do festejo"
                value={observacao}
                onChange={(e) => setObservacao(e.target.value)}
              />
            </label>

            <button type="submit" className="btn-primario" disabled={salvando}>
              <PlusCircle size={16} />
              {salvando ? 'Salvando...' : 'Salvar Horário'}
            </button>
          </form>

          <div className="lista-gerenciar">
            <h4>Horários Extras Cadastrados ({horarios.length})</h4>
            {horarios.map((h) => (
              <div key={h.id} className="item-gerenciar">
                <div>
                  <span className="tag-embarcacao">
                    {h.horario?.slice(0, 5)} • {h.embarcacao}
                  </span>
                  <p>{h.rota}</p>
                </div>
                <button
                  type="button"
                  className="btn-excluir"
                  onClick={() => excluirHorario(h.id)}
                >
                  <Trash2 size={16} />
                </button>
              </div>
            ))}
          </div>
        </>
      )}

      {abaAdmin === 'sugestoes' && (
        <div className="lista-cards">
          <h4>Sugestões &amp; Relatos Enviados ({sugestoes.length})</h4>
          {sugestoes.length === 0 ? (
            <div className="estado-vazio">Nenhuma sugestão recebida ainda.</div>
          ) : (
            sugestoes.map((sug) => (
              <article key={sug.id} className="card">
                <div className="card-meta">
                  <span className="tag-categoria">{sug.tipo}</span>
                  <button
                    type="button"
                    className="btn-excluir"
                    onClick={() => excluirSugestao(sug.id)}
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
                {sug.nome_contato && (
                  <p style={{ fontSize: '12px', fontWeight: 700, marginBottom: '4px' }}>
                    De: {sug.nome_contato}
                  </p>
                )}
                <p className="resumo">{sug.mensagem}</p>
              </article>
            ))
          )}
        </div>
      )}

      {abaAdmin === 'metricas' && (
        <div>
          <div className="grid-metricas">
            <div className="card-metrica">
              <span>Acessos Registados</span>
              <strong>{acessos.length}</strong>
            </div>
            <div className="card-metrica">
              <span>Cidades Distintas</span>
              <strong>{rankingCidades.length}</strong>
            </div>
          </div>

          <div className="lista-gerenciar">
            <h4>De onde o app está sendo acessado</h4>
            {rankingCidades.length === 0 ? (
              <div className="estado-vazio">Ainda sem acessos registados.</div>
            ) : (
              rankingCidades.map(([cidadeNome, qtd]) => (
                <div key={cidadeNome} className="item-gerenciar">
                  <div className="item-gerenciar-info">
                    <Globe size={18} />
                    <div>
                      <p style={{ fontWeight: 700, fontSize: '13.5px' }}>
                        {cidadeNome}
                      </p>
                    </div>
                  </div>
                  <span className="badge-status">{qtd} acessos</span>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </section>
  )
}