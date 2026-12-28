using HubAcademico.Api.Data;
using HubAcademico.Api.Dtos;
using HubAcademico.Api.Models;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace HubAcademico.Api.Controllers;

// Cada usuário tem os próprios dados (ainda sem senha)
[ApiController]
[Route("api/usuarios")]
public class UsuariosController(AppDbContext db) : ControllerBase
{
    [HttpGet]
    public async Task<List<UsuarioSaida>> Listar() =>
        await db.Usuarios
            .OrderBy(u => u.Id)
            .Select(u => new UsuarioSaida(u.Id, u.Nome))
            .ToListAsync();

    [HttpPost]
    public async Task<IActionResult> Criar(UsuarioEntrada entrada)
    {
        if (await db.Usuarios.AnyAsync(u => u.Nome == entrada.Nome))
            return Conflict(new { title = "Já existe um usuário com esse nome." });

        var novo = new Usuario { Nome = entrada.Nome };
        db.Cursos.Add(new Curso
        {
            Usuario = novo,
            Nome = entrada.Curso,
            Instituicao = entrada.Instituicao,
            Periodo = entrada.Periodo
        });
        await db.SaveChangesAsync();   // grava o usuário e o curso juntos
        return Created($"/api/usuarios/{novo.Id}", new UsuarioSaida(novo.Id, novo.Nome));
    }

    [HttpPut("{id:int}")]
    public async Task<IActionResult> Atualizar(int id, UsuarioNomeEntrada entrada)
    {
        var usuario = await db.Usuarios.FindAsync(id);
        if (usuario is null) return NotFound();

        if (await db.Usuarios.AnyAsync(u => u.Id != id && u.Nome == entrada.Nome))
            return Conflict(new { title = "Já existe um usuário com esse nome." });

        usuario.Nome = entrada.Nome;
        await db.SaveChangesAsync();
        return NoContent();
    }

    // Apaga o usuário e tudo o que é dele
    [HttpDelete("{id:int}")]
    public async Task<IActionResult> Excluir(int id)
    {
        var usuario = await db.Usuarios.FindAsync(id);
        if (usuario is null) return NotFound();

        if (!await db.Usuarios.AnyAsync(u => u.Id != id))
            return Conflict(new { title = "Esse é o único usuário, então não dá para excluir." });

        var cursos = await db.Cursos.Where(c => c.UsuarioId == id).ToListAsync();
        var idsDosCursos = cursos.Select(c => c.Id).ToList();

        // o banco apaga junto os estudos, provas e faltas de cada disciplina
        db.Disciplinas.RemoveRange(
            await db.Disciplinas.Where(d => idsDosCursos.Contains(d.CursoId)).ToListAsync());
        db.Certificados.RemoveRange(
            await db.Certificados.Where(c => c.UsuarioId == id).ToListAsync());
        db.Cursos.RemoveRange(cursos);
        db.Usuarios.Remove(usuario);

        await db.SaveChangesAsync();
        return NoContent();
    }
}
