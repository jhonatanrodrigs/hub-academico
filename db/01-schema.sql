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
-- Cursos (faculdade e técnicos)
IF OBJECT_ID('dbo.Curso') IS NULL
CREATE TABLE dbo.Curso (
    Id          INT IDENTITY(1,1) PRIMARY KEY,
    Nome        NVARCHAR(100) NOT NULL UNIQUE,
    Instituicao NVARCHAR(100) NULL,
    Periodo     NVARCHAR(50)  NULL
);
GO
-- Dados do dono do app: só existe uma linha
IF OBJECT_ID('dbo.Perfil') IS NULL
CREATE TABLE dbo.Perfil (
    Id   INT NOT NULL PRIMARY KEY CHECK (Id = 1),
    Nome NVARCHAR(100) NOT NULL
);
GO
IF NOT EXISTS (SELECT 1 FROM dbo.Curso)
    INSERT INTO dbo.Curso (Nome, Instituicao, Periodo)
    VALUES (N'Sistemas de Informação', N'IFG', N'1º período');
GO
-- Cada disciplina pertence a um curso (as que já existem vão para o primeiro)
IF COL_LENGTH('dbo.Disciplina', 'CursoId') IS NULL
    ALTER TABLE dbo.Disciplina ADD CursoId INT NOT NULL
        CONSTRAINT DF_Disciplina_Curso DEFAULT 1
        CONSTRAINT FK_Disciplina_Curso REFERENCES dbo.Curso(Id);
GO
-- O nome passa a ser único dentro de cada curso
IF INDEXPROPERTY(OBJECT_ID('dbo.Disciplina'), 'UQ_Disciplina_CursoNome', 'IndexID') IS NULL
BEGIN
    DECLARE @antiga sysname = (SELECT name FROM sys.key_constraints
        WHERE parent_object_id = OBJECT_ID('dbo.Disciplina') AND type = 'UQ');
    IF @antiga IS NOT NULL
        EXEC('ALTER TABLE dbo.Disciplina DROP CONSTRAINT ' + @antiga);
    ALTER TABLE dbo.Disciplina
        ADD CONSTRAINT UQ_Disciplina_CursoNome UNIQUE (CursoId, Nome);
END
GO
-- Dificuldade de cada prova ou trabalho
IF COL_LENGTH('dbo.Avaliacao', 'Dificuldade') IS NULL
    ALTER TABLE dbo.Avaliacao ADD Dificuldade NVARCHAR(10) NOT NULL
        CONSTRAINT DF_Avaliacao_Dificuldade DEFAULT N'Média'
        CONSTRAINT CK_Avaliacao_Dificuldade CHECK (Dificuldade IN (N'Fácil', N'Média', N'Difícil'));
GO
-- Dia da semana de cada estudo: 1 = segunda ... 7 = domingo
IF COL_LENGTH('dbo.TarefaEstudo', 'Dia') IS NULL
    ALTER TABLE dbo.TarefaEstudo ADD Dia INT NOT NULL
        CONSTRAINT DF_Tarefa_Dia DEFAULT 1
        CONSTRAINT CK_Tarefa_Dia CHECK (Dia BETWEEN 1 AND 7);
GO

-- Semestre em que a disciplina foi concluída (NULL = ainda cursando)
IF COL_LENGTH('dbo.Disciplina', 'ConcluidaEm') IS NULL
    ALTER TABLE dbo.Disciplina ADD ConcluidaEm NVARCHAR(10) NULL;
GO
-- Cursos complementares (certificados)
IF OBJECT_ID('dbo.Certificado') IS NULL
CREATE TABLE dbo.Certificado (
    Id           INT IDENTITY(1,1) PRIMARY KEY,
    Nome         NVARCHAR(150) NOT NULL,
    CargaHoraria INT NOT NULL CHECK (CargaHoraria > 0)
);
GO

-- Semestre em que a disciplina é cursada
IF COL_LENGTH('dbo.Disciplina', 'Semestre') IS NULL
    ALTER TABLE dbo.Disciplina ADD Semestre NVARCHAR(10) NULL;
GO
UPDATE dbo.Disciplina SET Semestre = ConcluidaEm
WHERE Semestre IS NULL AND ConcluidaEm IS NOT NULL;
GO

-- Usuários: cada um tem os seus cursos, disciplinas e certificados
IF OBJECT_ID('dbo.Usuario') IS NULL
CREATE TABLE dbo.Usuario (
    Id    INT IDENTITY(1,1) PRIMARY KEY,
    Nome  NVARCHAR(100) NOT NULL
);
GO
-- O primeiro usuário é o dono do app: tudo o que já existe fica com ele
IF NOT EXISTS (SELECT 1 FROM dbo.Usuario)
    INSERT INTO dbo.Usuario (Nome)
    VALUES (COALESCE((SELECT Nome FROM dbo.Perfil WHERE Id = 1), N'Eu'));
GO
IF COL_LENGTH('dbo.Curso', 'UsuarioId') IS NULL
    ALTER TABLE dbo.Curso ADD UsuarioId INT NOT NULL
        CONSTRAINT DF_Curso_Usuario DEFAULT 1
        CONSTRAINT FK_Curso_Usuario REFERENCES dbo.Usuario(Id);
GO
IF COL_LENGTH('dbo.Certificado', 'UsuarioId') IS NULL
    ALTER TABLE dbo.Certificado ADD UsuarioId INT NOT NULL
        CONSTRAINT DF_Certificado_Usuario DEFAULT 1
        CONSTRAINT FK_Certificado_Usuario REFERENCES dbo.Usuario(Id);
GO
-- O nome do curso passa a ser único para cada usuário
IF INDEXPROPERTY(OBJECT_ID('dbo.Curso'), 'UQ_Curso_UsuarioNome', 'IndexID') IS NULL
BEGIN
    DECLARE @antigaDoCurso sysname = (SELECT name FROM sys.key_constraints
        WHERE parent_object_id = OBJECT_ID('dbo.Curso') AND type = 'UQ');
    IF @antigaDoCurso IS NOT NULL
        EXEC('ALTER TABLE dbo.Curso DROP CONSTRAINT ' + @antigaDoCurso);
    ALTER TABLE dbo.Curso
        ADD CONSTRAINT UQ_Curso_UsuarioNome UNIQUE (UsuarioId, Nome);
END
GO
