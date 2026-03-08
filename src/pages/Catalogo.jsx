import { useState, useEffect } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { db } from '../firebase'
import { collection, getDocs } from 'firebase/firestore'

const nomesCategorias = {
  topos:    'Topos de Bolo',
  tematica: 'Kit Festa',
  afetiva:  'Papelaria Afetiva',
  brindes:  'Brindes Personalizados',
  centros:  'Centros de Mesa',
}

export default function Catalogo() {
  const [searchParams]            = useSearchParams()
  const categoria                 = searchParams.get('categoria') || 'topos'
  const [produtos, setProdutos]   = useState([])
  const [loading, setLoading]     = useState(true)
  const [error, setError]         = useState(false)
  const [lightbox, setLightbox]   = useState(null) // { src, nome }
  const [toast, setToast]         = useState('')
  const [toastShow, setToastShow] = useState(false)

  useEffect(() => {
    carregarCatalogo()
  }, [categoria])

  // Fechar lightbox com Escape
  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape') setLightbox(null) }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const carregarCatalogo = async () => {
    setLoading(true)
    setError(false)
    try {
      const snap  = await getDocs(collection(db, 'produtos'))
      const itens = []
      snap.forEach(docSnap => {
        const p = docSnap.data()
        if (p.categoria === categoria) itens.push(p)
      })
      setProdutos(itens)
    } catch {
      setError(true)
    }
    setLoading(false)
  }

  const mostrarToast = (msg) => {
    setToast(msg)
    setToastShow(true)
    setTimeout(() => setToastShow(false), 2500)
  }

  const adicionarCarrinho = (produto) => {
    const carrinho = JSON.parse(localStorage.getItem('carrinho') || '[]')
    carrinho.push({ ...produto, quantidade: 1 })
    localStorage.setItem('carrinho', JSON.stringify(carrinho))
    mostrarToast('Produto adicionado ao carrinho 🛒✨')
  }

  return (
    <>
      {/* HEADER CATALOGO */}
      <header className="catalogo-header">
        <Link to="/" className="voltar">← Voltar</Link>
        <h2 id="titulo-catalogo">{nomesCategorias[categoria] || categoria}</h2>
        <Link to="/carrinho" className="carrinho-link">🛒</Link>
      </header>

      {/* GRID */}
      <section className="catalogo">
        <div className="catalogo-grid" id="catalogo-grid">
          {loading && (
            <p style={{ textAlign: 'center', padding: '40px', color: '#aaa' }}>
              Carregando produtos... ⏳
            </p>
          )}
          {error && (
            <p style={{ textAlign: 'center', padding: '40px', color: '#e57373' }}>
              Erro ao carregar produtos. Tente novamente em instantes.
            </p>
          )}
          {!loading && !error && produtos.length === 0 && (
            <p style={{ textAlign: 'center', padding: '40px', color: '#aaa' }}>
              Nenhum produto nesta categoria ainda. Volte em breve! 💖
            </p>
          )}
          {!loading && !error && produtos.map((produto, idx) => (
            <div key={idx} className="produto-item">
              <img
                src={produto.imagem}
                alt={produto.nome}
                className="img-produto"
                title="Clique para ampliar 🔍"
                style={{ cursor: 'zoom-in' }}
                onClick={() => setLightbox({ src: produto.imagem, nome: produto.nome })}
                onError={e => { e.target.src = 'https://placehold.co/280x180/fce4ec/D96C8A?text=Sem+imagem' }}
              />
              <h3>{produto.nome}</h3>
              <p>{produto.descricao}</p>
              <span className="preco">R$ {Number(produto.preco).toFixed(2)}</span>
              <div className="produto-botoes">
                <button onClick={() => adicionarCarrinho(produto)}>🛒 Carrinho</button>
                <a
                  className="btn-whatsapp"
                  target="_blank"
                  rel="noreferrer"
                  href={`https://wa.me/5521983394115?text=${encodeURIComponent('Ola! Tenho interesse no produto: ' + produto.nome)}`}
                >
                  💬 WhatsApp
                </a>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* LIGHTBOX */}
      {lightbox && (
        <div
          onClick={() => setLightbox(null)}
          style={{
            position: 'fixed', inset: 0,
            background: 'rgba(0,0,0,0.82)',
            backdropFilter: 'blur(6px)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            zIndex: 9999, cursor: 'zoom-out',
            animation: 'fadeIn 0.3s ease',
          }}
        >
          <div
            onClick={e => e.stopPropagation()}
            style={{
              position: 'relative', maxWidth: '90vw', maxHeight: '90vh',
              display: 'flex', flexDirection: 'column', alignItems: 'center',
              gap: '14px', cursor: 'default',
            }}
          >
            <button
              onClick={() => setLightbox(null)}
              style={{
                position: 'absolute', top: '-18px', right: '-18px',
                width: '40px', height: '40px', borderRadius: '50%',
                border: 'none', background: '#D96C8A', color: '#fff',
                fontSize: '18px', fontWeight: 'bold', cursor: 'pointer',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                boxShadow: '0 4px 16px rgba(217,108,138,0.5)', zIndex: 1,
              }}
            >
              ✕
            </button>
            <img
              src={lightbox.src}
              alt={lightbox.nome}
              style={{
                maxWidth: '90vw', maxHeight: '78vh', objectFit: 'contain',
                borderRadius: '18px', boxShadow: '0 30px 80px rgba(0,0,0,0.6)',
              }}
            />
            <p style={{ color: '#fff', fontSize: '16px', fontWeight: '500', letterSpacing: '0.3px' }}>
              {lightbox.nome}
            </p>
          </div>
        </div>
      )}

      {/* TOAST */}
      <div id="toast" className={toastShow ? 'show' : ''}>{toast}</div>
    </>
  )
}
