/* Agropecuária Querência · conteúdo do site.
   Tudo que muda no dia a dia fica aqui: main.js só desenha a página.
   Na versão final, PRODUCTS vem do sistema da loja (exportação ou API; plano B: planilha).
   PROTÓTIPO: produtos e preços são exemplos. Horários e tele-entrega vêm da mensagem
   automática do WhatsApp da loja (03/12/2026); avaliações e nota, do Google. */

const CONFIG = {
  nome: "Agropecuária Querência",
  curto: "Querência",
  slogan: "Tudo para seu melhor amigo!",
  whatsapp: "5551999868050",
  whatsappDisplay: "(51) 99986-8050",
  telefone: "+555134537166",
  telefoneDisplay: "(51) 3453-7166",
  endereco: "Av. João Pereira de Vargas, 2747",
  bairro: "Camboim",
  cidade: "Sapucaia do Sul/RS",
  cep: "93230-210",
  mapsEmbed: "https://www.google.com/maps?q=Agropecu%C3%A1ria+Quer%C3%AAncia,+Av.+Jo%C3%A3o+Pereira+de+Vargas,+2747,+Camboim,+Sapucaia+do+Sul+-+RS&z=16&output=embed",
  mapsRota: "https://www.google.com/maps/dir/?api=1&destination=Agropecu%C3%A1ria+Quer%C3%AAncia&destination_place_id=ChIJdYG3aatvGZURp9SKcVUHPmQ",
  googlePerfil: "https://www.google.com/maps/search/?api=1&query=Agropecu%C3%A1ria+Quer%C3%AAncia&query_place_id=ChIJdYG3aatvGZURp9SKcVUHPmQ",
  googleAvaliar: "https://search.google.com/local/writereview?placeid=ChIJdYG3aatvGZURp9SKcVUHPmQ",
  nota: "4,7",
  avaliacoes: 604,
  estrelas: { 5: 471, 4: 92, 3: 23, 2: 9, 1: 9 },
  // Loja. 0 = domingo ... 6 = sábado. Cada dia: lista de [abre, fecha] em "HH:MM".
  horarios: {
    0: [],
    1: [["08:00", "12:00"], ["14:00", "18:15"]],
    2: [["08:00", "12:00"], ["14:00", "18:15"]],
    3: [["08:00", "12:00"], ["14:00", "18:15"]],
    4: [["08:00", "12:00"], ["14:00", "18:15"]],
    5: [["08:00", "12:00"], ["14:00", "18:15"]],
    6: [["08:00", "12:00"]],
  },
  // Tele-entrega: horários de saída e o corte pra entregar no mesmo dia
  entrega: {
    horarios: {
      0: [],
      1: [["08:30", "12:00"], ["14:30", "17:30"]],
      2: [["08:30", "12:00"], ["14:30", "17:30"]],
      3: [["08:30", "12:00"], ["14:30", "17:30"]],
      4: [["08:30", "12:00"], ["14:30", "17:30"]],
      5: [["08:30", "12:00"], ["14:30", "17:30"]],
      6: [["08:00", "12:00"]],
    },
    corte: "12:00", // pedido fechado até aqui, de segunda a sexta, sai no mesmo dia
  },
  pagamentos: ["Pix", "Cartão de crédito", "Cartão de débito", "Dinheiro"],
};

/* Atalhos dos departamentos (abrem a loja já filtrada) */
const DEPARTAMENTOS = [
  { cat: "caes", nome: "Cães", texto: "Ração, petisco e o que ele precisa", icone: "cao" },
  { cat: "gatos", nome: "Gatos", texto: "Ração, areia e cuidado do dia a dia", icone: "gato" },
  { cat: "passaros", nome: "Pássaros", texto: "Alpiste, misturas e farinhada", icone: "passaro" },
  { cat: "campo", nome: "Campo e criação", texto: "Galinha, cavalo e gado", icone: "galpao" },
  { cat: "saude", nome: "Medicamentos", texto: "Antipulgas, vermífugo e vacina", icone: "cruz" },
  { cat: "acessorios", nome: "Acessórios", texto: "Comedouro, coleira e caminha", icone: "osso" },
];

