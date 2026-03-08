import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import emailjs from '@emailjs/browser'

const EMAILJS_SERVICE_ID  = "service_xryre6z"
const EMAILJS_TEMPLATE_ID = "template_08e99qk"
const EMAILJS_PUBLIC_KEY  = "CkejzIdfj3Y78LCnH"

export default function Home() {
  const [menuOpen, setMenuOpen]   = useState(false)
  const [toast, setToast]         = useState('')
  const [toastShow, setToastShow] = useState(false)
  const [cartCount, setCartCount] = useState(0)

  useEffect(() => {
    // Atualiza badge do carrinho
    const carrinho = JSON.parse(localStorage.getItem('carrinho') || '[]')
    const total    = carrinho.reduce((acc, i) => acc + (i.quantidade || 1), 0)
    setCartCount(total)

    // Contador de visitas
    if (!sessionStorage.getItem('visitaContada')) {
      const visitas = parseInt(localStorage.getItem('contadorVisitas') || '0') + 1
      localStorage.setItem('contadorVisitas', visitas.toString())
      sessionStorage.setItem('visitaContada', '1')
    }

    // Scroll para hash da URL ao carregar
    const hash = window.location.hash
    if (hash) {
      setTimeout(() => {
        const target = document.querySelector(hash)
        if (target) {
          const headerH = document.querySelector('header')?.offsetHeight || 80
          const destino = target.getBoundingClientRect().top + window.pageYOffset - headerH - 10
          scrollSuave(destino, 800)
        }
      }, 150)
    }

    // Animação da secao Quem Somos
    const sobreImagem = document.querySelector('.sobre-imagem')
    const sobreTexto  = document.querySelector('.sobre-texto')
    if (!sobreImagem) return

    sobreImagem.style.opacity    = '0'
    sobreImagem.style.transform  = 'translateX(50px)'
    sobreImagem.style.transition = 'opacity 0.85s cubic-bezier(0.22,1,0.36,1), transform 0.85s cubic-bezier(0.22,1,0.36,1)'

    if (sobreTexto) {
      sobreTexto.style.opacity    = '0'
      sobreTexto.style.transform  = 'translateX(-50px)'
      sobreTexto.style.transition = 'opacity 0.85s cubic-bezier(0.22,1,0.36,1) 0.12s, transform 0.85s cubic-bezier(0.22,1,0.36,1) 0.12s'
    }

    const observer = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          requestAnimationFrame(() => {
            sobreImagem.style.opacity   = '1'
            sobreImagem.style.transform = 'translateX(0)'
            if (sobreTexto) {
              sobreTexto.style.opacity   = '1'
              sobreTexto.style.transform = 'translateX(0)'
            }
          })
          observer.unobserve(entry.target)
        }
      })
    }, { threshold: 0.15 })

    const secaoSobre = document.getElementById('sobre')
    if (secaoSobre) observer.observe(secaoSobre)
  }, [])

  const mostrarToast = (msg) => {
    setToast(msg)
    setToastShow(true)
    setTimeout(() => setToastShow(false), 2500)
  }

  const scrollSuave = (destino, duracao) => {
    const inicio    = window.pageYOffset
    const distancia = destino - inicio
    let startTime   = null
    const easing    = t => t < 0.5 ? 4*t*t*t : 1 - Math.pow(-2*t+2, 3)/2
    const passo     = (timestamp) => {
      if (!startTime) startTime = timestamp
      const progresso = Math.min((timestamp - startTime) / duracao, 1)
      window.scrollTo(0, inicio + distancia * easing(progresso))
      if (progresso < 1) requestAnimationFrame(passo)
    }
    requestAnimationFrame(passo)
  }

  const irPara = (id) => {
    setMenuOpen(false)
    const target  = document.getElementById(id)
    if (!target) return
    const headerH = document.querySelector('header')?.offsetHeight || 80
    const destino = target.getBoundingClientRect().top + window.pageYOffset - headerH - 10
    scrollSuave(destino, 800)
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    const nome     = e.target.nome.value.trim()
    const email    = e.target.email.value.trim()
    const mensagem = e.target.mensagem.value.trim()
    if (!nome || !email || !mensagem) return

    const btn = e.target.querySelector('button[type="submit"]')
    btn.textContent = 'Enviando...'
    btn.disabled    = true

    let emailOk = false
    try {
      await emailjs.send(
        EMAILJS_SERVICE_ID,
        EMAILJS_TEMPLATE_ID,
        { from_name: nome, from_email: email, message: mensagem, reply_to: email },
        EMAILJS_PUBLIC_KEY
      )
      emailOk = true
    } catch (err) {
      console.warn('EmailJS erro:', err)
    }

    const textoWpp = `Ola! Me chamo ${nome} (${email}).\n\n${mensagem}`
    window.open(`https://wa.me/5521983394115?text=${encodeURIComponent(textoWpp)}`, '_blank')

    mostrarToast(emailOk
      ? 'Mensagem enviada com sucesso! Em breve entraremos em contato 💖'
      : 'Mensagem enviada pelo WhatsApp! 💬'
    )

    e.target.reset()
    btn.textContent = 'Enviar mensagem'
    btn.disabled    = false
  }

  return (
    <>
      {/* HEADER */}
      <header>
        <div className="logo" onClick={() => irPara('home')}>
          <img src="/img/mascote.png" alt="Mascote Dominique" className="mascote" />
          <h1 className="logo-text">
            <span className="logo-dominique">Dominique</span>
            <span className="logo-personalizados">Personalizados</span>
          </h1>
        </div>

        <nav id="nav-menu" className={menuOpen ? 'active' : ''}>
          <a href="#home"       onClick={e => { e.preventDefault(); irPara('home') }}>Home</a>
          <a href="#sobre"      onClick={e => { e.preventDefault(); irPara('sobre') }}>Quem Somos</a>
          <a href="#instrucoes" onClick={e => { e.preventDefault(); irPara('instrucoes') }}>Instrucoes</a>
          <a href="#produtos"   onClick={e => { e.preventDefault(); irPara('produtos') }}>Produtos</a>
          <Link to="/carrinho" className="carrinho-header" style={{ position: 'relative' }}>
            Carrinho
            <span
              id="cart-count"
              className="cart-badge"
              style={{ display: cartCount > 0 ? 'inline-block' : 'none' }}
            >
              {cartCount}
            </span>
          </Link>
          <a href="#contato" onClick={e => { e.preventDefault(); irPara('contato') }}>Contato</a>
        </nav>

        <div className="menu-toggle" id="menu-toggle" onClick={() => setMenuOpen(!menuOpen)}>
          <span></span><span></span><span></span>
        </div>
      </header>

      {/* HOME */}
      <section id="home">
        <h2>Personalizados feitos com carinho para momentos inesqueciveis</h2>
        <p>Criamos papelaria personalizada e afetiva para transformar sua festa em uma lembranca cheia de amor.</p>
      </section>

      {/* QUEM SOMOS */}
      <section id="sobre">
        <h2>Quem Somos</h2>
        <div className="sobre-container">
          <div className="sobre-texto">
            <p>
              A Dominique Personalizados nasceu do amor pelos detalhes e pela alegria das comemoracoes.
              Criamos papelaria personalizada ha mais de 7 anos com muito carinho.
            </p>
          </div>
          <div className="sobre-imagem">
            <img src="/img/DOMINIQUE.png" alt="Dominique Personalizados" />
          </div>
        </div>
      </section>

      {/* INSTRUCOES */}
      <section id="instrucoes">
        <h2>Instrucoes para sua Compra</h2>
        <div className="instrucoes-box">
          <p>Seja muito bem-vindo(a) a Dominique Personalizados</p>
          <p>Para agilizar seu atendimento, informe:</p>
          <p>Data da festa, Tema escolhido, Itens desejados</p>
          <p>Assim preparo um orcamento especial com todo carinho.</p>
          <p className="pagamento">
            Pagamento via <strong>Pix</strong> ou <strong>Cartao de Credito</strong>.<br />
            Apos a confirmacao do pagamento, sua encomenda e registrada com carinho e sua data fica
            reservada com exclusividade para voce.
            Caso opte pela <strong>entrega</strong>, informe seu CEP ao finalizar o pedido.
            Se preferir a <strong>retirada presencial</strong>, deixe o campo em branco.
          </p>
        </div>
      </section>

      {/* PRODUTOS */}
      <section id="produtos">
        <h2>Nossos Produtos</h2>
        <div className="produtos-container">
          <Link to="/catalogo?categoria=topos"   className="produto-card"><span>🎉</span><h3>Topos de Bolo</h3></Link>
          <Link to="/catalogo?categoria=tematica" className="produto-card"><span>🎈</span><h3>Kit Festa</h3></Link>
          <Link to="/catalogo?categoria=afetiva"  className="produto-card"><span>💖</span><h3>Papelaria Afetiva</h3></Link>
          <Link to="/catalogo?categoria=brindes"  className="produto-card"><span>🎀</span><h3>Brindes Personalizados</h3></Link>
          <Link to="/catalogo?categoria=centros"  className="produto-card"><span>🌸</span><h3>Centros de Mesa</h3></Link>
        </div>
      </section>

      {/* CONTATO */}
      <section id="contato">
        <h2>Fale Conosco</h2>
        <form id="form-contato" onSubmit={handleSubmit}>
          <input type="text"  name="nome"     placeholder="Seu nome"    required />
          <input type="email" name="email"    placeholder="Seu email"   required />
          <textarea           name="mensagem" placeholder="Sua mensagem" required></textarea>
          <button type="submit">Enviar mensagem</button>
        </form>
      </section>

      {/* FOOTER */}
      <footer>
        <p>2026 Dominique Personalizados - Feito com carinho</p>
        <p>Desenvolvido por antonioluiz.dev@outlook.com</p>
        <Link to="/admin" className="admin-link">Area Admin</Link>
      </footer>

      {/* BOTOES FLUTUANTES */}
      <a
        href="https://www.instagram.com/dominiquepersonalizados"
        className="instagram-float"
        target="_blank"
        rel="noreferrer"
      >
        <i className="fab fa-instagram"></i>
      </a>
      <a
        href="https://wa.me/5521983394115"
        className="whatsapp-float"
        target="_blank"
        rel="noreferrer"
      >
        <i className="fab fa-whatsapp"></i>
      </a>

      <div id="toast" className={toastShow ? 'show' : ''}>{toast}</div>
    </>
  )
}
