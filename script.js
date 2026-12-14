// Troca de idioma: o inglês é o padrão e mora no HTML; os demais
// idiomas vêm de strings.js. Os textos originais em inglês são
// guardados na primeira troca, para voltar sem dicionário próprio.
(function () {
  var dicionarios = window.STRINGS || {};
  var botao = document.getElementById("trocaIdioma");
  var rotulo = document.getElementById("trocaIdiomaRotulo");
  var atual = "en";
  var originais = new Map();

  var tipos = [
    ["data-i18n", function (el) { return el.textContent; },
      function (el, valor) { el.textContent = valor; }],
    ["data-i18n-html", function (el) { return el.innerHTML; },
      function (el, valor) { el.innerHTML = valor; }],
    ["data-i18n-aria", function (el) { return el.getAttribute("aria-label"); },
      function (el, valor) { el.setAttribute("aria-label", valor); }],
    ["data-i18n-alt", function (el) { return el.getAttribute("alt"); },
      function (el, valor) { el.setAttribute("alt", valor); }],
    ["data-i18n-content", function (el) { return el.getAttribute("content"); },
      function (el, valor) { el.setAttribute("content", valor); }]
  ];

  function guardarOriginais() {
    tipos.forEach(function (tipo) {
      document.querySelectorAll("[" + tipo[0] + "]").forEach(function (el) {
        if (!originais.has(el)) originais.set(el, {});
        originais.get(el)[tipo[0]] = tipo[1](el);
      });
    });
  }

  function aplicar(idioma) {
    var dicionario = dicionarios[idioma];
    tipos.forEach(function (tipo) {
      document.querySelectorAll("[" + tipo[0] + "]").forEach(function (el) {
        var chave = el.getAttribute(tipo[0]);
        if (dicionario && dicionario[chave] != null) {
          tipo[2](el, dicionario[chave]);
        } else if (originais.has(el)) {
          tipo[2](el, originais.get(el)[tipo[0]]);
        }
      });
    });
    atual = dicionario ? idioma : "en";
    document.documentElement.lang = atual === "pt" ? "pt-BR" : "en";
    if (botao && rotulo) {
      var proximo = atual === "en" ? "pt" : "en";
      rotulo.textContent = proximo === "en" ? "English" : dicionarios.pt.rotulo;
      botao.lang = proximo === "en" ? "en" : "pt-BR";
    }
    document.documentElement.style.visibility = "";
  }

  function lembrar(idioma) {
    try {
      if (idioma === "en") localStorage.removeItem("sockshttp-idioma");
      else localStorage.setItem("sockshttp-idioma", idioma);
    } catch (e) {}
    try {
      var url = new URL(location.href);
      if (idioma === "en") url.searchParams.delete("lang");
      else url.searchParams.set("lang", idioma);
      history.replaceState(null, "", url);
    } catch (e) {}
  }

  guardarOriginais();

  var inicial = null;
  try {
    inicial = new URLSearchParams(location.search).get("lang") ||
      localStorage.getItem("sockshttp-idioma");
  } catch (e) {}
  if (inicial && dicionarios[inicial]) aplicar(inicial);

  if (botao) {
    botao.addEventListener("click", function () {
      var destino = atual === "en" ? "pt" : "en";
      aplicar(destino);
      lembrar(destino);
    });
  }
})();

// Carrossel responsivo de capturas + modal do Bootstrap que amplia.
// O trilho mostra 1 captura no celular, 2 em tela média e 4 no PC
// (ver styles.css); as setas e os pontinhos acompanham quantas estão
// visíveis. Sem JavaScript, o trilho continua rolável e o clique
// abre o arquivo da imagem direto.
(function () {
  var carrossel = document.querySelector("[data-carrossel]");
  var modal = document.getElementById("lightbox");
  if (!carrossel) return;

  var trilho = carrossel.querySelector(".trilho");
  var figuras = Array.prototype.slice.call(trilho.querySelectorAll(".captura-item"));
  var pontos = carrossel.querySelector(".carrossel-pontos");
  var atual = 0;

  function visiveis() {
    return Math.max(1, Math.round(trilho.clientWidth / figuras[0].clientWidth));
  }

  function maximo() {
    return Math.max(0, figuras.length - visiveis());
  }

  function montarPontos() {
    pontos.innerHTML = "";
    for (var i = 0; i <= maximo(); i++) {
      (function (indice) {
        var ponto = document.createElement("button");
        ponto.type = "button";
        ponto.setAttribute("aria-label", (indice + 1) + " / " + (maximo() + 1));
        ponto.addEventListener("click", function () { irPara(indice); });
        pontos.appendChild(ponto);
      })(i);
    }
    atualizarPontos();
  }

  function atualizarPontos() {
    Array.prototype.forEach.call(pontos.children, function (ponto, i) {
      ponto.classList.toggle("ativo", i === atual);
      ponto.setAttribute("aria-current", i === atual ? "true" : "false");
    });
  }

  function irPara(indice) {
    if (indice > maximo()) indice = 0;
    if (indice < 0) indice = maximo();
    atual = indice;
    trilho.scrollTo({
      left: atual * figuras[0].clientWidth,
      behavior: "smooth"
    });
    atualizarPontos();
  }

  carrossel.querySelector(".anterior").addEventListener("click", function () {
    irPara(atual - 1);
  });
  carrossel.querySelector(".proximo").addEventListener("click", function () {
    irPara(atual + 1);
  });

  var rolando = false;
  trilho.addEventListener("scroll", function () {
    if (rolando) return;
    rolando = true;
    requestAnimationFrame(function () {
      atual = Math.min(
        maximo(),
        Math.round(trilho.scrollLeft / figuras[0].clientWidth)
      );
      atualizarPontos();
      rolando = false;
    });
  });

  var redimensionando;
  window.addEventListener("resize", function () {
    clearTimeout(redimensionando);
    redimensionando = setTimeout(function () {
      atual = Math.min(atual, maximo());
      montarPontos();
    }, 150);
  });

  montarPontos();

  if (!modal || typeof bootstrap === "undefined") return;

  var links = figuras.map(function (figura) {
    return figura.querySelector(".ampliar");
  });
  var imagem = document.getElementById("lightboxImagem");
  var titulo = document.getElementById("lightboxTitulo");
  var contador = document.getElementById("lightboxContador");
  var ampliada = 0;

  function mostrar(indice) {
    ampliada = (indice + links.length) % links.length;
    var link = links[ampliada];
    imagem.src = link.getAttribute("href");
    imagem.alt = link.querySelector("img").alt;
    titulo.textContent =
      figuras[ampliada].querySelector("figcaption").textContent;
    contador.textContent = (ampliada + 1) + " / " + links.length;
  }

  links.forEach(function (link, i) {
    link.addEventListener("click", function (evento) {
      evento.preventDefault();
      mostrar(i);
    });
  });

  document.getElementById("lightboxAnterior").addEventListener("click", function () {
    mostrar(ampliada - 1);
  });
  document.getElementById("lightboxProximo").addEventListener("click", function () {
    mostrar(ampliada + 1);
  });
  modal.addEventListener("keydown", function (evento) {
    if (evento.key === "ArrowLeft") mostrar(ampliada - 1);
    if (evento.key === "ArrowRight") mostrar(ampliada + 1);
  });
  modal.addEventListener("hidden.bs.modal", function () {
    irPara(Math.min(ampliada, maximo()));
  });
})();
