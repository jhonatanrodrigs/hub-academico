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
function item(texto, classe = '') {
  const li = document.createElement('li');
  li.className = classe;
  const span = document.createElement('span');
  span.textContent = texto;
  li.append(span);
  return li;
}

// Botão no fim de uma linha
function botaoDaLinha(li, rotulo, acao, classe = '', dica = '') {
  const botao = document.createElement('button');
  botao.type = 'button';
  botao.textContent = rotulo;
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
  return botaoDaLinha(li, 'Excluir', () => confirmar(
    'Excluir item?',
    `"${nome}" será excluído e não dá para desfazer. ${extra}`,
    () => executar(() => api(rota, 'DELETE'), recarregar)));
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
  const li = item(`${a.tipo === 'Prova' ? '📝' : '📁'} ${a.titulo} · ${dataBr(a.data)} (${emQuantoTempo(a.diasRestantes)})`,
    a.diasRestantes <= 3 ? 'urgente' : '');
  const etiqueta = document.createElement('span');
  etiqueta.textContent = a.dificuldade;
  etiqueta.className = `etiqueta ${{ 'Fácil': 'facil', 'Média': 'media', 'Difícil': 'dificil' }[a.dificuldade]}`;
  li.append(etiqueta);
  botaoDaLinha(li, '✏️', () => editarAvaliacao(a), 'icone', `Editar ${a.titulo}`);
  return comExcluir(li, a.titulo, `avaliacoes/${a.id}`, carregarProvas);
}

// As avaliações já chegam ordenadas pela data: a disciplina mais próxima vem primeiro
function desenharProvas(avaliacoes) {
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
      const texto = `${dataBr(f.data)} - ${dia}`;
      return comExcluir(item(texto), texto, `faltas/${f.id}`, carregarFaltas);
    });
    return [bloco('faltas', d.nome, '', false, linhas)];
  });
  preencher('#faltas', blocos, 'Nenhuma falta.');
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
  document.querySelectorAll('main select[name=disciplinaId]').forEach((select) => {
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
  $('#abas').replaceChildren(...botoes, novo);
  preencherPerfil();
}

function preencherPerfil() {
  const nome = usuarios.find((u) => u.id === usuarioAtual).nome;
  const curso = cursos.find((c) => c.id === cursoAtual);
  const campos = $('#form-perfil').elements;
  campos.nomeAluno.value = nome;
  campos.curso.value = curso.nome;
  campos.instituicao.value = curso.instituicao ?? '';
  campos.periodo.value = curso.periodo ?? '';
  $('#curso-info').textContent =
    [nome, curso.nome, curso.instituicao, curso.periodo].filter(Boolean).join(' · ');
}

// Ao trocar de curso ou de usuário, os formulários começam limpos
function limparTela() {
  document.querySelectorAll('main form').forEach((form) => form.reset());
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

// Limpa o que foi digitado, mas mantém as escolhas (disciplina, dia...) para o próximo
function limparTexto(form) {
  const campos = form.querySelectorAll('input:not([type=hidden])');
  campos.forEach((campo) => { campo.value = campo.defaultValue; });
  campos[0].focus();
}

// Formulário de cadastro: envia, atualiza só o quadro dele e limpa
function aoCadastrar(seletor, rota, recarregar, completar = () => ({})) {
  aoEnviar(seletor, (dados, form) => executar(async () => {
    await api(rota, 'POST', { ...dados, ...completar() });
    limparTexto(form);
  }, recarregar));
}

aoCadastrar('#form-disciplina', 'disciplinas', carregarCurso, () => ({ cursoId: cursoAtual }));
aoCadastrar('#form-tarefa', 'tarefas', carregarEstudos);
aoCadastrar('#form-avaliacao', 'avaliacoes', carregarProvas);
aoCadastrar('#form-falta', 'faltas', carregarFaltas);
aoCadastrar('#form-certificado', 'certificados', carregarCertificados, () => ({ usuarioId: usuarioAtual }));

aoEnviar('#form-perfil', (dados) => executar(async () => {
  await api(`usuarios/${usuarioAtual}`, 'PUT', { nome: dados.nomeAluno });
  await api(`cursos/${cursoAtual}`, 'PUT',
    { nome: dados.curso, instituicao: dados.instituicao, periodo: dados.periodo });
  $('#perfil').open = false;
}, carregarUsuarios, carregarCursos));

$('#excluir-curso').onclick = () => {
  const curso = cursos.find((c) => c.id === cursoAtual);
  confirmar('Excluir curso?',
    `O curso "${curso.nome}" será excluído. Se ele ainda tiver disciplinas, exclua as disciplinas antes.`,
    () => executar(() => api(`cursos/${curso.id}`, 'DELETE'), carregarCursos, carregarCurso));
};

$('#excluir-usuario').onclick = () => {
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

// O erro de um modal aparece dentro dele, e ele só fecha se salvar
function aoSalvarModal(seletor, salvar) {
  aoEnviar(`${seletor} form`, async (dados) => {
    const erro = $(`${seletor} .erro`);
    erro.textContent = '';
    try {
      await salvar(dados);
      $(seletor).close();
    } catch (falha) {
      erro.textContent = falha.message;
    }
  });
}

document.querySelectorAll('dialog .cancelar').forEach((botao) => {
  botao.onclick = () => botao.closest('dialog').close();
});

$('#novo-usuario').onclick = () => abrirModal('#modal-usuario');
aoSalvarModal('#modal-usuario', async (dados) => {
  const criado = await api('usuarios', 'POST', dados);
  usuarioAtual = criado.id;
  localStorage.setItem('usuario', criado.id);
  limparTela();
  await carregarTudo();
});

aoSalvarModal('#modal-curso', async (dados) => {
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

executar(carregarTudo);
