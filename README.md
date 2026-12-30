# Aphrimorar

[![CI-CD](https://github.com/jhonatanrodrigs/hub-academico/actions/workflows/ci-cd.yml/badge.svg)](https://github.com/jhonatanrodrigs/hub-academico/actions/workflows/ci-cd.yml)

Programa para organizar a vida acadêmica: disciplinas, estudos da semana, provas, trabalhos, faltas e certificados, separados por curso. Roda como programa de Windows ou no navegador.

![Tela inicial do Aphrimorar](docs/tela.png)

![Tela de entrar do Aphrimorar](docs/login.png)

## Funcionalidades

- **Login** com nome de usuário e senha: cada pessoa vê apenas os próprios dados
- **Visão geral** com disciplinas em andamento, próxima avaliação, progresso da semana e horas em certificados
- **Vários cursos**, cada um na sua aba, que podem ser criados, editados e excluídos
- **Disciplinas** com carga horária em horas, que podem ser concluídas e reabertas
- **Estudos Semanais** por dia, com progresso e opção de trazer o que ficou pendente
- **Provas e Trabalhos** com dificuldade e contagem regressiva
- **Faltas** lançadas por dia e agrupadas por disciplina
- **Certificados** de cursos complementares, com o total de horas

## Instalar no Windows

1. Na página de [releases](https://github.com/jhonatanrodrigs/hub-academico/releases), baixe o arquivo `Aphrimorar-X.Y.Z-win-x64.zip`.
2. Extraia o `.zip` em uma pasta.
3. Abra o `Aphrimorar.exe`.
4. Na primeira vez, crie a sua conta.

Requisitos: Windows 10 ou 11 (64 bits). Não precisa instalar o .NET nem o Docker.

O programa não tem assinatura digital, então o Windows pode avisar que o editor é desconhecido. Nesse caso, clique em **Mais informações** e em **Executar assim mesmo**.

## Onde ficam os dados

| O quê | Pasta |
|---|---|
| Banco em uso | `%LOCALAPPDATA%\Aphrimorar\aphrimorar.db` |
| Cópias de segurança | `OneDrive\Aphrimorar\copias` (sem OneDrive: `Documentos\Aphrimorar\copias`) |

Uma cópia é feita ao abrir e ao fechar o programa, e ficam as 7 mais recentes (uma por dia). Para restaurar, feche o programa e copie a cópia desejada por cima do `aphrimorar.db`.

> A senha protege o acesso pela tela, mas o arquivo do banco não é criptografado. Quem usa a mesma conta do Windows consegue abrir o arquivo.

## Tecnologias

| Camada | Tecnologia |
|---|---|
| Back-end | C#, ASP.NET Core (.NET 10), Entity Framework Core |
| Front-end | HTML, CSS e JavaScript, sem framework |
| Programa de Windows | Windows Forms e WebView2 |
| Banco de dados | SQLite |
| Autenticação | Cookie, com senha guardada em hash |
| Documentação da API | Swagger |
| Testes | xUnit |
| CI/CD | GitHub Actions |

## Rodar pelo código

Você precisa do [Git](https://git-scm.com) e do [SDK do .NET 10](https://dotnet.microsoft.com/download).

```powershell
git clone https://github.com/jhonatanrodrigs/hub-academico.git
cd hub-academico
```

No navegador (http://localhost:5087, com Swagger em `/swagger`):

```powershell
dotnet run --project src/HubAcademico.Api --launch-profile http
```

Como programa de Windows:

```powershell
dotnet run --project src/Aphrimorar.Desktop
```

Testes:

```powershell
dotnet test
```

Gerar o programa instalado no seu PC (feche o Aphrimorar antes):

```powershell
dotnet publish src/Aphrimorar.Desktop -c Release -r win-x64 --self-contained -o "$env:LOCALAPPDATA\Programs\Aphrimorar"
```

## Vindo da versão 2.x

A versão 3 troca o SQL Server pelo SQLite. Para levar os dados antigos, gere o texto com o script `ferramentas/exportar.sql`, salve como `importar.txt` em `%LOCALAPPDATA%\Aphrimorar` e abra o programa. A importação só acontece com o banco ainda vazio.

## Rotas da API

Fora as rotas de `/api/conta`, todas exigem login.

| Método | Rota | O que faz |
|---|---|---|
| POST | `/api/conta/entrar`, `/api/conta/criar`, `/api/conta/sair` | Entra, cria a conta e sai |
| GET | `/api/usuarios` | Mostra a própria conta |
| PUT, DELETE | `/api/usuarios/{id}` | Altera o nome ou exclui a própria conta |
| GET | `/api/painel?cursoId=` | Resumo do curso |
| GET, POST | `/api/cursos` | Lista e cadastra cursos |
| PUT, DELETE | `/api/cursos/{id}` | Edita ou exclui um curso |
| GET, POST | `/api/disciplinas` | Lista e cadastra disciplinas |
| PUT, DELETE | `/api/disciplinas/{id}` | Edita ou exclui uma disciplina |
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
├── .github/workflows/        # pipeline CI/CD
├── db/                       # script do banco
├── docs/                     # imagem deste README
├── ferramentas/              # exportação dos dados da versão 2.x
├── src/HubAcademico.Api/     # API e telas (wwwroot)
├── src/Aphrimorar.Desktop/   # programa de Windows
└── tests/                    # testes
```

## Fluxo de trabalho e versões

O projeto segue o GitFlow:

1. Cada mudança nasce em uma branch a partir da `develop` e volta para ela por Pull Request.
2. Uma versão é fechada em uma branch `release/X.Y.Z` (ou `hotfix/X.Y.Z`), com Pull Request para a `main`.

Em cada Pull Request, o pipeline roda os testes e confere se o programa de Windows compila. No merge de uma `release/` ou `hotfix/` na `main`, ele cria a tag, a release e anexa o `.zip` do programa.

## Próximos passos

- [ ] Bot de lembretes no Telegram
- [ ] Anotações das aulas e flashcards

## Autor

Criado por [Jhonatan Rodrigues](https://github.com/jhonatanrodrigs).