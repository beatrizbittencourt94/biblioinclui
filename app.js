const $ = (id) => document.getElementById(id);
const chave = 'biblioinclui-v1';

const exemplo = {
  livros: [
    { id: 'l1', titulo: 'Bibliotecas para todas as pessoas', autor: 'Equipe BiblioInclui', edicao: 'Edição demonstrativa', capitulos: [{ id: 'c1', titulo: 'Acolhimento na biblioteca' }, { id: 'c2', titulo: 'Organização do acervo' }] },
    { id: 'l2', titulo: 'Introdução à leitura digital', autor: 'Equipe BiblioInclui', edicao: 'Edição demonstrativa', capitulos: [{ id: 'c3', titulo: 'Navegação por títulos' }] }
  ],
  versoes: [
    { id: 'v1', material: 'c1', aprovada: true, html: '<p>O acolhimento começa quando a pessoa consegue localizar os serviços da biblioteca com autonomia.</p><h2>Atendimento e orientação</h2><p>Ofereça informações claras sobre empréstimos, espaços de leitura e canais de atendimento.</p>' },
    { id: 'v2', material: 'l2', aprovada: true, html: '<p>Este livro demonstrativo apresenta formas de navegar em textos digitais.</p><h2>Navegação por títulos</h2><p>Os títulos ajudam a localizar seções e a compreender a estrutura do texto.</p>' }
  ],
  pedidos: []
};

let dados;
try {
  dados = JSON.parse(localStorage.getItem(chave)) || exemplo;
} catch {
  dados = exemplo;
}

function avisar(texto) {
  $('mensagem').textContent = texto;
}

function salvar(novosDados, texto) {
  try {
    localStorage.setItem(chave, JSON.stringify(novosDados));
  } catch {
    avisar('Não foi possível salvar neste navegador. Verifique o espaço e as permissões.');
    return false;
  }
  dados = novosDados;
  atualizar();
  avisar(texto);
  return true;
}

function elemento(tipo, texto, classe) {
  const item = document.createElement(tipo);
  if (texto) item.textContent = texto;
  if (classe) item.className = classe;
  return item;
}
function botao(texto, acao, classe) {
  const item = elemento('button', texto, classe);
  item.type = 'button';
  item.addEventListener('click', acao);
  return item;
}
function link(texto, destino, classe) {
  const item = elemento('a', texto, classe);
  item.href = destino;
  return item;
}
function materiais() {
  return dados.livros.flatMap((livro) => [
    { id: livro.id, titulo: livro.titulo, nome: livro.titulo + ' · ' + livro.edicao },
    ...livro.capitulos.map((capitulo) => ({
      ...capitulo, nome: livro.titulo + ' · ' + livro.edicao + ' / ' + capitulo.titulo
    }))
  ]);
}
function nomeMaterial(id) {
  return materiais().find((material) => material.id === id)?.nome || 'Material';
}
function versaoDisponivel(id) {
  return dados.versoes.findLast((versao) => versao.material === id && versao.aprovada);
}
function hoje() {
  const data = new Date();
  return [data.getFullYear(), String(data.getMonth() + 1).padStart(2, '0'), String(data.getDate()).padStart(2, '0')].join('-');
}
function dataBr(data) {
  return data.split('-').reverse().join('/');
}
function novoId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}
function normalizar(texto) {
  return texto.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
}
function preencher(select, opcoes) {
  const anterior = select.value;
  select.replaceChildren(new Option('Selecione uma opção', ''));
  for (const opcao of opcoes) select.add(new Option(opcao.nome, opcao.id));
  if (opcoes.some((opcao) => opcao.id === anterior)) select.value = anterior;
}
function irPara(destino) {
  if (location.hash === '#' + destino) navegar();
  else location.hash = destino;
}
function solicitar(id) {
  $('form-pedido').elements.material.value = id;
  irPara('pedidos');
}
function acoesMaterial(id, titulo) {
  const acoes = elemento('div', '', 'acoes');
  const versao = versaoDisponivel(id);
  if (versao) {
    const abrir = link('Ler', '#leitura/' + versao.id, 'botao secundario');
    abrir.setAttribute('aria-label', 'Ler: ' + titulo);
    acoes.append(abrir);
  }
  const pedir = botao('Solicitar', () => solicitar(id), 'secundario');
  pedir.setAttribute('aria-label', 'Solicitar: ' + titulo);
  acoes.append(pedir);
  return acoes;
}

