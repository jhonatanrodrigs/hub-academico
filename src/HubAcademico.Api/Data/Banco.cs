using System.Text;
using System.Text.Json;
using HubAcademico.Api.Models;
using Microsoft.EntityFrameworkCore;

namespace HubAcademico.Api.Data;

public static class Banco
{
    // O que vem do banco antigo (ferramentas/exportar.sql)
    private record Exportacao(
        List<Usuario>? Usuarios, List<Curso>? Cursos, List<Disciplina>? Disciplinas,
        List<TarefaEstudo>? Tarefas, List<Avaliacao>? Avaliacoes, List<Falta>? Faltas,
        List<Certificado>? Certificados);

    // Cria as tabelas e, na primeira vez, traz os dados antigos
    public static void Preparar(AppDbContext db, string pasta)
    {
        using (var script = typeof(Banco).Assembly.GetManifestResourceStream("schema.sql")!)
            db.Database.ExecuteSqlRaw(new StreamReader(script).ReadToEnd());

        if (db.Usuarios.Any()) return;   // já tem dados: não mexe

        var arquivo = Path.Combine(pasta, "importar.txt");
        if (File.Exists(arquivo))
            Importar(db, arquivo);
        else
            db.Cursos.Add(new Curso { Usuario = new Usuario { Nome = "Eu" }, Nome = "Meu curso" });

        db.SaveChanges();   // grava tudo, ou nada
    }

    private static void Importar(AppDbContext db, string arquivo)
    {
        // o arquivo tem o texto "INICIO|...dados em base64...|FIM"
        var texto = string.Concat(File.ReadAllText(arquivo).Where(c => !char.IsWhiteSpace(c)));
        var inicio = texto.IndexOf("INICIO|", StringComparison.Ordinal) + "INICIO|".Length;
        var fim = texto.IndexOf("|FIM", StringComparison.Ordinal);
        var json = Encoding.Unicode.GetString(Convert.FromBase64String(texto[inicio..fim]));

        var dados = JsonSerializer.Deserialize<Exportacao>(json,
            new JsonSerializerOptions { PropertyNameCaseInsensitive = true })!;

        db.Usuarios.AddRange(dados.Usuarios ?? []);
        db.Cursos.AddRange(dados.Cursos ?? []);
        db.Disciplinas.AddRange(dados.Disciplinas ?? []);
        db.Tarefas.AddRange(dados.Tarefas ?? []);
        db.Avaliacoes.AddRange(dados.Avaliacoes ?? []);
        db.Faltas.AddRange(dados.Faltas ?? []);
        db.Certificados.AddRange(dados.Certificados ?? []);
    }

    // Cópia de segurança do dia (ficam as 7 mais novas)
    public static void Copiar(AppDbContext db, string pasta)
    {
        try
        {
            var arquivo = Path.Combine(pasta, $"aphrimorar-{DateTime.Now:yyyy-MM-dd}.db");
            var temporario = arquivo + ".tmp";
            File.Delete(temporario);
            db.Database.ExecuteSqlInterpolated($"VACUUM INTO {temporario}");
            File.Move(temporario, arquivo, overwrite: true);

            foreach (var antiga in Directory.GetFiles(pasta, "aphrimorar-*.db").OrderDescending().Skip(7))
                File.Delete(antiga);
        }
        catch (Exception erro)
        {
            // falhar na cópia não pode impedir o programa de abrir
            Console.WriteLine($"Não consegui fazer a cópia de segurança: {erro.Message}");
        }
    }
}