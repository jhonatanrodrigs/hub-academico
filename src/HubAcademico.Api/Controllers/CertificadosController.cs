using HubAcademico.Api.Data;
using HubAcademico.Api.Dtos;
using HubAcademico.Api.Models;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace HubAcademico.Api.Controllers;

[ApiController]
[Route("api/certificados")]
public class CertificadosController(AppDbContext db) : ControllerBase
{
    [HttpGet]
    public async Task<List<CertificadoSaida>> Listar(int? usuarioId) =>
        await db.Certificados
            .Where(c => usuarioId == null || c.UsuarioId == usuarioId)
            .OrderBy(c => c.Nome)
            .Select(c => new CertificadoSaida(c.Id, c.Nome, c.CargaHoraria))
            .ToListAsync();

    [HttpPost]
    public async Task<IActionResult> Criar(CertificadoEntrada entrada)
    {
        if (!await db.Usuarios.AnyAsync(u => u.Id == entrada.UsuarioId))
            return BadRequest(new { title = "Usuário não encontrado." });

        var novo = new Certificado
        {
            UsuarioId = entrada.UsuarioId,
            Nome = entrada.Nome,
            CargaHoraria = entrada.CargaHoraria
        };
        db.Certificados.Add(novo);
        await db.SaveChangesAsync();
        return Created($"/api/certificados/{novo.Id}",
            new CertificadoSaida(novo.Id, novo.Nome, novo.CargaHoraria));
    }

    [HttpDelete("{id:int}")]
    public async Task<IActionResult> Excluir(int id)
    {
        var certificado = await db.Certificados.FindAsync(id);
        if (certificado is null) return NotFound();
        db.Certificados.Remove(certificado);
        await db.SaveChangesAsync();
        return NoContent();
    }
}