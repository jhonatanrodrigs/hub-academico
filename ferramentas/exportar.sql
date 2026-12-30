SET NOCOUNT ON;
SET QUOTED_IDENTIFIER ON;
GO
-- Junta todos os dados em um texto JSON
DECLARE @json nvarchar(max) = (
    SELECT
        (SELECT Id, Nome FROM dbo.Usuario FOR JSON PATH) AS usuarios,
        (SELECT Id, UsuarioId, Nome, Instituicao, Periodo FROM dbo.Curso FOR JSON PATH) AS cursos,
        (SELECT Id, CursoId, Nome, CargaHoraria, ConcluidaEm, Semestre FROM dbo.Disciplina FOR JSON PATH) AS disciplinas,
        (SELECT Id, DisciplinaId, Descricao, Semana, Concluida, Dia FROM dbo.TarefaEstudo FOR JSON PATH) AS tarefas,
        (SELECT Id, DisciplinaId, Tipo, Titulo, Data, Dificuldade FROM dbo.Avaliacao FOR JSON PATH) AS avaliacoes,
        (SELECT Id, DisciplinaId, Data, Quantidade FROM dbo.Falta FOR JSON PATH) AS faltas,
        (SELECT Id, UsuarioId, Nome, CargaHoraria FROM dbo.Certificado FOR JSON PATH) AS certificados
    FOR JSON PATH, WITHOUT_ARRAY_WRAPPER);

-- Converte para base64, para os acentos nao estragarem no caminho
DECLARE @bytes varbinary(max) = CAST(@json AS varbinary(max));
DECLARE @base64 varchar(max) =
    CAST(N'' AS xml).value('xs:base64Binary(sql:variable("@bytes"))', 'varchar(max)');
SELECT 'INICIO|' + @base64 + '|FIM';
GO
