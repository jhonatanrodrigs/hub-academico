const $ = (seletor) => document.querySelector(seletor);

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

async function carregar() {
  const [painel, disciplinas, faltas] = await Promise.all(
    [api('painel'), api('disciplinas'), api('faltas')]);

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
    return item(`${a.tipo} de ${a.disciplina}: ${a.titulo}, ${dataBr(a.data)} (${quando})`,
      `avaliacoes/${a.id}`, d <= 3 ? 'urgente' : '');
  }), 'Nenhuma prova ou trabalho marcado.');

  preencher('#resumo-faltas', painel.faltas.map((f) => item(
    `${f.disciplina}: ${f.faltas} de ${f.limite}. ` +
      (f.restantes < 0 ? 'Limite ultrapassado!' : `Restam ${f.restantes}.`),
    null, f.restantes <= 3 ? 'urgente' : '')), 'Cadastre uma disciplina.');

  preencher('#faltas', faltas.map((f) =>
    item(`${dataBr(f.data)} - ${f.disciplina}: ${f.quantidade}`, `faltas/${f.id}`)), 'Nenhuma falta.');

  preencher('#disciplinas', disciplinas.map((d) =>
    item(`${d.nome} (${d.cargaHoraria} aulas)`, `disciplinas/${d.id}`)), 'Nenhuma disciplina.');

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