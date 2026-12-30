using System.Security.Claims;

namespace HubAcademico.Api.Services;

// Quem está usando o app agora (lido do cookie de login). 0 = ninguém
public class UsuarioAtual(IHttpContextAccessor acesso)
{
    public int Id =>
        int.TryParse(acesso.HttpContext?.User.FindFirstValue(ClaimTypes.NameIdentifier), out var id) ? id : 0;
}