// Estudos Semanais: dias da semana, progresso e navegação entre semanas
const nomesDias = ['Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado', 'Domingo'];
let semanasAdiante = 0; // 0 = semana atual, -1 = passada, 1 = próxima
let primeiraVez = true;

// Contas com datas no formato 2026-12-28
function somarDias(iso, dias) {
  const data = new Date(iso + 'T00:00:00Z');
  data.setUTCDate(data.getUTCDate() + dias);
  return data.toISOString().slice(0, 10);
}
// 1 = segunda ... 7 = domingo
const diaDaSemana = (iso) => ((new Date(iso + 'T00:00:00Z').getUTCDay() + 6) % 7) + 1;
const diaMes = (iso) => dataBr(iso).slice(0, 5);

async function desenharEstudos(hoje, colorido) {
  const segundaAtual = somarDias(hoje, 1 - diaDaSemana(hoje));
  const segunda = somarDias(segundaAtual, semanasAdiante * 7);
  const [tarefas, anteriores] = await Promise.all([
    api(`tarefas?semana=${segunda}&cursoId=${cursoAtual}`),
    api(`tarefas?semana=${somarDias(segunda, -7)}&cursoId=${cursoAtual}`),
  ]);

  $('#semana-titulo').textContent = `${diaMes(segunda)} a ${diaMes(somarDias(segunda, 6))}`
    + (semanasAdiante === 0 ? ' (esta semana)' : '');

  const feitas = tarefas.filter((t) => t.concluida).length;
  $('#progresso-texto').textContent = tarefas.length ? `${feitas} de ${tarefas.length} concluídos` : '';
  $('#progresso').hidden = !tarefas.length;
  $('#progresso').max = tarefas.length || 1;
  $('#progresso').value = feitas;

  // Um título para cada dia que tem estudo, e os estudos dele embaixo
  const linhas = nomesDias.flatMap((nome, indice) => {
    const doDia = tarefas.filter((t) => t.dia === indice + 1);
    if (!doDia.length) return [];
    const ehHoje = semanasAdiante === 0 && diaDaSemana(hoje) === indice + 1;
    const titulo = item(`${nome}, ${diaMes(somarDias(segunda, indice))}${ehHoje ? ' (hoje)' : ''}`, null, 'dia');
    return [titulo, ...doDia.map((t) => {
      const li = item(`${t.disciplina}: ${t.descricao}`, `tarefas/${t.id}`, t.concluida ? 'feita' : '');
      const caixa = document.createElement('input');
      caixa.type = 'checkbox';
      caixa.checked = t.concluida;
      caixa.onchange = () => executar(() => api(`tarefas/${t.id}/concluida`, 'PUT', caixa.checked));
      li.prepend(caixa);
      return colorido(li, t.disciplina);
    })];
  });
  preencher('#tarefas', linhas, 'Nenhum estudo nesta semana.');

  // O que ficou para trás na semana anterior (não aparece em semanas passadas)
  const pendentes = anteriores.filter((t) => !t.concluida).length;
  const botao = $('#trazer-pendentes');
  botao.hidden = semanasAdiante < 0 || pendentes === 0;
  botao.textContent = `Trazer ${pendentes} pendente(s) da semana anterior`;
  botao.onclick = () => executar(
    () => api(`tarefas/trazer-pendentes?semana=${segunda}&cursoId=${cursoAtual}`, 'PUT'));

  // O estudo novo entra na semana que está na tela
  $('#form-tarefa').elements.semana.value = segunda;
  if (primeiraVez) {
    // o campo "dia" começa em hoje
    const opcao = $('#form-tarefa').elements.dia.options[diaDaSemana(hoje) - 1];
    opcao.defaultSelected = true;
    opcao.selected = true;
    primeiraVez = false;
  }
}

function mudarSemana(passo) {
  semanasAdiante += passo;
  executar(async () => {});
}
document.querySelector('#semana-anterior').onclick = () => mudarSemana(-1);
document.querySelector('#semana-proxima').onclick = () => mudarSemana(1);