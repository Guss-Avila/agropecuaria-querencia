/* Agropecuária Querência · main.js
   Só desenha a página a partir do data.js. Sem biblioteca, sem build. */
(function () {
  "use strict";

  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => Array.from(el.querySelectorAll(s));
  const BRL = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
  const reais = (n) => BRL.format(n).replace(/ /g, " ");
  const DIAS = ["Domingo", "Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado"];
  const icone = (id, cls = "") => `<svg class="${cls}" aria-hidden="true"><use href="#i-${id}"/></svg>`;
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

  /* WhatsApp: api.whatsapp.com (o wa.me estraga emoji de 4 bytes) */
  const waUrl = (msg) => `https://api.whatsapp.com/send?phone=${CONFIG.whatsapp}&text=${encodeURIComponent(msg)}`;
  function abrirWa(msg) {
    const url = waUrl(msg);
    const w = window.open(url, "_blank");
    if (w) w.opener = null; else location.href = url;
  }
  function ligarLinksWa(raiz = document) {
    $$("[data-wa]", raiz).forEach((a) => {
      a.href = waUrl(a.dataset.wa || "Olá! Vim pelo site da Querência.");
      a.target = "_blank";
      a.rel = "noopener";
    });
  }

  const guardar = {
    ler(k, padrao) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : padrao; } catch (e) { return padrao; } },
    gravar(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* modo privado */ } },
  };

  let toastTimer;
  function toast(txt) {
    const t = $("[data-toast]");
    t.textContent = txt;
    t.classList.add("on");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove("on"), 2200);
  }

  function grupoUnico(el, cb) {
    el.addEventListener("click", (e) => {
      const b = e.target.closest(".chip"); if (!b || !el.contains(b)) return;
      $$(".chip", el).forEach((c) => c.setAttribute("aria-pressed", String(c === b)));
      cb(b.dataset.valor);
    });
  }

  /* ---------- Horários ---------- */
  const minutos = (hhmm) => { const [h, m] = hhmm.split(":").map(Number); return h * 60 + m; };
  const hhmmTxt = (hhmm) => hhmm.endsWith(":00") ? hhmm.slice(0, 2).replace(/^0/, "") + "h" : hhmm.replace(":", "h").replace(/^0/, "");
  const agoraMin = (d) => d.getHours() * 60 + d.getMinutes();
  const duracao = (min) => { const h = Math.floor(min / 60), m = min % 60; return h ? `${h}h${m ? String(m).padStart(2, "0") : ""}` : `${m} min`; };

  function statusAgora(d = new Date()) {
    const hoje = CONFIG.horarios[d.getDay()] || [];
    const agora = agoraMin(d);
    for (const [a, f] of hoje) {
      if (agora >= minutos(a) && agora < minutos(f)) return { aberto: true, txt: `Aberto agora · fecha às ${hhmmTxt(f)}` };
    }
    for (const [a] of hoje) if (agora < minutos(a)) return { aberto: false, txt: `Fechado agora · abre às ${hhmmTxt(a)}` };
    for (let i = 1; i <= 7; i++) {
      const dia = (d.getDay() + i) % 7;
      const h = CONFIG.horarios[dia] || [];
      if (h.length) return { aberto: false, txt: `Fechado agora · abre ${i === 1 ? "amanhã" : DIAS[dia].toLowerCase()} às ${hhmmTxt(h[0][0])}` };
    }
    return { aberto: false, txt: "Fechado agora" };
  }

  /* Tele-entrega: pedido até o corte (seg a sex) sai no mesmo dia */
  function proximoDiaEntrega(d) {
    for (let i = 1; i <= 7; i++) {
      const dia = (d.getDay() + i) % 7;
      if ((CONFIG.entrega.horarios[dia] || []).length) return { i, dia, nome: i === 1 ? "amanhã" : DIAS[dia].toLowerCase() };
    }
    return { i: 1, dia: 1, nome: "segunda" };
  }
  function entregaAgora(d = new Date()) {
    const dia = d.getDay();
    const agora = agoraMin(d);
    const corte = minutos(CONFIG.entrega.corte);
    const util = dia >= 1 && dia <= 5;
    if (util && agora < corte) {
      const falta = corte - agora;
      const janela = corte - 7 * 60;
      return {
        hoje: true, rot: "Hoje, pedido até 12h",
        grande: falta > 5 * 60 ? "Até 12h" : `Faltam ${duracao(falta)}`,
        txt: "pra receber ainda hoje, no mesmo dia",
        titulo: falta > 5 * 60 ? "Tele-entrega hoje" : `Faltam ${duracao(falta)} pra receber hoje`,
        texto: "Pedido fechado até o meio-dia chega no mesmo dia",
        curto: falta > 5 * 60 ? "Tele-entrega: pediu até 12h, chega hoje" : `Tele-entrega: faltam ${duracao(falta)} pra receber hoje`,
        carrinho: `Pedindo agora, chega hoje. Faltam ${duracao(falta)} pro corte do meio-dia.`,
        progresso: Math.max(6, Math.min(100, (falta / janela) * 100)),
      };
    }
    if (dia === 6 && agora < corte) {
      return {
        hoje: true, rot: "Sábado", grande: "Até 12h", txt: "tem tele-entrega no sábado de manhã",
        titulo: "Sábado tem tele-entrega", texto: "As entregas de sábado vão até o meio-dia",
        curto: "Sábado: tele-entrega até o meio-dia",
        carrinho: "Sábado tem tele-entrega até o meio-dia. A loja confirma o horário no WhatsApp.",
        progresso: Math.max(6, ((corte - agora) / (corte - 7 * 60)) * 100),
      };
    }
    const prox = proximoDiaEntrega(d);
    const nomeCap = prox.nome.charAt(0).toUpperCase() + prox.nome.slice(1);
    const manha = prox.dia === 6 ? "de manhã" : "";
    return {
      hoje: false, rot: "Pedido feito agora", grande: nomeCap, txt: `sai na tele-entrega de ${prox.nome}${manha ? " " + manha : ""}`,
      titulo: `Pedido de agora sai ${prox.nome}`, texto: "Pede hoje e garante a entrega no próximo dia",
      curto: `Tele-entrega: pedido de agora sai ${prox.nome}`,
      carrinho: `Pedido de agora sai na tele-entrega de ${prox.nome}.`,
      progresso: 100,
    };
  }

  function tabelaHorario(el, horarios) {
    const hoje = new Date().getDay();
    const ordem = [1, 2, 3, 4, 5, 6, 0];
    el.insertAdjacentHTML("beforeend", "<tbody>" + ordem.map((d) => {
      const h = horarios[d] || [];
      const txt = h.length ? h.map(([a, f]) => `${hhmmTxt(a)} às ${hhmmTxt(f)}`).join(" e ") : "Fechado";
      return `<tr class="${d === hoje ? "hoje" : ""}"><td>${DIAS[d]}</td><td>${txt}</td></tr>`;
    }).join("") + "</tbody>");
  }

  function iniciarStatus() {
    function atualizar() {
      const s = statusAgora();
      $("[data-status]").textContent = s.txt;
      $("[data-status-dot]").classList.toggle("on", s.aberto);
      const ab = $("[data-aberto]");
      ab.innerHTML = `<span class="dot ${s.aberto ? "on" : ""}"></span>${s.txt}`;
      ab.classList.toggle("on", s.aberto);

      const e = entregaAgora();
      $("[data-entrega-curta]").textContent = e.curto;
      const t = $("[data-ticket]");
      t.classList.toggle("depois", !e.hoje);
      $("[data-ticket-titulo]").textContent = e.titulo;
      $("[data-ticket-texto]").textContent = e.texto;
      const r = $("[data-relogio]");
      r.classList.toggle("depois", !e.hoje);
      $("[data-relogio-rot]").textContent = e.rot;
      $("[data-relogio-grande]").textContent = e.grande;
      $("[data-relogio-txt]").textContent = e.txt;
      $("[data-relogio-barra]").style.width = e.progresso + "%";
      carrinho.avisoEntrega();
    }
    tabelaHorario($("[data-horario]"), CONFIG.horarios);
    tabelaHorario($("[data-horario-entrega]"), CONFIG.entrega.horarios);
    atualizar();
    setInterval(atualizar, 30000);
  }

  /* ---------- Topo e menu ---------- */
  function iniciarTopo() {
    const btn = $(".menu-btn");
    const nav = $("#menu");
    const fechar = () => { nav.classList.remove("aberto"); btn.setAttribute("aria-expanded", "false"); };
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      const abre = !nav.classList.contains("aberto");
      nav.classList.toggle("aberto", abre);
      btn.setAttribute("aria-expanded", String(abre));
    });
    $$("a", nav).forEach((a) => a.addEventListener("click", fechar));
    document.addEventListener("click", (e) => { if (!nav.contains(e.target)) fechar(); });
  }

  /* ---------- Embalagens ilustradas (produto ainda sem foto) ---------- */
  function linhas(txt, max = 15, n = 2) {
    const out = [];
    let atual = "";
    for (const p of txt.split(" ")) {
      if ((atual + " " + p).trim().length > max && atual) { out.push(atual); atual = p; } else atual = (atual + " " + p).trim();
      if (out.length === n) break;
    }
    if (out.length < n && atual) out.push(atual);
    return out.slice(0, n);
  }
  const fonteMarca = (m, larg = 96, max = 16) => Math.min(max, larg / (m.length * 0.62)).toFixed(1);
  const txt = (x, y, s, cor, peso, conteudo, fam = "Nunito, sans-serif") =>
    `<text x="${x}" y="${y}" text-anchor="middle" font-family="${fam}" font-weight="${peso}" font-size="${s}" fill="${cor}">${esc(conteudo)}</text>`;

  function pack(p) {
    const c = p.pack || { tipo: "saco", bg: "#227547", accent: "#E3CB83", txt: "#fff" };
    const nome = linhas(p.nome, 16, 2);
    if (c.tipo === "rafia") {
      const trama = Array.from({ length: 22 }, (_, i) => `<path d="M14 ${22 + i * 5.4}h92" stroke="#D9D3C3" stroke-width="1"/>`).join("");
      return `<svg class="pack" viewBox="0 0 120 150" aria-hidden="true">
        <path d="M14 16h92l4 122a6 6 0 0 1-6 6H16a6 6 0 0 1-6-6Z" fill="${c.bg}"/>${trama}
        <path d="M12 12h96v10H12Z" fill="#E4DECF"/><path d="M14 17h92" stroke="#B9B09C" stroke-width="1.4" stroke-dasharray="3 2.5"/>
        <rect x="20" y="40" width="80" height="62" rx="4" fill="${c.accent}"/>
        ${txt(60, 58, 8.5, "#fff", 900, "QUERÊNCIA", "Alfa Slab One, Georgia, serif")}
        ${nome.map((l, i) => txt(60, 74 + i * 11, 9.4, "#fff", 900, l)).join("")}
        <rect x="38" y="110" width="44" height="18" rx="9" fill="${c.txt}"/>
        ${txt(60, 122.5, 10, "#fff", 900, p.peso)}
      </svg>`;
    }
    if (c.tipo === "caixa") {
      return `<svg class="pack" viewBox="0 0 120 150" aria-hidden="true">
        <path d="M18 34 34 20h72l-16 14Z" fill="${c.bg}" opacity=".75"/>
        <path d="M90 34l16-14v96l-16 14Z" fill="${c.bg}" opacity=".55"/>
        <rect x="14" y="34" width="76" height="96" rx="2" fill="${c.bg}"/>
        <rect x="14" y="58" width="76" height="26" fill="${c.accent}"/>
        ${txt(52, 76, fonteMarca(p.marca, 68, 15), c.bg, 900, p.marca)}
        ${nome.map((l, i) => txt(52, 98 + i * 10, 7.6, c.txt, 800, l)).join("")}
        <circle cx="30" cy="46" r="5" fill="rgba(255,255,255,.35)"/>
        ${txt(52, 125, 7, c.txt, 900, p.peso)}
      </svg>`;
    }
    if (c.tipo === "pacote") {
      const cores = p.sub === "areia" ? ["#B9B4A8", "#D8D3C6", "#9C978B", "#E8E4D8"]
        : p.cat === "passaros" ? ["#C9A64B", "#8C6B2E", "#E6CF8A", "#6B8E3A"] : null;
      const sem = cores
        ? Array.from({ length: 26 }, (_, i) => `<ellipse cx="${36 + ((i * 37) % 48)}" cy="${96 + ((i * 23) % 26)}" rx="2.6" ry="1.6" fill="${cores[i % 4]}"/>`).join("")
        : [[46, 100, -18], [72, 110, 14], [52, 118, 8]].map(([x, y, r]) => `<g transform="translate(${x} ${y}) rotate(${r})"><rect x="-11" y="-2.6" width="22" height="5.2" rx="2.6" fill="#A8683E"/><circle cx="-11" cy="-2.6" r="3" fill="#A8683E"/><circle cx="-11" cy="2.6" r="3" fill="#A8683E"/><circle cx="11" cy="-2.6" r="3" fill="#A8683E"/><circle cx="11" cy="2.6" r="3" fill="#A8683E"/></g>`).join("");
      return `<svg class="pack" viewBox="0 0 120 150" aria-hidden="true">
        <path d="M22 18h76l6 118a6 6 0 0 1-6 6H22a6 6 0 0 1-6-6Z" fill="${c.bg}"/>
        <path d="M22 18h76v10H22Z" fill="rgba(0,0,0,.15)"/><path d="M24 23h72" stroke="rgba(255,255,255,.5)" stroke-width="1.5" stroke-dasharray="2 2"/>
        ${txt(60, 48, fonteMarca(p.marca, 74, 14), c.txt, 900, p.marca, "Alfa Slab One, Georgia, serif")}
        ${nome.map((l, i) => txt(60, 62 + i * 10, 8, c.txt, 800, l)).join("")}
        <rect x="30" y="88" width="60" height="38" rx="8" fill="rgba(255,255,255,.75)"/>${sem}
        ${txt(60, 138, 8, c.txt, 900, p.peso)}
      </svg>`;
    }
    if (c.tipo === "pote") {
      return `<svg class="pack" viewBox="0 0 120 150" aria-hidden="true">
        <ellipse cx="60" cy="110" rx="48" ry="12" fill="rgba(0,0,0,.1)"/>
        <path d="M14 70h92l-10 36a8 8 0 0 1-7.7 6H31.7a8 8 0 0 1-7.7-6Z" fill="#C9CFD3"/>
        <path d="M14 70h92l-2 7H16Z" fill="#E9EDEF"/>
        <ellipse cx="60" cy="70" rx="46" ry="9" fill="#F4F6F7"/><ellipse cx="60" cy="71" rx="36" ry="6" fill="#9AA3A8"/>
        <path d="M24 106h72l-3 6H27Z" fill="${c.accent}"/>
        ${txt(60, 46, 11, c.accent, 900, p.peso)}
      </svg>`;
    }
    if (c.tipo === "coleira") {
      return `<svg class="pack" viewBox="0 0 120 150" aria-hidden="true">
        <circle cx="52" cy="62" r="30" fill="none" stroke="${c.accent}" stroke-width="9"/>
        <rect x="74" y="54" width="12" height="16" rx="3" fill="#B9B9B9"/>
        <path d="M84 62c14 6 18 26 10 44s-6 26 6 34" fill="none" stroke="${c.accent}" stroke-width="6" stroke-linecap="round"/>
        <circle cx="52" cy="96" r="6" fill="#E7B53C"/>
      </svg>`;
    }
    if (c.tipo === "cama") {
      return `<svg class="pack" viewBox="0 0 120 150" aria-hidden="true">
        <rect x="8" y="64" width="104" height="50" rx="16" fill="${c.accent}"/>
        <rect x="20" y="74" width="80" height="30" rx="12" fill="#E3CB83"/>
        <path d="M30 86h60" stroke="#C7A964" stroke-width="2" stroke-dasharray="4 4"/>
        <rect x="8" y="104" width="104" height="10" rx="5" fill="rgba(0,0,0,.18)"/>
      </svg>`;
    }
    // saco de ração
    return `<svg class="pack" viewBox="0 0 120 150" aria-hidden="true">
      <path d="M18 14h84l8 120a8 8 0 0 1-8 9H18a8 8 0 0 1-8-9Z" fill="${c.bg}"/>
      <path d="M18 14h84l1 12H17Z" fill="rgba(0,0,0,.18)"/>
      <rect x="20" y="40" width="80" height="26" rx="6" fill="${c.accent}"/>
      ${txt(60, 58.5, fonteMarca(p.marca, 72, 15), c.bg, 900, p.marca, "Alfa Slab One, Georgia, serif")}
      ${nome.map((l, i) => txt(60, 84 + i * 10.5, 8.2, c.txt, 800, l)).join("")}
      <circle cx="60" cy="120" r="14" fill="rgba(255,255,255,.18)"/>
      ${txt(60, 123.5, p.peso.length > 5 ? 8 : 9.5, c.txt, 900, p.peso)}
    </svg>`;
  }
  const imagemProduto = (p) => p.imagem ? `<img src="${p.imagem}" alt="${esc(p.marca + " " + p.nome + " " + p.peso)}" loading="lazy">` : pack(p);

  /* ---------- Departamentos ---------- */
  function iniciarDeps() {
    const el = $("[data-deps]");
    el.innerHTML = DEPARTAMENTOS.map((d) => `<button class="dep" type="button" data-dep="${d.cat}">
      <span class="dep__ico">${icone(d.icone)}</span><b>${esc(d.nome)}</b><span>${esc(d.texto)}</span></button>`).join("");
    el.addEventListener("click", (e) => { const b = e.target.closest("[data-dep]"); if (b) loja.filtrar(b.dataset.dep, null); });
  }

  /* ---------- Loja ---------- */
  const loja = (function () {
    const est = { cat: null, sub: null, busca: "", ordem: "destaque", racao: null };
    const lista = () => $("[data-cats]");
    const conta = (fn) => PRODUCTS.filter(fn).length;
    const norm = (s) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

    function desenharCats() {
      lista().innerHTML = `<li class="cat"><button class="cat__btn" type="button" data-todos><span class="ico">${icone("paw")}</span>Todos os produtos<span class="n">${PRODUCTS.length}</span></button></li>` +
        CATEGORIAS.map((c) => `<li class="cat">
            <button class="cat__btn" type="button" aria-expanded="false" data-cat="${c.id}">
              <span class="ico">${icone(c.icone)}</span>${esc(c.nome)}<span class="n">${conta((p) => p.cat === c.id)}</span>${icone("chev", "seta")}
            </button>
            <div class="cat__subs"><ul>${c.subs.map((s) => `<li><button class="sub__btn" type="button" data-sub="${s.id}" data-de="${c.id}" tabindex="-1">${esc(s.nome)}<span>${conta((p) => p.sub === s.id)}</span></button></li>`).join("")}</ul></div>
          </li>`).join("");
    }

    function atualizarCats() {
      $("[data-todos]").classList.toggle("ativo", !est.cat && !est.busca && !est.racao);
      $$(".cat", lista()).forEach((li) => {
        const b = $("[data-cat]", li); if (!b) return;
        const aberta = est.cat === b.dataset.cat;
        li.classList.toggle("aberta", aberta);
        b.setAttribute("aria-expanded", String(aberta));
        b.classList.toggle("ativo", aberta && !est.sub);
        $$("[data-sub]", li).forEach((sb) => {
          sb.classList.toggle("ativo", est.sub === sb.dataset.sub);
          if (aberta) sb.removeAttribute("tabindex"); else sb.setAttribute("tabindex", "-1");
        });
      });
    }

    function rolar() { document.getElementById("produtos").scrollIntoView({ behavior: "smooth" }); }
    function filtrar(cat, sub, ir = true) {
      est.cat = cat; est.sub = sub; est.busca = ""; est.racao = null;
      $("#busca-produto").value = "";
      desenhar();
      if (ir) rolar();
    }
    function filtrarRacao(especie, kg) {
      est.cat = especie === "gato" ? "gatos" : "caes"; est.sub = null; est.busca = ""; est.racao = { especie, kg };
      $("#busca-produto").value = "";
      desenhar();
      rolar();
    }

    let primeira = true;
    function desenhar() {
      atualizarCats();
      let itens = PRODUCTS.slice();
      let trilha = "Todos os produtos";
      if (est.busca) {
        const q = norm(est.busca);
        itens = itens.filter((p) => norm(`${p.marca} ${p.nome} ${p.peso} ${p.cat} ${p.sub}`).includes(q));
        trilha = `Busca: “${esc(est.busca)}”`;
      } else if (est.racao) {
        const { especie, kg } = est.racao;
        const daEspecie = itens.filter((p) => p.especie === especie);
        const certos = daEspecie.filter((p) => p.kg === kg);
        itens = certos.length ? certos : daEspecie;
        trilha = `Ração pra ${especie === "gato" ? "gato" : "cachorro"}${certos.length ? ` · saco de ${kg} kg` : ""}`;
      } else if (est.cat) {
        const c = CATEGORIAS.find((x) => x.id === est.cat);
        itens = itens.filter((p) => p.cat === est.cat && (!est.sub || p.sub === est.sub));
        trilha = esc(c.nome) + (est.sub ? ` › ${esc(c.subs.find((s) => s.id === est.sub).nome)}` : "");
      }
      const preco = (p) => (p.preco == null ? Infinity : p.preco);
      if (est.ordem === "menor") itens.sort((a, b) => preco(a) - preco(b));
      if (est.ordem === "maior") itens.sort((a, b) => (b.preco || 0) - (a.preco || 0));
      if (est.ordem === "az") itens.sort((a, b) => (a.marca + a.nome).localeCompare(b.marca + b.nome, "pt-BR"));
      if (est.ordem === "destaque") itens.sort((a, b) => (b.destaque ? 1 : 0) - (a.destaque ? 1 : 0));
      $("[data-trilha]").innerHTML = trilha;
      $("[data-cats-atual]").innerHTML = trilha;
      $("[data-qtd]").textContent = `${itens.length} ${itens.length === 1 ? "produto" : "produtos"}`;
      $("[data-vazio]").hidden = itens.length > 0;
      const grade = $("[data-produtos]");
      grade.innerHTML = itens.map(cartao).join("");
      if (!primeira) $$(".card", grade).forEach((c, i) => { c.style.setProperty("--i", i); c.classList.add("entra"); });
      primeira = false;
    }

    function cartao(p) {
      const off = p.precoDe && p.preco ? Math.round((1 - p.preco / p.precoDe) * 100) : 0;
      return `<article class="card" data-id="${p.id}">
        <div class="card__img">${imagemProduto(p)}${off ? `<span class="card__off">-${off}%</span>` : ""}</div>
        <div class="card__corpo">
          <span class="card__marca">${esc(p.marca)}</span>
          <h3 class="card__nome">${esc(p.nome)}</h3>
          <span class="card__peso">${esc(p.peso)}</span>
          <div class="card__preco">${p.preco != null
            ? `${p.precoDe ? `<s>de ${reais(p.precoDe)}</s>` : ""}<b>${reais(p.preco)}</b>`
            : `<span class="consulta">Preço no WhatsApp</span>`}</div>
          <div class="card__acao">
            <div class="qtd"><button type="button" data-menos aria-label="Diminuir">${icone("minus")}</button><span data-n>1</span><button type="button" data-mais aria-label="Aumentar">${icone("plus")}</button></div>
            <button class="card__add" type="button" data-add>${icone("cart")} Adicionar</button>
          </div>
        </div>
      </article>`;
    }

    function iniciar() {
      desenharCats();
      desenhar();
      const cats = $(".cats");
      const abrirBtn = $("[data-cats-abrir]");
      const fecharMobile = () => { cats.classList.remove("aberto"); abrirBtn.setAttribute("aria-expanded", "false"); };
      lista().addEventListener("click", (e) => {
        const todos = e.target.closest("[data-todos]");
        const cat = e.target.closest("[data-cat]");
        const sub = e.target.closest("[data-sub]");
        if (todos) { filtrar(null, null, false); fecharMobile(); }
        if (cat) {
          const id = cat.dataset.cat;
          if (est.cat === id && !est.sub && !est.racao) { est.cat = null; desenhar(); }
          else filtrar(id, null, false);
        }
        if (sub) { filtrar(sub.dataset.de, sub.dataset.sub, false); fecharMobile(); }
      });
      abrirBtn.addEventListener("click", () => {
        const abre = !cats.classList.contains("aberto");
        cats.classList.toggle("aberto", abre);
        abrirBtn.setAttribute("aria-expanded", String(abre));
      });
      $("[data-ordem]").addEventListener("change", (e) => { est.ordem = e.target.value; desenhar(); });
      const inp = $("#busca-produto");
      let t;
      const buscar = () => { est.busca = inp.value.trim(); est.cat = null; est.sub = null; est.racao = null; desenhar(); };
      inp.addEventListener("input", () => { clearTimeout(t); t = setTimeout(buscar, 220); });
      $("[data-busca]").addEventListener("submit", (e) => { e.preventDefault(); buscar(); rolar(); });
      $("[data-produtos]").addEventListener("click", (e) => {
        const card = e.target.closest(".card"); if (!card) return;
        const n = $("[data-n]", card);
        if (e.target.closest("[data-mais]")) n.textContent = Math.min(99, +n.textContent + 1);
        if (e.target.closest("[data-menos]")) n.textContent = Math.max(1, +n.textContent - 1);
        const add = e.target.closest("[data-add]");
        if (add) {
          carrinho.add(card.dataset.id, +n.textContent);
          n.textContent = "1";
          add.classList.add("ok"); add.innerHTML = `${icone("check")} No carrinho`;
          setTimeout(() => { add.classList.remove("ok"); add.innerHTML = `${icone("cart")} Adicionar`; }, 1400);
        }
      });
    }
    return { iniciar, filtrar, filtrarRacao };
  })();

  /* ---------- Calculadora de ração ---------- */
  function iniciarCalc() {
    const est = { especie: "cao", idade: "adulto", peso: RACAO.pesoPadrao.cao, saco: 15 };
    const peso = $("[data-calc-peso]");
    const sacos = $("[data-calc-saco]");
    const nomeEspecie = () => (est.especie === "gato" ? "gato" : "cachorro");

    function desenharSacos() {
      const lista = RACAO.sacos[est.especie];
      if (!lista.includes(est.saco)) est.saco = est.especie === "gato" ? 10 : 15;
      sacos.innerHTML = lista.map((kg) => `<button type="button" class="chip" aria-pressed="${kg === est.saco}" data-valor="${kg}">${kg} kg</button>`).join("");
    }
    function conta() {
      const kcal = 70 * Math.pow(est.peso, 0.75) * RACAO.fatores[est.especie][est.idade];
      const g = Math.max(10, Math.round(kcal / RACAO.kcalPorGrama / 5) * 5);
      const dias = Math.floor((est.saco * 1000) / g);
      const fim = new Date(Date.now() + dias * 864e5);
      return { g, dias, fim };
    }
    function atualizar() {
      $("[data-calc-peso-txt]").textContent = `${est.peso} kg`;
      const { g, dias, fim } = conta();
      $("[data-calc-dia]").textContent = g >= 1000 ? `${(g / 1000).toFixed(1).replace(".", ",")} kg` : `${g} g`;
      $("[data-calc-dura]").textContent = dias > 365 ? "mais de 1 ano" : `${dias} ${dias === 1 ? "dia" : "dias"}`;
      $("[data-calc-fim]").textContent = fim.toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" });
    }
    grupoUnico($("[data-calc-especie]"), (v) => {
      est.especie = v;
      peso.max = RACAO.pesoMax[v];
      est.peso = RACAO.pesoPadrao[v];
      peso.value = est.peso;
      desenharSacos();
      atualizar();
    });
    grupoUnico($("[data-calc-idade]"), (v) => { est.idade = v; atualizar(); });
    grupoUnico(sacos, (v) => { est.saco = +v; atualizar(); });
    peso.addEventListener("input", () => { est.peso = +peso.value; atualizar(); });
    $("[data-calc-lembrar]").addEventListener("click", () => {
      const { g, fim } = conta();
      const idade = { filhote: "filhote", adulto: "adulto", idoso: "idoso" }[est.idade];
      abrirWa([
        "Olá! Quero o lembrete de ração da Querência 🐾", "",
        `Meu ${nomeEspecie()} ${idade} tem ${est.peso} kg e come mais ou menos ${g} g por dia.`,
        `O saco de ${est.saco} kg deve acabar perto de ${fim.toLocaleDateString("pt-BR")}.`, "",
        "Me avisa uns dias antes pra eu pedir de novo?",
      ].join("\n"));
    });
    $("[data-calc-ver]").addEventListener("click", () => loja.filtrarRacao(est.especie, est.saco));
    desenharSacos();
    atualizar();
  }

  /* ---------- Avaliações ---------- */
  function iniciarAvaliacoes() {
    const total = Object.values(CONFIG.estrelas).reduce((s, n) => s + n, 0);
    $("[data-barras]").innerHTML = [5, 4, 3, 2, 1].map((n) => {
      const q = CONFIG.estrelas[n] || 0;
      return `<div class="barra"><b>${n}</b><i><em style="width:${((q / total) * 100).toFixed(1)}%"></em></i><span>${q}</span></div>`;
    }).join("");
    $("[data-depo]").innerHTML = AVALIACOES.map((a) => `<article>
      <span class="estrelas" aria-label="5 estrelas">${icone("star").repeat(5)}</span>
      <p>“${esc(a.texto)}”</p>
      <footer><span class="av" aria-hidden="true">${esc(a.nome.charAt(0))}</span><div><b>${esc(a.nome)}</b>No Google · ${esc(a.quando)}</div></footer>
    </article>`).join("");
  }

  /* ---------- Carrinho ---------- */
  const carrinho = (function () {
    const CHAVE = "querencia:carrinho:v1";
    let itens = guardar.ler(CHAVE, []).filter((i) => PRODUCTS.some((p) => p.id === i.id));
    let receber = "entrega";
    const prod = (id) => PRODUCTS.find((p) => p.id === id);
    const salvar = () => { guardar.gravar(CHAVE, itens); desenhar(); };

    function add(id, qtd) {
      const it = itens.find((i) => i.id === id);
      if (it) it.qtd = Math.min(99, it.qtd + qtd); else itens.push({ id, qtd });
      salvar();
      $$("[data-contador]").forEach((c) => { c.classList.remove("pula"); void c.offsetWidth; c.classList.add("pula"); });
      const p = prod(id);
      toast(`${qtd}x ${p.marca} ${p.peso} no carrinho`);
    }
    function avisoEntrega() {
      const el = $("[data-aviso-entrega]"); if (!el) return;
      if (receber === "retirada") {
        const s = statusAgora();
        el.className = "aviso-entrega";
        el.textContent = `Retira no galpão do Camboim. ${s.txt}.`;
        return;
      }
      const e = entregaAgora();
      el.className = "aviso-entrega" + (e.hoje ? "" : " depois");
      el.textContent = e.carrinho;
    }
    function desenhar() {
      const total = itens.reduce((s, i) => s + i.qtd, 0);
      $$("[data-contador]").forEach((c) => (c.textContent = total));
      $("[data-gaveta-vazio]").hidden = itens.length > 0;
      $("[data-checkout]").hidden = itens.length === 0;
      $("[data-itens]").innerHTML = itens.map((i) => {
        const p = prod(i.id);
        return `<li class="item" data-id="${p.id}">
          <div class="item__img">${imagemProduto(p)}</div>
          <div><p class="item__nome">${esc(p.marca)} ${esc(p.nome)} · ${esc(p.peso)}</p>
            <p class="item__preco">${p.preco != null ? reais(p.preco * i.qtd) : "Preço no WhatsApp"}</p></div>
          <div class="item__acoes">
            <div class="qtd"><button type="button" data-menos aria-label="Diminuir">${icone("minus")}</button><span>${i.qtd}</span><button type="button" data-mais aria-label="Aumentar">${icone("plus")}</button></div>
            <button type="button" class="item__rem" data-rem>Remover</button>
          </div>
        </li>`;
      }).join("");
      const comPreco = itens.filter((i) => prod(i.id).preco != null);
      const sub = comPreco.reduce((s, i) => s + prod(i.id).preco * i.qtd, 0);
      const semPreco = itens.length - comPreco.length;
      $("[data-totais]").innerHTML = `<div><span>Subtotal</span><b>${reais(sub)}</b></div>` +
        (semPreco ? `<small>+ ${semPreco} ${semPreco === 1 ? "item" : "itens"} com preço confirmado no WhatsApp</small>` : "") +
        `<small>Tele-entrega e valor final confirmados pela loja.</small>`;
      avisoEntrega();
    }
    function mensagem(f) {
      const linhasPedido = itens.map((i) => {
        const p = prod(i.id);
        return `• ${i.qtd}x ${p.marca} ${p.nome} (${p.peso})${p.preco != null ? `: ${reais(p.preco * i.qtd)}` : ": preço a confirmar"}`;
      });
      const sub = itens.reduce((s, i) => s + (prod(i.id).preco || 0) * i.qtd, 0);
      const agora = new Date().toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
      const e = entregaAgora();
      return [
        "*Pedido pelo site · Agropecuária Querência* 🐾", "", ...linhasPedido, "",
        `*Subtotal:* ${reais(sub)}${itens.some((i) => prod(i.id).preco == null) ? " + itens a confirmar" : ""}`,
        `*Nome:* ${f.nome}`,
        f.receber === "entrega" ? `*Recebimento:* Tele-entrega (pedido às ${agora}${e.hoje ? ", pra hoje" : ""})` : "*Recebimento:* Retiro na loja",
        f.receber === "entrega" ? `*Endereço:* ${f.endereco}` : null,
        `*Pagamento:* ${f.pagamento}`,
        f.obs ? `*Obs.:* ${f.obs}` : null, "",
        "Pode confirmar o estoque e o valor final? Obrigado!",
      ].filter((l) => l !== null).join("\n");
    }
    function abrir() {
      $("[data-gaveta]").classList.add("on");
      $("[data-gaveta-fundo]").classList.add("on");
      $("[data-gaveta]").setAttribute("aria-hidden", "false");
      document.body.style.overflow = "hidden";
      setTimeout(() => $(".gaveta__fechar").focus(), 50);
    }
    function fechar() {
      $("[data-gaveta]").classList.remove("on");
      $("[data-gaveta-fundo]").classList.remove("on");
      $("[data-gaveta]").setAttribute("aria-hidden", "true");
      document.body.style.overflow = "";
    }
    function iniciar() {
      desenhar();
      $$("[data-abrir-carrinho]").forEach((b) => b.addEventListener("click", abrir));
      $$("[data-fechar-carrinho]").forEach((b) => b.addEventListener("click", fechar));
      $("[data-gaveta-fundo]").addEventListener("click", fechar);
      document.addEventListener("keydown", (e) => { if (e.key === "Escape") fechar(); });
      $("[data-itens]").addEventListener("click", (e) => {
        const li = e.target.closest(".item"); if (!li) return;
        const it = itens.find((i) => i.id === li.dataset.id);
        if (e.target.closest("[data-mais]")) it.qtd = Math.min(99, it.qtd + 1);
        if (e.target.closest("[data-menos]")) it.qtd = Math.max(1, it.qtd - 1);
        if (e.target.closest("[data-rem]")) itens = itens.filter((i) => i !== it);
        salvar();
      });
      const form = $("[data-checkout]");
      const cliente = guardar.ler("querencia:cliente:v1", {});
      if (cliente.nome) form.nome.value = cliente.nome;
      if (cliente.endereco) form.endereco.value = cliente.endereco;
      $("[data-pagamento]").innerHTML = CONFIG.pagamentos.map((p) => `<option>${esc(p)}</option>`).join("");
      grupoUnico($("[data-receber]"), (v) => { receber = v; $("[data-entrega]").hidden = v !== "entrega"; avisoEntrega(); });
      form.addEventListener("submit", (e) => {
        e.preventDefault();
        const f = { nome: form.nome.value.trim(), endereco: form.endereco.value.trim(), pagamento: form.pagamento.value, obs: form.obs.value.trim(), receber };
        const erro = $("[data-erro]");
        const falta = !f.nome ? "Coloca o seu nome pra loja saber quem é." : (receber === "entrega" && !f.endereco ? "Coloca o endereço pra tele-entrega." : "");
        erro.hidden = !falta; erro.textContent = falta;
        if (falta) return;
        guardar.gravar("querencia:cliente:v1", { nome: f.nome, endereco: f.endereco });
        abrirWa(mensagem(f));
      });
    }
    return { iniciar, add, avisoEntrega };
  })();

  /* ---------- Revelar ao rolar ---------- */
  function iniciarRevela() {
    const alvos = $$(".deps__grade, .relogio, .calc, .depo, .faq__lista, .chegar__in, .nome__in");
    if (!("IntersectionObserver" in window)) return;
    alvos.forEach((el) => el.classList.add("revela"));
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("visto"); io.unobserve(e.target); } }), { rootMargin: "0px 0px -8% 0px" });
    alvos.forEach((el) => io.observe(el));
  }

  document.addEventListener("DOMContentLoaded", () => {
    $("[data-ano]").textContent = new Date().getFullYear();
    iniciarTopo();
    iniciarDeps();
    loja.iniciar();
    carrinho.iniciar();
    iniciarStatus();
    iniciarCalc();
    iniciarAvaliacoes();
    iniciarRevela();
    ligarLinksWa();
  });
})();
