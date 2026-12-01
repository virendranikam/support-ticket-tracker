FROM mcr.microsoft.com/dotnet/sdk:10.0 AS build
WORKDIR /source

COPY global.json Directory.Build.props ./
COPY src/SupportTicketTracker.Domain/SupportTicketTracker.Domain.csproj src/SupportTicketTracker.Domain/
COPY src/SupportTicketTracker.Application/SupportTicketTracker.Application.csproj src/SupportTicketTracker.Application/
COPY src/SupportTicketTracker.Infrastructure/SupportTicketTracker.Infrastructure.csproj src/SupportTicketTracker.Infrastructure/
COPY src/SupportTicketTracker.Api/SupportTicketTracker.Api.csproj src/SupportTicketTracker.Api/
RUN dotnet restore src/SupportTicketTracker.Api/SupportTicketTracker.Api.csproj

COPY src/ src/
RUN dotnet publish src/SupportTicketTracker.Api/SupportTicketTracker.Api.csproj \
    --configuration Release \
    --no-restore \
    --output /app

FROM mcr.microsoft.com/dotnet/aspnet:10.0 AS runtime
WORKDIR /app
COPY --from=build /app .
USER $APP_UID
EXPOSE 8080
ENTRYPOINT ["dotnet", "SupportTicketTracker.Api.dll"]
