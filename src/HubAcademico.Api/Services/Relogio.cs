namespace HubAcademico.Api.Services;

// "Hoje" no horário de Brasília, mesmo que o servidor esteja em UTC
public class Relogio(TimeProvider tempo)
{
    private static readonly TimeZoneInfo Fuso =
        TimeZoneInfo.FindSystemTimeZoneById("America/Sao_Paulo");

    public DateTimeOffset Agora() => TimeZoneInfo.ConvertTime(tempo.GetUtcNow(), Fuso);

    public DateOnly Hoje() => DateOnly.FromDateTime(Agora().DateTime);
}