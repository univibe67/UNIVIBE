FROM mcr.microsoft.com/dotnet/sdk:10.0 AS build
WORKDIR /src

COPY ["UniVibe/src/UniVibe.API/UniVibe.API.csproj", "UniVibe/src/UniVibe.API/"]
COPY ["UniVibe/src/UniVibe.Application/UniVibe.Application.csproj", "UniVibe/src/UniVibe.Application/"]
COPY ["UniVibe/src/UniVibe.Infrastructure/UniVibe.Infrastructure.csproj", "UniVibe/src/UniVibe.Infrastructure/"]
COPY ["UniVibe/src/UniVibe.Domain/UniVibe.Domain.csproj", "UniVibe/src/UniVibe.Domain/"]

RUN dotnet restore "UniVibe/src/UniVibe.API/UniVibe.API.csproj"

COPY . .
WORKDIR "/src/UniVibe/src/UniVibe.API"
RUN dotnet publish -c Release -o /app/publish /p:UseAppHost=false

FROM mcr.microsoft.com/dotnet/aspnet:10.0 AS final
WORKDIR /app

RUN apt-get update \
    && apt-get install -y --no-install-recommends libgssapi-krb5-2 \
    && rm -rf /var/lib/apt/lists/*

COPY --from=build /app/publish .

ENV ASPNETCORE_URLS=http://+:8080
EXPOSE 8080

ENTRYPOINT ["dotnet", "UniVibe.API.dll"]