using HubAcademico.Api;
using Microsoft.AspNetCore.Builder;
using Microsoft.Extensions.FileProviders;

namespace Aphrimorar.Desktop;

internal static class Program
{
    // endereço que só existe dentro do seu computador
    private const string Endereco = "http://127.0.0.1:5188";

    [STAThread]   // as janelas do Windows exigem isso
    private static void Main()
    {
        // se o programa já está aberto, não abre outro
        using var unico = new Mutex(true, "Aphrimorar", out var primeiro);
        if (!primeiro)
        {
            MessageBox.Show("O Aphrimorar já está aberto.", "Aphrimorar");
            return;
        }

        ApplicationConfiguration.Initialize();

        try
        {
            var telas = new EmbeddedFileProvider(typeof(Program).Assembly, "wwwroot");
            var app = Servidor.Montar(new WebApplicationOptions
            {
                Args = [$"--urls={Endereco}"],
                ContentRootPath = AppContext.BaseDirectory
            }, telas);

            app.StartAsync().GetAwaiter().GetResult();   // liga o servidor
            Application.Run(new Janela(Endereco));       // fica aqui até você fechar a janela
            Task.Run(() => app.StopAsync()).Wait();      // desliga e faz a cópia de segurança
        }
        catch (Exception erro)
        {
            MessageBox.Show($"Não consegui abrir o Aphrimorar.\n\n{erro.Message}", "Aphrimorar",
                MessageBoxButtons.OK, MessageBoxIcon.Error);
        }
    }
}