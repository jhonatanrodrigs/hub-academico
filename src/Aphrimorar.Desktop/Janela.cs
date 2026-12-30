using HubAcademico.Api.Services;
using Microsoft.Web.WebView2.WinForms;

namespace Aphrimorar.Desktop;

// A janela do programa: um navegador sem barra de endereço
internal class Janela : Form
{
    private readonly WebView2 tela = new() { Dock = DockStyle.Fill };

    public Janela(string endereco)
    {
        Text = "Aphrimorar";
        Icon = Icon.ExtractAssociatedIcon(Environment.ProcessPath!);
        MinimumSize = new Size(800, 600);
        Size = new Size(1200, 800);
        WindowState = FormWindowState.Maximized;

        // o navegador interno guarda os arquivos dele junto com os dados do app
        tela.CreationProperties = new CoreWebView2CreationProperties
        {
            UserDataFolder = Path.Combine(Pastas.Dados(), "navegador")
        };
        tela.CoreWebView2InitializationCompleted += (_, e) =>
        {
            if (!e.IsSuccess)
                MessageBox.Show($"Não consegui abrir a tela.\n\n{e.InitializationException?.Message}", "Aphrimorar");
        };

        Controls.Add(tela);
        tela.Source = new Uri(endereco);
    }
}