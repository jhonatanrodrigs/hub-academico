const $ = (seletor) => document.querySelector(seletor);

// Quem está usando e o curso aberto (o navegador lembra os dois)
let usuarioAtual = Number(localStorage.getItem('usuario'));
let cursoAtual = 0;
let usuarios = [];
let cursos = [];
let disciplinas = [];
let hoje = ''; // data de Brasília, vinda da API

// ---------- conversa com a API ----------

// Uma única função para falar com a API
async function api(caminho, metodo = 'GET', corpo) {
  const resposta = await fetch(`/api/${caminho}`, {
    method: metodo,
    headers: { 'Content-Type': 'application/json' },
    body: corpo === undefined ? undefined : JSON.stringify(corpo),
  });
  if (!resposta.ok) {
    const erro = await resposta.json().catch(() => ({}));
    throw new Error(erro.errors ? 'Confira os campos preenchidos.' : erro.title ?? `Erro ${resposta.status}`);
  }
  return resposta.status === 204 ? null : resposta.json();
}

// Aviso flutuante: aparece mesmo com a página rolada
let tempoDoAviso;
function avisar(mensagem) {
  $('#aviso span').textContent = mensagem;
  $('#aviso').hidden = false;
  clearTimeout(tempoDoAviso);
  tempoDoAviso = setTimeout(fecharAviso, 8000);
}
function fecharAviso() {
  $('#aviso').hidden = true;
}

// Executa uma ação e depois recarrega só o que ela mudou
async function executar(acao, ...recarregar) {
  try {
    fecharAviso();
    await acao();
    for (const carregar of recarregar) await carregar();
    return true;
  } catch (erro) {
    avisar(erro.message);
    return false;
  }
}

// Trava o botão enquanto salva: um duplo clique não cadastra duas vezes
async function travando(botao, tarefa) {
  if (botao.disabled) return;
  botao.disabled = true;
  try {
    await tarefa();
  } finally {
    botao.disabled = false;
  }
}

// ---------- peças da tela ----------

// textContent evita que o texto digitado vire HTML
// "detalhe" é a linha menor que fica embaixo do texto
function item(texto, classe = '', detalhe = '') {
  const li = document.createElement('li');
  li.className = classe;
  const span = document.createElement('span');
  span.textContent = texto;
  if (detalhe) {
    const menor = document.createElement('small');
    menor.textContent = detalhe;
    span.append(menor);
  }
  li.append(span);
  return li;
}

// Desenhos dos botões pequenos
const icones = {
  editar: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16zM13 7l4 4"/></svg>',
  excluir: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/></svg>',
};

// Botão no fim de uma linha
function botaoDaLinha(li, rotulo, acao, classe = '', dica = '') {
  const botao = document.createElement('button');
  botao.type = 'button';
  if (icones[rotulo]) botao.innerHTML = icones[rotulo];
  else botao.textContent = rotulo;
  botao.className = classe;
  if (dica) {
    botao.title = dica;
    botao.setAttribute('aria-label', dica);
  }
  botao.onclick = () => acao(botao);
  li.append(botao);
  return li;
}

// "Excluir" com confirmação; "extra" avisa o que mais será apagado
function comExcluir(li, nome, rota, recarregar, extra = '') {
  return botaoDaLinha(li, 'excluir', () => confirmar(
    'Excluir item?',
    `"${nome}" será excluído e não dá para desfazer. ${extra}`,
    () => executar(() => api(rota, 'DELETE'), recarregar)), 'icone excluir', `Excluir ${nome}`);
}

// Modal de confirmação antes de excluir
function confirmar(titulo, mensagem, aoConfirmar) {
  const modal = document.createElement('dialog');
  modal.id = 'modal-excluir';
  modal.innerHTML = `
    <h2></h2>
    <p></p>
    <form method="dialog">
      <button class="secundario" autofocus>Cancelar</button>
      <button value="sim" class="perigo">Excluir</button>
    </form>`;
  modal.querySelector('h2').textContent = titulo;
  modal.querySelector('p').textContent = mensagem;
  modal.addEventListener('close', () => {
    modal.remove();
    if (modal.returnValue === 'sim') aoConfirmar();
  });
  document.body.append(modal);
  modal.showModal();
}

function preencher(seletor, itens, vazio) {
  $(seletor).replaceChildren(...(itens.length ? itens : [item(vazio, 'vazio')]));
}

const dataBr = (iso) => iso.split('-').reverse().join('/');

