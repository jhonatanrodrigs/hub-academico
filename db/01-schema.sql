IF DB_ID('HubAcademico') IS NULL
    CREATE DATABASE HubAcademico;
GO
USE HubAcademico;
GO
IF OBJECT_ID('dbo.Disciplina') IS NULL
CREATE TABLE dbo.Disciplina (
    Id            INT IDENTITY(1,1) PRIMARY KEY,
    Nome          NVARCHAR(100) NOT NULL UNIQUE,
    CargaHoraria  INT NOT NULL CHECK (CargaHoraria > 0)  -- carga horária em horas
);
GO
IF OBJECT_ID('dbo.TarefaEstudo') IS NULL
CREATE TABLE dbo.TarefaEstudo (
    Id            INT IDENTITY(1,1) PRIMARY KEY,
    DisciplinaId  INT NOT NULL REFERENCES dbo.Disciplina(Id) ON DELETE CASCADE,
    Descricao     NVARCHAR(200) NOT NULL,
    Semana        DATE NOT NULL,                          -- segunda-feira da semana
    Concluida     BIT NOT NULL DEFAULT 0
);
GO
IF OBJECT_ID('dbo.Avaliacao') IS NULL
CREATE TABLE dbo.Avaliacao (
    Id            INT IDENTITY(1,1) PRIMARY KEY,
    DisciplinaId  INT NOT NULL REFERENCES dbo.Disciplina(Id) ON DELETE CASCADE,
    Tipo          NVARCHAR(10) NOT NULL CHECK (Tipo IN ('Prova', 'Trabalho')),
    Titulo        NVARCHAR(150) NOT NULL,
    Data          DATE NOT NULL
);
GO
IF OBJECT_ID('dbo.Falta') IS NULL
CREATE TABLE dbo.Falta (
    Id            INT IDENTITY(1,1) PRIMARY KEY,
    DisciplinaId  INT NOT NULL REFERENCES dbo.Disciplina(Id) ON DELETE CASCADE,
    Data          DATE NOT NULL,
    Quantidade    INT NOT NULL CHECK (Quantidade > 0)     -- aulas perdidas no dia
);
GO