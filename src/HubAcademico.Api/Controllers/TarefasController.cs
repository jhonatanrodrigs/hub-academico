using HubAcademico.Api.Data;
using HubAcademico.Api.Dtos;
using HubAcademico.Api.Models;
using HubAcademico.Api.Services;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace HubAcademico.Api.Controllers;

[ApiController]
[Route("api/tarefas")]
public class TarefasController(AppDbContext db, Relogio relogio) : ControllerBase
{
    // Estudos de uma semana (sem data = semana atual)
    [HttpGet]
    public async Task<List<TarefaSaida>> Listar(DateOnly? semana, int? cursoId)
    {
        var inicio = Regras.InicioDaSemana(semana ?? relogio.Hoje());
        return await db.Tarefas
            .Where(t => t.Semana == inicio && (cursoId == null || t.Disciplina!.CursoId == cursoId))
            .OrderBy(t => t.Dia).ThenBy(t => t.Id)
            .Select(t => new TarefaSaida(t.Id, t.Disciplina!.Nome, t.Descricao, t.Concluida, t.Dia))
            .ToListAsync();
    }

    [HttpPost]
    public async Task<IActionResult> Criar(TarefaEntrada entrada)
    {
        if (!await db.Disciplinas.AnyAsync(d => d.Id == entrada.DisciplinaId))
            return BadRequest(new { title = "Disciplina não encontrada." });

        var nova = new TarefaEstudo
        {
            DisciplinaId = entrada.DisciplinaId,
            Descricao = entrada.Descricao,
            Semana = Regras.InicioDaSemana(entrada.Semana ?? relogio.Hoje()),
            Dia = entrada.Dia
        };
        db.Tarefas.Add(nova);
        await db.SaveChangesAsync();
        return Created($"/api/tarefas/{nova.Id}", new { nova.Id });
    }

    // Passa para a semana escolhida o que não foi concluído na anterior
    [HttpPut("trazer-pendentes")]
    public async Task<IActionResult> TrazerPendentes(DateOnly? semana, int? cursoId)
    {
        var destino = Regras.InicioDaSemana(semana ?? relogio.Hoje());
        var origem = destino.AddDays(-7);
        var pendentes = await db.Tarefas
            .Where(t => t.Semana == origem && !t.Concluida
                        && (cursoId == null || t.Disciplina!.CursoId == cursoId))
            .ToListAsync();

        foreach (var tarefa in pendentes) tarefa.Semana = destino;
        await db.SaveChangesAsync();
        return NoContent();
    }

    [HttpPut("{id:int}/concluida")]
    public async Task<IActionResult> Marcar(int id, [FromBody] bool concluida)
    {
        var tarefa = await db.Tarefas.FindAsync(id);
        if (tarefa is null) return NotFound();
        tarefa.Concluida = concluida;
        await db.SaveChangesAsync();
        return NoContent();
    }

    [HttpDelete("{id:int}")]
    public async Task<IActionResult> Excluir(int id)
    {
        var tarefa = await db.Tarefas.FindAsync(id);
        if (tarefa is null) return NotFound();
        db.Tarefas.Remove(tarefa);
        await db.SaveChangesAsync();
        return NoContent();
    }
}