function renderCatalogo() {
  const termo = normalizar($('termo').value);
  const lista = $('livros');
  lista.replaceChildren();
  let total = 0;
  for (const livro of dados.livros) {
    const textoLivro = normalizar(livro.titulo + ' ' + livro.autor + ' ' + livro.edicao);
    const capitulos = textoLivro.includes(termo) ? livro.capitulos :
      livro.capitulos.filter((capitulo) => normalizar(capitulo.titulo).includes(termo));
    if (!textoLivro.includes(termo) && capitulos.length === 0) continue;

    total++;
    const card = elemento('article', '', 'livro');
    const status = versaoDisponivel(livro.id);
    card.append(elemento('h3', livro.titulo), elemento('p', livro.autor + ' · ' + livro.edicao, 'meta'),
      elemento('div', status ? 'Livro disponível' : 'Livro sob solicitação', status ? 'selo disponivel' : 'selo'),
      acoesMaterial(livro.id, livro.titulo));
    const itens = elemento('ul');
    for (const capitulo of capitulos) {
      const item = elemento('li');
      const disponivel = versaoDisponivel(capitulo.id);
      item.append(elemento('strong', capitulo.titulo),
        elemento('span', disponivel ? 'Capítulo disponível' : 'Capítulo sob solicitação', disponivel ? 'selo disponivel' : 'selo'),
        acoesMaterial(capitulo.id, capitulo.titulo));
      itens.append(item);
    }
    card.append(itens);
    lista.append(card);
  }
  $('resultado').textContent = total === 1 ? '1 livro encontrado' : total + ' livros encontrados';
  if (!total) lista.append(elemento('p', 'Nenhum livro ou capítulo corresponde à busca.'));
}

function renderPedidos() {
  const lista = $('lista-pedidos');
  const fila = $('fila');
  lista.replaceChildren();
  fila.replaceChildren();
  const ordenados = [...dados.pedidos].sort((a, b) => a.prazo.localeCompare(b.prazo));
  for (const pedido of ordenados) {
    const card = elemento('article', '', 'registro');
    const entregue = Boolean(pedido.entrega);
    const status = entregue ? 'Entregue em ' + dataBr(pedido.entrega) :
      pedido.prazo < hoje() ? 'Prazo vencido' : 'Aguardando atendimento';
    card.append(elemento('h3', nomeMaterial(pedido.material)), elemento('p', 'Prazo: ' + dataBr(pedido.prazo)), elemento('p', status));
    const aluno = card.cloneNode(true);
    if (entregue) aluno.append(link('Abrir material entregue', '#leitura/' + pedido.versao, 'botao'));
    lista.append(aluno);
    if (!entregue) {
      const versao = versaoDisponivel(pedido.material);
      if (versao) {
        const confirmar = elemento('label');
        const caixa = elemento('input');
        caixa.type = 'checkbox';
        caixa.className = 'confirmacao';
        confirmar.append(caixa, ' O uso desta versão está autorizado para o pedido');
        card.append(confirmar, botao('Registrar entrega', () => {
          if (!caixa.checked) {
            avisar('Confirme a autorização de uso antes de registrar a entrega.');
            caixa.focus();
            return;
          }
          const pedidos = dados.pedidos.map((item) => item.id === pedido.id ?
            { ...item, entrega: hoje(), versao: versao.id } : item);
          if (salvar({ ...dados, pedidos }, 'Entrega registrada. O material está na área de solicitações.')) focarTitulo();
        }));
      } else {
        card.append(elemento('p', 'Aguardando uma versão acessível aprovada.'));
      }
      fila.append(card);
    }
  }
  if (!lista.children.length) lista.append(elemento('p', 'Nenhum pedido registrado.'));
  if (!fila.children.length) fila.append(elemento('p', 'Nenhum pedido pendente.'));
  const entregues = ordenados.filter((pedido) => pedido.entrega);
  const pontuais = entregues.filter((pedido) => pedido.entrega <= pedido.prazo);
  $('indicadores').replaceChildren(elemento('p', 'Pendentes: ' + (ordenados.length - entregues.length)), elemento('p', 'Entregues: ' + entregues.length), elemento('p', 'Entregues no prazo: ' + pontuais.length));
}

