using HubAcademico.Api.Dtos;
using HubAcademico.Api.Services;
using Microsoft.AspNetCore.Mvc;

namespace HubAcademico.Api.Controllers;

[ApiController]
[Route("api")]
public class PainelController(PainelService painel) : ControllerBase
{
    [HttpGet("painel")]
    public Task<Painel> Ver(CancellationToken ct) => painel.MontarAsync(ct);
}