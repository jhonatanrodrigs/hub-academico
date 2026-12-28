using HubAcademico.Api.Data;
using HubAcademico.Api.Dtos;
using HubAcademico.Api.Models;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace HubAcademico.Api.Controllers;

[ApiController]
[Route("api/faltas")]
public class FaltasController(AppDbContext db) : ControllerBase
{
        [HttpGet]
    public async Task<List<FaltaSaida>> Listar(int? cursoId) =>
        await db.Faltas
            .Where(f => cursoId == null || f.Disciplina!.CursoId == cursoId)
            .OrderByDescending(f => f.Data)
            .Select(f => new FaltaSaida(f.Id, f.Disciplina!.Nome, f.Data, f.Quantidade))
            .ToListAsync();

    [HttpPost]
    public async Task<IActionResult> Criar(FaltaEntrada entrada)
    {
        if (!await db.Disciplinas.AnyAsync(d => d.Id == entrada.DisciplinaId))
            return BadRequest(new { title = "Disciplina não encontrada." });

        var nova = new Falta
        {
            DisciplinaId = entrada.DisciplinaId,
            Data = entrada.Data!.Value,
            Quantidade = entrada.Quantidade
        };
        db.Faltas.Add(nova);
        await db.SaveChangesAsync();
        return Created($"/api/faltas/{nova.Id}", new { nova.Id });
    }

    [HttpDelete("{id:int}")]
    public async Task<IActionResult> Excluir(int id)
    {
        var falta = await db.Faltas.FindAsync(id);
        if (falta is null) return NotFound();
        db.Faltas.Remove(falta);
        await db.SaveChangesAsync();
        return NoContent();
    }
}