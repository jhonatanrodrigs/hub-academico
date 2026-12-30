namespace HubAcademico.Api.Models;

public class Usuario
{
    public int Id { get; set; }
    public string Nome { get; set; } = "";
    public string? SenhaHash { get; set; }   // a senha nunca é guardada, só o "hash" dela
}

public class Curso
{
    public int Id { get; set; }
    public int UsuarioId { get; set; }
    public Usuario? Usuario { get; set; }
    public string Nome { get; set; } = "";
    public string? Instituicao { get; set; }
    public string? Periodo { get; set; }
}

public class Disciplina
{
    public int Id { get; set; }
    public int CursoId { get; set; }
    public Curso? Curso { get; set; }
    public string Nome { get; set; } = "";
    public int CargaHoraria { get; set; }
    public string? ConcluidaEm { get; set; }
    public string? Semestre { get; set; }
    public List<Falta> Faltas { get; set; } = [];
}

public class TarefaEstudo
{
    public int Id { get; set; }
    public int DisciplinaId { get; set; }
    public Disciplina? Disciplina { get; set; }
    public string Descricao { get; set; } = "";
    public DateOnly Semana { get; set; }
    public bool Concluida { get; set; }
    public int Dia { get; set; } = 1;
}

public class Avaliacao
{
    public int Id { get; set; }
    public int DisciplinaId { get; set; }
    public Disciplina? Disciplina { get; set; }
    public string Tipo { get; set; } = "Prova";
    public string Titulo { get; set; } = "";
    public DateOnly Data { get; set; }
    public string Dificuldade { get; set; } = "Média";
}

public class Falta
{
    public int Id { get; set; }
    public int DisciplinaId { get; set; }
    public Disciplina? Disciplina { get; set; }
    public DateOnly Data { get; set; }
    public int Quantidade { get; set; }
}

public class Certificado
{
    public int Id { get; set; }
    public int UsuarioId { get; set; }
    public string Nome { get; set; } = "";
    public int CargaHoraria { get; set; }
}