function renderRevisao() {
  const painel = $('revisao');
  painel.replaceChildren();
  for (const versao of dados.versoes.filter((item) => !item.aprovada)) {
    const card = elemento('article', '', 'registro');
    card.append(elemento('h3', nomeMaterial(versao.material)), link('Prévia para revisão', '#leitura/' + versao.id, 'botao secundario'));
    const label = elemento('label');
    const caixa = elemento('input');
    caixa.type = 'checkbox';
    caixa.className = 'confirmacao';
    label.append(caixa, ' Revisei a ordem de leitura, os títulos, a navegação por teclado e as alternativas textuais.');
    card.append(label, botao('Aprovar versão', () => {
      if (!caixa.checked) {
        avisar('Confirme a revisão de acessibilidade antes de aprovar.');
        caixa.focus();
        return;
      }
      const versoes = dados.versoes.map((item) => item.id === versao.id ? { ...item, aprovada: true } : item);
      if (salvar({ ...dados, versoes }, 'Versão aprovada e disponível no catálogo.')) focarTitulo();
    }));
    painel.append(card);
  }
  if (!painel.children.length) painel.append(elemento('p', 'Nenhum material aguardando revisão.'));
}

// Mostra apenas texto e estrutura editorial do HTML enviado.
function leituraSegura(html) {
  const documento = new DOMParser().parseFromString(html, 'text/html');
  const permitidos = new Set(['P','H1','H2','H3','H4','H5','H6','UL','OL','LI','DL','DT','DD','STRONG','B','EM','I','BLOCKQUOTE','PRE','CODE','BR','HR','TABLE','CAPTION','THEAD','TBODY','TFOOT','TR','TH','TD','FIGURE','FIGCAPTION']);
  const ignorados = new Set(['SCRIPT','STYLE','IFRAME','OBJECT','EMBED','SVG','MATH','NOSCRIPT','TEMPLATE','FORM']);
  function copiar(origem, destino) {
    for (const no of origem.childNodes) {
      if (no.nodeType === Node.TEXT_NODE) {
        destino.append(document.createTextNode(no.textContent));
      } else if (no.nodeType === Node.ELEMENT_NODE && !ignorados.has(no.tagName)) {
        if (no.tagName === 'IMG') {
          if (no.getAttribute('alt')) destino.append(document.createTextNode(' ' + no.getAttribute('alt') + ' '));
          continue;
        }
        const titulo = /^H[1-6]$/.test(no.tagName);
        const novo = permitidos.has(no.tagName) ? elemento(titulo ? 'h' + Math.min(6, Number(no.tagName[1]) + 1) : no.tagName.toLowerCase()) : destino;
        for (const atributo of ['lang', 'dir', 'scope', 'rowspan', 'colspan']) {
          if (novo !== destino && no.hasAttribute(atributo)) novo.setAttribute(atributo, no.getAttribute(atributo));
        }
        copiar(no, novo);
        if (novo !== destino) destino.append(novo);
      }
    }
  }
  const artigo = elemento('article');
  copiar(documento.body, artigo);
  return artigo;
}

function atualizar() {
  preencher($('form-capitulo').elements.livro, dados.livros.map((livro) => ({ id: livro.id, nome: livro.titulo + ' · ' + livro.edicao })));
  preencher($('form-pedido').elements.material, materiais());
  preencher($('form-versao').elements.material, materiais());
  renderCatalogo();
  renderPedidos();
  renderRevisao();
}

