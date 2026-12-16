# Rebeca Fotografia — Books · GitHub Pages

**Site estático: sem Node.js, sem VPS e sem banco de dados.** O repositório guarda as fotos e o GitHub Pages entrega a galeria.

## Ativar pela primeira vez

No GitHub, abra **Settings → Pages** deste repositório. Em **Build and deployment**, escolha **Deploy from a branch**, branch **main**, pasta **/(root)** e salve.

Endereço esperado (depois que o GitHub Pages estiver habilitado): **https://rebecafotografia.github.io/books/**

A versão atual está em `index.html`. O servidor Node.js anterior (`server.js`, `Dockerfile`) não é necessário para o modo Pages.

## Criar álbuns somente pelo GitHub

Crie uma pasta `albums/nome-do-album/` e adicione suas fotos (JPG, PNG, WEBP etc.). Quando o GitHub Pages terminar de publicar o commit, o catálogo `catalog.json` é gerado automaticamente pelo Jekyll e o álbum passa a ter link:

`https://rebecafotografia.github.io/books/?album=nome-do-album`

Para personalizar título e capa, coloque em `albums/nome-do-album/album.json`:

```json
{
  "title": "Mariana & Lucas",
  "subtitle": "O nosso grande dia",
  "font": "serif",
  "scale": 1,
  "cover": "capa.jpg",
  "videoCover": ""
}
```

Fontes: `serif`, `sans` ou `display`. Para capa em vídeo, informe nome do arquivo na chave `videoCover`.

## Painel de upload pelo celular

Abra `https://rebecafotografia.github.io/books/?admin=1`.

Para gravar no próprio GitHub, gere um **fine-grained personal access token** em GitHub → Settings → Developer settings → Personal access tokens. Restrinja a **rebecafotografia/books**, com permissão **Contents: Read and write**. Cole no painel administrativo.

O token é mantido somente na aba atual (sessionStorage), não fica nos arquivos públicos do site. Feche a aba quando terminar e revogue o token caso seja exposto.

Depois, crie um álbum, envie fotos e vídeos e personalize as capas. A publicação via Pages pode levar alguns minutos após cada commit. O site verifica atualizações periodicamente; o catálogo só muda após o deploy.

**Atenção às limitações:** o upload pelo painel aceita arquivos individuais de até **65 MB**. Fotos maiores podem ser reduzidas antes do envio. Vídeos muito grandes devem ser hospedados em um serviço apropriado; arquivos GitHub têm limites e a ferramenta não é um armazenamento de mídia ilimitado.

## Privacidade

**Não coloque fotos particulares de clientes neste repositório público.** GitHub Pages público não implementa controle de acesso, mesmo se uma página de senha for adicionada no JavaScript. Quem conhece a URL do arquivo ou navega no repositório pode acessá-lo. Para galerias realmente privadas, é necessário outro armazenamento/autenticação, como Supabase Storage com regras de acesso, ou um servidor.

## Como usar

- Fotos, vídeos e favoritos organizados em abas
- Favoritos armazenados no navegador do cliente
- Swipe/teclado, lightbox, seleção múltipla e downloads individuais
- Capa em vídeo e fonte/escala editáveis
- Barra fixa com Rebeca Fotografia e Instagram
- Responsivo e com suporte a movimento reduzido

## Categorias e organização por seleção

No painel **?admin=1**, abra o álbum e vá a **Categorias & seleção**:

1. Escolha **Fotografias** ou **Vídeos** e crie categorias individualmente pelo campo **+ Criar categoria**. Você pode criar várias (até 40 por tipo).
2. Clique em uma foto para selecioná-la. No computador, pode manter o mouse pressionado e arrastar sobre várias. No celular, ative **Arrastar para selecionar** para selecionar deslizando o dedo; desative para voltar a rolar a página normalmente.
3. Escolha uma categoria nos botões (Noivos, Making of etc.) e clique em **Adicionar à categoria**. A mesma foto pode pertencer a várias categorias. **Remover da categoria** retira somente o vínculo, não apaga a foto.
4. Clique em **Salvar alterações** para publicar as categorias e atribuições no GitHub. Uma categoria nova ainda não salva existe somente na tela até esse passo.

No álbum do cliente, o primeiro filtro é **Todas as fotos**, seguido pelas categorias cadastradas. Fotos sem categoria continuam aparecendo em Todas.


## Desempenho de galerias grandes

- Os originais continuam em alta resolução para abertura e download.
- O painel gera miniaturas WebP de até 1600 px, em `albums/<album>/thumbs/`, sem alterar os originais.
- Em álbuns já existentes, use **Otimizar fotos já enviadas** uma vez para gerar as miniaturas que faltam. GIFs animados e vídeos não são convertidos.
- Novos uploads de fotos geram miniaturas automaticamente. O upload usa até dois arquivos em paralelo e publica o lote em um único commit Git, reduzindo commits e reconstruções do GitHub Pages.
- As miniaturas usam o SHA do conteúdo na URL e um service worker com Cache Storage para cache persistente no dispositivo. Uma nova versão recebe outra URL, portanto a atualização não fica presa à miniatura antiga.
- O catálogo é revalidado periodicamente e a galeria consulta atualizações a cada 60 segundos.

## Google Fotos por categoria (experimental)
No editor, selecione uma categoria de Fotografias, escolha Google Fotos, cole o link compartilhado e clique em Salvar e sincronizar fotografias. O Actions gera apenas external-photos.json; a galeria lê o manifesto diretamente do GitHub. Sincronização também a cada seis horas ou manualmente em Actions → Sincronizar Google Fotos. Links e fotos precisam ser autorizados para acesso público. O método não é oficial; pode mudar, e downloads podem ser bloqueados por CORS. A versão inicial importa a primeira página de álbuns grandes e indica lista parcial no editor. Fotos externas sincronizadas aparecem em Todas as fotos, na categoria correspondente e em Favoritos quando marcadas. A contagem é feita sobre a lista exibida, incluindo as fotos externas. Para voltar a uploads, altere a origem e salve.

