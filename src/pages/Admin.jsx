import { useState, useEffect } from 'react'
import { db, auth } from '../firebase'
import { collection, doc, setDoc, deleteDoc, getDocs } from 'firebase/firestore'
import { signInWithEmailAndPassword, signOut, onAuthStateChanged } from 'firebase/auth'

const NOMES_CATEGORIAS = {
  topos:    'Topos de Bolo',
  tematica: 'Kit Festa',
  afetiva:  'Papelaria Afetiva',
  brindes:  'Brindes Personalizados',
  centros:  'Centros de Mesa',
}

const EMOJIS = {
  topos: '🎉', tematica: '🎈', afetiva: '💖', brindes: '🎀', centros: '🌸',
}

export default function Admin() {
  // AUTH
  const [isLoggedIn, setIsLoggedIn]   = useState(false)
  const [email, setEmail]             = useState('')
  const [senha, setSenha]             = useState('')
  const [senhaVisivel, setSenhaVis]   = useState(false)
  const [loginErro, setLoginErro]     = useState('')
  const [loginLoading, setLoginLoad]  = useState(false)

  // PAINEL
  const [abaAtiva, setAbaAtiva]           = useState('catalogo')
  const [categoriaAtiva, setCatAtiva]     = useState('todas')
  const [produtosCache, setProdCache]     = useState({})

  // FORM
  const [formCategoria, setFormCat]       = useState('topos')
  const [formNome, setFormNome]           = useState('')
  const [formDescricao, setFormDesc]      = useState('')
  const [formPreco, setFormPreco]         = useState('')
  const [formTipoImg, setFormTipoImg]     = useState('arquivo')
  const [formImgArquivo, setFormImgArq]   = useState('')
  const [formImgUrl, setFormImgUrl]       = useState('')
  const [previewSrc, setPreviewSrc]       = useState('')
  const [formMsg, setFormMsg]             = useState({ text: '', type: '' })
  const [modoEdicao, setModoEdicao]       = useState(null)
  const [salvando, setSalvando]           = useState(false)

  // MODAL
  const [modalOpen, setModalOpen]         = useState(false)
  const [modalProduto, setModalProduto]   = useState({ id: null, nome: '' })

  // TOAST ADMIN
  const [toastAdmin, setToastAdmin]       = useState({ msg: '', erro: false, show: false })

  // Recontar visitas para a aba de estatísticas
  const [, forceUpdate]                   = useState(0)

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (user) => {
      if (user) {
        setIsLoggedIn(true)
        carregarProdutos()
      } else {
        setIsLoggedIn(false)
      }
    })
    return () => unsub()
  }, [])

  // ─── AUTH ─────────────────────────────────────────────────────────────
  const fazerLogin = async () => {
    if (!email || !senha) { setLoginErro('Preencha o e-mail e a senha.'); return }
    setLoginLoad(true)
    try {
      await signInWithEmailAndPassword(auth, email, senha)
    } catch {
      setLoginErro('E-mail ou senha incorretos.')
      setTimeout(() => setLoginErro(''), 3000)
    }
    setLoginLoad(false)
  }

  const fazerLogout = () => signOut(auth)

  // ─── FIRESTORE ────────────────────────────────────────────────────────
  const carregarProdutos = async () => {
    const cache = {}
    Object.keys(NOMES_CATEGORIAS).forEach(cat => { cache[cat] = [] })
    try {
      const snap = await getDocs(collection(db, 'produtos'))
      snap.forEach(docSnap => {
        const p = docSnap.data()
        if (cache[p.categoria] !== undefined) {
          cache[p.categoria].push({ ...p, firestoreId: docSnap.id })
        }
      })
    } catch {
      mostrarToastAdmin('Erro ao carregar produtos.', true)
    }
    setProdCache(cache)
    return cache
  }

  // ─── HELPERS ──────────────────────────────────────────────────────────
  const mostrarToastAdmin = (msg, isErro = false) => {
    setToastAdmin({ msg, erro: isErro, show: true })
    setTimeout(() => setToastAdmin(t => ({ ...t, show: false })), 2500)
  }

  const totalProdutos = () => Object.values(produtosCache).flat().length

  const getProdutos = () => {
    const cats = categoriaAtiva === 'todas'
      ? Object.keys(NOMES_CATEGORIAS)
      : [categoriaAtiva]
    return cats.flatMap(cat => produtosCache[cat] || [])
  }

  // ─── SALVAR ───────────────────────────────────────────────────────────
  const salvarProduto = async () => {
    const imagem = formTipoImg === 'arquivo' ? formImgArquivo.trim() : formImgUrl.trim()
    if (!formNome || !formDescricao || !formPreco || parseFloat(formPreco) <= 0 || !imagem) {
      setFormMsg({ text: 'Preencha todos os campos obrigatórios.', type: 'erro' })
      setTimeout(() => setFormMsg({ text: '', type: '' }), 3000)
      return
    }
    setSalvando(true)
    try {
      const firestoreId = modoEdicao || Date.now().toString()
      await setDoc(doc(db, 'produtos', firestoreId), {
        nome:      formNome,
        descricao: formDescricao,
        preco:     parseFloat(formPreco),
        imagem,
        categoria: formCategoria,
      })
      setFormMsg({ text: modoEdicao ? 'Produto atualizado!' : 'Produto adicionado!', type: 'sucesso' })
      setTimeout(() => setFormMsg({ text: '', type: '' }), 3000)
      limparFormulario()
      await carregarProdutos()
      mostrarToastAdmin('Produto salvo com sucesso! ✅')
    } catch {
      setFormMsg({ text: 'Erro ao salvar. Tente novamente.', type: 'erro' })
      mostrarToastAdmin('Erro ao salvar produto.', true)
    }
    setSalvando(false)
  }

  // ─── EDITAR ───────────────────────────────────────────────────────────
  const editarProduto = (firestoreId) => {
    let produto = null
    Object.values(produtosCache).flat().forEach(p => {
      if (p.firestoreId === firestoreId) produto = p
    })
    if (!produto) return

    setAbaAtiva('adicionar')
    setFormCat(produto.categoria)
    setFormNome(produto.nome)
    setFormDesc(produto.descricao)
    setFormPreco(produto.preco.toString())
    const isUrl = produto.imagem.startsWith('http')
    setFormTipoImg(isUrl ? 'url' : 'arquivo')
    if (isUrl) setFormImgUrl(produto.imagem)
    else setFormImgArq(produto.imagem)
    setPreviewSrc(produto.imagem)
    setModoEdicao(firestoreId)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const limparFormulario = () => {
    setFormNome(''); setFormDesc(''); setFormPreco('')
    setFormImgArq(''); setFormImgUrl(''); setPreviewSrc('')
    setFormMsg({ text: '', type: '' }); setModoEdicao(null)
    setFormTipoImg('arquivo')
  }

  // ─── REMOVER ──────────────────────────────────────────────────────────
  const pedirRemocao = (firestoreId, nome) => {
    setModalProduto({ id: firestoreId, nome })
    setModalOpen(true)
  }

  const confirmarRemocao = async () => {
    if (!modalProduto.id) return
    try {
      await deleteDoc(doc(db, 'produtos', modalProduto.id))
      setModalOpen(false)
      await carregarProdutos()
      mostrarToastAdmin('Produto removido!')
    } catch {
      mostrarToastAdmin('Erro ao remover.', true)
      setModalOpen(false)
    }
  }

  // ─── PREVIEW IMAGEM ───────────────────────────────────────────────────
  const previewImagem = () => {
    const src = formTipoImg === 'arquivo' ? formImgArquivo.trim() : formImgUrl.trim()
    if (!src) { mostrarToastAdmin('Informe o caminho ou URL da imagem.', true); return }
    setPreviewSrc(src)
  }

  // ─── STATS ────────────────────────────────────────────────────────────
  const resetarVisitas = () => {
    if (confirm('Tem certeza que deseja zerar o contador de visitas?')) {
      localStorage.setItem('contadorVisitas', '0')
      sessionStorage.removeItem('visitaContada')
      mostrarToastAdmin('Contador zerado!')
      forceUpdate(n => n + 1)
    }
  }

  const visitas = parseInt(localStorage.getItem('contadorVisitas') || '0')

  // ================================================================
  // LOGIN SCREEN
  // ================================================================
  if (!isLoggedIn) {
    return (
      <div id="login-screen">
        <div className="login-card">
          <div className="login-logo">
            <img
              src="/img/mascote.png"
              alt="Logo"
              onError={e => { e.target.style.display = 'none' }}
            />
            <h1>Dominique</h1>
            <p>Painel Administrativo</p>
          </div>

          <div className="login-form">
            <label>E-mail</label>
            <div className="input-group">
              <input
                type="email"
                placeholder="seu@email.com"
                value={email}
                onChange={e => setEmail(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && document.getElementById('senha-admin-input').focus()}
                autoComplete="email"
              />
              <span className="input-icon"><i className="fa fa-envelope"></i></span>
            </div>

            <label>Senha</label>
            <div className="input-group">
              <input
                id="senha-admin-input"
                type={senhaVisivel ? 'text' : 'password'}
                placeholder="Sua senha"
                value={senha}
                onChange={e => setSenha(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && fazerLogin()}
                autoComplete="current-password"
              />
              <button type="button" onClick={() => setSenhaVis(!senhaVisivel)}>
                <i className={`fa ${senhaVisivel ? 'fa-eye-slash' : 'fa-eye'}`}></i>
              </button>
            </div>

            <button id="btn-login" onClick={fazerLogin} disabled={loginLoading}>
              {loginLoading ? 'Entrando...' : 'Entrar'}
            </button>
            <p className="erro-msg">{loginErro}</p>
          </div>
        </div>
      </div>
    )
  }

  // ================================================================
  // PAINEL
  // ================================================================
  return (
    <div id="painel">
      {/* SIDEBAR */}
      <aside className="sidebar">
        <div className="sidebar-logo">
          <img
            src="/img/mascote.png"
            alt="Logo"
            style={{ width: '42px', height: '42px', borderRadius: '50%', objectFit: 'cover', border: '2px solid #fce4ec' }}
            onError={e => { e.target.style.display = 'none' }}
          />
          <div>
            <strong>Dominique</strong>
            <small>Administrador</small>
          </div>
        </div>

        <nav className="sidebar-nav">
          <button
            className={`nav-btn${abaAtiva === 'catalogo' ? ' active' : ''}`}
            onClick={() => setAbaAtiva('catalogo')}
          >
            <i className="fa fa-box"></i> Catálogo
          </button>
          <button
            className={`nav-btn${abaAtiva === 'adicionar' ? ' active' : ''}`}
            onClick={() => { setAbaAtiva('adicionar'); limparFormulario() }}
          >
            <i className="fa fa-plus-circle"></i> Adicionar Produto
          </button>
          <button
            className={`nav-btn${abaAtiva === 'visitas' ? ' active' : ''}`}
            onClick={() => { setAbaAtiva('visitas'); forceUpdate(n => n + 1) }}
          >
            <i className="fa fa-chart-bar"></i> Estatísticas
          </button>
        </nav>

        <div className="sidebar-footer">
          <a href="/" target="_blank" className="ver-site-btn">
            <i className="fa fa-external-link-alt"></i> Ver site
          </a>
          <button onClick={fazerLogout} className="logout-btn">
            <i className="fa fa-sign-out-alt"></i> Sair
          </button>
        </div>
      </aside>

      {/* MAIN */}
      <main className="main-content">

        {/* ABA CATALOGO */}
        {abaAtiva === 'catalogo' && (
          <div id="aba-catalogo" className="aba">
            <div className="page-header">
              <h2>📦 Gerenciar Catálogo</h2>
              <span className="badge" id="total-produtos-badge">
                {totalProdutos()} produto{totalProdutos() !== 1 ? 's' : ''}
              </span>
            </div>

            <div className="categoria-tabs" id="categoria-tabs">
              <button
                className={`cat-tab${categoriaAtiva === 'todas' ? ' active' : ''}`}
                onClick={() => setCatAtiva('todas')}
              >
                Todas
              </button>
              {Object.keys(NOMES_CATEGORIAS).map(key => (
                <button
                  key={key}
                  className={`cat-tab${categoriaAtiva === key ? ' active' : ''}`}
                  onClick={() => setCatAtiva(key)}
                >
                  {EMOJIS[key]} {NOMES_CATEGORIAS[key]}
                </button>
              ))}
            </div>

            <div className="produtos-admin-grid" id="produtos-admin-grid">
              {getProdutos().length === 0 ? (
                <div className="vazio-msg">
                  Nenhum produto ainda.<br />
                  Va em <strong>Adicionar Produto</strong> para comecar!
                </div>
              ) : (
                getProdutos().map(produto => (
                  <div key={produto.firestoreId} className="produto-admin-card">
                    <img
                      src={produto.imagem}
                      alt={produto.nome}
                      onError={e => {
                        e.target.src = 'https://placehold.co/280x160/fce4ec/D96C8A?text=Sem+imagem'
                      }}
                    />
                    <div className="produto-admin-info">
                      <h4>{produto.nome}</h4>
                      <div className="preco-admin">R$ {Number(produto.preco).toFixed(2)}</div>
                      <p className="desc-admin">{produto.descricao}</p>
                      <span className="cat-label">
                        {EMOJIS[produto.categoria]} {NOMES_CATEGORIAS[produto.categoria]}
                      </span>
                    </div>
                    <div className="produto-admin-actions">
                      <button
                        className="btn-editar"
                        onClick={() => editarProduto(produto.firestoreId)}
                      >
                        Editar
                      </button>
                      <button
                        className="btn-remover"
                        onClick={() => pedirRemocao(produto.firestoreId, produto.nome)}
                      >
                        Remover
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* ABA ADICIONAR */}
        {abaAtiva === 'adicionar' && (
          <div id="aba-adicionar" className="aba">
            <div className="page-header">
              <h2>{modoEdicao ? '✏️ Editar Produto' : '➕ Adicionar Produto'}</h2>
            </div>

            <div className="form-card">
              <div className="form-row">
                <div className="form-group">
                  <label>Categoria *</label>
                  <select value={formCategoria} onChange={e => setFormCat(e.target.value)}>
                    <option value="topos">🎉 Topos de Bolo</option>
                    <option value="tematica">🎈 Kit Festa</option>
                    <option value="afetiva">💖 Papelaria Afetiva</option>
                    <option value="brindes">🎀 Brindes Personalizados</option>
                    <option value="centros">🌸 Centros de Mesa</option>
                  </select>
                </div>
                <div className="form-group">
                  <label>Preço (R$) *</label>
                  <input
                    type="number"
                    placeholder="0,00"
                    step="0.01"
                    min="0"
                    value={formPreco}
                    onChange={e => setFormPreco(e.target.value)}
                  />
                </div>
              </div>

              <div className="form-group">
                <label>Nome do Produto *</label>
                <input
                  type="text"
                  placeholder="Ex: Topo de Bolo Unicórnio"
                  value={formNome}
                  onChange={e => setFormNome(e.target.value)}
                />
              </div>

              <div className="form-group">
                <label>Descrição *</label>
                <textarea
                  rows="4"
                  placeholder="Descreva o produto, quantidade do kit, medidas, etc."
                  value={formDescricao}
                  onChange={e => setFormDesc(e.target.value)}
                />
              </div>

              {/* IMAGEM */}
              <div className="form-group">
                <label>Imagem do Produto *</label>

                <div className="imagem-opcoes">
                  <label className="radio-label">
                    <input
                      type="radio"
                      name="tipo-imagem"
                      value="arquivo"
                      checked={formTipoImg === 'arquivo'}
                      onChange={() => setFormTipoImg('arquivo')}
                    />
                    📁 Pasta img/
                  </label>
                  <label className="radio-label">
                    <input
                      type="radio"
                      name="tipo-imagem"
                      value="url"
                      checked={formTipoImg === 'url'}
                      onChange={() => setFormTipoImg('url')}
                    />
                    🔗 URL externa
                  </label>
                </div>

                {formTipoImg === 'arquivo' ? (
                  <div id="input-arquivo">
                    <input
                      type="text"
                      placeholder="img/nome-do-arquivo.jpg"
                      value={formImgArquivo}
                      onChange={e => setFormImgArq(e.target.value)}
                    />
                    <small>
                      💡 Salve a imagem na pasta <code>img/</code> do projeto e informe o nome aqui.
                    </small>
                  </div>
                ) : (
                  <div id="input-url">
                    <input
                      type="text"
                      placeholder="https://exemplo.com/imagem.jpg"
                      value={formImgUrl}
                      onChange={e => setFormImgUrl(e.target.value)}
                    />
                  </div>
                )}

                {previewSrc && (
                  <div className="preview-imagem">
                    <img
                      src={previewSrc}
                      alt="Preview"
                      onError={() => {
                        setPreviewSrc('')
                        mostrarToastAdmin('Imagem não encontrada.', true)
                      }}
                    />
                  </div>
                )}
                <button type="button" className="btn-preview" onClick={previewImagem}>
                  👁️ Visualizar imagem
                </button>
              </div>

              <div className="form-actions">
                <button onClick={salvarProduto} className="btn-salvar" disabled={salvando}>
                  <i className="fa fa-check"></i>{' '}
                  {salvando ? 'Salvando...' : modoEdicao ? 'Atualizar Produto' : 'Salvar Produto'}
                </button>
                <button onClick={limparFormulario} className="btn-cancelar">Limpar</button>
              </div>

              {formMsg.text && (
                <p className={`form-msg ${formMsg.type}`}>{formMsg.text}</p>
              )}
            </div>
          </div>
        )}

        {/* ABA ESTATISTICAS */}
        {abaAtiva === 'visitas' && (
          <div id="aba-visitas" className="aba">
            <div className="page-header">
              <h2>📊 Estatísticas</h2>
            </div>

            <div className="stats-grid">
              <div className="stat-card">
                <span className="stat-icon">👁️</span>
                <div>
                  <strong id="stat-visitas-total">
                    {visitas.toLocaleString('pt-BR')}
                  </strong>
                  <small>Total de visitas</small>
                </div>
              </div>
              <div className="stat-card">
                <span className="stat-icon">📦</span>
                <div>
                  <strong id="stat-produtos-total">{totalProdutos()}</strong>
                  <small>Produtos cadastrados</small>
                </div>
              </div>
              <div className="stat-card">
                <span className="stat-icon">🗂️</span>
                <div>
                  <strong>5</strong>
                  <small>Categorias ativas</small>
                </div>
              </div>
            </div>

            <div className="reset-visitas">
              <button onClick={resetarVisitas} className="btn-reset">
                🔄 Zerar contador de visitas
              </button>
            </div>
          </div>
        )}
      </main>

      {/* MODAL EXCLUSAO */}
      {modalOpen && (
        <div id="modal-confirmar" style={{ display: 'flex' }}>
          <div className="modal-box">
            <h3>🗑️ Remover produto?</h3>
            <p id="modal-nome-produto">{modalProduto.nome}</p>
            <p className="modal-aviso">Esta ação não pode ser desfeita.</p>
            <div className="modal-botoes">
              <button onClick={() => setModalOpen(false)} className="btn-cancelar">
                Cancelar
              </button>
              <button onClick={confirmarRemocao} className="btn-remover-confirmar">
                Remover
              </button>
            </div>
          </div>
        </div>
      )}

      {/* TOAST ADMIN */}
      <div
        id="toast-admin"
        className={toastAdmin.show ? (toastAdmin.erro ? 'erro show' : 'show') : ''}
      >
        {toastAdmin.msg}
      </div>
    </div>
  )
}
