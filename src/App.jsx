import { useEffect, useState } from 'react'
import { supabase } from './supabaseClient'
import AdminPanel from './AdminPanel'
import { IDIOMAS_DISPONIVEIS, TRADUCOES } from './i18n'
import {
  Newspaper,
  Ship,
  MapPin,
  Clock,
  RefreshCw,
  Compass,
  Briefcase,
  Search,
  ChevronRight,
  X,
  Navigation,
  Phone,
  ExternalLink,
  DollarSign,
  Sun,
  Moon,
  HelpCircle,
  MessageSquare,
  Star,
  Share2,
  WifiOff,
  Menu,
  AlertTriangle,
  Send,
  CheckCircle2,
  Globe,
} from 'lucide-react'
import './App.css'

const BLOGGER_FEED_URL =
  'https://www.portalalcantara.com.br/feeds/posts/default?alt=json-in-script&max-results=30'

const BLOGGER_HORARIOS_URL =
  'https://www.portalalcantara.com.br/feeds/posts/default/-/Hor%C3%A1rios?alt=json-in-script&max-results=10'

const CACHE_KEY = 'portal_alcantara_cache_v1'
const THEME_KEY = 'portal_alcantara_tema'
const LANG_KEY = 'portal_alcantara_idioma'
const TELEMETRIA_SESSION_KEY = 'portal_alcantara_acesso_registado'

const TELEFONES_UTEIS_ALCANTARA = [
  {
    nome: 'Polícia Militar (Alcântara)',
    numero: '190',
    telLink: 'tel:190',
    detalhe: '24h',
  },
  {
    nome: 'SAMU',
    numero: '192',
    telLink: 'tel:192',
    detalhe: 'Urgência Médica',
  },
  {
    nome: 'Corpo de Bombeiros',
    numero: '193',
    telLink: 'tel:193',
    detalhe: 'Resgate',
  },
  {
    nome: 'Capitania dos Portos (MA)',
    numero: '(98) 2107-0121',
    telLink: 'tel:+559821070121',
    detalhe: 'Baía de São Marcos',
  },
]

function detectarIdiomaInicial() {
  const salvo = localStorage.getItem(LANG_KEY)
  if (salvo && TRADUCOES[salvo]) return salvo
  const nav = (navigator.language || 'pt').toLowerCase()
  if (nav.startsWith('en')) return 'en'
  if (nav.startsWith('es')) return 'es'
  return 'pt'
}

function IconeInstagram() {
  return (
    <svg
      width="14"
      height="14"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
      <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
      <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
    </svg>
  )
}

