const $ = (seletor) => document.querySelector(seletor);

// Curso escolhido nas abas (o navegador lembra o último)
let cursoAtual = Number(localStorage.getItem('curso'));

// Uma única função para falar com a API
async function api(caminho, metodo = 'GET', corpo) {
  const resposta = await fetch(`/api/${caminho}`, {
    method: metodo,
    headers: { 'Content-Type': 'application/json' },
    body: corpo === undefined ? undefined : JSON.stringify(corpo),
  });
  if (!resposta.ok) {
    const erro = await resposta.json().catch(() => ({}));
    throw new Error(erro.title ?? `Erro ${resposta.status}`);
  }
  return resposta.status === 204 ? null : resposta.json();
}

// Executa uma ação, atualiza a tela e mostra o erro, se houver
async function executar(acao) {
  try {
    $('#aviso').hidden = true;
    await acao();
    await carregar();
  } catch (erro) {
    $('#aviso').textContent = erro.message;
    $('#aviso').hidden = false;
  }
}

// textContent evita que o texto digitado vire HTML
function item(texto, rota, classe = '') {
  const li = document.createElement('li');
  li.className = classe;
  const span = document.createElement('span');
  span.textContent = texto;
  li.append(span);
  if (rota) {
    const botao = document.createElement('button');
    botao.textContent = 'Excluir';
    botao.onclick = () => {
      if (confirm(`Excluir "${texto}"?`)) executar(() => api(rota, 'DELETE'));
    };
    li.append(botao);
  }
  return li;
}

function preencher(seletor, itens, vazio) {
  $(seletor).replaceChildren(...(itens.length ? itens : [item(vazio)]));
}

const dataBr = (iso) => iso.split('-').reverse().join('/');

function escolherCurso(id) {
  cursoAtual = id;
  localStorage.setItem('curso', id);
  document.querySelectorAll('form').forEach((form) => form.reset());
  executar(async () => {});
}

// Uma aba por curso, mais o botão para adicionar
function desenharAbas(cursos) {
  const botoes = cursos.map((c) => {
    const botao = document.createElement('button');
    botao.textContent = c.nome;
    botao.className = c.id === cursoAtual ? 'ativa' : '';
    botao.onclick = () => escolherCurso(c.id);
    return botao;
  });
  const novo = document.createElement('button');
  novo.textContent = '+ Curso';
  novo.onclick = () => {
    $('#form-curso').reset();
    $('#erro-curso').textContent = '';
    $('#modal-curso').showModal();
  };
  $('#abas').replaceChildren(...botoes, novo);

  const atual = cursos.find((c) => c.id === cursoAtual);
  $('#curso-info').textContent =
    [atual.nome, atual.instituicao, atual.periodo].filter(Boolean).join(' · ');
}

