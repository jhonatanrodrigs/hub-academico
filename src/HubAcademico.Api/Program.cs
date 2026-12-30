using HubAcademico.Api.Data;
using HubAcademico.Api.Services;
using Microsoft.EntityFrameworkCore;

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddControllers();
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen();

// O banco é um arquivo no computador
var banco = Path.Combine(Pastas.Dados(), "aphrimorar.db");
builder.Services.AddDbContext<AppDbContext>(o =>
    o.UseSqlite($"Data Source={banco};Foreign Keys=True"));

builder.Services.AddSingleton(TimeProvider.System);
builder.Services.AddSingleton<Relogio>();
builder.Services.AddScoped<PainelService>();

var app = builder.Build();

// Cria o banco (se precisar) e faz a cópia de segurança
using (var escopo = app.Services.CreateScope())
{
    var db = escopo.ServiceProvider.GetRequiredService<AppDbContext>();
    Banco.Preparar(db, Pastas.Dados());
    Banco.Copiar(db, Pastas.Copias());
}

// Outra cópia quando o programa fecha
app.Lifetime.ApplicationStopping.Register(() =>
{
    using var escopo = app.Services.CreateScope();
    Banco.Copiar(escopo.ServiceProvider.GetRequiredService<AppDbContext>(), Pastas.Copias());
});

if (app.Environment.IsDevelopment())
{
    app.UseSwagger();
    app.UseSwaggerUI();    // disponível em /swagger
}

app.UseDefaultFiles();     // abre o index.html
app.UseStaticFiles(new StaticFileOptions
{
    // o navegador confere se há versão nova antes de usar a guardada
    OnPrepareResponse = ctx => ctx.Context.Response.Headers.CacheControl = "no-cache"
});
app.MapControllers();

app.Run();