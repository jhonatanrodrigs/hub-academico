namespace HubAcademico.Api.Services;

// Regras puras, sem banco: são as mais fáceis de testar
public static class Regras
{
    // Presença mínima de 75%: pode faltar até 25% das aulas
    public static int LimiteDeFaltas(int cargaHoraria) => cargaHoraria * 25 / 100;

    public static DateOnly InicioDaSemana(DateOnly data) =>
        data.AddDays(-(((int)data.DayOfWeek + 6) % 7));

    public static int DiasRestantes(DateOnly hoje, DateOnly data) =>
        data.DayNumber - hoje.DayNumber;

    public static TimeSpan AteProximoEnvio(DateTimeOffset agora, int hora)
    {
        var proximo = new DateTimeOffset(agora.Date.AddHours(hora), agora.Offset);
        if (proximo <= agora) proximo = proximo.AddDays(1);
        return proximo - agora;
    }
}