async function carregar() {
  const cursos = await api('cursos');
  if (!cursos.some((c) => c.id === cursoAtual)) cursoAtual = cursos[0].id;
  desenharAbas(cursos);
    await preencherPerfil(cursos);

  const filtro = `?cursoId=${cursoAtual}`;
  const [painel, disciplinas, faltas] = await Promise.all(
    [api(`painel${filtro}`), api(`disciplinas${filtro}`), api(`faltas${filtro}`)]);

  preencher('#tarefas', painel.tarefas.map((t) => {
    const li = item(`${t.disciplina}: ${t.descricao}`, `tarefas/${t.id}`, t.concluida ? 'feita' : '');
    const caixa = document.createElement('input');
    caixa.type = 'checkbox';
    caixa.checked = t.concluida;
    caixa.style.flex = 'none';
    caixa.style.minWidth = 'auto';
    caixa.onchange = () => executar(() => api(`tarefas/${t.id}/concluida`, 'PUT', caixa.checked));
    li.prepend(caixa);
    return li;
  }), 'Nada na lista desta semana.');

  preencher('#avaliacoes', painel.avaliacoes.map((a) => {
    const d = a.diasRestantes;
    const quando = d === 0 ? 'hoje' : d === 1 ? 'amanhã' : `em ${d} dias`;
    const li = item(`${a.tipo} de ${a.disciplina}: ${a.titulo}, ${dataBr(a.data)} (${quando}) · ${a.dificuldade}`,
      `avaliacoes/${a.id}`, d <= 3 ? 'urgente' : '');
    const cor = { 'Fácil': '#2f9e41', 'Média': '#e0a800', 'Difícil': '#cd191e' }[a.dificuldade];
    li.style.borderLeft = `6px solid ${cor}`;
    li.style.paddingLeft = '.6rem';
    return li;
  }), 'Nenhuma prova ou trabalho marcado.');

  // uma cor para cada disciplina (sem vermelho, amarelo e verde)
  const cores = ['#1d4ed8', '#7e22ce', '#c026a3', '#8b4513', '#0891b2', '#475569', '#172554', '#ea580c', '#ec4899', '#818cf8'];
  const corDe = (nome) => cores[disciplinas.findIndex((d) => d.nome === nome) % cores.length];
  const colorido = (li, nome) => {
    li.style.borderLeft = `6px solid ${corDe(nome)}`;
    li.style.paddingLeft = '.6rem';
    return li;
  };

  await desenharEstudos(painel.hoje, colorido); 

  const grupos = disciplinas.flatMap((d) => {
    const dela = faltas.filter((f) => f.disciplina === d.nome);
    if (!dela.length) return [];
    const titulo = colorido(item(d.nome), d.nome);
    titulo.style.color = corDe(d.nome);
    titulo.style.fontWeight = '700';
    titulo.style.marginTop = '.6rem';
    return [titulo, ...dela.map((f) => {
      const dia = new Date(f.data + 'T00:00:00').toLocaleDateString('pt-BR', { weekday: 'long' });
      return colorido(item(`${dataBr(f.data)} - ${dia}`, `faltas/${f.id}`), d.nome);
    })];
  });
  preencher('#faltas', grupos, 'Nenhuma falta.');

  preencher('#disciplinas', disciplinas.map((d) =>
    colorido(item(`${d.nome} (${d.cargaHoraria} Horas)`, `disciplinas/${d.id}`), d.nome)), 'Nenhuma disciplina.');

  document.querySelectorAll('select[name=disciplinaId]').forEach((select) => {
    const atual = select.value;
    select.replaceChildren(new Option('Disciplina', ''),
      ...disciplinas.map((d) => new Option(d.nome, d.id)));
    select.value = atual;
  });
}

function aoEnviar(formulario, rota) {
  $(formulario).addEventListener('submit', (evento) => {
    evento.preventDefault();
    const form = evento.target;
    const dados = Object.fromEntries(new FormData(form));
    for (const campo of ['disciplinaId', 'cargaHoraria', 'quantidade'])
      if (campo in dados) dados[campo] = Number(dados[campo]);
    if (rota === 'disciplinas') dados.cursoId = cursoAtual;
    executar(async () => {
      await api(rota, 'POST', dados);
      form.reset();
    });
  });
}

aoEnviar('#form-disciplina', 'disciplinas');
aoEnviar('#form-tarefa', 'tarefas');
aoEnviar('#form-avaliacao', 'avaliacoes');
aoEnviar('#form-falta', 'faltas');
executar(async () => {});


// Perfil: seu nome e os dados do curso da aba aberta
async function preencherPerfil(cursos) {
  const perfil = await api('perfil');
  const curso = cursos.find((c) => c.id === cursoAtual);
  const campos = $('#form-perfil').elements;
  campos.nomeAluno.value = perfil.nome;
  campos.curso.value = curso.nome;
  campos.instituicao.value = curso.instituicao ?? '';
  campos.periodo.value = curso.periodo ?? '';
  $('#curso-info').textContent =
    [perfil.nome, curso.nome, curso.instituicao, curso.periodo].filter(Boolean).join(' · ');
}

$('#form-perfil').addEventListener('submit', (evento) => {
  evento.preventDefault();
  const dados = Object.fromEntries(new FormData(evento.target));
  executar(async () => {
    await api('perfil', 'PUT', { nome: dados.nomeAluno });
    await api(`cursos/${cursoAtual}`, 'PUT',
      { nome: dados.curso, instituicao: dados.instituicao, periodo: dados.periodo });
    $('#perfil').open = false;
  });
});

// Modal de novo curso
$('#cancelar-curso').onclick = () => $('#modal-curso').close();

$('#form-curso').addEventListener('submit', async (evento) => {
  evento.preventDefault();
  const dados = Object.fromEntries(new FormData(evento.target));
  try {
    const criado = await api('cursos', 'POST', dados);
    cursoAtual = criado.id;
    localStorage.setItem('curso', criado.id);
    $('#modal-curso').close();
    executar(async () => {});
  } catch (erro) {
    $('#erro-curso').textContent = erro.message;
  }
});