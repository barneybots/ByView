# ByView

App de desktop (Windows, Linux e macOS) pra assistir e baixar filmes, séries e animes, com biblioteca, histórico, legendas e visual preto e roxo.

O ByView é um fork do [Streambert](https://github.com/truelockmc/streambert), criado por [truelockmc](https://github.com/truelockmc). O funcionamento é o mesmo do original. O que muda é o nome, o visual e o layout.

## O que ele faz

- **Assistir:** filmes, séries e animes num player embutido, sem anúncios.
- **Baixar:** episódios e filmes inteiros pra ver offline.
- **Legendas:** busca e gerencia legendas.
- **Biblioteca:** o que você salvou, o que está assistindo e o histórico.
- **Em alta:** a home mostra o que está em alta e recomendações a partir do que você já viu.

## De onde vêm os dados

- Capas, sinopses, busca e a home vêm do [TMDB](https://www.themoviedb.org/). Cada pessoa precisa de um token gratuito ([como pegar](tmdb-tutorial.md)).
- Em animes, as informações vêm do [AniList](https://anilist.co/).
- Os vídeos vêm de sites de terceiros (a lista está em [`src/utils/api.js`](src/utils/api.js)). O ByView não hospeda nenhum vídeo.

## Requisitos

- Um token de leitura do TMDB, gratuito ([guia](tmdb-tutorial.md)).
- Para baixar vídeos: o [vid-dl](https://github.com/truelockmc/vid-dl-cli-only/releases/latest) em alguma pasta do PC e o [ffmpeg](https://ffmpeg.org/download.html) instalado.
- Para compilar: [Node.js](https://nodejs.org/) 22.12 ou mais novo.

## Rodar e compilar

No PowerShell do Windows, use `npm.cmd` no lugar de `npm`.

```bash
npm install
npm start          # compila a interface e abre o app
npm run dist:win   # gera o instalador do Windows em dist/
```

Também existem `dist:linux`, `dist:deb`, `dist:rpm`, `dist:arch`, `dist:appimage` e `dist:mac`.

## Nome, repositório e Discord

O nome do app, o repositório do GitHub (de onde vêm as atualizações) e o ID do app do Discord ficam em [`brand.json`](brand.json). A presença no Discord só liga quando `discordClientId` tiver o ID de um aplicativo criado no [Discord Developer Portal](https://discord.com/developers/applications).

## Atualizações automáticas

O Streambert continua sendo atualizado, principalmente quando um site de vídeo muda de endereço. O ByView acompanha sozinho:

1. Todo dia às 06:17 (horário de Brasília), o workflow [`sync-upstream.yml`](.github/workflows/sync-upstream.yml) busca o que mudou no Streambert.
2. Se as mudanças entram sem conflito e o app ainda compila, ele sobe a versão (1.0.1, 1.0.2…), cria a tag e chama o [`release.yml`](.github/workflows/release.yml), que gera o instalador do Windows e publica uma release.
3. O ByView instalado no PC de cada pessoa vê a release nova e oferece a atualização.

Se o Streambert mudar um arquivo que o ByView também mudou, o sync para e abre uma issue com a lista dos arquivos. Aí é resolver à mão:

```bash
git fetch upstream
git merge upstream/main
```

Pra lançar uma versão sem esperar o Streambert, mude `version` no `package.json`, faça o commit e envie uma tag igual (`git tag v1.0.5 && git push origin v1.0.5`). Também dá pra rodar os dois workflows pelo botão "Run workflow" na aba Actions.

## Arte

O mascote é o da eqp, usado com permissão do dono. As poses novas, os objetos 3D e o ícone foram gerados com a CLI do Codex e ficam em [`src/assets/art`](src/assets/art).

## Licença

GPL-3.0, a mesma do Streambert ([LICENSE](LICENSE)). Quem distribuir o ByView precisa manter o código aberto e os créditos do projeto original.

## Aviso legal

- O ByView não hospeda, guarda nem distribui conteúdo protegido. Ele só mostra o que sites de terceiros já disponibilizam.
- Cada pessoa é responsável por ter direito de acessar o que assiste e por seguir as leis do seu país.
- Se puder, apoie quem cria o conteúdo pelos meios oficiais.
