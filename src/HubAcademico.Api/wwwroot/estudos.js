// Estudos Semanais: dias da semana, progresso e navegação entre semanas
const nomesDias = ['Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado', 'Domingo'];
let semanasAdiante = 0; // 0 = semana atual, -1 = passada, 1 = próxima
let primeiraVez = true;
let vezDosEstudos = 0; // ignora respostas atrasadas ao clicar rápido nas setas
let fila = Promise.resolve(); // grava as marcações na ordem dos cliques

// Contas com datas no formato 2026-12-28
function somarDias(iso, dias) {
  const data = new Date(iso + 'T00:00:00Z');
  data.setUTCDate(data.getUTCDate() + dias);
  return data.toISOString().slice(0, 10);
}
// 1 = segunda ... 7 = domingo
const diaDaSemana = (iso) => ((new Date(iso + 'T00:00:00Z').getUTCDay() + 6) % 7) + 1;
const diaMes = (iso) => dataBr(iso).slice(0, 5);

function mostrarProgresso(tarefas) {
  const feitas = tarefas.filter((t) => t.concluida).length;
  document.querySelector('#progresso-texto').textContent =
    tarefas.length ? `${feitas} de ${tarefas.length} concluídos` : '';
  const barra = document.querySelector('#progresso');
  barra.hidden = !tarefas.length;
  barra.max = tarefas.length || 1;
  barra.value = feitas;
  if (semanasAdiante === 0) mostrarResumoEstudos(tarefas);
}

// Uma linha de estudo: clicar no texto também marca a caixinha
function linhaEstudo(t, tarefas) {
  const li = document.createElement('li');
  li.className = t.concluida ? 'feita' : '';
  const rotulo = document.createElement('label');
  const caixa = document.createElement('input');
  caixa.type = 'checkbox';
  caixa.checked = t.concluida;
  const texto = document.createElement('span');
  texto.textContent = t.descricao;
  const materia = document.createElement('small');
  materia.textContent = t.disciplina;
  texto.append(materia);
  rotulo.append(caixa, texto);
  li.append(rotulo);

  // risca na hora e grava por trás; se der erro, volta ao que está no banco
  caixa.onchange = () => {
    const feita = caixa.checked;
    t.concluida = feita;
    li.classList.toggle('feita', feita);
    mostrarProgresso(tarefas);
    fila = fila.then(async () => {
      const gravou = await executar(() => api(`tarefas/${t.id}/concluida`, 'PUT', feita));
      if (!gravou) await carregarEstudos().catch(() => {});
    });
  };

  comExcluir(li, t.descricao, `tarefas/${t.id}`, carregarEstudos);
  return colorido(li, t.disciplina);
}

async function carregarEstudos() {
  const minhaVez = ++vezDosEstudos;
  const segundaAtual = somarDias(hoje, 1 - diaDaSemana(hoje));
  const segunda = somarDias(segundaAtual, semanasAdiante * 7);
  const form = document.querySelector('#form-tarefa');
  form.elements.semana.value = segunda; // o estudo novo entra na semana da tela

  if (primeiraVez) {
    // o campo "dia" começa em hoje
    const opcao = form.elements.dia.options[diaDaSemana(hoje) - 1];
    opcao.defaultSelected = true;
    opcao.selected = true;
    primeiraVez = false;
  }

  const [tarefas, anteriores] = await Promise.all([
    api(`tarefas?semana=${segunda}&cursoId=${cursoAtual}`),
    api(`tarefas?semana=${somarDias(segunda, -7)}&cursoId=${cursoAtual}`),
  ]);
  if (minhaVez !== vezDosEstudos) return;

  document.querySelector('#semana-titulo').textContent = `${diaMes(segunda)} a ${diaMes(somarDias(segunda, 6))}`
    + (semanasAdiante === 0 ? ' (esta semana)' : '');
  document.querySelector('#semana-hoje').hidden = semanasAdiante === 0;
  mostrarProgresso(tarefas);

  // Um título para cada dia que tem estudo, e os estudos dele embaixo
  const linhas = nomesDias.flatMap((nome, indice) => {
    const doDia = tarefas.filter((t) => t.dia === indice + 1);
    if (!doDia.length) return [];
    const ehHoje = semanasAdiante === 0 && diaDaSemana(hoje) === indice + 1;
    const titulo = item(`${nome}, ${diaMes(somarDias(segunda, indice))}${ehHoje ? ' (hoje)' : ''}`, 'dia');
    return [titulo, ...doDia.map((t) => linhaEstudo(t, tarefas))];
  });
  preencher('#tarefas', linhas, 'Nenhum estudo nesta semana.');

  // O que ficou para trás na semana anterior (não aparece em semanas passadas)
  const pendentes = anteriores.filter((t) => !t.concluida).length;
  const botao = document.querySelector('#trazer-pendentes');
  botao.hidden = semanasAdiante < 0 || pendentes === 0;
  botao.textContent = `Trazer ${pendentes} pendente(s) da semana anterior`;
  botao.onclick = () => travando(botao, () => executar(
    () => api(`tarefas/trazer-pendentes?semana=${segunda}&cursoId=${cursoAtual}`, 'PUT'),
    carregarEstudos));
}

function irParaSemana(semanas) {
  semanasAdiante = semanas;
  executar(carregarEstudos);
}
document.querySelector('#semana-anterior').onclick = () => irParaSemana(semanasAdiante - 1);
document.querySelector('#semana-proxima').onclick = () => irParaSemana(semanasAdiante + 1);
document.querySelector('#semana-hoje').onclick = () => irParaSemana(0);
