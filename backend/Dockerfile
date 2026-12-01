FROM mcr.microsoft.com/dotnet/sdk:10.0 AS build
WORKDIR /source

COPY global.json Directory.Build.props ./
COPY src/TicketTracker.Domain/TicketTracker.Domain.csproj src/TicketTracker.Domain/
COPY src/TicketTracker.Application/TicketTracker.Application.csproj src/TicketTracker.Application/
COPY src/TicketTracker.Infrastructure/TicketTracker.Infrastructure.csproj src/TicketTracker.Infrastructure/
COPY src/TicketTracker.Api/TicketTracker.Api.csproj src/TicketTracker.Api/
RUN dotnet restore src/TicketTracker.Api/TicketTracker.Api.csproj

COPY src/ src/
RUN dotnet publish src/TicketTracker.Api/TicketTracker.Api.csproj \
    --configuration Release \
    --no-restore \
    --output /app

FROM mcr.microsoft.com/dotnet/aspnet:10.0 AS runtime
WORKDIR /app
COPY --from=build /app .
USER $APP_UID
EXPOSE 8080
ENTRYPOINT ["dotnet", "TicketTracker.Api.dll"]