// Uma cor para cada disciplina (sem vermelho, amarelo e verde)
const cores = ['#1d4ed8', '#7e22ce', '#c026a3', '#8b4513', '#0891b2', '#475569', '#172554', '#ea580c', '#ec4899', '#818cf8'];
const corDe = (nome) => cores[disciplinas.findIndex((d) => d.nome === nome) % cores.length];
function colorido(li, nome) {
  li.style.borderLeft = `6px solid ${corDe(nome)}`;
  li.style.paddingLeft = '.6rem';
  return li;
}

// Um bloco por disciplina, que abre e fecha
const abertos = {}; // lembra qual estava aberto em cada card

function bloco(card, nome, info, urgente, conteudo) {
  const detalhes = document.createElement('details');
  detalhes.style.borderColor = corDe(nome);
  if (urgente) {
    detalhes.open = true; // o que está perto já vem aberto
  } else {
    detalhes.name = card; // abrir um fecha o outro
    detalhes.open = abertos[card] === nome;
    detalhes.ontoggle = () => {
      if (detalhes.open) abertos[card] = nome;
      else if (abertos[card] === nome) abertos[card] = null;
    };
  }

  const titulo = document.createElement('summary');
  const texto = document.createElement('span');
  texto.textContent = nome;
  const detalhe = document.createElement('small');
  detalhe.textContent = info;
  detalhe.className = urgente ? 'urgente' : '';
  titulo.append(texto, detalhe);

  const lista = document.createElement('ul');
  lista.append(...conteudo);
  detalhes.append(titulo, lista);

  const li = document.createElement('li');
  li.className = 'bloco';
  li.append(detalhes);
  return li;
}

// ---------- provas e faltas ----------

const emQuantoTempo = (dias) => dias === 0 ? 'hoje' : dias === 1 ? 'amanhã' : `em ${dias} dias`;

function linhaProva(a) {
  const li = item(a.titulo, a.diasRestantes <= 3 ? 'urgente' : '',
    `${dataBr(a.data)} (${emQuantoTempo(a.diasRestantes)})`);
  const etiqueta = document.createElement('span');
  etiqueta.textContent = a.dificuldade;
  etiqueta.className = `etiqueta ${{ 'Fácil': 'facil', 'Média': 'media', 'Difícil': 'dificil' }[a.dificuldade]}`;
  li.append(etiqueta);
  botaoDaLinha(li, 'editar', () => editarAvaliacao(a), 'icone', `Editar ${a.titulo}`);
  return comExcluir(li, a.titulo, `avaliacoes/${a.id}`, carregarProvas);
}

// As avaliações já chegam ordenadas pela data: a disciplina mais próxima vem primeiro
function desenharProvas(avaliacoes) {
  mostrarProximaAvaliacao(avaliacoes[0]);
  const nomes = [...new Set(avaliacoes.map((a) => a.disciplina))];
  preencher('#avaliacoes', nomes.map((nome) => {
    const dela = avaliacoes.filter((a) => a.disciplina === nome);
    const conteudo = [['Prova', 'Provas'], ['Trabalho', 'Trabalhos']].flatMap(([tipo, rotulo]) => {
      const doTipo = dela.filter((a) => a.tipo === tipo);
      if (!doTipo.length) return [];
      const subtitulo = document.createElement('li');
      subtitulo.className = `tipo ${tipo.toLowerCase()}`;
      subtitulo.textContent = rotulo;
      return [subtitulo, ...doTipo.map(linhaProva)];
    });
    const dias = dela[0].diasRestantes;
    return bloco('provas', nome, emQuantoTempo(dias), dias <= 3, conteudo);
  }), 'Nenhuma prova ou trabalho marcado.');
}

function desenharFaltas(faltas) {
  const blocos = disciplinas.flatMap((d) => {
    const dela = faltas.filter((f) => f.disciplina === d.nome);
    if (!dela.length || d.concluidaEm) return [];
    const linhas = dela.map((f) => {
      const dia = new Date(f.data + 'T00:00:00').toLocaleDateString('pt-BR', { weekday: 'long' });
      return comExcluir(item(dataBr(f.data), '', dia), `${dataBr(f.data)} - ${dia}`, `faltas/${f.id}`, carregarFaltas);
    });
    return [bloco('faltas', d.nome, '', false, linhas)];
  });
  preencher('#faltas', blocos, 'Nenhuma falta.');
}

// ---------- resumo do topo ----------

function mostrarProximaAvaliacao(a) {
  $('#stat-prova').textContent = a ? emQuantoTempo(a.diasRestantes) : 'Nenhuma';
  $('#stat-prova-nome').textContent = a ? `${a.titulo}, ${a.disciplina}` : 'Nada marcado';
  $('#stat-proxima').classList.toggle('alerta', Boolean(a) && a.diasRestantes <= 3);
}

