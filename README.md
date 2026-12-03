# Discogs: Hide Unofficial Releases

Userscript para ocultar lançamentos marcados como **Unofficial Release** na lista de versões de uma página Master do Discogs.

## Instalação

1. Instale a extensão [Tampermonkey](https://www.tampermonkey.net/) no navegador.
2. Abra [o arquivo do userscript](https://raw.githubusercontent.com/dxnnie/discogs-hide-unofficial-releases/main/discogs-hide-unofficial.user.js).
3. Confirme a instalação no Tampermonkey.
4. Abra ou recarregue uma página Master no Discogs.

## O que ele faz

- Atua somente em URLs `https://www.discogs.com/master/*`.
- Procura a seção **Versions** e examina o texto de cada linha que contém um link de release.
- Oculta a linha quando o formato dessa versão contém exatamente `Unofficial Release`.
- Mostra a contagem e o botão de alternância quando pelo menos uma versão foi ocultada.
- Permite mostrar temporariamente as versões ocultadas ou escondê-las novamente.
- Processa releases em pequenos lotes ociosos e atualiza a contagem progressivamente, sem bloquear a página durante a varredura inicial.
- Observa alterações na lista e processa releases adicionados sem reexaminar toda a seção quando os filtros nativos mudam.

O contador reflete as versões carregadas na lista, não necessariamente todas as versões do Master de uma só vez. O script apenas altera a apresentação da página no seu navegador. Ele não modifica dados no Discogs, não faz requisições adicionais e não precisa de uma chave da API.

## Limites

A detecção depende do texto e da estrutura HTML que o Discogs apresenta. Se o site mudar a marcação da seção **Versions** ou a forma de exibir os formatos, o userscript pode precisar de ajustes. Só são filtradas versões cuja linha contém a descrição exata `Unofficial Release`; termos em reviews, notas ou outros lugares não são usados como critério.

## Sugestões e contribuições

Estou aberto a sugestões, relatos de problemas e melhorias. Você pode abrir uma [issue](https://github.com/dxnnie/discogs-hide-unofficial-releases/issues) para compartilhar uma ideia ou descrever um problema. Contribuições também são bem-vindas por pull request; para mudanças maiores, abra uma issue antes para alinharmos a abordagem.

## Licença

Distribuído sob a licença MIT. Consulte o arquivo [LICENSE](LICENSE) para o texto completo.