/* Categorias da loja: cada uma abre as subcategorias na lateral */
const CATEGORIAS = [
  { id: "caes", nome: "Cães", icone: "cao", subs: [
    { id: "racao-caes", nome: "Rações" },
    { id: "petiscos-caes", nome: "Petiscos" },
  ]},
  { id: "gatos", nome: "Gatos", icone: "gato", subs: [
    { id: "racao-gatos", nome: "Rações" },
    { id: "areia", nome: "Areia" },
  ]},
  { id: "passaros", nome: "Pássaros", icone: "passaro", subs: [
    { id: "sementes", nome: "Sementes e misturas" },
  ]},
  { id: "campo", nome: "Campo e criação", icone: "galpao", subs: [
    { id: "aves-criacao", nome: "Aves de criação" },
    { id: "equinos", nome: "Cavalos" },
    { id: "bovinos", nome: "Gado" },
  ]},
  { id: "saude", nome: "Medicamentos", icone: "cruz", subs: [
    { id: "antipulgas", nome: "Antipulgas e carrapatos" },
    { id: "vermifugos", nome: "Vermífugos" },
  ]},
  { id: "acessorios", nome: "Acessórios", icone: "osso", subs: [
    { id: "comedouros", nome: "Comedouros" },
    { id: "coleiras", nome: "Coleiras e guias" },
    { id: "camas", nome: "Camas" },
  ]},
];

/* Produtos de EXEMPLO (protótipo). preco/precoDe em reais ou null = "preço no WhatsApp".
   pack = embalagem ilustrada (tipo: saco, rafia, caixa, pacote, pote, coleira, cama).
   kg = peso do saco, usado pela calculadora de ração pra sugerir o tamanho certo. */