function mostrarResumoDisciplinas() {
  const ativas = disciplinas.filter((d) => !d.concluidaEm);
  $('#stat-disciplinas').textContent = ativas.length;
  $('#stat-ch').textContent = `${ativas.reduce((soma, d) => soma + d.cargaHoraria, 0)} horas de carga total`;
}

function mostrarResumoEstudos(tarefas) {
  const feitas = tarefas.filter((t) => t.concluida).length;
  $('#stat-estudos').textContent = tarefas.length ? `${feitas} de ${tarefas.length}` : 'Nenhum';
  $('#stat-barra').max = tarefas.length || 1;
  $('#stat-barra').value = feitas;
}

// ---------- menu lateral ----------

const titulos = {
  inicio: 'Visão geral', disciplinas: 'Disciplinas', estudos: 'Estudos Semanais',
  provas: 'Provas e Trabalhos', faltas: 'Faltas', certificados: 'Certificados',
};

// "Visão geral" mostra tudo; as outras opções mostram um quadro só, maior
function mostrarSecao() {
  const pedido = location.hash.replace('#/', '');
  const secao = Object.hasOwn(titulos, pedido) ? pedido : 'inicio';
  $('#titulo-pagina').textContent = titulos[secao];
  $('#resumo').hidden = secao !== 'inicio';
  $('main').classList.toggle('uma', secao !== 'inicio');
  document.querySelectorAll('main section').forEach((quadro) => {
    quadro.hidden = secao !== 'inicio' && quadro.id !== `card-${secao}`;
  });
  document.querySelectorAll('#secoes a').forEach((link) => {
    if (link.dataset.secao === secao) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  });
}

// ---------- carregar ----------

let vezDoCurso = 0; // ignora respostas atrasadas quando se troca de aba depressa

// Tudo o que depende do curso aberto
async function carregarCurso() {
  const minhaVez = ++vezDoCurso;
  const filtro = `?cursoId=${cursoAtual}`;
  const [lista, painel, faltas] = await Promise.all(
    [api(`disciplinas${filtro}`), api(`painel${filtro}`), api(`faltas${filtro}`)]);
  if (minhaVez !== vezDoCurso) return;

  disciplinas = lista;
  hoje = painel.hoje;
  const data = $('#form-falta').elements.data; // falta já vem com a data de hoje
  data.defaultValue = hoje;

  preencherDisciplinas();
  desenharDisciplinas();
  mostrarResumoDisciplinas();
  mostrarResumoEstudos(painel.tarefas);
  desenharProvas(painel.avaliacoes);
  desenharFaltas(faltas);
  await carregarEstudos();
}

async function carregarProvas() {
  const painel = await api(`painel?cursoId=${cursoAtual}`);
  desenharProvas(painel.avaliacoes);
}

async function carregarFaltas() {
  desenharFaltas(await api(`faltas?cursoId=${cursoAtual}`));
}

function preencherDisciplinas() {
  const ativas = disciplinas.filter((d) => !d.concluidaEm);
  document.querySelectorAll('dialog[data-cadastro] select[name=disciplinaId]').forEach((select) => {
    const atual = select.value;
    select.replaceChildren(new Option(ativas.length ? 'Escolha' : 'Sem disciplina', ''),
      ...ativas.map((d) => new Option(d.nome, d.id)));
    select.value = ativas.some((d) => String(d.id) === atual) ? atual : '';
  });
}

async function carregarUsuarios() {
  usuarios = await api('usuarios');
  if (!usuarios.some((u) => u.id === usuarioAtual)) usuarioAtual = usuarios[0].id;
  localStorage.setItem('usuario', usuarioAtual);
  $('#usuarios').replaceChildren(...usuarios.map((u) => new Option(u.nome, u.id)));
  $('#usuarios').value = usuarioAtual;
}

// Os cursos do usuário, as abas e o perfil
async function carregarCursos() {
  cursos = await api(`cursos?usuarioId=${usuarioAtual}`);
  const salvo = Number(localStorage.getItem(`curso-${usuarioAtual}`));
  cursoAtual = cursos.some((c) => c.id === salvo) ? salvo : cursos[0].id;
  desenharAbas();
}

// Usuário + seus cursos + tudo o que é dele
async function carregarDoUsuario() {
  await carregarCursos();
  await Promise.all([carregarCurso(), carregarCertificados()]);
}

async function carregarTudo() {
  await carregarUsuarios();
  await carregarDoUsuario();
}

