using HubAcademico.Api.Models;
using Microsoft.EntityFrameworkCore;

namespace HubAcademico.Api.Data;

public class AppDbContext(DbContextOptions<AppDbContext> options) : DbContext(options)
{
    public DbSet<Curso> Cursos => Set<Curso>();
    public DbSet<Perfil> Perfis => Set<Perfil>();
    public DbSet<Disciplina> Disciplinas => Set<Disciplina>();
    public DbSet<TarefaEstudo> Tarefas => Set<TarefaEstudo>();
    public DbSet<Avaliacao> Avaliacoes => Set<Avaliacao>();
    public DbSet<Falta> Faltas => Set<Falta>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        // Liga cada classe à tabela criada no script SQL
        modelBuilder.Entity<Curso>().ToTable("Curso");
        modelBuilder.Entity<Perfil>().ToTable("Perfil");
        modelBuilder.Entity<Perfil>().Property(p => p.Id).ValueGeneratedNever();
        modelBuilder.Entity<Disciplina>().ToTable("Disciplina");
        modelBuilder.Entity<TarefaEstudo>().ToTable("TarefaEstudo");
        modelBuilder.Entity<Avaliacao>().ToTable("Avaliacao");
        modelBuilder.Entity<Falta>().ToTable("Falta");
    }
}