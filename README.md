# Grocery Tracker

Lista de compras do mercado para o iPhone (abre pelo Safari e fica na tela inicial).

- Cole a lista do WhatsApp (até texto corrido) ou abra um Excel/CSV: o app separa itens, quantidades e seções.
- As seções aparecem na ordem do seu caminho no mercado, e a ordem muda quando você quiser.
- Tudo fica salvo só no aparelho e funciona sem internet.

## Dados de produtos

Os arquivos em `data/` (`base.json` e `nomes.json`) são derivados de
[Open Food Facts](https://world.openfoodfacts.org), Open Products Facts, Open Beauty Facts
e Open Pet Food Facts (produtos marcados como vendidos no Brasil), disponibilizados sob a
[Open Database License (ODbL) 1.0](https://opendatacommons.org/licenses/odbl/1-0/).
Esses arquivos derivados também estão sob a ODbL. O app guarda só nome, marca e seção.

`vendor/xlsx.mini.min.js`: SheetJS Community Edition 0.18.5, licença Apache 2.0.

Ícones: [Lucide](https://lucide.dev), licença ISC.
