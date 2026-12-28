using System.ComponentModel.DataAnnotations;

namespace HubAcademico.Api.Dtos;

// O que a API recebe
public record CursoEntrada(
    [Required, StringLength(100)] string Nome,
    [StringLength(100)] string? Instituicao,
    [StringLength(50)] string? Periodo);

public record DisciplinaEntrada(
    [Required, StringLength(100)] string Nome,
    [Range(1, 1000)] int CargaHoraria,
    int CursoId = 1);

public record TarefaEntrada(
    int DisciplinaId,
    [Required, StringLength(200)] string Descricao,
    DateOnly? Semana,
    [Range(1, 7)] int Dia = 1);

public record AvaliacaoEntrada(
    int DisciplinaId,
    [Required, RegularExpression("^(Prova|Trabalho)$")] string Tipo,
    [Required, StringLength(150)] string Titulo,
    [Required] DateOnly? Data,
    [RegularExpression("^(Fácil|Média|Difícil)$")] string Dificuldade = "Média");

public record FaltaEntrada(
    int DisciplinaId,
    [Required] DateOnly? Data,
    [Range(1, 20)] int Quantidade);

// O que a API devolve
public record DisciplinaSaida(int Id, string Nome, int CargaHoraria, int CursoId);
public record TarefaSaida(int Id, string Disciplina, string Descricao, bool Concluida, int Dia);
public record AvaliacaoSaida(int Id, string Disciplina, string Tipo, string Titulo, DateOnly Data, int DiasRestantes, string Dificuldade);
public record FaltaSaida(int Id, string Disciplina, DateOnly Data, int Quantidade);
public record ResumoFaltas(string Disciplina, int Faltas, int Limite, int Restantes);
public record Painel(
    DateOnly Hoje,
    List<TarefaSaida> Tarefas,
    List<AvaliacaoSaida> Avaliacoes,
    List<ResumoFaltas> Faltas);

public record PerfilEntrada(
    [Required, StringLength(100)] string Nome);