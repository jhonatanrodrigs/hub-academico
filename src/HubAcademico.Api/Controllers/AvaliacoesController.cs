using HubAcademico.Api.Data;
using HubAcademico.Api.Dtos;
using HubAcademico.Api.Models;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace HubAcademico.Api.Controllers;

[ApiController]
[Route("api/avaliacoes")]
public class AvaliacoesController(AppDbContext db) : ControllerBase
{
    [HttpPost]
    public async Task<IActionResult> Criar(AvaliacaoEntrada entrada)
    {
        if (!await db.Disciplinas.AnyAsync(d => d.Id == entrada.DisciplinaId))
            return BadRequest(new { title = "Disciplina não encontrada." });

        var nova = new Avaliacao
        {
            DisciplinaId = entrada.DisciplinaId,
            Tipo = entrada.Tipo,
            Titulo = entrada.Titulo,
            Data = entrada.Data!.Value,
            Dificuldade = entrada.Dificuldade
        };
        db.Avaliacoes.Add(nova);
        await db.SaveChangesAsync();
        return Created($"/api/avaliacoes/{nova.Id}", new { nova.Id });
    }

    [HttpPut("{id:int}")]
    public async Task<IActionResult> Atualizar(int id, AvaliacaoEntrada entrada)
    {
        var avaliacao = await db.Avaliacoes.FindAsync(id);
        if (avaliacao is null) return NotFound();

        if (!await db.Disciplinas.AnyAsync(d => d.Id == entrada.DisciplinaId))
            return BadRequest(new { title = "Disciplina não encontrada." });

        avaliacao.DisciplinaId = entrada.DisciplinaId;
        avaliacao.Tipo = entrada.Tipo;
        avaliacao.Titulo = entrada.Titulo;
        avaliacao.Data = entrada.Data!.Value;
        avaliacao.Dificuldade = entrada.Dificuldade;
        await db.SaveChangesAsync();
        return NoContent();
    }

    [HttpDelete("{id:int}")]
    public async Task<IActionResult> Excluir(int id)
    {
        var avaliacao = await db.Avaliacoes.FindAsync(id);
        if (avaliacao is null) return NotFound();
        db.Avaliacoes.Remove(avaliacao);
        await db.SaveChangesAsync();
        return NoContent();
    }
}