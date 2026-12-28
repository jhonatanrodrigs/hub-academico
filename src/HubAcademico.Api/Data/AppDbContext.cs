using HubAcademico.Api.Models;
using Microsoft.EntityFrameworkCore;

namespace HubAcademico.Api.Data;

public class AppDbContext(DbContextOptions<AppDbContext> options) : DbContext(options)
{
    public DbSet<Usuario> Usuarios => Set<Usuario>();
    public DbSet<Curso> Cursos => Set<Curso>();
    public DbSet<Disciplina> Disciplinas => Set<Disciplina>();
    public DbSet<TarefaEstudo> Tarefas => Set<TarefaEstudo>();
    public DbSet<Avaliacao> Avaliacoes => Set<Avaliacao>();
    public DbSet<Falta> Faltas => Set<Falta>();
    public DbSet<Certificado> Certificados => Set<Certificado>();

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
        modelBuilder.Entity<Disciplina>().HasOne<Curso>().WithMany().HasForeignKey(d => d.CursoId);
        modelBuilder.Entity<Certificado>().HasOne<Usuario>().WithMany().HasForeignKey(c => c.UsuarioId);
    }
}