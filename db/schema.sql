-- Banco do Aphrimorar (SQLite). Roda toda vez que o programa abre:
-- só cria o que ainda não existe.

CREATE TABLE IF NOT EXISTS Usuario (
    Id        INTEGER PRIMARY KEY AUTOINCREMENT,
    Nome      TEXT NOT NULL COLLATE NOCASE,
    SenhaHash TEXT NULL                       -- usado no passo do login
);

CREATE TABLE IF NOT EXISTS Curso (
    Id          INTEGER PRIMARY KEY AUTOINCREMENT,
    UsuarioId   INTEGER NOT NULL REFERENCES Usuario(Id),
    Nome        TEXT NOT NULL COLLATE NOCASE,
    Instituicao TEXT NULL,
    Periodo     TEXT NULL,
    UNIQUE (UsuarioId, Nome)
);

CREATE TABLE IF NOT EXISTS Disciplina (
    Id           INTEGER PRIMARY KEY AUTOINCREMENT,
    CursoId      INTEGER NOT NULL REFERENCES Curso(Id),
    Nome         TEXT NOT NULL COLLATE NOCASE,
    CargaHoraria INTEGER NOT NULL CHECK (CargaHoraria > 0),   -- em horas
    ConcluidaEm  TEXT NULL,
    Semestre     TEXT NULL,
    UNIQUE (CursoId, Nome)
);

CREATE TABLE IF NOT EXISTS TarefaEstudo (
    Id           INTEGER PRIMARY KEY AUTOINCREMENT,
    DisciplinaId INTEGER NOT NULL REFERENCES Disciplina(Id) ON DELETE CASCADE,
    Descricao    TEXT NOT NULL,
    Semana       TEXT NOT NULL,               -- segunda-feira da semana
    Concluida    INTEGER NOT NULL DEFAULT 0,
    Dia          INTEGER NOT NULL DEFAULT 1 CHECK (Dia BETWEEN 1 AND 7)
);

CREATE TABLE IF NOT EXISTS Avaliacao (
    Id           INTEGER PRIMARY KEY AUTOINCREMENT,
    DisciplinaId INTEGER NOT NULL REFERENCES Disciplina(Id) ON DELETE CASCADE,
    Tipo         TEXT NOT NULL CHECK (Tipo IN ('Prova', 'Trabalho')),
    Titulo       TEXT NOT NULL,
    Data         TEXT NOT NULL,
    Dificuldade  TEXT NOT NULL DEFAULT 'Média' CHECK (Dificuldade IN ('Fácil', 'Média', 'Difícil'))
);

CREATE TABLE IF NOT EXISTS Falta (
    Id           INTEGER PRIMARY KEY AUTOINCREMENT,
    DisciplinaId INTEGER NOT NULL REFERENCES Disciplina(Id) ON DELETE CASCADE,
    Data         TEXT NOT NULL,
    Quantidade   INTEGER NOT NULL CHECK (Quantidade > 0)     -- aulas perdidas no dia
);

CREATE TABLE IF NOT EXISTS Certificado (
    Id           INTEGER PRIMARY KEY AUTOINCREMENT,
    UsuarioId    INTEGER NOT NULL REFERENCES Usuario(Id),
    Nome         TEXT NOT NULL,
    CargaHoraria INTEGER NOT NULL CHECK (CargaHoraria > 0)
);
