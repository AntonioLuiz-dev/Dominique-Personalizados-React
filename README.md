# Dominique Personalizados — React

Site de e-commerce para papelaria personalizada de festas, construído em React + Vite com catálogo dinâmico via Firebase.

---

## Tecnologias

| Tecnologia | Uso |
|---|---|
| React 18 + Vite | Interface e bundler |
| React Router v6 | Navegação entre páginas |
| Firebase Firestore | Banco de dados dos produtos |
| Firebase Authentication | Login do painel admin |
| qrcode.react | Geração do QR Code PIX |
| @emailjs/browser | Envio de e-mail pelo formulário de contato |
| ViaCEP | Consulta de CEP para cálculo de frete |
| Mercado Pago | Link de pagamento por cartão |

---

## Estrutura do Projeto

```
dominique-react/
│
├── public/
│   └── img/
│       ├── favicon.ico
│       ├── mascote.png
│       └── DOMINIQUE.png
│
├── src/
│   ├── main.jsx          # Entry point do React
│   ├── App.jsx           # Roteador principal (BrowserRouter)
│   ├── firebase.js       # Configuração do Firebase
│   ├── index.css         # Todos os estilos globais
│   └── pages/
│       ├── Home.jsx      # Página principal (Home, Quem Somos, Produtos, Contato)
│       ├── Catalogo.jsx  # Catálogo por categoria + lightbox
│       ├── Carrinho.jsx  # Carrinho, PIX, QR Code, frete, cartão
│       └── Admin.jsx     # Painel administrativo completo
│
├── index.html
├── package.json
├── vite.config.js
└── vercel.json           # Necessário para o React Router funcionar no Vercel
```

---

## Instalação e Execução

**Pré-requisito:** Node.js 18 ou superior.

```bash
# 1. Instale as dependências
npm install

# 2. Rode em modo desenvolvimento
npm run dev

# 3. Acesse no navegador
http://localhost:5173
```

**Build para produção:**

```bash
npm run build
```

---

## Imagens

Coloque as imagens dos produtos e do mascote dentro de `public/img/`. O Vite serve tudo dentro de `public/` como arquivo estático, então o caminho `/img/nome.jpg` funciona diretamente no código sem nenhuma importação.

```
public/
└── img/
    ├── favicon.ico
    ├── mascote.png       ← logo no header e no painel admin
    ├── DOMINIQUE.png     ← foto da seção "Quem Somos"
    └── produto-xyz.jpg   ← imagens dos produtos (opcional — você pode usar URL externa)
```

Para imagens de produtos, você tem duas opções na hora de cadastrar pelo painel admin:

- **Pasta img/** — salve o arquivo em `public/img/` e informe `img/nome.jpg` no campo
- **URL externa** — hospede no Imgur, Google Drive ou qualquer serviço e cole o link direto

---

## Firebase

O projeto usa dois serviços do Firebase (plano gratuito Spark):

| Serviço | Uso |
|---|---|
| Firestore Database | Armazena os produtos do catálogo |
| Authentication | Login do painel administrativo |

As credenciais já estão configuradas em `src/firebase.js`. Se precisar trocar de projeto Firebase, edite o objeto `firebaseConfig` nesse arquivo.

### Regras do Firestore

No Firebase Console, em Firestore > Regras, configure assim:

```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /produtos/{document=**} {
      allow read: if true;
      allow write: if request.auth != null;
    }
  }
}
```

Isso permite que qualquer pessoa veja os produtos, mas só usuários autenticados (o admin) podem criar, editar ou remover.

---

## Rotas

| Rota | Página |
|---|---|
| `/` | Home |
| `/catalogo?categoria=topos` | Catálogo (topos, tematica, afetiva, brindes, centros) |
| `/carrinho` | Carrinho de compras |
| `/admin` | Painel administrativo |

---

## Categorias do Catálogo

| Chave | Nome exibido |
|---|---|
| `topos` | Topos de Bolo |
| `tematica` | Kit Festa |
| `afetiva` | Papelaria Afetiva |
| `brindes` | Brindes Personalizados |
| `centros` | Centros de Mesa |

---

## Configuração do Pagamento

No topo de `src/pages/Carrinho.jsx`, edite as constantes:

```js
const CHAVE_PIX             = "000.000.000-00"  // Seu CPF (chave PIX)
const CHAVE_PIX_EXIBIDA     = "000.000.000-00"  // Como aparece para o cliente
const LINK_PAGAMENTO_CARTAO = "https://mpago.la/..."  // Link do Mercado Pago
const DESCONTO_PIX          = 0.10  // 10% de desconto no PIX
```

**Como criar o link do Mercado Pago:**
1. Acesse mercadopago.com.br
2. Vá em Cobrar > Link de pagamento
3. Crie o link e cole em `LINK_PAGAMENTO_CARTAO`

---

## Formulário de Contato (EmailJS)

O formulário da seção "Fale Conosco" envia e-mail via EmailJS e abre o WhatsApp simultaneamente.

As credenciais ficam no topo de `src/pages/Home.jsx`:

```js
const EMAILJS_SERVICE_ID  = "service_xryre6z"
const EMAILJS_TEMPLATE_ID = "template_08e99qk"
const EMAILJS_PUBLIC_KEY  = "CkejzIdfj3Y78LCnH"
```

Se precisar reconfigurar, acesse [emailjs.com](https://emailjs.com). O plano gratuito permite **200 e-mails por mês**.

---

## Deploy no Vercel

1. Suba o projeto para um repositório no GitHub
2. Acesse [vercel.com](https://vercel.com) e conecte o repositório
3. Clique em Deploy — o Vercel detecta automaticamente que é um projeto Vite
4. A cada `git push`, o site é atualizado automaticamente

> O arquivo `vercel.json` já está configurado com o rewrite necessário para o React Router funcionar corretamente. Sem ele, ao acessar `/catalogo` diretamente o Vercel retorna 404.

O Firebase é independente da hospedagem. Você pode trocar de provedor a qualquer momento sem perder os produtos cadastrados.

---

## Painel Administrativo

Acesse em `/admin`. O login usa Firebase Authentication com e-mail e senha.

Funcionalidades disponíveis:

- **Gerenciar Catálogo** — visualizar, filtrar por categoria, editar e remover produtos
- **Adicionar Produto** — formulário completo com preview de imagem (local ou URL)
- **Estatísticas** — contador de visitas ao site e total de produtos cadastrados

---

## Contato

- Instagram: [@dominiquepersonalizados](https://www.instagram.com/dominiquepersonalizados)
- WhatsApp: (21) 98339-4115
- Desenvolvido por: antonioluiz.dev@outlook.com
