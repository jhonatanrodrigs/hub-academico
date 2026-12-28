using HubAcademico.Api.Services;

namespace HubAcademico.Tests;

public class RegrasTests
{
    [Theory]
    [InlineData(54, 16)]  // 16,2 arredonda para baixo
    [InlineData(60, 18)]
    [InlineData(27, 8)]
    public void LimiteDeFaltas_e_25_por_cento(int carga, int esperado) =>
        Assert.Equal(esperado, Regras.LimiteDeFaltas(carga));

    [Theory]
    [InlineData("2026-12-21", "2026-12-21")]   // segunda
    [InlineData("2026-12-23", "2026-12-21")]   // quarta
    [InlineData("2026-12-27", "2026-12-21")]   // domingo
    public void InicioDaSemana_volta_para_segunda(string data, string esperado) =>
        Assert.Equal(DateOnly.Parse(esperado), Regras.InicioDaSemana(DateOnly.Parse(data)));

    [Fact]
    public void DiasRestantes_atravessa_o_ano() =>
        Assert.Equal(9, Regras.DiasRestantes(new(2026, 12, 23), new(2027, 1, 1)));

    [Theory]
    [InlineData(6, 1)]     // antes das 7h: falta 1 hora
    [InlineData(7, 24)]    // exatamente 7h: só amanhã
    [InlineData(8, 23)]
    public void AteProximoEnvio_calcula_a_espera(int horaAtual, int horas)
    {
        var agora = new DateTimeOffset(2026, 12, 23, horaAtual, 0, 0, TimeSpan.FromHours(-3));
        Assert.Equal(TimeSpan.FromHours(horas), Regras.AteProximoEnvio(agora, 7));
    }
}