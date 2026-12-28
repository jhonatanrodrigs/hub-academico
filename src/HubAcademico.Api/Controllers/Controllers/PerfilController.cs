using HubAcademico.Api.Data;
using HubAcademico.Api.Dtos;
using HubAcademico.Api.Models;
using Microsoft.AspNetCore.Mvc;

namespace HubAcademico.Api.Controllers;

[ApiController]
[Route("api/perfil")]
public class PerfilController(AppDbContext db) : ControllerBase
{
    [HttpGet]
    public async Task<PerfilEntrada> Ver()
    {
        var perfil = await db.Perfis.FindAsync(1);
        return new PerfilEntrada(perfil?.Nome ?? "");
    }

    [HttpPut]
    public async Task<IActionResult> Salvar(PerfilEntrada entrada)
    {
        var perfil = await db.Perfis.FindAsync(1);
        if (perfil is null)
            db.Perfis.Add(new Perfil { Id = 1, Nome = entrada.Nome });
        else
            perfil.Nome = entrada.Nome;

        await db.SaveChangesAsync();
        return NoContent();
    }
}