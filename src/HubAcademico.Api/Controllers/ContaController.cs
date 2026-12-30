using System.ComponentModel.DataAnnotations;
using System.Security.Claims;
using HubAcademico.Api.Data;
using HubAcademico.Api.Models;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Authentication.Cookies;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace HubAcademico.Api.Controllers;

public record LoginEntrada(
    [Required, StringLength(100)] string Nome,
    [Required, StringLength(100, MinimumLength = 6)] string Senha,
    string? Confirmacao);   // só no primeiro acesso

public record ContaNovaEntrada(
    [Required, StringLength(100)] string Nome,
    [Required, StringLength(100, MinimumLength = 6)] string Senha,
    [Required] string Confirmacao,
    [Required, StringLength(100)] string Curso);

// Entrar, criar conta e sair. São as únicas rotas que não pedem login
[ApiController]
[AllowAnonymous]
[Route("api/conta")]
public class ContaController(AppDbContext db) : ControllerBase
{
    // gera e confere o hash da senha
    private static readonly PasswordHasher<Usuario> Cofre = new();

    [HttpPost("entrar")]
    public async Task<IActionResult> Entrar(LoginEntrada entrada)
    {
        var usuario = await Procurar(entrada.Nome);
        if (usuario is null) return Negar();

        if (usuario.SenhaHash is null)   // conta antiga: cria a senha agora
        {
            if (entrada.Confirmacao != entrada.Senha)
                return Conflict(new { title = "Primeiro acesso: repita a senha para confirmar." });
            usuario.SenhaHash = Cofre.HashPassword(usuario, entrada.Senha);
            await db.SaveChangesAsync();
        }
        else if (Cofre.VerifyHashedPassword(usuario, usuario.SenhaHash, entrada.Senha)
                 == PasswordVerificationResult.Failed)
        {
            return Negar();
        }

        await Autenticar(usuario);
        return NoContent();
    }

    [HttpPost("criar")]
    public async Task<IActionResult> Criar(ContaNovaEntrada entrada)
    {
        if (entrada.Confirmacao != entrada.Senha)
            return BadRequest(new { title = "As senhas não são iguais." });
        if (await Procurar(entrada.Nome) is not null)
            return Conflict(new { title = "Já existe um usuário com esse nome." });

        var novo = new Usuario { Nome = entrada.Nome.Trim() };
        novo.SenhaHash = Cofre.HashPassword(novo, entrada.Senha);
        db.Cursos.Add(new Curso { Usuario = novo, Nome = entrada.Curso });
        await db.SaveChangesAsync();   // grava o usuário e o curso juntos

        await Autenticar(novo);
        return NoContent();
    }

    [HttpPost("sair")]
    public async Task<IActionResult> Sair()
    {
        await HttpContext.SignOutAsync();
        return NoContent();
    }

    // Aqui ainda não há ninguém logado, então ignora o filtro global
    private Task<Usuario?> Procurar(string nome)
    {
        var limpo = nome.Trim();
        return db.Usuarios.IgnoreQueryFilters().FirstOrDefaultAsync(u => u.Nome == limpo);
    }

    // a mesma mensagem para nome errado ou senha errada
    private BadRequestObjectResult Negar() =>
        BadRequest(new { title = "Nome ou senha incorretos." });

    // Cria o cookie de login (vale até fechar o navegador)
    private Task Autenticar(Usuario usuario)
    {
        var identidade = new ClaimsIdentity(
            [new Claim(ClaimTypes.NameIdentifier, usuario.Id.ToString())],
            CookieAuthenticationDefaults.AuthenticationScheme);
        return HttpContext.SignInAsync(new ClaimsPrincipal(identidade));
    }
}