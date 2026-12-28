# Aphrimorar

[![CI-CD](https://github.com/jhonatanrodrigs/hub-academico/actions/workflows/ci-cd.yml/badge.svg)](https://github.com/jhonatanrodrigs/hub-academico/actions/workflows/ci-cd.yml)

Sistema web para organizar a vida acadêmica: disciplinas, estudos da semana, provas, trabalhos, faltas e certificados, separados por curso.

![Tela inicial do Aphrimorar](docs/tela.png)

## Funcionalidades

- **Visão geral** com disciplinas em andamento, próxima avaliação, progresso da semana e horas em certificados
- **Vários usuários e cursos**: cada pessoa tem os próprios cursos, e cada curso tem a sua aba
- **Disciplinas** com carga horária em horas, que podem ser concluídas e reabertas
- **Estudos Semanais** por dia, com progresso, navegação entre semanas e opção de trazer o que ficou pendente
- **Provas e Trabalhos** com dificuldade (fácil, média ou difícil) e contagem regressiva, em destaque quando faltam 3 dias ou menos
- **Faltas** lançadas por dia (cada dia vale 2 aulas) e agrupadas por disciplina
- **Certificados** de cursos complementares, com o total de horas
- **Layout responsivo**, para computador e celular

## Tecnologias

| Camada | Tecnologia |
|---|---|
| Back-end | C#, ASP.NET Core (.NET 10), Entity Framework Core |
| Front-end | HTML, CSS e JavaScript, sem framework |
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

### Atualizando de uma versão anterior

Rode `git pull` e depois `docker compose up -d --build`. O script do banco roda de novo e cria o que estiver faltando. Vindo da 1.x, os dados antigos ficam com o primeiro usuário.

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
| GET | `/api/painel?cursoId=` | Resumo do curso: estudos da semana, próximas avaliações e limite de faltas |
| GET, POST | `/api/usuarios` | Lista e cadastra usuários (já com o primeiro curso) |
| PUT, DELETE | `/api/usuarios/{id}` | Altera o nome ou exclui o usuário e tudo o que é dele |
| GET, POST | `/api/cursos` | Lista e cadastra cursos |
| PUT, DELETE | `/api/cursos/{id}` | Edita ou exclui um curso |
| GET, POST | `/api/disciplinas` | Lista e cadastra disciplinas |
| PUT, DELETE | `/api/disciplinas/{id}` | Edita ou exclui uma disciplina e os itens ligados a ela |
| PUT | `/api/disciplinas/{id}/conclusao` | Conclui ou reabre uma disciplina |
| GET, POST | `/api/tarefas` | Lista e cria estudos da semana |
| PUT | `/api/tarefas/{id}/concluida` | Marca ou desmarca como concluído |
| PUT | `/api/tarefas/trazer-pendentes` | Traz os pendentes da semana anterior |
| DELETE | `/api/tarefas/{id}` | Exclui um estudo |
| POST | `/api/avaliacoes` | Cadastra prova ou trabalho |
| PUT, DELETE | `/api/avaliacoes/{id}` | Edita ou exclui prova ou trabalho |
| GET, POST | `/api/faltas` | Lista e lança faltas |
| DELETE | `/api/faltas/{id}` | Exclui uma falta |
| GET, POST | `/api/certificados` | Lista e cadastra certificados |
| DELETE | `/api/certificados/{id}` | Exclui um certificado |

## Estrutura

```
hub-academico/
├── .github/workflows/   # pipeline CI/CD
├── db/                  # script do banco
├── docs/                # imagem deste README
├── src/                 # API e front-end (wwwroot)
├── tests/               # testes das regras
├── Dockerfile
└── docker-compose.yml
```

## Fluxo de trabalho e versões

O projeto segue o GitFlow:

1. Cada mudança nasce em uma branch a partir da `develop` e volta para ela por Pull Request.
2. Uma versão é fechada em uma branch `release/X.Y.Z` (ou `hotfix/X.Y.Z`), com Pull Request para a `main`.

O pipeline roda os testes em cada Pull Request para `develop` e `main`. A cada envio para a `main`, publica a imagem Docker no GitHub Container Registry. Se o envio vier de uma branch `release/` ou `hotfix/`, cria também a tag e a [release](https://github.com/jhonatanrodrigs/hub-academico/releases).

## Próximos passos

- [ ] Login de usuário
- [ ] Bot de lembretes no Telegram
- [ ] Anotações das aulas e flashcards

> O projeto não tem login nem senha: qualquer pessoa com acesso à tela troca de usuário. Ele foi feito para rodar no próprio computador.

## Autor

Criado por [Jhonatan Rodrigues](https://github.com/jhonatanrodrigs).
