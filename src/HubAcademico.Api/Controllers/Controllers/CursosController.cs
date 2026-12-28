using HubAcademico.Api.Data;
using HubAcademico.Api.Dtos;
using HubAcademico.Api.Models;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace HubAcademico.Api.Controllers;

[ApiController]
[Route("api/cursos")]
public class CursosController(AppDbContext db) : ControllerBase
{
    [HttpGet]
    public async Task<List<Curso>> Listar() =>
        await db.Cursos.OrderBy(c => c.Id).ToListAsync();

    [HttpPost]
    public async Task<IActionResult> Criar(CursoEntrada entrada)
    {
        if (await db.Cursos.AnyAsync(c => c.Nome == entrada.Nome))
            return Conflict(new { title = "Já existe um curso com esse nome." });

        var novo = new Curso
        {
            Nome = entrada.Nome,
            Instituicao = entrada.Instituicao,
            Periodo = entrada.Periodo
        };
        db.Cursos.Add(novo);
        await db.SaveChangesAsync();
        return Created($"/api/cursos/{novo.Id}", novo);
    }

    [HttpPut("{id:int}")]
    public async Task<IActionResult> Atualizar(int id, CursoEntrada entrada)
    {
        var curso = await db.Cursos.FindAsync(id);
        if (curso is null) return NotFound();

        if (await db.Cursos.AnyAsync(c => c.Id != id && c.Nome == entrada.Nome))
            return Conflict(new { title = "Já existe um curso com esse nome." });

        curso.Nome = entrada.Nome;
        curso.Instituicao = entrada.Instituicao;
        curso.Periodo = entrada.Periodo;
        await db.SaveChangesAsync();
        return NoContent();
    }

    [HttpDelete("{id:int}")]
    public async Task<IActionResult> Excluir(int id)
    {
        var curso = await db.Cursos.FindAsync(id);
        if (curso is null) return NotFound();

        if (await db.Disciplinas.AnyAsync(d => d.CursoId == id))
            return Conflict(new { title = "Exclua antes as disciplinas desse curso." });

        db.Cursos.Remove(curso);
        await db.SaveChangesAsync();
        return NoContent();
    }
}