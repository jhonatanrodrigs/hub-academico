using HubAcademico.Api.Data;
using HubAcademico.Api.Dtos;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace HubAcademico.Api.Controllers;

// A própria conta. O filtro global garante que ninguém alcança a de outra pessoa
[ApiController]
[Route("api/usuarios")]
public class UsuariosController(AppDbContext db) : ControllerBase
{
    [HttpGet]
    public async Task<List<UsuarioSaida>> Listar() =>
        await db.Usuarios
            .Select(u => new UsuarioSaida(u.Id, u.Nome))
            .ToListAsync();

    [HttpPut("{id:int}")]
    public async Task<IActionResult> Atualizar(int id, UsuarioNomeEntrada entrada)
    {
        var usuario = await db.Usuarios.FindAsync(id);
        if (usuario is null) return NotFound();

        if (await db.Usuarios.IgnoreQueryFilters().AnyAsync(u => u.Id != id && u.Nome == entrada.Nome))
            return Conflict(new { title = "Já existe um usuário com esse nome." });

        usuario.Nome = entrada.Nome;
        await db.SaveChangesAsync();
        return NoContent();
    }

    // Apaga a própria conta e tudo o que é dela
    [HttpDelete("{id:int}")]
    public async Task<IActionResult> Excluir(int id)
    {
        var usuario = await db.Usuarios.FindAsync(id);
        if (usuario is null) return NotFound();

        // o banco apaga junto os estudos, provas e faltas de cada disciplina
        db.Disciplinas.RemoveRange(await db.Disciplinas.ToListAsync());
        db.Certificados.RemoveRange(await db.Certificados.ToListAsync());
        db.Cursos.RemoveRange(await db.Cursos.ToListAsync());
        db.Usuarios.Remove(usuario);
        await db.SaveChangesAsync();

        await HttpContext.SignOutAsync();
        return NoContent();
    }
}