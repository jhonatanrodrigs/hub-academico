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
    [HttpPost]
    public async Task<IActionResult> Criar(TarefaEntrada entrada)
    {
        if (!await db.Disciplinas.AnyAsync(d => d.Id == entrada.DisciplinaId))
            return BadRequest(new { title = "Disciplina não encontrada." });

        var nova = new TarefaEstudo
        {
            DisciplinaId = entrada.DisciplinaId,
            Descricao = entrada.Descricao,
            Semana = Regras.InicioDaSemana(entrada.Semana ?? relogio.Hoje())
        };
        db.Tarefas.Add(nova);
        await db.SaveChangesAsync();
        return Created($"/api/tarefas/{nova.Id}", new { nova.Id });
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