// ---------- abas e perfil ----------

// Uma aba por curso, mais o botão para adicionar
function desenharAbas() {
  const botoes = cursos.map((c) => {
    const botao = document.createElement('button');
    botao.textContent = c.nome;
    botao.className = c.id === cursoAtual ? 'ativa' : '';
    botao.onclick = () => escolherCurso(c.id);
    return botao;
  });
  const novo = document.createElement('button');
  novo.textContent = '+ Curso';
  novo.onclick = () => abrirModal('#modal-curso');
  botoes.push(novo);

  // só dá para excluir se sobrar outro curso
  if (cursos.length > 1) {
    const excluir = document.createElement('button');
    excluir.textContent = 'Excluir curso';
    excluir.className = 'excluir-aba';
    excluir.onclick = excluirCurso;
    botoes.push(excluir);
  }

  $('#abas').replaceChildren(...botoes);
  preencherPerfil();
}

// O banco guarda "1º Período", mas no campo aparece só o 1
function numeroDoPeriodo(texto) {
  return parseInt(texto, 10) || '';
}
function textoDoPeriodo(numero) {
  return numero ? `${numero}º Período` : '';
}

function preencherPerfil() {
  const nome = usuarios.find((u) => u.id === usuarioAtual).nome;
  const curso = cursos.find((c) => c.id === cursoAtual);
  const campos = $('#form-perfil').elements;
  campos.nomeAluno.value = nome;
  campos.curso.value = curso.nome;
  campos.instituicao.value = curso.instituicao ?? '';
  campos.periodo.value = numeroDoPeriodo(curso.periodo);
  $('#curso-info').textContent =
    [nome, curso.nome, curso.instituicao, curso.periodo].filter(Boolean).join(' · ');
  $('#avatar').textContent = nome.trim().split(/\s+/).slice(0, 2).map((parte) => parte[0]).join('').toUpperCase();
}

// Ao trocar de curso ou de usuário, os formulários começam limpos
function limparTela() {
  document.querySelectorAll('dialog[data-cadastro] form').forEach((form) => form.reset());
  for (const card in abertos) abertos[card] = null;
}

function escolherCurso(id) {
  cursoAtual = id;
  localStorage.setItem(`curso-${usuarioAtual}`, id);
  limparTela();
  desenharAbas();
  executar(carregarCurso);
}

$('#usuarios').onchange = (evento) => {
  usuarioAtual = Number(evento.target.value);
  localStorage.setItem('usuario', usuarioAtual);
  limparTela();
  executar(carregarDoUsuario);
};

// ---------- formulários ----------

function dadosDe(form) {
  const dados = Object.fromEntries(new FormData(form));
  for (const campo of ['disciplinaId', 'cargaHoraria', 'quantidade'])
    if (campo in dados) dados[campo] = Number(dados[campo]);
  return dados;
}

function aoEnviar(seletor, salvar) {
  $(seletor).addEventListener('submit', (evento) => {
    evento.preventDefault();
    const form = evento.target;
    travando(form.querySelector('button:not([type=button])'), () => salvar(dadosDe(form), form));
  });
}

// Abre o modal de cadastro: limpa o que foi digitado,
// mas mantém as escolhas (disciplina, dia...) da última vez
function abrirCadastro(seletor) {
  const modal = $(seletor);
  const campos = modal.querySelectorAll('input:not([type=hidden])');
  campos.forEach((campo) => { campo.value = campo.defaultValue; });
  modal.querySelector('.erro').textContent = '';
  modal.showModal();
  modal.querySelector('form select, form input:not([type=hidden])').focus();
}
document.querySelectorAll('[data-abrir]').forEach((botao) => {
  botao.onclick = () => abrirCadastro(`#${botao.dataset.abrir}`);
});

$('#abrir-perfil').onclick = () => {
  preencherPerfil();
  $('#modal-perfil .erro').textContent = '';
  $('#modal-perfil').showModal();
};

// Exclui o curso aberto, depois de confirmar
function excluirCurso() {
  const curso = cursos.find((c) => c.id === cursoAtual);
  confirmar('Excluir curso?',
    `O curso "${curso.nome}" será excluído com as disciplinas, estudos, provas e faltas dele. Não dá para desfazer.`,
    () => executar(() => api(`cursos/${curso.id}`, 'DELETE'), carregarCursos, carregarCurso));
}

$('#excluir-curso').onclick = () => {
  $('#modal-perfil').close();
  excluirCurso();
};

