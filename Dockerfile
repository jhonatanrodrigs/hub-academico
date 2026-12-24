# 1) compila
FROM mcr.microsoft.com/dotnet/sdk:10.0 AS build
WORKDIR /src
COPY src/HubAcademico.Api/HubAcademico.Api.csproj src/HubAcademico.Api/
RUN dotnet restore src/HubAcademico.Api
COPY src/HubAcademico.Api/ src/HubAcademico.Api/
RUN dotnet publish src/HubAcademico.Api -c Release -o /app --no-restore

# 2) roda, só com o necessário
FROM mcr.microsoft.com/dotnet/aspnet:10.0
WORKDIR /app
COPY --from=build /app .
USER $APP_UID
ENTRYPOINT ["dotnet", "HubAcademico.Api.dll"]