const PRODUCTS = [
  { id: "golden-caes-15", marca: "Golden", nome: "Fórmula Cães Adultos Frango e Arroz", peso: "15 kg", kg: 15, especie: "cao", cat: "caes", sub: "racao-caes", preco: 189.9, precoDe: 209.9, destaque: true, pack: { tipo: "saco", bg: "#0F5B3C", accent: "#E7B53C", txt: "#FFFFFF" } },
  { id: "special-dog-20", marca: "Special Dog", nome: "Cães Adultos Carne", peso: "20 kg", kg: 20, especie: "cao", cat: "caes", sub: "racao-caes", preco: 149.9, destaque: true, pack: { tipo: "saco", bg: "#1C3F94", accent: "#E63B2E", txt: "#FFFFFF" } },
  { id: "premier-caes-15", marca: "Premier", nome: "Cães Adultos Raças Médias Frango", peso: "15 kg", kg: 15, especie: "cao", cat: "caes", sub: "racao-caes", preco: 289.9, pack: { tipo: "saco", bg: "#A8132D", accent: "#FFFFFF", txt: "#FFFFFF" } },
  { id: "quatree-caes-15", marca: "Quatree", nome: "Gourmet Cães Adultos", peso: "15 kg", kg: 15, especie: "cao", cat: "caes", sub: "racao-caes", preco: 159.9, precoDe: 174.9, pack: { tipo: "saco", bg: "#2A2622", accent: "#E8701E", txt: "#FFFFFF" } },
  { id: "pedigree-10", marca: "Pedigree", nome: "Cães Adultos Carne e Vegetais", peso: "10,1 kg", kg: 10, especie: "cao", cat: "caes", sub: "racao-caes", preco: 129.9, pack: { tipo: "saco", bg: "#F2C21B", accent: "#B3122E", txt: "#4A1600" } },
  { id: "magnus-caes-3", marca: "Magnus", nome: "Todo Dia Cães Adultos", peso: "3 kg", kg: 3, especie: "cao", cat: "caes", sub: "racao-caes", preco: 34.9, pack: { tipo: "saco", bg: "#0E4C92", accent: "#F2C230", txt: "#FFFFFF" } },
  { id: "bifinho-500", marca: "Querência", nome: "Bifinho sabor carne", peso: "500 g", cat: "caes", sub: "petiscos-caes", preco: 19.9, pack: { tipo: "pacote", bg: "#8E2B1E", accent: "#F2D13A", txt: "#FFFFFF" } },
  { id: "osso-no", marca: "Querência", nome: "Osso de couro nó", peso: "8 cm", cat: "caes", sub: "petiscos-caes", preco: 7.9, pack: { tipo: "pacote", bg: "#E3CB83", accent: "#7F4A34", txt: "#30271C" } },
  { id: "granplus-gatos-10", marca: "GranPlus", nome: "Gatos Adultos Castrados Salmão", peso: "10,1 kg", kg: 10, especie: "gato", cat: "gatos", sub: "racao-gatos", preco: 169.9, destaque: true, pack: { tipo: "saco", bg: "#5B2C83", accent: "#F2C230", txt: "#FFFFFF" } },
  { id: "golden-gatos-10", marca: "Golden", nome: "Gatos Castrados Frango", peso: "10,1 kg", kg: 10, especie: "gato", cat: "gatos", sub: "racao-gatos", preco: 179.9, pack: { tipo: "saco", bg: "#6A2C70", accent: "#E7B53C", txt: "#FFFFFF" } },
  { id: "whiskas-gatos-3", marca: "Whiskas", nome: "Gatos Adultos Carne", peso: "2,7 kg", kg: 3, especie: "gato", cat: "gatos", sub: "racao-gatos", preco: 49.9, pack: { tipo: "saco", bg: "#4B1D63", accent: "#FFFFFF", txt: "#FFFFFF" } },
  { id: "areia-4", marca: "Pipicat", nome: "Areia higiênica granulada", peso: "4 kg", cat: "gatos", sub: "areia", preco: 18.9, pack: { tipo: "pacote", bg: "#1E73BE", accent: "#FFFFFF", txt: "#FFFFFF" } },
  { id: "alpiste-1", marca: "Querência", nome: "Alpiste selecionado", peso: "1 kg", cat: "passaros", sub: "sementes", preco: 12.9, pack: { tipo: "pacote", bg: "#E3CB83", accent: "#227547", txt: "#30271C" } },
  { id: "calopsita-500", marca: "Querência", nome: "Mistura para calopsita", peso: "500 g", cat: "passaros", sub: "sementes", preco: 9.9, destaque: true, pack: { tipo: "pacote", bg: "#F2D13A", accent: "#227547", txt: "#30271C" } },
  { id: "farinhada-500", marca: "Querência", nome: "Farinhada para canário", peso: "500 g", cat: "passaros", sub: "sementes", preco: 14.9, pack: { tipo: "pacote", bg: "#E2622F", accent: "#FFFFFF", txt: "#FFFFFF" } },
  { id: "postura-25", marca: "Querência", nome: "Ração para galinhas de postura", peso: "25 kg", cat: "campo", sub: "aves-criacao", preco: 94.9, destaque: true, pack: { tipo: "rafia", bg: "#F4F1E8", accent: "#227547", txt: "#30271C" } },
  { id: "milho-25", marca: "Querência", nome: "Milho quebrado", peso: "25 kg", cat: "campo", sub: "aves-criacao", preco: 64.9, pack: { tipo: "rafia", bg: "#F4F1E8", accent: "#E7B53C", txt: "#30271C" } },
  { id: "pintinho-5", marca: "Querência", nome: "Ração inicial para pintinhos", peso: "5 kg", cat: "campo", sub: "aves-criacao", preco: 34.9, pack: { tipo: "rafia", bg: "#F4F1E8", accent: "#E2622F", txt: "#30271C" } },
  { id: "equinos-40", marca: "Querência", nome: "Ração para cavalos", peso: "40 kg", cat: "campo", sub: "equinos", preco: 119.9, pack: { tipo: "rafia", bg: "#F4F1E8", accent: "#7F4A34", txt: "#30271C" } },
  { id: "sal-mineral-25", marca: "Querência", nome: "Sal mineral para bovinos", peso: "25 kg", cat: "campo", sub: "bovinos", preco: null, pack: { tipo: "rafia", bg: "#F4F1E8", accent: "#1C3F94", txt: "#30271C" } },
  { id: "bravecto-10-20", marca: "Bravecto", nome: "Antipulgas e carrapatos cães 10 a 20 kg", peso: "1 comprimido", cat: "saude", sub: "antipulgas", preco: 229.9, pack: { tipo: "caixa", bg: "#0057A8", accent: "#FFFFFF", txt: "#FFFFFF" } },
  { id: "simparic-10-20", marca: "Simparic", nome: "Antipulgas e carrapatos cães 10,1 a 20 kg", peso: "1 comprimido", cat: "saude", sub: "antipulgas", preco: 89.9, pack: { tipo: "caixa", bg: "#E35205", accent: "#FFFFFF", txt: "#FFFFFF" } },
  { id: "nexgard-10-25", marca: "NexGard", nome: "Antipulgas e carrapatos cães 10,1 a 25 kg", peso: "1 tablete", cat: "saude", sub: "antipulgas", preco: 74.9, pack: { tipo: "caixa", bg: "#B8102B", accent: "#FFFFFF", txt: "#FFFFFF" } },
  { id: "drontal-plus", marca: "Drontal Plus", nome: "Vermífugo cães até 10 kg", peso: "2 comprimidos", cat: "saude", sub: "vermifugos", preco: 39.9, pack: { tipo: "caixa", bg: "#00843D", accent: "#FFFFFF", txt: "#FFFFFF" } },
  { id: "comedouro-inox", marca: "Querência", nome: "Comedouro de inox antiderrapante", peso: "900 ml", cat: "acessorios", sub: "comedouros", preco: 24.9, pack: { tipo: "pote", bg: "#E7E2D6", accent: "#227547", txt: "#30271C" } },
  { id: "coleira-guia-m", marca: "Querência", nome: "Coleira com guia ajustável", peso: "Tamanho M", cat: "acessorios", sub: "coleiras", preco: 39.9, pack: { tipo: "coleira", bg: "#E7E2D6", accent: "#E2622F", txt: "#30271C" } },
  { id: "caminha-m", marca: "Querência", nome: "Caminha retangular lavável", peso: "Tamanho M", cat: "acessorios", sub: "camas", preco: 89.9, pack: { tipo: "cama", bg: "#E7E2D6", accent: "#7F4A34", txt: "#30271C" } },
];