function normalizar(texto) {
  return (texto || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
}

function formatarHora(str) {
  const m = (str || '').match(/\b([01]?\d|2[0-3])[:h]([0-5]\d)\b/i)
  if (!m) return null
  return `${m[1].padStart(2, '0')}:${m[2]}`
}

function getDataIsoLocal(dateObj = new Date()) {
  const y = dateObj.getFullYear()
  const m = String(dateObj.getMonth() + 1).padStart(2, '0')
  const d = String(dateObj.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

const MESES_PT = {
  jan: '01',
  fev: '02',
  mar: '03',
  abr: '04',
  mai: '05',
  jun: '06',
  jul: '07',
  ago: '08',
  set: '09',
  out: '10',
  nov: '11',
  dez: '12',
}

function parseDataBrParaIso(textoData, anoPadrao) {
  const norm = normalizar(textoData)
  const mNum = norm.match(/(\d{2})\/(\d{2})(?:\/(\d{2,4}))?/)
  if (mNum) {
    const dia = mNum[1]
    const mes = mNum[2]
    let ano = mNum[3] || String(anoPadrao || new Date().getFullYear())
    if (ano.length === 2) ano = `20${ano}`
    return `${ano}-${mes}-${dia}`
  }
  const mExt = norm.match(/(\d{2})\/([a-z]{3})/)
  if (mExt && MESES_PT[mExt[2]]) {
    const dia = mExt[1]
    const mes = MESES_PT[mExt[2]]
    const ano = String(anoPadrao || new Date().getFullYear())
    return `${ano}-${mes}-${dia}`
  }
  return null
}

function extrairHorariosDeTodosPosts(postsHorarios) {
  const resultados = []

  postsHorarios.forEach((post) => {
    const tituloNorm = normalizar(post.titulo)
    const div = document.createElement('div')
    div.innerHTML = post.conteudoHtml || ''
    const tabelas = Array.from(div.querySelectorAll('table'))

    const anoPostMatch = (post.criado_em || '').match(/^(\d{4})/)
    const anoPost = anoPostMatch
      ? anoPostMatch[1]
      : String(new Date().getFullYear())

    // 1. LANCHA BAHIA STAR
    if (tituloNorm.includes('bahia star')) {
      const valorMatch = (div.textContent || '').match(
        /R\$\s*\d+(?:[.,]\d{2})?/i
      )
      const valorTexto = valorMatch ? valorMatch[0] : 'R$ 20,00'

      tabelas.forEach((tab) => {
        const linhas = Array.from(tab.querySelectorAll('tr'))
        linhas.forEach((tr, idx) => {
          if (idx === 0) return
          const cols = Array.from(tr.querySelectorAll('td, th')).map((c) =>
            (c.textContent || '').replace(/\s+/g, ' ').trim()
          )
          if (cols.length < 4) return

          const dataTexto = cols[0]
          const diaSemana = cols[1]
          const horaSaidaSlz = formatarHora(cols[2])
          const horaRetornoAlc = formatarHora(cols[3])
          const dataIso = parseDataBrParaIso(dataTexto, anoPost)
          const labelDia = `${dataTexto} (${diaSemana})`

          if (horaSaidaSlz) {
            resultados.push({
              id: `bahia-slz-alc-${dataIso || idx}-${horaSaidaSlz}`,
              tipo: 'bahia',
              embarcacao: 'Lancha Bahia Star',
              sentido: 'slz-alc',
              rota: 'São Luís (Praia Grande) → Alcântara',
              horario: horaSaidaSlz,
              dataIso,
              dias_semana: labelDia,
              valor: valorTexto,
              local_embarque: 'Cais da Praia Grande (São Luís)',
              instagram: '@lanchabahiastar',
              observacao: 'São Luís → Alcântara',
              origemPost: post,
            })
          }

          if (horaRetornoAlc) {
            resultados.push({
              id: `bahia-alc-slz-${dataIso || idx}-${horaRetornoAlc}`,
              tipo: 'bahia',
              embarcacao: 'Lancha Bahia Star',
              sentido: 'alc-slz',
              rota: 'Alcântara → São Luís (Praia Grande)',
              horario: horaRetornoAlc,
              dataIso,
              dias_semana: labelDia,
              valor: valorTexto,
              local_embarque: 'Porto do Jacaré / Cais (Alcântara)',
              instagram: '@lanchabahiastar',
              observacao: 'Alcântara → São Luís',
              origemPost: post,
            })
          }
        })
      })
    }

    // 2. IATE BARRAQUEIRO
    if (tituloNorm.includes('barraqueiro')) {
      const valorMatch = (div.textContent || '').match(
        /R\$\s*\d+(?:[.,]\d{2})?/i
      )
      const valorTexto = valorMatch ? valorMatch[0] : 'R$ 20,00'

      tabelas.forEach((tab) => {
        const linhas = Array.from(tab.querySelectorAll('tr'))
        linhas.forEach((tr, idx) => {
          if (idx === 0) return
          const cols = Array.from(tr.querySelectorAll('td, th')).map((c) =>
            (c.textContent || '').replace(/\s+/g, ' ').trim()
          )
          if (cols.length < 3) return

          const dataCol = cols[0]
          const colAlc = cols[1]
          const colSlz = cols[2]
          const dataIso = parseDataBrParaIso(dataCol, anoPost)

          const horaAlc = formatarHora(colAlc)
          if (horaAlc && !normalizar(colAlc).includes('sem viagem')) {
            const localMares = colAlc.split(/[–-]/)[1]?.trim()
            resultados.push({
              id: `barraqueiro-alc-${dataIso || idx}-${horaAlc}`,
              tipo: 'barraqueiro',
              embarcacao: 'Iate Barraqueiro',
              sentido: 'alc-slz',
              rota: 'Alcântara → São Luís (Praia Grande)',
              horario: horaAlc,
              dataIso,
              dias_semana: dataCol,
              valor: valorTexto,
              local_embarque: localMares
                ? `Alcântara: ${localMares}`
                : 'Porto do Jacaré / Ponta d’Areia',
              instagram: '@iate_barraqueiro',
              observacao: localMares || null,
              origemPost: post,
            })
          }

          const horaSlz = formatarHora(colSlz)
          if (horaSlz && !normalizar(colSlz).includes('sem viagem')) {
            resultados.push({
              id: `barraqueiro-slz-${dataIso || idx}-${horaSlz}`,
              tipo: 'barraqueiro',
              embarcacao: 'Iate Barraqueiro',
              sentido: 'slz-alc',
              rota: 'São Luís (Praia Grande) → Alcântara',
              horario: horaSlz,
              dataIso,
              dias_semana: dataCol,
              valor: valorTexto,
              local_embarque: 'Cais da Praia Grande (São Luís)',
              instagram: '@iate_barraqueiro',
              observacao: 'São Luís → Alcântara',
              origemPost: post,
            })
          }
        })
      })
    }

    // 3. FERRY-BOAT
    if (tituloNorm.includes('ferry')) {
      tabelas.forEach((tab, tabIdx) => {
        let textoAnterior = ''
        let prev = tab.previousElementSibling
        let passos = 0
        while (prev && passos < 4) {
          textoAnterior = (prev.textContent || '') + ' ' + textoAnterior
          prev = prev.previousElementSibling
          passos++
        }
        const prevNorm = normalizar(textoAnterior)

        let sentidoTabela = tabIdx === 0 ? 'slz-alc' : 'alc-slz'
        if (
          /cujupe\s*(x|->|→|para|-)\s*sao luis/.test(prevNorm) ||
          /cujupe\s*(x|->|→|para|-)\s*ponta da espera/.test(prevNorm) ||
          prevNorm.includes('partindo do cujupe') ||
          prevNorm.includes('retorno')
        ) {
          sentidoTabela = 'alc-slz'
        } else if (
          /sao luis\s*(x|->|→|para|-)\s*cujupe/.test(prevNorm) ||
          /ponta da espera\s*(x|->|→|para|-)\s*cujupe/.test(prevNorm) ||
          prevNorm.includes('partindo de sao luis')
        ) {
          sentidoTabela = 'slz-alc'
        }

        const linhas = Array.from(tab.querySelectorAll('tr'))
        linhas.forEach((tr, idx) => {
          if (idx === 0) return
          const cols = Array.from(tr.querySelectorAll('td, th')).map((c) =>
            (c.textContent || '').replace(/\s+/g, ' ').trim()
          )
          if (cols.length < 2) return

          const horaFerry = formatarHora(cols[0])
          if (!horaFerry) return

          const operadora = cols[1] || 'Ferry-Boat'
          const frequencia = cols[2] || 'Diário'

          resultados.push({
            id: `ferry-${sentidoTabela}-${horaFerry}-${operadora}-${idx}`,
            tipo: 'ferry',
            embarcacao: `Ferry • ${operadora}`,
            sentido: sentidoTabela,
            rota:
              sentidoTabela === 'slz-alc'
                ? 'São Luís (Ponta da Espera) → Alcântara (Cujupe)'
                : 'Alcântara (Cujupe) → São Luís (Ponta da Espera)',
            horario: horaFerry,
            dataIso: null,
            dias_semana: frequencia,
            valor: null,
            local_embarque:
              sentidoTabela === 'slz-alc'
                ? 'Terminal Ponta da Espera (São Luís)'
                : 'Terminal do Cujupe (MA-106, Alcântara)',
            instagram: '',
            observacao: operadora,
            origemPost: post,
          })
        })
      })
    }
  })

  return resultados
}

function App() {
  const [idioma, setIdioma] = useState(detectarIdiomaInicial)
  const t = TRADUCOES[idioma] || TRADUCOES.pt

  const [tema, setTema] = useState(
    () => localStorage.getItem(THEME_KEY) || 'light'
  )
  const [offlineMode, setOfflineMode] = useState(!navigator.onLine)

  const [abaAtiva, setAbaAtiva] = useState(() =>
    window.location.hash === '#admin' ? 'admin' : 'feed'
  )
  const [catFeedAtiva, setCatFeedAtiva] = useState('Todas')
  const [catServicoAtiva, setCatServicoAtiva] = useState('Todos')

  const [dataSelecionada, setDataSelecionada] = useState(getDataIsoLocal())
  const [filtroSentidoHorario, setFiltroSentidoHorario] = useState('todos')
  const [filtroTipoEmb, setFiltroTipoEmb] = useState('todas')

  const [busca, setBusca] = useState('')

  const [postsBlogger, setPostsBlogger] = useState([])
  const [postsHorariosBlog, setPostsHorariosBlog] = useState([])
  const [horariosSincronizados, setHorariosSincronizados] = useState([])

  const [eventos, setEventos] = useState([])
  const [horariosExtrasDb, setHorariosExtrasDb] = useState([])
  const [servicos, setServicos] = useState([])
  const [avaliacoes, setAvaliacoes] = useState([])

  // Modais
  const [itemAberto, setItemAberto] = useState(null)
  const [horarioAberto, setHorarioAberto] = useState(null)
  const [servicoAvaliar, setServicoAvaliar] = useState(null)

  // Formulário de Avaliação
  const [notaSelecionada, setNotaSelecionada] = useState(5)
  const [autorAvaliacao, setAutorAvaliacao] = useState('')
  const [comentarioAvaliacao, setComentarioAvaliacao] = useState('')
  const [enviandoAvaliacao, setEnviandoAvaliacao] = useState(false)

  // Formulário de Sugestão
  const [tipoSugestao, setTipoSugestao] = useState('Sugestão de Melhoria')
  const [contatoSugestao, setContatoSugestao] = useState('')
  const [textoSugestao, setTextoSugestao] = useState('')
  const [enviandoSugestao, setEnviandoSugestao] = useState(false)
  const [sugestaoEnviadaOk, setSugestaoEnviadaOk] = useState(false)

  const [carregando, setCarregando] = useState(true)
  const [erro, setErro] = useState(null)
  const [session, setSession] = useState(null)

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', tema)
    localStorage.setItem(THEME_KEY, tema)
  }, [tema])

  useEffect(() => {
    document.documentElement.setAttribute('lang', idioma)
    localStorage.setItem(LANG_KEY, idioma)
  }, [idioma])

  useEffect(() => {
    const onOnline = () => setOfflineMode(false)
    const onOffline = () => setOfflineMode(true)
    const onHashChange = () => {
      if (window.location.hash === '#admin') setAbaAtiva('admin')
    }
    window.addEventListener('online', onOnline)
    window.addEventListener('offline', onOffline)
    window.addEventListener('hashchange', onHashChange)
    return () => {
      window.removeEventListener('online', onOnline)
      window.removeEventListener('offline', onOffline)
      window.removeEventListener('hashchange', onHashChange)
    }
  }, [])

  async function registrarAcessoSessao() {
    if (sessionStorage.getItem(TELEMETRIA_SESSION_KEY)) return
    sessionStorage.setItem(TELEMETRIA_SESSION_KEY, '1')

    let cidade = null
    let regiao = null
    let pais = null

    try {
      const resp = await fetch('https://ipapi.co/json/')
      if (resp.ok) {
        const geo = await resp.json()
        cidade = geo.city || null
        regiao = geo.region_code || geo.region || null
        pais = geo.country_name || null
      }
    } catch {
      // Ignora bloqueio de rede
    }

    const ua = navigator.userAgent || ''
    const plataforma = /android/i.test(ua)
      ? 'Android'
      : /iphone|ipad/i.test(ua)
        ? 'iOS'
        : 'Web / Desktop'

    await supabase.from('acessos_app').insert([
      {
        cidade,
        regiao,
        pais,
        plataforma,
        idioma: idioma.toUpperCase(),
        fuso: Intl.DateTimeFormat().resolvedOptions().timeZone || null,
      },
    ])
  }

  function buscarJsonpBlogger(urlBase) {
    return new Promise((resolve) => {
      const callbackName =
        '__paBlogCb_' + Date.now() + '_' + Math.floor(Math.random() * 1000)
      const script = document.createElement('script')

      const timeout = setTimeout(() => {
        delete window[callbackName]
        script.remove()
        resolve([])
      }, 8000)

      window[callbackName] = (data) => {
        clearTimeout(timeout)
        delete window[callbackName]
        script.remove()

        const entries = data?.feed?.entry || []
        const formatados = entries.map((entry) => {
          const linkObj = (entry.link || []).find((l) => l.rel === 'alternate')
          const categoria =
            entry.category && entry.category.length > 0
              ? entry.category[0].term
              : 'Notícias'

          let imagemUrl = null
          if (entry.media$thumbnail?.url) {
            imagemUrl = entry.media$thumbnail.url.replace(
              /\/s[0-9]+(-c)?\//,
              '/s800/'
            )
          }

          const htmlBruto = entry.content?.$t || entry.summary?.$t || ''
          const divTemp = document.createElement('div')
          divTemp.innerHTML = htmlBruto
          const textoLimpo = (
            divTemp.textContent ||
            divTemp.innerText ||
            ''
          ).trim()

          return {
            id: entry.id?.$t || Math.random().toString(),
            titulo: entry.title?.$t || 'Sem título',
            categoria,
            imagem_url: imagemUrl,
            resumo:
              textoLimpo.slice(0, 140) + (textoLimpo.length > 140 ? '...' : ''),
            conteudoHtml: htmlBruto,
            criado_em: entry.published?.$t || '',
            urlOriginal: linkObj?.href || 'https://www.portalalcantara.com.br',
            origem: 'blogger',
          }
        })

        resolve(formatados)
      }

      script.src = `${urlBase}&callback=${callbackName}`
      script.onerror = () => {
        clearTimeout(timeout)
        delete window[callbackName]
        script.remove()
        resolve([])
      }
      document.body.appendChild(script)
    })
  }

  function restaurarDoCache() {
    try {
      const bruto = localStorage.getItem(CACHE_KEY)
      if (!bruto) return
      const cache = JSON.parse(bruto)
      if (cache.postsBlogger) setPostsBlogger(cache.postsBlogger)
      if (cache.postsHorariosBlog) setPostsHorariosBlog(cache.postsHorariosBlog)
      if (cache.horariosSincronizados)
        setHorariosSincronizados(cache.horariosSincronizados)
      if (cache.eventos) setEventos(cache.eventos)
      if (cache.horariosExtrasDb) setHorariosExtrasDb(cache.horariosExtrasDb)
      if (cache.servicos) setServicos(cache.servicos)
      if (cache.avaliacoes) setAvaliacoes(cache.avaliacoes)
    } catch {
      // Cache ignorado
    }
  }

  async function carregarTudo() {
    setCarregando(true)
    setErro(null)

    if (!navigator.onLine) {
      restaurarDoCache()
      setCarregando(false)
      return
    }

    try {
      const [
        postsBlog,
        postsHorarios,
        resEventos,
        resHorarios,
        resServicos,
        resAvaliacoes,
      ] = await Promise.all([
        buscarJsonpBlogger(BLOGGER_FEED_URL),
        buscarJsonpBlogger(BLOGGER_HORARIOS_URL),
        supabase
          .from('noticias')
          .select('*')
          .order('criado_em', { ascending: false }),
        supabase
          .from('horarios_travessia')
          .select('*')
          .eq('ativo', true)
          .order('horario', { ascending: true }),
        supabase
          .from('servicos_locais')
          .select('*')
          .eq('ativo', true)
          .order('nome', { ascending: true }),
        supabase
          .from('avaliacoes_servicos')
          .select('*')
          .order('criado_em', { ascending: false }),
      ])

      const extraidos = extrairHorariosDeTodosPosts(postsHorarios)

      setPostsBlogger(postsBlog)
      setPostsHorariosBlog(postsHorarios)
      setHorariosSincronizados(extraidos)

      const evData = !resEventos.error ? resEventos.data || [] : []
      const horData = !resHorarios.error ? resHorarios.data || [] : []
      const srvData = !resServicos.error ? resServicos.data || [] : []
      const avData = !resAvaliacoes.error ? resAvaliacoes.data || [] : []

      setEventos(evData)
      setHorariosExtrasDb(horData)
      setServicos(srvData)
      setAvaliacoes(avData)

      localStorage.setItem(
        CACHE_KEY,
        JSON.stringify({
          postsBlogger: postsBlog,
          postsHorariosBlog: postsHorarios,
          horariosSincronizados: extraidos,
          eventos: evData,
          horariosExtrasDb: horData,
          servicos: srvData,
          avaliacoes: avData,
        })
      )
    } catch {
      restaurarDoCache()
      setErro(t.modoOffline)
    } finally {
      setCarregando(false)
    }
  }

  useEffect(() => {
    carregarTudo()
    registrarAcessoSessao()

    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session)
    })

    const { data: listener } = supabase.auth.onAuthStateChange(
      (_event, novaSessao) => {
        setSession(novaSessao)
      }
    )

    return () => {
      listener.subscription.unsubscribe()
    }
  }, [])

  async function enviarAvaliacaoServico(e) {
    e.preventDefault()
    if (!servicoAvaliar) return
    setEnviandoAvaliacao(true)
    const { error } = await supabase.from('avaliacoes_servicos').insert([
      {
        servico_id: servicoAvaliar.id,
        nota: notaSelecionada,
        autor: autorAvaliacao.trim() || 'Visitante',
        comentario: comentarioAvaliacao.trim() || null,
      },
    ])
    setEnviandoAvaliacao(false)
    if (!error) {
      setAutorAvaliacao('')
      setComentarioAvaliacao('')
      setNotaSelecionada(5)
      setServicoAvaliar(null)
      carregarTudo()
    }
  }

  async function enviarSugestaoApp(e) {
    e.preventDefault()
    if (!textoSugestao.trim()) return
    setEnviandoSugestao(true)
    setSugestaoEnviadaOk(false)
    const { error } = await supabase.from('sugestoes_app').insert([
      {
        tipo: `[${idioma.toUpperCase()}] ${tipoSugestao}`,
        nome_contato: contatoSugestao.trim() || null,
        mensagem: textoSugestao.trim(),
      },
    ])
    setEnviandoSugestao(false)
    if (!error) {
      setTextoSugestao('')
      setContatoSugestao('')
      setSugestaoEnviadaOk(true)
    }
  }

  function partilharNoWhatsApp(texto) {
    const url = `https://wa.me/?text=${encodeURIComponent(texto)}`
    window.open(url, '_blank', 'noreferrer')
  }

  function formatarData(dataIso) {
    if (!dataIso) return ''
    const d = new Date(dataIso)
    if (isNaN(d.getTime())) return ''
    const locale =
      idioma === 'en' ? 'en-US' : idioma === 'es' ? 'es-ES' : 'pt-BR'
    return d.toLocaleDateString(locale, {
      day: '2-digit',
      month: 'short',
    })
  }

  function linkWhatsApp(tel, assunto) {
    const digitos = (tel || '').replace(/\D/g, '')
    if (!digitos) return null
    const numeroComDDI = digitos.startsWith('55') ? digitos : `55${digitos}`
    const msg = encodeURIComponent(
      `Olá! Vi as informações sobre *${assunto}* no aplicativo Portal Alcântara.`
    )
    return `https://wa.me/${numeroComDDI}?text=${msg}`
  }

  function linkInstagram(ig) {
    if (!ig) return null
    const limpo = ig.trim()
    if (limpo.startsWith('http://') || limpo.startsWith('https://')) {
      return limpo
    }
    const usuario = limpo.replace(/^@/, '').replace(/\/$/, '')
    return `https://www.instagram.com/${usuario}/`
  }

  function linkMapaFallback(urlDireta, endereco, nome) {
    if (urlDireta) return urlDireta
    const query = encodeURIComponent(
      `${nome || ''} ${endereco || ''} Alcântara MA`.trim()
    )
    return `https://maps.google.com/?q=${query}`
  }

  function resumoEstrelasServico(servicoId) {
    const lista = avaliacoes.filter((a) => a.servico_id === servicoId)
    if (lista.length === 0) return { media: null, total: 0, lista: [] }
    const soma = lista.reduce((acc, item) => acc + item.nota, 0)
    return {
      media: (soma / lista.length).toFixed(1),
      total: lista.length,
      lista,
    }
  }

  const categoriasServicosLista = [
    { valor: 'Todos', label: t.catTodos },
    { valor: 'Transporte', label: t.catTransporte },
    { valor: 'Serviços', label: t.catServicos },
    { valor: 'Hospedagem', label: t.catHospedagem },
    { valor: 'Alimentação', label: t.catAlimentacao },
    { valor: 'Comércio', label: t.catComercio },
    { valor: 'Emergência', label: t.catEmergencia },
  ]

  const sentidosFiltroLista = [
    { id: 'todos', label: t.ambosSentidos },
    { id: 'slz-alc', label: t.slzParaAlc },
    { id: 'alc-slz', label: t.alcParaSlz },
  ]

  const tiposEmbFiltroLista = [
    { id: 'todas', label: t.todasEmb },
    { id: 'bahia', label: 'Lancha Bahia Star' },
    { id: 'barraqueiro', label: 'Iate Barraqueiro' },
    { id: 'ferry', label: t.ferryBoat },
  ]

  const termo = busca.trim().toLowerCase()

  const categoriasBlog = [
    'Todas',
    ...Array.from(
      new Set(postsBlogger.map((p) => p.categoria).filter(Boolean))
    ),
  ]

  const feedFiltrado = postsBlogger.filter((p) => {
    const bateCat =
      catFeedAtiva === 'Todas' ||
      p.categoria?.toLowerCase() === catFeedAtiva.toLowerCase()
    const bateTexto =
      !termo ||
      p.titulo?.toLowerCase().includes(termo) ||
      p.categoria?.toLowerCase().includes(termo) ||
      p.resumo?.toLowerCase().includes(termo)
    return bateCat && bateTexto
  })

  const servicosFiltrados = servicos.filter((s) => {
    const bateCat =
      catServicoAtiva === 'Todos' ||
      s.categoria?.toLowerCase() === catServicoAtiva.toLowerCase()
    const bateTexto =
      !termo ||
      s.nome?.toLowerCase().includes(termo) ||
      s.descricao?.toLowerCase().includes(termo) ||
      s.endereco?.toLowerCase().includes(termo)
    return bateCat && bateTexto
  })

  const isDataDomingo = (() => {
    if (!dataSelecionada) return false
    const [ano, mes, dia] = dataSelecionada.split('-').map(Number)
    const dt = new Date(ano, mes - 1, dia)
    return dt.getDay() === 0
  })()

  const listaUnificadaHorarios = [
    ...horariosExtrasDb.map((h) => ({
      ...h,
      tipo: normalizar(h.embarcacao).includes('ferry')
        ? 'ferry'
        : normalizar(h.embarcacao).includes('barraqueiro')
          ? 'barraqueiro'
          : normalizar(h.embarcacao).includes('bahia')
            ? 'bahia'
            : 'extra',
      horario: h.horario?.slice(0, 5),
      sentido:
        normalizar(h.rota).includes('cujupe') &&
        normalizar(h.rota).indexOf('cujupe') < 10
          ? 'alc-slz'
          : normalizar(h.rota).startsWith('alcantara')
            ? 'alc-slz'
            : 'slz-alc',
      dataIso: null,
      origemPost: null,
    })),
    ...horariosSincronizados,
  ]

  const proximaSaidaHoje = (() => {
    const hojeIso = getDataIsoLocal()
    const agora = new Date()
    const horaAgoraStr = `${String(agora.getHours()).padStart(2, '0')}:${String(
      agora.getMinutes()
    ).padStart(2, '0')}`
    const domingoHoje = agora.getDay() === 0

    const candidatas = listaUnificadaHorarios
      .filter((h) => {
        if (h.dataIso) return h.dataIso === hojeIso
        const freq = normalizar(h.dias_semana)
        if (domingoHoje && freq.includes('segunda a sabado')) return false
        return true
      })
      .filter((h) => (h.horario || '') >= horaAgoraStr)
      .sort((a, b) => (a.horario || '').localeCompare(b.horario || ''))

    return candidatas[0] || null
  })()

  const horariosFiltrados = listaUnificadaHorarios
    .filter((h) => {
      if (filtroTipoEmb !== 'todas' && h.tipo !== filtroTipoEmb) return false

      if (
        filtroSentidoHorario !== 'todos' &&
        h.sentido !== filtroSentidoHorario
      ) {
        return false
      }

      if (dataSelecionada) {
        if (h.dataIso) {
          if (h.dataIso !== dataSelecionada) return false
        } else {
          const freq = normalizar(h.dias_semana)
          if (isDataDomingo && freq.includes('segunda a sabado')) return false
        }
      }

      if (
        termo &&
        !h.embarcacao?.toLowerCase().includes(termo) &&
        !h.rota?.toLowerCase().includes(termo) &&
        !h.observacao?.toLowerCase().includes(termo)
      ) {
        return false
      }

      return true
    })
    .sort((a, b) => (a.horario || '').localeCompare(b.horario || ''))

  const locaisComMapa = servicos.filter((s) => s.mapa_url || s.endereco)

  function alternarIdiomaRapido() {
    const ordem = ['pt', 'en', 'es']
    const prox = ordem[(ordem.indexOf(idioma) + 1) % ordem.length]
    setIdioma(prox)
  }

  return (
    <div className="app-shell">
      <header className="app-header">
        <div className="header-topo">
          <div className="marca">
            <span className="badge-cidade">
              <MapPin size={12} /> {t.cidadeBadge}
            </span>
            <h1>Portal Alcântara</h1>
          </div>
          <div className="header-acoes">
            <button
              className="btn-icon"
              onClick={alternarIdiomaRapido}
              aria-label="Idioma"
              title={t.idiomaApp}
              style={{
                width: 'auto',
                padding: '0 10px',
                fontWeight: 800,
                fontSize: '12px',
                gap: '4px',
              }}
            >
              <Globe size={15} /> {idioma.toUpperCase()}
            </button>
            <button
              className="btn-icon"
              onClick={() => setTema(tema === 'dark' ? 'light' : 'dark')}
              aria-label="Tema"
              title={tema === 'dark' ? t.temaClaro : t.temaEscuro}
            >
              {tema === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
            </button>
            <button
              className="btn-icon"
              onClick={carregarTudo}
              aria-label="Atualizar"
              title="Sync"
            >
              <RefreshCw size={18} className={carregando ? 'girando' : ''} />
            </button>
          </div>
        </div>

        {abaAtiva !== 'admin' && abaAtiva !== 'mapa' && abaAtiva !== 'menu' && (
          <div className="barra-busca">
            <Search size={16} className="icone-busca" />
            <input
              type="text"
              placeholder={t.buscaPlaceholder}
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
            />
            {busca && (
              <button
                type="button"
                className="btn-limpar-busca"
                onClick={() => setBusca('')}
              >
                <X size={14} />
              </button>
            )}
          </div>
        )}
      </header>

      {offlineMode && (
        <div className="banner-offline">
          <WifiOff size={15} />
          <span>{t.modoOffline}</span>
        </div>
      )}

      {/* BANNER HERO: PRÓXIMA SAÍDA EM DESTAQUE */}
      {abaAtiva === 'feed' && proximaSaidaHoje && (
        <div
          className="hero-proxima-saida"
          onClick={() => setAbaAtiva('travessias')}
        >
          <div className="hero-tag">
            <Ship size={13} /> {t.proximaTravessia} {proximaSaidaHoje.horario}
          </div>
          <h3>{proximaSaidaHoje.embarcacao}</h3>
          <p>{proximaSaidaHoje.rota}</p>
          <div className="hero-rodape">
            <span>{proximaSaidaHoje.local_embarque || t.consulteEmbarque}</span>
            <span className="hero-pill-btn">
              {t.verTodos} <ChevronRight size={14} />
            </span>
          </div>
        </div>
      )}

      <main className="app-conteudo">
        {erro && <div className="alerta-erro">{erro}</div>}

        {/* ABA 1: INÍCIO / FEED */}
        {abaAtiva === 'feed' && (
          <section className="secao">
            <div className="secao-titulo">
              <h2>{t.ultimasPortal}</h2>
              <span className="badge-status">{t.aoVivo}</span>
            </div>

            {categoriasBlog.length > 1 && (
              <div className="chips-filtro">
                {categoriasBlog.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    className={`chip-btn ${catFeedAtiva === cat ? 'ativo' : ''}`}
                    onClick={() => setCatFeedAtiva(cat)}
                  >
                    {cat === 'Todas' ? t.todas : cat}
                  </button>
                ))}
              </div>
            )}

            {carregando ? (
              <div className="estado-vazio">{t.sincronizando}</div>
            ) : feedFiltrado.length === 0 ? (
              <div className="estado-vazio">{t.nenhumPost}</div>
            ) : (
              <div className="lista-cards">
                {feedFiltrado.map((post) => (
                  <article
                    key={post.id}
                    className={`card card-clicavel ${post.imagem_url ? 'card-com-foto' : ''}`}
                    onClick={() => setItemAberto(post)}
                  >
                    {post.imagem_url && (
                      <div className="card-capa">
                        <img
                          src={post.imagem_url}
                          alt={post.titulo}
                          loading="lazy"
                        />
                      </div>
                    )}
                    <div className="card-corpo-texto">
                      <div className="card-meta">
                        <span className="tag-categoria">{post.categoria}</span>
                        <span className="data-post">
                          {formatarData(post.criado_em)}
                        </span>
                      </div>
                      <h3>{post.titulo}</h3>
                      <p className="resumo">{post.resumo}</p>
                      <div className="card-rodape">
                        <span>{t.lerMateria}</span>
                        <ChevronRight size={16} />
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>
        )}

        {/* ABA 2: SERVIÇOS COM LOGO, CONTATOS E ESTRELAS */}
        {abaAtiva === 'servicos' && (
          <section className="secao">
            <div className="secao-titulo">
              <h2>{t.guiaServicos}</h2>
              <span className="contador">{servicosFiltrados.length}</span>
            </div>

            <div className="chips-filtro">
              {categoriasServicosLista.map((cat) => (
                <button
                  key={cat.valor}
                  type="button"
                  className={`chip-btn ${catServicoAtiva === cat.valor ? 'ativo' : ''}`}
                  onClick={() => setCatServicoAtiva(cat.valor)}
                >
                  {cat.label}
                </button>
              ))}
            </div>

            {servicosFiltrados.length === 0 ? (
              <div className="estado-vazio">{t.nenhumServico}</div>
            ) : (
              <div className="lista-cards">
                {servicosFiltrados.map((s) => {
                  const wppUrl = linkWhatsApp(s.telefone_whatsapp, s.nome)
                  const igUrl = linkInstagram(s.instagram)
                  const mapUrl =
                    s.mapa_url ||
                    (s.endereco
                      ? linkMapaFallback(null, s.endereco, s.nome)
                      : null)
                  const stats = resumoEstrelasServico(s.id)

                  return (
                    <article key={s.id} className="card">
                      <div className="card-servico-horizontal">
                        {s.imagem_url ? (
                          <img
                            src={s.imagem_url}
                            alt={s.nome}
                            className="servico-thumb"
                            loading="lazy"
                          />
                        ) : (
                          <div className="servico-thumb-placeholder">
                            <Briefcase size={24} />
                          </div>
                        )}

                        <div className="servico-info-box">
                          <div className="card-meta">
                            <span className="tag-categoria">{s.categoria}</span>
                            <span className="badge-estrelas">
                              <Star size={13} fill="#f59e0b" color="#f59e0b" />
                              {stats.media || t.novo}
                              {stats.total > 0 && <span>({stats.total})</span>}
                            </span>
                          </div>
                          <h3>{s.nome}</h3>
                          {s.descricao && (
                            <p className="resumo">{s.descricao}</p>
                          )}
                          {s.endereco && (
                            <div className="info-linha">
                              <MapPin size={13} />
                              <span>{s.endereco}</span>
                            </div>
                          )}
                        </div>
                      </div>

                      <div className="acoes-servico">
                        {wppUrl && (
                          <a
                            href={wppUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="btn-acao btn-wpp"
                          >
                            <Phone size={14} /> WhatsApp
                          </a>
                        )}
                        {igUrl && (
                          <a
                            href={igUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="btn-acao btn-insta"
                          >
                            <IconeInstagram /> Instagram
                          </a>
                        )}
                        {mapUrl && (
                          <a
                            href={mapUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="btn-acao btn-mapa"
                          >
                            <Navigation size={14} /> {t.verMapa}
                          </a>
                        )}
                        <button
                          type="button"
                          className="btn-acao btn-avaliar"
                          onClick={() => setServicoAvaliar(s)}
                        >
                          <Star size={14} /> {t.avaliar}
                        </button>
                        <button
                          type="button"
                          className="btn-acao btn-mapa"
                          onClick={() =>
                            partilharNoWhatsApp(
                              `*${s.nome}* (${s.categoria}) - Alcântara, MA.\n${
                                s.endereco ? `${s.endereco}\n` : ''
                              }${
                                s.telefone_whatsapp
                                  ? `WhatsApp: ${s.telefone_whatsapp}\n`
                                  : ''
                              }Portal Alcântara: https://www.portalalcantara.com.br`
                            )
                          }
                        >
                          <Share2 size={14} /> {t.partilhar}
                        </button>
                      </div>
                    </article>
                  )
                })}
              </div>
            )}
          </section>
        )}

        {/* ABA 3: HORÁRIOS OFICIAIS POR DATA, SENTIDO E EMBARCAÇÃO */}
        {abaAtiva === 'travessias' && (
          <section className="secao">
            <div className="secao-titulo">
              <h2>{t.horariosTravessia}</h2>
              <span className="badge-status">
                {horariosFiltrados.length} {t.saidas}
              </span>
            </div>

            <div
              className="card"
              style={{
                padding: '10px 14px',
                marginBottom: '12px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '10px',
              }}
            >
              <span style={{ fontSize: '13px', fontWeight: 700 }}>
                {t.dataViagem}
              </span>
              <input
                type="date"
                value={dataSelecionada}
                onChange={(e) => setDataSelecionada(e.target.value)}
                style={{
                  background: 'var(--bg-elevated)',
                  border: '1px solid var(--border-color)',
                  borderRadius: '10px',
                  padding: '6px 10px',
                  color: 'var(--accent-text)',
                  fontWeight: 700,
                  fontSize: '13px',
                }}
              />
            </div>

            <div className="chips-filtro">
              {sentidosFiltroLista.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  className={`chip-btn ${filtroSentidoHorario === s.id ? 'ativo' : ''}`}
                  onClick={() => setFiltroSentidoHorario(s.id)}
                >
                  {s.label}
                </button>
              ))}
            </div>

            <div className="chips-filtro">
              {tiposEmbFiltroLista.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className={`chip-btn ${filtroTipoEmb === item.id ? 'ativo' : ''}`}
                  onClick={() => setFiltroTipoEmb(item.id)}
                >
                  {item.label}
                </button>
              ))}
            </div>

            {horariosFiltrados.length === 0 ? (
              <div className="estado-vazio">{t.nenhumaViagem}</div>
            ) : (
              <div className="lista-cards">
                {horariosFiltrados.map((h) => (
                  <article
                    key={h.id}
                    className="card card-clicavel"
                    onClick={() => setHorarioAberto(h)}
                  >
                    <div className="card-meta">
                      <span className="tag-embarcacao">{h.embarcacao}</span>
                      <span className="hora-destaque">
                        <Clock size={14} /> {h.horario}
                      </span>
                    </div>
                    <h3>{h.rota}</h3>
                    <p className="dias">{h.dias_semana}</p>
                    {h.observacao && <p className="obs">{h.observacao}</p>}
                    <div className="card-rodape">
                      <span>{t.verTarifa}</span>
                      <ChevronRight size={16} />
                    </div>
                  </article>
                ))}
              </div>
            )}

            {postsHorariosBlog.length > 0 && (
              <div className="lista-gerenciar" style={{ marginTop: '20px' }}>
                <h4>{t.tabelasOriginais}</h4>
                {postsHorariosBlog.slice(0, 4).map((postH) => (
                  <div
                    key={postH.id}
                    className="item-gerenciar card-clicavel"
                    onClick={() => setItemAberto(postH)}
                  >
                    <div>
                      <span className="tag-categoria">{t.postagemBlog}</span>
                      <p style={{ fontWeight: 700, fontSize: '13.5px' }}>
                        {postH.titulo}
                      </p>
                    </div>
                    <ChevronRight size={16} />
                  </div>
                ))}
              </div>
            )}
          </section>
        )}

        {/* ABA 4: MAPA & PONTOS TURÍSTICOS */}
        {abaAtiva === 'mapa' && (
          <section className="secao">
            <div className="secao-titulo">
              <h2>{t.mapaPontos}</h2>
            </div>

            <div className="card mapa-box">
              <iframe
                title="Mapa de Alcântara MA"
                src="https://www.openstreetmap.org/export/embed.html?bbox=-44.4350%2C-2.4250%2C-44.3950%2C-2.3950&layer=mapnik&marker=-2.4083%2C-44.4150"
                loading="lazy"
              />
            </div>

            <div className="lista-cards" style={{ marginTop: '14px' }}>
              <article className="card">
                <span className="tag-categoria">{t.embarqueMaritimo}</span>
                <h3>{t.terminalJacare}</h3>
                <p className="resumo">{t.descJacare}</p>
                <a
                  href="https://maps.google.com/?q=Porto+do+Jacare+Alcantara+MA"
                  target="_blank"
                  rel="noreferrer"
                  className="btn-acao btn-mapa"
                  style={{ marginTop: '10px', display: 'inline-flex' }}
                >
                  <Navigation size={14} /> {t.abrirGps}
                </a>
              </article>

              <article className="card">
                <span className="tag-categoria">{t.ferryBoat}</span>
                <h3>{t.terminalCujupe}</h3>
                <p className="resumo">{t.descCujupe}</p>
                <a
                  href="https://maps.google.com/?q=Terminal+do+Cujupe+Alcantara+MA"
                  target="_blank"
                  rel="noreferrer"
                  className="btn-acao btn-mapa"
                  style={{ marginTop: '10px', display: 'inline-flex' }}
                >
                  <Navigation size={14} /> {t.abrirGps}
                </a>
              </article>

              <article className="card">
                <span className="tag-categoria">{t.centroHistorico}</span>
                <h3>{t.pracaMatriz}</h3>
                <p className="resumo">{t.descMatriz}</p>
                <a
                  href="https://maps.google.com/?q=Praca+da+Matriz+Alcantara+MA"
                  target="_blank"
                  rel="noreferrer"
                  className="btn-acao btn-mapa"
                  style={{ marginTop: '10px', display: 'inline-flex' }}
                >
                  <Navigation size={14} /> {t.abrirGps}
                </a>
              </article>

              {locaisComMapa.map((local) => (
                <article key={local.id} className="card">
                  <span className="tag-categoria">{local.categoria}</span>
                  <h3>{local.nome}</h3>
                  {local.endereco && (
                    <p className="resumo">{local.endereco}</p>
                  )}
                  <div className="acoes-servico">
                    <a
                      href={linkMapaFallback(
                        local.mapa_url,
                        local.endereco,
                        local.nome
                      )}
                      target="_blank"
                      rel="noreferrer"
                      className="btn-acao btn-mapa"
                    >
                      <Navigation size={14} /> {t.abrirGps}
                    </a>
                    {linkWhatsApp(local.telefone_whatsapp, local.nome) && (
                      <a
                        href={linkWhatsApp(local.telefone_whatsapp, local.nome)}
                        target="_blank"
                        rel="noreferrer"
                        className="btn-acao btn-wpp"
                      >
                        <Phone size={14} /> WhatsApp
                      </a>
                    )}
                  </div>
                </article>
              ))}
            </div>
          </section>
        )}

        {/* ABA 5: MENU, IDIOMAS, AJUDA, EMERGÊNCIA E SUGESTÕES */}
        {abaAtiva === 'menu' && (
          <section className="secao">
            <div className="secao-titulo">
              <h2>{t.menuTitulo}</h2>
            </div>

            {/* SELETOR DE IDIOMA */}
            <div className="card" style={{ marginBottom: '12px' }}>
              <div className="item-menu-esq" style={{ marginBottom: '12px' }}>
                <div className="icone-circulo-menu">
                  <Globe size={20} />
                </div>
                <div className="item-menu-texto">
                  <strong>{t.idiomaApp}</strong>
                  <span>{t.idiomaSub}</span>
                </div>
              </div>
              <div style={{ display: 'flex', gap: '8px' }}>
                {IDIOMAS_DISPONIVEIS.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    className={`chip-btn ${idioma === item.id ? 'ativo' : ''}`}
                    style={{ flex: 1, textAlign: 'center', padding: '9px 8px' }}
                    onClick={() => setIdioma(item.id)}
                  >
                    {item.sigla} • {item.nome}
                  </button>
                ))}
              </div>
            </div>

            <div className="menu-lista-opcoes">
              <button
                type="button"
                className="item-menu-opcao"
                onClick={() => setTema(tema === 'dark' ? 'light' : 'dark')}
              >
                <div className="item-menu-esq">
                  <div className="icone-circulo-menu">
                    {tema === 'dark' ? <Sun size={20} /> : <Moon size={20} />}
                  </div>
                  <div className="item-menu-texto">
                    <strong>
                      {t.aparencia}: {tema === 'dark' ? t.temaEscuro : t.temaClaro}
                    </strong>
                    <span>{t.temaSub}</span>
                  </div>
                </div>
                <ChevronRight size={18} />
              </button>
            </div>

            {/* GUIA RÁPIDO DE AJUDA */}
            <div className="card" style={{ marginTop: '14px' }}>
              <div className="card-meta">
                <span className="tag-categoria">
                  <HelpCircle size={12} style={{ verticalAlign: 'middle' }} /> {t.ajudaDicas}
                </span>
              </div>
              <h3>{t.comoFuncionaTravessia}</h3>
              <p className="resumo" style={{ marginBottom: '8px' }}>
                • {t.ajudaLanchas}
              </p>
              <p className="resumo">• {t.ajudaFerry}</p>
            </div>

            {/* TELEFONES ÚTEIS E EMERGÊNCIA */}
            <div className="card" style={{ marginTop: '14px' }}>
              <div className="card-meta">
                <span className="tag-categoria">
                  <AlertTriangle size={12} style={{ verticalAlign: 'middle' }} /> {t.utilidadePublica}
                </span>
              </div>
              <h3>{t.telefonesUteis}</h3>
              <div className="lista-gerenciar" style={{ marginTop: '10px' }}>
                {TELEFONES_UTEIS_ALCANTARA.map((tel) => (
                  <div key={tel.nome} className="item-gerenciar">
                    <div>
                      <p style={{ fontWeight: 700, fontSize: '13.5px' }}>
                        {tel.nome}
                      </p>
                      <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                        {tel.detalhe}
                      </span>
                    </div>
                    <a href={tel.telLink} className="btn-acao btn-wpp">
                      <Phone size={14} /> {tel.numero}
                    </a>
                  </div>
                ))}
              </div>
            </div>

            {/* FORMULÁRIO DE SUGESTÕES */}
            <form
              onSubmit={enviarSugestaoApp}
              className="card form-admin"
              style={{ marginTop: '14px' }}
            >
              <div className="card-meta">
                <span className="tag-categoria">
                  <MessageSquare size={12} style={{ verticalAlign: 'middle' }} /> {t.colabore}
                </span>
              </div>
              <h3>{t.enviarSugestaoTitulo}</h3>
              <p className="resumo">{t.enviarSugestaoDesc}</p>

              {sugestaoEnviadaOk && (
                <div className="alerta-sucesso">
                  <CheckCircle2 size={15} style={{ verticalAlign: 'middle' }} /> {t.sugestaoOk}
                </div>
              )}

              <label>
                {t.assunto}
                <select
                  value={tipoSugestao}
                  onChange={(e) => setTipoSugestao(e.target.value)}
                >
                  <option value="Sugestão de Melhoria">Sugestão / Feedback</option>
                  <option value="Indicar Novo Serviço / Comércio">Indicar Novo Serviço</option>
                  <option value="Aviso de Horário de Embarcação">Aviso de Horário</option>
                  <option value="Reportar Erro no App">Reportar Erro</option>
                </select>
              </label>

              <label>
                {t.seuNomeContato}
                <input
                  type="text"
                  placeholder="Ex.: João Silva • (98) 98888-7777"
                  value={contatoSugestao}
                  onChange={(e) => setContatoSugestao(e.target.value)}
                />
              </label>

              <label>
                {t.mensagem}
                <textarea
                  rows={3}
                  required
                  placeholder={t.escrevaDetalhes}
                  value={textoSugestao}
                  onChange={(e) => setTextoSugestao(e.target.value)}
                />
              </label>

              <button
                type="submit"
                className="btn-primario"
                disabled={enviandoSugestao}
              >
                <Send size={15} />
                {enviandoSugestao ? t.enviando : t.enviarSugestaoBtn}
              </button>
            </form>
          </section>
        )}

        {/* PAINEL ADMIN OCULTO (ACESSÍVEL APENAS VIA #admin NA URL) */}
        {abaAtiva === 'admin' && (
          <AdminPanel
            session={session}
            eventos={eventos}
            horarios={horariosExtrasDb}
            servicos={servicos}
            onAtualizar={carregarTudo}
          />
        )}
      </main>

      {/* MODAL DE LEITURA */}
      {itemAberto && (
        <div className="modal-overlay" onClick={() => setItemAberto(null)}>
          <div className="modal-leitura" onClick={(e) => e.stopPropagation()}>
            <div className="modal-topo">
              <span className="tag-categoria">
                {itemAberto.categoria || 'Notícias'}
              </span>
              <button
                type="button"
                className="btn-icon"
                onClick={() => setItemAberto(null)}
              >
                <X size={20} />
              </button>
            </div>
            {itemAberto.imagem_url && itemAberto.origem !== 'blogger' && (
              <img
                src={itemAberto.imagem_url}
                alt={itemAberto.titulo}
                className="modal-capa-img"
              />
            )}
            <h2>{itemAberto.titulo}</h2>
            <p className="modal-data">
              {t.publicadoEm} {formatarData(itemAberto.criado_em)} • Portal Alcântara
            </p>

            {itemAberto.origem === 'blogger' ? (
              <>
                <div
                  className="modal-html-blogger"
                  dangerouslySetInnerHTML={{ __html: itemAberto.conteudoHtml }}
                />
                <div className="acoes-servico" style={{ marginTop: '18px' }}>
                  <a
                    href={itemAberto.urlOriginal}
                    target="_blank"
                    rel="noreferrer"
                    className="btn-primario"
                    style={{ flex: 1, textDecoration: 'none' }}
                  >
                    <ExternalLink size={16} /> {t.abrirNoSite}
                  </a>
                  <button
                    type="button"
                    className="btn-acao btn-wpp"
                    style={{ padding: '12px 14px' }}
                    onClick={() =>
                      partilharNoWhatsApp(
                        `*${itemAberto.titulo}*\nPortal Alcântara: ${itemAberto.urlOriginal}`
                      )
                    }
                  >
                    <Share2 size={16} /> {t.partilhar}
                  </button>
                </div>
              </>
            ) : (
              <>
                {itemAberto.resumo && (
                  <p className="modal-lead">{itemAberto.resumo}</p>
                )}
                <div className="modal-texto">{itemAberto.conteudo}</div>
              </>
            )}
          </div>
        </div>
      )}

      {/* MODAL DE DETALHES DO HORÁRIO */}
      {horarioAberto && (
        <div className="modal-overlay" onClick={() => setHorarioAberto(null)}>
          <div className="modal-leitura" onClick={(e) => e.stopPropagation()}>
            <div className="modal-topo">
              <span className="tag-embarcacao">
                {horarioAberto.embarcacao}
              </span>
              <button
                type="button"
                className="btn-icon"
                onClick={() => setHorarioAberto(null)}
              >
                <X size={20} />
              </button>
            </div>

            <h2>{horarioAberto.rota}</h2>
            <p className="modal-data">
              {t.saidaPrevista} <strong>{horarioAberto.horario}</strong> •{' '}
              {horarioAberto.dias_semana}
            </p>

            <div className="lista-cards">
              {horarioAberto.valor && (
                <div className="info-linha">
                  <DollarSign size={16} />
                  <span>
                    <strong>{t.tarifa}</strong> {horarioAberto.valor}
                  </span>
                </div>
              )}

              {horarioAberto.local_embarque && (
                <div className="info-linha">
                  <MapPin size={16} />
                  <span>
                    <strong>{t.embarque}</strong> {horarioAberto.local_embarque}
                  </span>
                </div>
              )}

              {horarioAberto.observacao && (
                <p className="obs">{horarioAberto.observacao}</p>
              )}
            </div>

            <div className="acoes-servico">
              {linkWhatsApp(
                horarioAberto.contato_whatsapp,
                `${horarioAberto.embarcacao} (${horarioAberto.horario})`
              ) && (
                <a
                  href={linkWhatsApp(
                    horarioAberto.contato_whatsapp,
                    `${horarioAberto.embarcacao} (${horarioAberto.horario})`
                  )}
                  target="_blank"
                  rel="noreferrer"
                  className="btn-acao btn-wpp"
                >
                  <Phone size={14} /> WhatsApp
                </a>
              )}

              {linkInstagram(horarioAberto.instagram) && (
                <a
                  href={linkInstagram(horarioAberto.instagram)}
                  target="_blank"
                  rel="noreferrer"
                  className="btn-acao btn-insta"
                >
                  <IconeInstagram /> Instagram
                </a>
              )}

              {(horarioAberto.mapa_url || horarioAberto.local_embarque) && (
                <a
                  href={linkMapaFallback(
                    horarioAberto.mapa_url,
                    horarioAberto.local_embarque,
                    horarioAberto.embarcacao
                  )}
                  target="_blank"
                  rel="noreferrer"
                  className="btn-acao btn-mapa"
                >
                  <Navigation size={14} /> {t.verMapa}
                </a>
              )}

              <button
                type="button"
                className="btn-acao btn-wpp"
                onClick={() =>
                  partilharNoWhatsApp(
                    `🚢 *Portal Alcântara*\n*${horarioAberto.embarcacao}*\n${horarioAberto.rota}\n*${horarioAberto.horario}* (${horarioAberto.dias_semana})\nhttps://www.portalalcantara.com.br`
                  )
                }
              >
                <Share2 size={14} /> {t.partilhar}
              </button>

              {horarioAberto.origemPost && (
                <button
                  type="button"
                  className="btn-acao btn-mapa"
                  onClick={() => {
                    const post = horarioAberto.origemPost
                    setHorarioAberto(null)
                    setItemAberto(post)
                  }}
                >
                  <ExternalLink size={14} /> {t.tabelaCompleta}
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* MODAL DE AVALIAÇÃO EM ESTRELAS */}
      {servicoAvaliar && (
        <div className="modal-overlay" onClick={() => setServicoAvaliar(null)}>
          <div className="modal-leitura" onClick={(e) => e.stopPropagation()}>
            <div className="modal-topo">
              <span className="tag-categoria">{t.avaliarServico}</span>
              <button
                type="button"
                className="btn-icon"
                onClick={() => setServicoAvaliar(null)}
              >
                <X size={20} />
              </button>
            </div>

            <h2>{servicoAvaliar.nome}</h2>
            <p className="modal-data">{t.avaliarDesc}</p>

            <form onSubmit={enviarAvaliacaoServico} className="form-admin">
              <div>
                <span style={{ fontSize: '12.5px', fontWeight: 700 }}>
                  {t.escolhaEstrelas}
                </span>
                <div className="estrelas-seletor">
                  {[1, 2, 3, 4, 5].map((num) => (
                    <button
                      key={num}
                      type="button"
                      className={`btn-estrela ${notaSelecionada >= num ? 'selecionada' : ''}`}
                      onClick={() => setNotaSelecionada(num)}
                    >
                      <Star
                        size={16}
                        fill={notaSelecionada >= num ? '#f59e0b' : 'none'}
                      />
                      {num}
                    </button>
                  ))}
                </div>
              </div>

              <label>
                {t.seuNome}
                <input
                  type="text"
                  placeholder="Ex.: Maria Santos"
                  value={autorAvaliacao}
                  onChange={(e) => setAutorAvaliacao(e.target.value)}
                />
              </label>

              <label>
                {t.comentarioAtendimento}
                <textarea
                  rows={3}
                  placeholder="..."
                  value={comentarioAvaliacao}
                  onChange={(e) => setComentarioAvaliacao(e.target.value)}
                />
              </label>

              <button
                type="submit"
                className="btn-primario"
                disabled={enviandoAvaliacao}
              >
                <Star size={16} />
                {enviandoAvaliacao ? t.publicando : t.confirmarAvaliacao}
              </button>
            </form>

            {resumoEstrelasServico(servicoAvaliar.id).lista.length > 0 && (
              <div className="lista-gerenciar">
                <h4>
                  {t.avaliacoesRecentes} (
                  {resumoEstrelasServico(servicoAvaliar.id).lista.length})
                </h4>
                {resumoEstrelasServico(servicoAvaliar.id)
                  .lista.slice(0, 5)
                  .map((av) => (
                    <div
                      key={av.id}
                      className="card"
                      style={{ padding: '10px 12px' }}
                    >
                      <div className="card-meta">
                        <strong style={{ fontSize: '12.5px' }}>{av.autor}</strong>
                        <span className="badge-estrelas">
                          <Star size={12} fill="#f59e0b" color="#f59e0b" />{' '}
                          {av.nota}.0
                        </span>
                      </div>
                      {av.comentario && (
                        <p className="resumo">{av.comentario}</p>
                      )}
                    </div>
                  ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* MENU INFERIOR FIXO */}
      <nav className="menu-inferior">
        <button
          type="button"
          className={abaAtiva === 'feed' ? 'ativo' : ''}
          onClick={() => setAbaAtiva('feed')}
        >
          <Newspaper size={20} />
          <span>{t.navInicio}</span>
        </button>
        <button
          type="button"
          className={abaAtiva === 'travessias' ? 'ativo' : ''}
          onClick={() => setAbaAtiva('travessias')}
        >
          <Ship size={20} />
          <span>{t.navHorarios}</span>
        </button>
        <button
          type="button"
          className={abaAtiva === 'servicos' ? 'ativo' : ''}
          onClick={() => setAbaAtiva('servicos')}
        >
          <Briefcase size={20} />
          <span>{t.navServicos}</span>
        </button>
        <button
          type="button"
          className={abaAtiva === 'mapa' ? 'ativo' : ''}
          onClick={() => setAbaAtiva('mapa')}
        >
          <Compass size={20} />
          <span>{t.navMapa}</span>
        </button>
        <button
          type="button"
          className={abaAtiva === 'menu' ? 'ativo' : ''}
          onClick={() => setAbaAtiva('menu')}
        >
          <Menu size={20} />
          <span>{t.navMenu}</span>
        </button>
      </nav>
    </div>
  )
}

export default App