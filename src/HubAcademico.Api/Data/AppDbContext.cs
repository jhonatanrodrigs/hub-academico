using HubAcademico.Api.Models;
using HubAcademico.Api.Services;
using Microsoft.EntityFrameworkCore;

namespace HubAcademico.Api.Data;

public class AppDbContext(DbContextOptions<AppDbContext> options, UsuarioAtual atual) : DbContext(options)
{
    public DbSet<Usuario> Usuarios => Set<Usuario>();
    public DbSet<Curso> Cursos => Set<Curso>();
    public DbSet<Disciplina> Disciplinas => Set<Disciplina>();
    public DbSet<TarefaEstudo> Tarefas => Set<TarefaEstudo>();
    public DbSet<Avaliacao> Avaliacoes => Set<Avaliacao>();
    public DbSet<Falta> Faltas => Set<Falta>();
    public DbSet<Certificado> Certificados => Set<Certificado>();

    // Quem está logado (o EF lê de novo em cada consulta)
    private int Eu => atual.Id;

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        // Liga cada classe à tabela criada no script SQL
        modelBuilder.Entity<Usuario>().ToTable("Usuario");
        modelBuilder.Entity<Curso>().ToTable("Curso");
        modelBuilder.Entity<Disciplina>().ToTable("Disciplina");
        modelBuilder.Entity<TarefaEstudo>().ToTable("TarefaEstudo");
        modelBuilder.Entity<Avaliacao>().ToTable("Avaliacao");
        modelBuilder.Entity<Falta>().ToTable("Falta");
        modelBuilder.Entity<Certificado>().ToTable("Certificado");

        // Ligações que o EF precisa conhecer para apagar na ordem certa
        modelBuilder.Entity<Disciplina>().HasOne(d => d.Curso).WithMany().HasForeignKey(d => d.CursoId);
        modelBuilder.Entity<Certificado>().HasOne<Usuario>().WithMany().HasForeignKey(c => c.UsuarioId);

        // Filtro global: toda consulta só enxerga o que é de quem está logado
        modelBuilder.Entity<Usuario>().HasQueryFilter(u => u.Id == Eu);
        modelBuilder.Entity<Curso>().HasQueryFilter(c => c.UsuarioId == Eu);
        modelBuilder.Entity<Disciplina>().HasQueryFilter(d => d.Curso!.UsuarioId == Eu);
        modelBuilder.Entity<TarefaEstudo>().HasQueryFilter(t => t.Disciplina!.Curso!.UsuarioId == Eu);
        modelBuilder.Entity<Avaliacao>().HasQueryFilter(a => a.Disciplina!.Curso!.UsuarioId == Eu);
        modelBuilder.Entity<Falta>().HasQueryFilter(f => f.Disciplina!.Curso!.UsuarioId == Eu);
        modelBuilder.Entity<Certificado>().HasQueryFilter(c => c.UsuarioId == Eu);
    }
}