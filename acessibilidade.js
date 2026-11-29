// Preferências de acessibilidade usadas em todas as telas.
const painelAcessivel = document.getElementById('ferramentas-acessibilidade');
const mensagemAcessivel = document.getElementById('status-acessibilidade');
const tamanhoTexto = document.getElementById('tamanho-texto');
const contraste = document.getElementById('alto-contraste');
const espacamento = document.getElementById('espacamento-leitura');
const chaveAcessivel = 'biblioinclui-acessibilidade';
const padraoAcessivel = { tamanho: '100', contraste: false, espacamento: false };

function aplicarPreferencias(preferencias) {
  tamanhoTexto.value = ['100', '112', '125', '150'].includes(preferencias.tamanho)
    ? preferencias.tamanho : '100';
  contraste.checked = preferencias.contraste === true;
  espacamento.checked = preferencias.espacamento === true;
  document.documentElement.style.fontSize = tamanhoTexto.value + '%';
  document.body.classList.toggle('alto-contraste', contraste.checked);
  document.body.classList.toggle('espacamento-leitura', espacamento.checked);
}

function salvarPreferencias() {
  const preferencias = {
    tamanho: tamanhoTexto.value,
    contraste: contraste.checked,
    espacamento: espacamento.checked
  };
  aplicarPreferencias(preferencias);
  try {
    localStorage.setItem(chaveAcessivel, JSON.stringify(preferencias));
    mensagemAcessivel.textContent = 'Preferências atualizadas.';
  } catch {
    mensagemAcessivel.textContent = 'Preferências aplicadas nesta visita.';
  }
}

try {
  aplicarPreferencias(JSON.parse(localStorage.getItem(chaveAcessivel)) || padraoAcessivel);
} catch {
  aplicarPreferencias(padraoAcessivel);
}
painelAcessivel.addEventListener('change', salvarPreferencias);
document.getElementById('restaurar-acessibilidade').addEventListener('click', () => {
  aplicarPreferencias(padraoAcessivel);
  salvarPreferencias();
});

// A leitura usa as vozes disponíveis no navegador.
const ouvir = document.getElementById('ouvir-conteudo');
const parar = document.getElementById('parar-leitura');
const voz = window.speechSynthesis;
let leituraAtual = 0;

function encerrarLeitura() {
  leituraAtual++;
  if (voz) voz.cancel();
  parar.disabled = true;
}

ouvir.addEventListener('click', () => {
  if (!voz || !window.SpeechSynthesisUtterance) {
    mensagemAcessivel.textContent = 'A leitura em voz alta não está disponível neste navegador.';
    return;
  }
  encerrarLeitura();
  const tela = document.querySelector('main section:not([hidden])');
  const selecao = window.getSelection();
  const selecionado = selecao && tela.contains(selecao.anchorNode) &&
    tela.contains(selecao.focusNode) ? selecao.toString().trim() : '';
  const texto = selecionado || tela.innerText.trim();
  const partes = texto.match(/.{1,160}(?:\s|$)|\S+/gs) || [];
  const sessao = leituraAtual;
  parar.disabled = false;
  mensagemAcessivel.textContent = 'Leitura em voz alta iniciada.';

  function lerParte(indice) {
    if (sessao !== leituraAtual) return;
    if (indice === partes.length) {
      parar.disabled = true;
      mensagemAcessivel.textContent = 'Leitura concluída.';
      return;
    }
    const fala = new SpeechSynthesisUtterance(partes[indice]);
    fala.lang = 'pt-BR';
    fala.onend = () => lerParte(indice + 1);
    fala.onerror = () => {
      if (sessao === leituraAtual) {
        encerrarLeitura();
        mensagemAcessivel.textContent = 'O navegador não conseguiu reproduzir o texto.';
      }
    };
    voz.speak(fala);
  }

  lerParte(0);
});

parar.addEventListener('click', () => {
  encerrarLeitura();
  ouvir.focus();
  mensagemAcessivel.textContent = 'Leitura interrompida.';
});
window.addEventListener('hashchange', (evento) => {
  if (new URL(evento.newURL).hash !== '#principal') encerrarLeitura();
});

