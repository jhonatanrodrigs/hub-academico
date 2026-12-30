using System.Security.Claims;
using HubAcademico.Api.Data;
using HubAcademico.Api.Models;
using HubAcademico.Api.Services;
using Microsoft.AspNetCore.Http;
using Microsoft.Data.Sqlite;
using Microsoft.EntityFrameworkCore;

namespace HubAcademico.Tests;

public class IsolamentoTests
{
    // Um usuário não pode ver nem alcançar os dados de outro
    [Fact]
    public async Task UsuarioNaoEnxergaDadosDeOutro()
    {
        using var conexao = new SqliteConnection("Data Source=:memory:");   // banco só para o teste
        conexao.Open();
        var opcoes = new DbContextOptionsBuilder<AppDbContext>().UseSqlite(conexao).Options;

        var ana = new Usuario { Nome = "Ana" };
        var bia = new Usuario { Nome = "Bia" };
        var daAna = new Disciplina { Nome = "Álgebra", CargaHoraria = 64, Curso = new Curso { Nome = "SI", Usuario = ana } };
        var daBia = new Disciplina { Nome = "Libras", CargaHoraria = 64, Curso = new Curso { Nome = "SI", Usuario = bia } };

        using (var db = Abrir(opcoes, 0))
        {
            Banco.Preparar(db, Directory.CreateTempSubdirectory().FullName);
            db.AddRange(daAna, daBia);
            await db.SaveChangesAsync();
        }

        using (var db = Abrir(opcoes, ana.Id))
        {
            Assert.Equal("Álgebra", Assert.Single(await db.Disciplinas.ToListAsync()).Nome);
            Assert.Equal("Ana", Assert.Single(await db.Usuarios.ToListAsync()).Nome);
            Assert.Null(await db.Disciplinas.FindAsync(daBia.Id));   // nem pedindo pelo número
        }

        using (var db = Abrir(opcoes, 0))   // sem login, não vê nada
            Assert.Empty(await db.Disciplinas.ToListAsync());
    }

    // Abre o banco como se o usuário informado estivesse logado
    private static AppDbContext Abrir(DbContextOptions<AppDbContext> opcoes, int usuario)
    {
        var contexto = new DefaultHttpContext
        {
            User = new ClaimsPrincipal(new ClaimsIdentity(
                [new Claim(ClaimTypes.NameIdentifier, usuario.ToString())]))
        };
        return new AppDbContext(opcoes, new UsuarioAtual(new Acesso { HttpContext = contexto }));
    }

    private class Acesso : IHttpContextAccessor
    {
        public HttpContext? HttpContext { get; set; }
    }
}