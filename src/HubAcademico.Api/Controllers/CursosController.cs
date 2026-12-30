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
    public async Task<List<Curso>> Listar(int? usuarioId) =>
        await db.Cursos
            .Where(c => usuarioId == null || c.UsuarioId == usuarioId)
            .OrderBy(c => c.Id)
            .ToListAsync();

    [HttpPost]
    public async Task<IActionResult> Criar(CursoEntrada entrada)
    {
        if (!await db.Usuarios.AnyAsync(u => u.Id == entrada.UsuarioId))
            return BadRequest(new { title = "Usuário não encontrado." });

        if (await db.Cursos.AnyAsync(c => c.UsuarioId == entrada.UsuarioId && c.Nome == entrada.Nome))
            return Conflict(new { title = "Já existe um curso com esse nome." });

        var novo = new Curso
        {
            UsuarioId = entrada.UsuarioId,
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

        if (await db.Cursos.AnyAsync(c => c.Id != id && c.UsuarioId == curso.UsuarioId && c.Nome == entrada.Nome))
            return Conflict(new { title = "Já existe um curso com esse nome." });

        curso.Nome = entrada.Nome;
        curso.Instituicao = entrada.Instituicao;
        curso.Periodo = entrada.Periodo;
        await db.SaveChangesAsync();
        return NoContent();
    }

    // Apaga o curso com as disciplinas dele (o banco apaga estudos, provas e faltas junto)
    [HttpDelete("{id:int}")]
    public async Task<IActionResult> Excluir(int id)
    {
        var curso = await db.Cursos.FindAsync(id);
        if (curso is null) return NotFound();

        if (!await db.Cursos.AnyAsync(c => c.Id != id && c.UsuarioId == curso.UsuarioId))
            return Conflict(new { title = "Esse é o único curso deste usuário." });

        var disciplinas = await db.Disciplinas.Where(d => d.CursoId == id).ToListAsync();
        db.Disciplinas.RemoveRange(disciplinas);
        db.Cursos.Remove(curso);
        await db.SaveChangesAsync();   // apaga tudo junto, ou nada
        return NoContent();
    }
}