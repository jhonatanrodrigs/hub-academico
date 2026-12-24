using HubAcademico.Api.Data;
using HubAcademico.Api.Dtos;
using Microsoft.EntityFrameworkCore;

namespace HubAcademico.Api.Services;

// Monta o resumo usado pela tela inicial e pelo bot
public class PainelService(AppDbContext db, Relogio relogio)
{
    public async Task<Painel> MontarAsync(CancellationToken ct = default)
    {
        var hoje = relogio.Hoje();
        var semana = Regras.InicioDaSemana(hoje);

        var tarefas = await db.Tarefas
            .Where(t => t.Semana == semana)
            .OrderBy(t => t.Concluida).ThenBy(t => t.Id)
            .Select(t => new TarefaSaida(t.Id, t.Disciplina!.Nome, t.Descricao, t.Concluida))
            .ToListAsync(ct);

        var avaliacoes = await db.Avaliacoes
            .Where(a => a.Data >= hoje)
            .OrderBy(a => a.Data)
            .Select(a => new { a.Id, Disciplina = a.Disciplina!.Nome, a.Tipo, a.Titulo, a.Data })
            .ToListAsync(ct);

        var faltas = await db.Disciplinas
            .OrderBy(d => d.Nome)
            .Select(d => new { d.Nome, d.CargaHoraria, Total = d.Faltas.Sum(f => f.Quantidade) })
            .ToListAsync(ct);

        return new Painel(
            hoje,
            tarefas,
            avaliacoes.Select(a => new AvaliacaoSaida(
                a.Id, a.Disciplina, a.Tipo, a.Titulo, a.Data,
                Regras.DiasRestantes(hoje, a.Data))).ToList(),
            faltas.Select(d =>
            {
                var limite = Regras.LimiteDeFaltas(d.CargaHoraria);
                return new ResumoFaltas(d.Nome, d.Total, limite, limite - d.Total);
            }).ToList());
    }
}