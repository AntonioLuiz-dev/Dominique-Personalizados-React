import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { QRCodeCanvas } from 'qrcode.react'

// ============================================================
// CONFIGURACOES — edite aqui suas informacoes de pagamento
// ============================================================
const CHAVE_PIX              = "145.602.617-84"
const CHAVE_PIX_EXIBIDA      = "145.602.617-84"
const LINK_PAGAMENTO_CARTAO  = "link.mercadopago.com.br/dominiquepersonaliza"
const DESCONTO_PIX           = 0.10
// ============================================================

export default function Carrinho() {
  const [carrinho, setCarrinho]           = useState(() => JSON.parse(localStorage.getItem('carrinho') || '[]'))
  const [frete, setFrete]                 = useState(() => Number(localStorage.getItem('frete') || '0'))
  const [cep, setCep]                     = useState('')
  const [freteHtml, setFreteHtml]         = useState('')
  const [metodoPagamento, setMetodoPag]   = useState(null)
  const [toast, setToast]                 = useState('')
  const [toastShow, setToastShow]         = useState(false)
  const [copiadoLabel, setCopiadoLabel]   = useState('📋 Copiar')

  const subtotal       = carrinho.reduce((acc, i) => acc + i.preco, 0)
  const totalComFrete  = subtotal + frete
  const totalPix       = totalComFrete * (1 - DESCONTO_PIX)

  const mostrarToast = (msg) => {
    setToast(msg)
    setToastShow(true)
    setTimeout(() => setToastShow(false), 2500)
  }

  const salvarCarrinho = (novo) => {
    setCarrinho(novo)
    localStorage.setItem('carrinho', JSON.stringify(novo))
  }

  const removerItem = (index) => {
    const novo = [...carrinho]
    novo.splice(index, 1)
    salvarCarrinho(novo)
    mostrarToast('Produto removido 🗑️')
  }

  const limparCarrinho = () => {
    if (!carrinho.length) { mostrarToast('Carrinho já está vazio 😅'); return }
    if (confirm('Deseja realmente limpar o carrinho?')) {
      setCarrinho([])
      setFrete(0)
      setMetodoPag(null)
      setFreteHtml('')
      localStorage.removeItem('carrinho')
      localStorage.removeItem('frete')
      mostrarToast('Carrinho limpo ✨')
    }
  }

  const calcularFrete = async () => {
    const cepLimpo = cep.replace(/\D/g, '')
    if (cepLimpo.length !== 8) { mostrarToast('CEP inválido ❌'); return }
    setFreteHtml('Calculando frete... ⏳')
    try {
      const res  = await fetch(`https://viacep.com.br/ws/${cepLimpo}/json/`)
      const data = await res.json()
      if (data.erro) { mostrarToast('CEP não encontrado ❌'); setFreteHtml(''); return }
      const novoFrete = parseFloat((Math.random() * (40 - 18) + 18).toFixed(2))
      setFrete(novoFrete)
      localStorage.setItem('frete', novoFrete)
      setFreteHtml(
        `🚚 Frete para <strong>${data.localidade} - ${data.uf}</strong><br>` +
        `💰 Valor: R$ ${novoFrete.toFixed(2)}<br>` +
        `📅 Prazo: até 7 dias úteis`
      )
    } catch {
      mostrarToast('Erro ao calcular frete 😢')
    }
  }

  const copiarChavePix = () => {
    const fazer = () => {
      mostrarToast('Chave PIX copiada! 📋✅')
      setCopiadoLabel('✅ Copiado!')
      setTimeout(() => setCopiadoLabel('📋 Copiar'), 2500)
    }
    if (navigator.clipboard) {
      navigator.clipboard.writeText(CHAVE_PIX).then(fazer).catch(() => copiarFallback(fazer))
    } else {
      copiarFallback(fazer)
    }
  }

  const copiarFallback = (callback) => {
    const el = document.createElement('textarea')
    el.value = CHAVE_PIX
    el.style.cssText = 'position:fixed;opacity:0'
    document.body.appendChild(el)
    el.focus(); el.select()
    document.execCommand('copy')
    document.body.removeChild(el)
    callback()
  }

  const finalizarCompra = () => {
    if (!carrinho.length) { alert('Carrinho vazio!'); return }
    if (!metodoPagamento) {
      mostrarToast('Selecione uma forma de pagamento 💳')
      document.getElementById('pagamento-box')?.scrollIntoView({ behavior: 'smooth' })
      return
    }
    if (metodoPagamento === 'pix') {
      const economizado = totalComFrete - totalPix
      let msg = 'Olá! Vou pagar via PIX e gostaria de finalizar o pedido:\n\n'
      carrinho.forEach(item => { msg += `• ${item.nome} - R$ ${item.preco.toFixed(2)}\n` })
      msg += `\nFrete: R$ ${frete.toFixed(2)}`
      msg += `\n✅ Desconto PIX (10%): -R$ ${economizado.toFixed(2)}`
      msg += `\n💰 Total com PIX: R$ ${totalPix.toFixed(2)}`
      msg += `\n\nChave PIX (CPF): ${CHAVE_PIX}`
      window.open(`https://wa.me/5521983394115?text=${encodeURIComponent(msg)}`, '_blank')
    } else {
      let link = LINK_PAGAMENTO_CARTAO.trim()
      if (!link.startsWith('http://') && !link.startsWith('https://')) link = 'https://' + link
      window.open(link, '_blank')
    }
  }

  const formatarCep = (v) => {
    let num = v.replace(/\D/g, '')
    if (num.length > 5) num = num.slice(0, 5) + '-' + num.slice(5, 8)
    return num
  }

  const totalExibido = () => {
    if (metodoPagamento === 'pix')
      return `R$ ${totalPix.toFixed(2)} (PIX com 10% off)`
    return `R$ ${totalComFrete.toFixed(2)}`
  }

  return (
    <section className="carrinho">
      <h2>🛒 Meu Carrinho</h2>

      {/* ITENS */}
      <div id="carrinho-itens">
        {!carrinho.length ? (
          <p style={{ textAlign: 'center', padding: '20px', color: '#aaa' }}>
            Seu carrinho está vazio 😢
          </p>
        ) : (
          carrinho.map((item, index) => (
            <div key={index} className="carrinho-item">
              <img
                src={item.imagem}
                alt={item.nome}
                onError={e => { e.target.src = 'https://placehold.co/80x80/fce4ec/D96C8A?text=?' }}
              />
              <div>
                <h4>{item.nome}</h4>
                <span>R$ {item.preco.toFixed(2)}</span>
              </div>
              <button onClick={() => removerItem(index)} title="Remover">❌</button>
            </div>
          ))
        )}
      </div>

      {/* SUBTOTAL */}
      <div className="carrinho-total">
        <strong>Subtotal:</strong>
        <span>R$ {subtotal.toFixed(2)}</span>
      </div>

      {/* FRETE */}
      <div className="frete-box">
        <h3>📦 Calcular Frete</h3>
        <input
          type="text"
          id="cep"
          placeholder="Digite seu CEP"
          maxLength={9}
          value={cep}
          onChange={e => setCep(formatarCep(e.target.value))}
        />
        <button onClick={calcularFrete}>Calcular</button>
        <div
          id="frete-resultado"
          dangerouslySetInnerHTML={{ __html: freteHtml }}
        />
      </div>

      {/* PAGAMENTO */}
      {carrinho.length > 0 && (
        <div className="pagamento-box" id="pagamento-box">
          <h3>💳 Forma de Pagamento</h3>

          <div className="pagamento-opcoes">
            <button
              id="btn-pix"
              className={`opcao-pagamento${metodoPagamento === 'pix' ? ' ativo' : ''}`}
              onClick={() => setMetodoPag('pix')}
            >
              <span className="opcao-icon">⚡</span>
              <span className="opcao-label">PIX</span>
              <span className="opcao-desc">10% de desconto</span>
            </button>
            <button
              id="btn-cartao"
              className={`opcao-pagamento${metodoPagamento === 'cartao' ? ' ativo' : ''}`}
              onClick={() => setMetodoPag('cartao')}
            >
              <span className="opcao-icon">💳</span>
              <span className="opcao-label">Cartão de Crédito</span>
              <span className="opcao-desc">Parcelamento disponível</span>
            </button>
          </div>

          {/* PIX DETALHES */}
          {metodoPagamento === 'pix' && (
            <div className="pix-detalhes">
              <div className="desconto-badge">🎉 10% de desconto aplicado!</div>

              <div className="total-com-desconto">
                <span>Total com desconto:</span>
                <strong id="total-pix">R$ {totalPix.toFixed(2)}</strong>
              </div>

              <div className="pix-instrucoes">
                <p>Escaneie o QR Code ou copie a chave PIX abaixo:</p>

                <div className="qr-wrapper">
                  <QRCodeCanvas
                    value={CHAVE_PIX}
                    size={190}
                    fgColor="#D96C8A"
                    bgColor="#ffffff"
                    level="H"
                    style={{
                      borderRadius: '12px',
                      boxShadow: '0 6px 20px rgba(217,108,138,0.2)',
                      border: '4px solid #fff',
                      outline: '2px solid rgba(217,108,138,0.2)',
                    }}
                  />
                </div>

                <div className="pix-chave-box">
                  <span className="pix-chave-label">Chave PIX (CPF):</span>
                  <div className="pix-chave-row">
                    <code id="pix-chave-texto">{CHAVE_PIX_EXIBIDA}</code>
                    <button className="btn-copiar" onClick={copiarChavePix}>
                      {copiadoLabel}
                    </button>
                  </div>
                </div>

                <p className="pix-aviso">
                  ⚠️ Após o pagamento, envie o comprovante pelo WhatsApp para confirmar seu pedido.
                </p>
              </div>
            </div>
          )}

          {/* CARTAO DETALHES */}
          {metodoPagamento === 'cartao' && (
            <div className="cartao-detalhes">
              <p className="cartao-info">
                Você será redirecionado para nossa plataforma segura de pagamento com cartão de crédito.
              </p>
              <div className="total-cartao">
                <span>Total:</span>
                <strong id="total-cartao-val">R$ {totalComFrete.toFixed(2)}</strong>
              </div>
            </div>
          )}
        </div>
      )}

      {/* TOTAL FINAL */}
      <div className="carrinho-total total-final">
        <strong>Total:</strong>
        <span id="total">{totalExibido()}</span>
      </div>

      {/* BOTOES */}
      <div className="carrinho-botoes">
        <Link to="/" className="btn-voltar">← Continuar comprando</Link>
        <button className="btn-finalizar" onClick={finalizarCompra}>Finalizar compra</button>
      </div>

      <button className="btn-limpar" onClick={limparCarrinho}>🧹 Limpar carrinho</button>

      {/* TOAST */}
      <div id="toast-carrinho" className={toastShow ? 'show' : ''}>{toast}</div>
    </section>
  )
}
