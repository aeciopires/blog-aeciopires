/*
  Vídeos do YouTube sem o script de terceiros (youtube.com/iframe_api).

  O lite-youtube-embed do Blowfish tem três modos. No computador (Chrome, Firefox, Edge), o clique
  cria um iframe do youtube-nocookie.com. No celular e no Safari, ele antes baixa o script
  https://www.youtube.com/iframe_api, que a CSP do blog bloqueia (script-src): o botão some e o
  vídeo nunca abre. No iPhone/iPad, ainda carrega um iframe do youtube.com antes do toque.
  Aqui os três modos passam a usar o iframe do youtube-nocookie.com, criado só no clique, como
  diz a página Privacidade. A CSP não muda.

  Carregado sem async/defer, logo depois do script do tema e só nas páginas com vídeo: precisa
  rodar antes de o navegador montar o primeiro <lite-youtube>.
  Se o tema mudar os nomes dos métodos, nada é alterado: revisar a cada atualização do Blowfish.
*/
(function () {
  "use strict";

  var Video = window.customElements && customElements.get("lite-youtube");
  var proto = Video && Video.prototype;
  if (!proto || !proto.createBasicIframe || !proto.addYTPlayerIframe || !proto.prepareYTPlayerIframe) {
    return;
  }

  // iPhone e iPad: nada é carregado antes do toque.
  proto.prepareYTPlayerIframe = function () {
    this.playbackMode = "basic";
  };

  // Android e Safari do macOS: o mesmo iframe do modo do computador.
  proto.addYTPlayerIframe = async function () {
    var iframe = this.createBasicIframe();
    this.append(iframe);
    iframe.focus();
  };
})();
