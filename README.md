# Hub Acadêmico

[![CI-CD](https://github.com/jhonatanrodrigs/hub-academico/actions/workflows/ci-cd.yml/badge.svg)](https://github.com/jhonatanrodrigs/hub-academico/actions/workflows/ci-cd.yml)

Sistema web para organizar a vida acadêmica: o que estudar na semana, provas, trabalhos e controle de faltas.

![Tela do Hub Acadêmico](docs/tela.png)

## Funcionalidades

- **Checklist semanal** do que estudar em cada disciplina
- **Provas e trabalhos** com contagem regressiva, em destaque quando faltam 3 dias ou menos
- **Controle de faltas**, mostrando quantas você ainda pode ter (limite de 25% das aulas)
- **Cadastro de disciplinas**

## Tecnologias

| Camada | Tecnologia |
|---|---|
| Back-end | C#, ASP.NET Core (.NET 10), Entity Framework Core |
| Front-end | HTML, CSS e JavaScript |
| Banco de dados | SQL Server 2022 |
| Documentação da API | Swagger |
| Testes | xUnit |
| Infraestrutura | Docker, Docker Compose e GitHub Actions |

## Como rodar

Você precisa do [Git](https://git-scm.com) e do [Docker Desktop](https://www.docker.com/products/docker-desktop/).

1. Baixe o projeto:

   ```powershell
   git clone https://github.com/jhonatanrodrigs/hub-academico.git
   cd hub-academico
   ```

2. Crie o arquivo de configuração:

   ```powershell
   Copy-Item .env.example .env
   ```

3. Abra o `.env` e troque o valor de `SA_PASSWORD`. O SQL Server exige pelo menos 8 caracteres, misturando letras maiúsculas, minúsculas, números e símbolos.

4. Suba a aplicação:

   ```powershell
   docker compose up -d --build
   ```

5. Acesse:
   - Sistema: http://localhost:8080
   - Swagger: http://localhost:8080/swagger

Para parar, rode `docker compose down`. Os dados continuam salvos.

## Desenvolvimento

Para rodar a API fora do Docker, você também precisa do [SDK do .NET 10](https://dotnet.microsoft.com/download). Troque `SUA_SENHA` pela senha do `.env`:

```powershell
docker compose up -d db
docker compose run --rm db-init
dotnet user-secrets set "ConnectionStrings:Default" 'Server=tcp:127.0.0.1,1433;Database=HubAcademico;User Id=sa;Password=SUA_SENHA;TrustServerCertificate=True' --project src/HubAcademico.Api
dotnet run --project src/HubAcademico.Api --launch-profile http
```

A API fica em http://localhost:5087.

Testes:

```powershell
dotnet test
```

## Rotas da API

| Método | Rota | O que faz |
|---|---|---|
| GET | `/api/painel` | Resumo da tela inicial |
| GET, POST | `/api/disciplinas` | Lista e cadastra disciplinas |
| DELETE | `/api/disciplinas/{id}` | Exclui uma disciplina e os itens ligados a ela |
| POST | `/api/tarefas` | Cria uma tarefa de estudo |
| PUT | `/api/tarefas/{id}/concluida` | Marca ou desmarca como concluída |
| DELETE | `/api/tarefas/{id}` | Exclui uma tarefa |
| POST | `/api/avaliacoes` | Cadastra prova ou trabalho |
| DELETE | `/api/avaliacoes/{id}` | Exclui prova ou trabalho |
| GET, POST | `/api/faltas` | Lista e lança faltas |
| DELETE | `/api/faltas/{id}` | Exclui uma falta |

## Estrutura

```
hub-academico/
├── .github/workflows/   # pipeline CI/CD
├── db/                  # script do banco
├── src/                 # API e front-end (wwwroot)
├── tests/               # testes das regras
├── Dockerfile
└── docker-compose.yml
```

## Pipeline

Cada pull request para a `main` roda os testes. Cada envio para a `main` também publica a imagem Docker no GitHub Container Registry.

## Próximos passos

- [ ] Bot de lembretes no Telegram
- [ ] Login de usuário
- [ ] Anotações das aulas e flashcards

> O projeto não tem login e foi feito para rodar no próprio computador.
