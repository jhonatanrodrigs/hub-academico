// Disciplinas (cursando e concluídas) e certificados de cursos complementares
// semestre de hoje (ex.: 2026.2): guardado sozinho ao clicar em Concluir
const semestreDe = (iso) => `${iso.slice(0, 4)}.${Number(iso.slice(5, 7)) <= 6 ? 1 : 2}`;

// Concluir (com semestre) ou reabrir (vazio)
const marcarConclusao = (botao, id, semestre) => travando(botao, () =>
  executar(() => api(`disciplinas/${id}/conclusao`, 'PUT', { semestre }), carregarCurso));

function linhaDisciplina(d) {
  const li = item(d.nome, '', `${d.cargaHoraria} Horas`);
  if (d.concluidaEm) {
    botaoDaLinha(li, 'Reabrir', (botao) => marcarConclusao(botao, d.id, null), 'acao');
  } else {
    botaoDaLinha(li, 'Concluir', (botao) => marcarConclusao(botao, d.id, semestreDe(hoje)), 'acao');
    botaoDaLinha(li, 'editar', () => editarDisciplina(d), 'icone', `Editar ${d.nome}`);
  }
  comExcluir(li, d.nome, `disciplinas/${d.id}`, carregarCurso,
    'Os estudos, provas, trabalhos e faltas dela também serão apagados.');
  return colorido(li, d.nome);
}

function desenharDisciplinas() {
  preencher('#disciplinas', disciplinas.filter((d) => !d.concluidaEm).map(linhaDisciplina),
    'Comece cadastrando uma disciplina.');

  const concluidas = disciplinas.filter((d) => d.concluidaEm);
  document.querySelector('#titulo-concluidas').textContent = `Concluídas (${concluidas.length})`;
  preencher('#concluidas', concluidas.map(linhaDisciplina), 'Nenhuma disciplina concluída.');
}

// Certificados são de cada usuário e valem para todas as abas dele
async function carregarCertificados() {
  const certificados = await api(`certificados?usuarioId=${usuarioAtual}`);
  const total = certificados.reduce((soma, c) => soma + c.cargaHoraria, 0);
  document.querySelector('#total-certificados').textContent = `Total: ${total} Horas`;
  document.querySelector('#stat-horas').textContent = total;
  document.querySelector('#stat-certificados').textContent =
    certificados.length === 1 ? '1 certificado' : `${certificados.length} certificados`;
  preencher('#certificados', certificados.map((c) =>
    comExcluir(item(c.nome, '', `${c.cargaHoraria} Horas`), c.nome, `certificados/${c.id}`, carregarCertificados)),
  'Nenhum certificado ainda.');
}
