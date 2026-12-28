using HubAcademico.Api.Data;
using HubAcademico.Api.Dtos;
using HubAcademico.Api.Models;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace HubAcademico.Api.Controllers;

[ApiController]
[Route("api/disciplinas")]
public class DisciplinasController(AppDbContext db) : ControllerBase
{
    [HttpGet]
    public async Task<List<DisciplinaSaida>> Listar(int? cursoId) =>
        await db.Disciplinas
            .Where(d => cursoId == null || d.CursoId == cursoId)
            .OrderBy(d => d.Nome)
            .Select(d => new DisciplinaSaida(d.Id, d.Nome, d.CargaHoraria, d.CursoId, d.ConcluidaEm, d.Semestre))
            .ToListAsync();

    [HttpPost]
    public async Task<IActionResult> Criar(DisciplinaEntrada entrada)
    {
        if (!await db.Cursos.AnyAsync(c => c.Id == entrada.CursoId))
            return BadRequest(new { title = "Curso não encontrado." });

        if (await db.Disciplinas.AnyAsync(d => d.Nome == entrada.Nome && d.CursoId == entrada.CursoId))
            return Conflict(new { title = "Já existe uma disciplina com esse nome nesse curso." });

        var nova = new Disciplina
        {
            CursoId = entrada.CursoId,
            Nome = entrada.Nome,
            CargaHoraria = entrada.CargaHoraria,
            ConcluidaEm = Limpar(entrada.ConcluidaEm),
            Semestre = Limpar(entrada.Semestre)
        };
        db.Disciplinas.Add(nova);
        await db.SaveChangesAsync();
        return Created($"/api/disciplinas/{nova.Id}",
        new DisciplinaSaida(nova.Id, nova.Nome, nova.CargaHoraria, nova.CursoId, nova.ConcluidaEm, nova.Semestre));
    }

    [HttpPut("{id:int}")]
    public async Task<IActionResult> Atualizar(int id, DisciplinaEntrada entrada)
    {
        var disciplina = await db.Disciplinas.FindAsync(id);
        if (disciplina is null) return NotFound();

        if (await db.Disciplinas.AnyAsync(d => d.Id != id && d.CursoId == disciplina.CursoId && d.Nome == entrada.Nome))
            return Conflict(new { title = "Já existe uma disciplina com esse nome nesse curso." });

        disciplina.Nome = entrada.Nome;
        disciplina.CargaHoraria = entrada.CargaHoraria;
        await db.SaveChangesAsync();
        return NoContent();
    }

    // Com semestre = concluir; vazio = voltar para "cursando"
    [HttpPut("{id:int}/conclusao")]
    public async Task<IActionResult> Concluir(int id, ConclusaoEntrada entrada)
    {
        var disciplina = await db.Disciplinas.FindAsync(id);
        if (disciplina is null) return NotFound();
        disciplina.ConcluidaEm = Limpar(entrada.Semestre);
        await db.SaveChangesAsync();
        return NoContent();
    }

    [HttpDelete("{id:int}")]
    public async Task<IActionResult> Excluir(int id)
    {
        var disciplina = await db.Disciplinas.FindAsync(id);
        if (disciplina is null) return NotFound();
        db.Disciplinas.Remove(disciplina);   // o banco apaga os itens ligados a ela
        await db.SaveChangesAsync();
        return NoContent();
    }

    private static string? Limpar(string? texto) =>
        string.IsNullOrWhiteSpace(texto) ? null : texto.Trim();
}