$('#excluir-usuario').onclick = () => {
  $('#modal-perfil').close();
  const usuario = usuarios.find((u) => u.id === usuarioAtual);
  confirmar('Excluir usuário?',
    `Isso apaga "${usuario.nome}" com os cursos, disciplinas, estudos, provas, faltas e certificados dele. Não dá para desfazer.`,
    () => executar(() => api(`usuarios/${usuario.id}`, 'DELETE'), carregarTudo));
};

// ---------- modais ----------

// Abre um modal de formulário, já com os valores (quando é edição)
function abrirModal(seletor, valores = {}) {
  const modal = $(seletor);
  const form = modal.querySelector('form');
  form.reset();
  modal.querySelector('.erro').textContent = '';
  for (const [campo, valor] of Object.entries(valores)) form.elements[campo].value = valor;
  modal.showModal();
}

// O erro de um modal aparece dentro dele, e ele só fecha se salvar.
// Depois de fechar, "recarregar" atualiza os quadros.
function aoSalvarModal(seletor, salvar, ...recarregar) {
  aoEnviar(`${seletor} form`, async (dados) => {
    const erro = $(`${seletor} .erro`);
    erro.textContent = '';
    try {
      await salvar(dados);
    } catch (falha) {
      erro.textContent = falha.message;
      return;
    }
    $(seletor).close();
    await executar(() => {}, ...recarregar);
  });
}

// Cadastros: envia e atualiza só o quadro dele
function aoCadastrar(seletor, rota, recarregar, completar = () => ({})) {
  aoSalvarModal(seletor, (dados) => api(rota, 'POST', { ...dados, ...completar() }), recarregar);
}

aoCadastrar('#modal-nova-disciplina', 'disciplinas', carregarCurso, () => ({ cursoId: cursoAtual }));
aoCadastrar('#modal-novo-estudo', 'tarefas', carregarEstudos);
aoCadastrar('#modal-nova-avaliacao', 'avaliacoes', carregarProvas);
aoCadastrar('#modal-nova-falta', 'faltas', carregarFaltas);
aoCadastrar('#modal-novo-certificado', 'certificados', carregarCertificados, () => ({ usuarioId: usuarioAtual }));

aoSalvarModal('#modal-perfil', async (dados) => {
  await api(`usuarios/${usuarioAtual}`, 'PUT', { nome: dados.nomeAluno });
  await api(`cursos/${cursoAtual}`, 'PUT',
    { nome: dados.curso, instituicao: dados.instituicao, periodo: textoDoPeriodo(dados.periodo) });
}, carregarUsuarios, carregarCursos);

document.querySelectorAll('dialog .cancelar').forEach((botao) => {
  botao.onclick = () => botao.closest('dialog').close();
});

$('#novo-usuario').onclick = () => abrirModal('#modal-usuario');
aoSalvarModal('#modal-usuario', async (dados) => {
  dados.periodo = textoDoPeriodo(dados.periodo);
  const criado = await api('usuarios', 'POST', dados);
  usuarioAtual = criado.id;
  localStorage.setItem('usuario', criado.id);
  limparTela();
  await carregarTudo();
});

aoSalvarModal('#modal-curso', async (dados) => {
  dados.periodo = textoDoPeriodo(dados.periodo);
  const criado = await api('cursos', 'POST', { ...dados, usuarioId: usuarioAtual });
  localStorage.setItem(`curso-${usuarioAtual}`, criado.id);
  limparTela();
  await carregarCursos();
  await carregarCurso();
});

let editando = 0; // id do que está aberto no modal de edição

function editarDisciplina(d) {
  editando = d.id;
  abrirModal('#modal-disciplina', { nome: d.nome, cargaHoraria: d.cargaHoraria });
}
aoSalvarModal('#modal-disciplina', async (dados) => {
  await api(`disciplinas/${editando}`, 'PUT', { ...dados, cursoId: cursoAtual });
  await carregarCurso();
});

function editarAvaliacao(a) {
  editando = a.id;
  $('#modal-avaliacao select[name=disciplinaId]')
    .replaceChildren(...disciplinas.map((d) => new Option(d.nome, d.id)));
  abrirModal('#modal-avaliacao', {
    disciplinaId: disciplinas.find((d) => d.nome === a.disciplina).id,
    tipo: a.tipo,
    dificuldade: a.dificuldade,
    titulo: a.titulo,
    data: a.data,
  });
}
aoSalvarModal('#modal-avaliacao', async (dados) => {
  await api(`avaliacoes/${editando}`, 'PUT', dados);
  await carregarProvas();
});

$('#fechar-aviso').onclick = fecharAviso;
window.onhashchange = mostrarSecao;
mostrarSecao();

executar(carregarTudo);