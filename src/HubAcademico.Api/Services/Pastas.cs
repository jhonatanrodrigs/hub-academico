namespace HubAcademico.Api.Services;

// Onde o Aphrimorar guarda os arquivos no computador
public static class Pastas
{
    // O banco em uso fica no computador, fora do OneDrive
    public static string Dados() =>
        Criar(Path.Combine(
            Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),
            "Aphrimorar"));

    // As cópias de segurança vão para o OneDrive. Sem OneDrive, vão para Documentos
    public static string Copias()
    {
        var oneDrive = Environment.GetEnvironmentVariable("OneDriveConsumer")   // conta pessoal
            ?? Environment.GetEnvironmentVariable("OneDrive");

        var destino = Directory.Exists(oneDrive)
            ? oneDrive
            : Environment.GetFolderPath(Environment.SpecialFolder.MyDocuments);

        return Criar(Path.Combine(destino, "Aphrimorar", "copias"));
    }

    private static string Criar(string pasta)
    {
        Directory.CreateDirectory(pasta);
        return pasta;
    }
}