/* Calculadora de ração: estimativa pra ração seca premium (energia de manutenção).
   fator = multiplicador sobre 70 × peso^0,75; kcal por grama da ração seca. */
const RACAO = {
  kcalPorGrama: 3.6,
  fatores: {
    cao: { filhote: 2.0, adulto: 1.6, idoso: 1.3 },
    gato: { filhote: 2.5, adulto: 1.2, idoso: 1.1 },
  },
  pesoPadrao: { cao: 12, gato: 4 },
  pesoMax: { cao: 60, gato: 10 },
  sacos: { cao: [3, 10, 15, 20], gato: [1, 3, 10] },
};

/* Avaliações reais do perfil da Agropecuária Querência no Google */
const AVALIACOES = [
  { nome: "Volmir Á.", quando: "há 1 mês", texto: "Possui muita variedade de produtos e atendimento espetacular." },
  { nome: "João G.", quando: "há 2 meses", texto: "Muito boa, tem de tudo e ótimos preços, atendimento muito bom." },
  { nome: "Alberto", quando: "há 4 meses", texto: "Sempre bem atendido, variedade e preço justo!" },
  { nome: "André M.", quando: "há 4 meses", texto: "Bom nos preços e bastante variedade!" },
];

/* As perguntas frequentes ficam direto no index.html (seção #duvidas e o JSON-LD FAQPage),
   porque o Google lê melhor o que já vem no HTML. Mudou uma pergunta, muda nos dois. */