function focarTitulo() {
  const titulo = document.querySelector('main section:not([hidden]) h1');
  titulo.focus();
}
function navegar(focar = true) {
  const [rota, id] = location.hash.slice(1).split('/');
  const pagina = ['pedidos', 'biblioteca', 'leitura'].includes(rota) ? rota : 'catalogo';
  for (const secao of document.querySelectorAll('main section')) secao.hidden = secao.id !== pagina;
  document.querySelectorAll('nav a').forEach((item) => {
    if (item.hash === '#' + pagina) item.setAttribute('aria-current', 'page');
    else item.removeAttribute('aria-current');
  });
  if (pagina === 'leitura') {
    const versao = dados.versoes.find((item) => item.id === id);
    $('titulo-leitura').textContent = versao ? nomeMaterial(versao.material) : 'Leitura acessível';
    $('conteudo-leitura').replaceChildren(versao ? leituraSegura(versao.html) : elemento('p', 'Material não encontrado.'));
    if (versao && !versao.aprovada) $('conteudo-leitura').prepend(elemento('p', 'Prévia para revisão da biblioteca.'));
  }
  if (focar) focarTitulo();
}

$('busca').addEventListener('submit', (evento) => {
  evento.preventDefault();
  renderCatalogo();
});
$('termo').addEventListener('input', renderCatalogo);
$('form-pedido').elements.prazo.min = hoje();

$('form-pedido').addEventListener('submit', (evento) => {
  evento.preventDefault();
  const form = evento.currentTarget;
  const campos = new FormData(form);
  const prazo = campos.get('prazo');
  if (prazo < hoje()) return avisar('Escolha uma data a partir de hoje.');
  const pedido = { id: novoId(), material: campos.get('material'), prazo };
  if (salvar({ ...dados, pedidos: [...dados.pedidos, pedido] }, 'Solicitação registrada.')) form.reset();
});
$('form-livro').addEventListener('submit', (evento) => {
  evento.preventDefault();
  const form = evento.currentTarget;
  const campos = new FormData(form);
  const livro = { id: novoId(), titulo: campos.get('titulo').trim(), autor: campos.get('autor').trim(), edicao: campos.get('edicao').trim(), capitulos: [] };
  if (!livro.titulo || !livro.autor || !livro.edicao) return avisar('Preencha título, autoria e edição.');
  if (salvar({ ...dados, livros: [...dados.livros, livro] }, 'Livro cadastrado.')) form.reset();
});
$('form-capitulo').addEventListener('submit', (evento) => {
  evento.preventDefault();
  const form = evento.currentTarget;
  const campos = new FormData(form);
  const titulo = campos.get('titulo').trim();
  if (!titulo) return avisar('Informe o título do capítulo.');
  const livros = dados.livros.map((livro) => livro.id === campos.get('livro') ?
    { ...livro, capitulos: [...livro.capitulos, { id: novoId(), titulo }] } : livro);
  if (salvar({ ...dados, livros }, 'Capítulo cadastrado.')) form.reset();
});
$('form-versao').addEventListener('submit', async (evento) => {
  evento.preventDefault();
  const form = evento.currentTarget;
  const campos = new FormData(form);
  const arquivo = campos.get('arquivo');
  if (!/\.html?$/i.test(arquivo.name) || arquivo.size > 256 * 1024) return avisar('Escolha um arquivo HTML de até 256 KB.');
  const enviar = form.querySelector('button');
  enviar.disabled = true;
  try {
    const html = await arquivo.text();
    if (!leituraSegura(html).textContent.trim()) return avisar('O arquivo precisa conter texto para leitura.');
    const versao = { id: novoId(), material: campos.get('material'), html, aprovada: false };
    if (salvar({ ...dados, versoes: [...dados.versoes, versao] }, 'Arquivo enviado para revisão.')) form.reset();
  } catch {
    avisar('Não foi possível ler o arquivo.');
  } finally {
    enviar.disabled = false;
    if (!$('biblioteca').hidden) enviar.focus();
  }
});
window.addEventListener('hashchange', () => {
  if (location.hash === '#principal') return;
  $('mensagem').textContent = '';
  navegar();
});
atualizar();
navegar(false);

