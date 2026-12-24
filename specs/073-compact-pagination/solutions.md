# Solutions: Feature 073 - Compact Pagination

**Feature Branch**: `spec/073-compact-pagination`

**Inputs**: [spec.md](spec.md), [grill.md](grill.md)

## Decisão

Só frontend: marcação do `Pagination`, CSS e uma chave de texto. Sem endpoint, banco, dependência ou serviço; contrato de API inalterado. A interface do componente (`pagination`, `showTotal`) não muda, então nenhuma tela é alterada.

## Controle

Marcação (Q1, Q2, Q3):

```tsx
<nav className="pagination" aria-label={t('pagination.label')}>
  <Button ... aria-label={t('pagination.previous')}>
    <span aria-hidden="true" className="pagination-arrow">‹</span>
    <span className="pagination-text">{t('pagination.previous')}</span>
  </Button>
  <div className="pagination-center">
    <span role="status">
      <span className="pagination-page-long">{t('pagination.page', ...)}</span>
      <span aria-hidden="true" className="pagination-page-short">{t('pagination.page_short', ...)}</span>
    </span>
    <span className="pagination-total">{totalText}</span>
  </div>
  <Button ... aria-label={t('pagination.next')}> (espelho do anterior) </Button>
</nav>
```

- Texto novo: `pagination.page_short` em pt e en (`{page} de {count}` e `{page} of {count}`).
- O `aria-label` dos botões evita nome duplicado entre seta e texto; o `role="status"` contém o texto longo em todas as larguras (anúncio inalterado).
- A ordem do DOM passa a ser anterior, centro, próxima (hoje o total vem depois da próxima); o `<p className="pagination-total">` da lista de uma página não muda.

CSS em `App.css` (Q4, Q5, Q6), junto de `.pagination`:

- Acima de 720 px: `.pagination-arrow` e `.pagination-page-short` com `display: none`; `.pagination-center` com `display: contents`, o que reproduz o layout de hoje (flex, `gap: .6rem`, total depois da próxima). Como o total agora vem antes da seta "próxima" no DOM, o `order` do total vai para depois dela, mantendo a ordem visual de hoje.
- Até 720 px (`@media (max-width: 720px)`): `.pagination` vira `display: grid; grid-template-columns: 44px minmax(0, 1fr) 44px; align-items: center; min-height: 44px` (altura total de no máximo 48 px, SC-001). `.pagination-text` e `.pagination-page-long` ficam visualmente ocultos (clip, sem `display: none`, para continuarem lidos). `.pagination-center` centraliza `1 de 3` com `.pagination-total::before { content: ' · ' }`, fonte menor (`.8rem`) e `--color-muted`, `white-space: nowrap`, sem `flex-wrap`.
- Setas, dentro do mesmo `@media`, `.pagination .button`: `width/min-width/min-height: 44px; padding: 0 0 .1rem; border-radius: 50%; border: 2px solid var(--color-primary); color: var(--color-primary-ink); font-size: 1.8rem; line-height: 1`; `:disabled` com `opacity: 1`, borda `--color-border`, cor `--color-muted` e fundo transparente (igual à troca de mês, `App.css:277-280`).
- O `.pagination .button { min-height: 44px }` de hoje continua válido no computador.
- Sem espaço novo para a barra inferior e o "Ler cupom": usa o `scroll-padding-bottom` e o `padding-bottom` do conteúdo que já existem (062).

## Fora do componente

`PagedList`, `ProductCatalog`, `PurchaseList`, `ReceiptImport`, `BillReminderList`, `PantryPage`, `RecipesPage`, `StorePage` e `FamilyPage` só consomem `Pagination`; nenhum muda. `usePagination` e os textos de total não mudam.

## Testes

- Playwright em `long-lists.spec.ts` e specs afins, em 360 e 390 px: controle de no máximo 48 px de altura, setas e central com o mesmo `y` (uma linha), setas com 44 px, `scrollWidth` sem excesso; "10 de 10 · 200 itens" em pt e en sem quebrar; mesma posição `x` das setas em "9 de 10" e "10 de 10"; seta desabilitada e visível na primeira e na última página; botões achados por nome ("Next page") e `role="status"` com "Page 2 of 3"; foco no título da lista após trocar.
- Em 1440 px: botões com texto visível, sem seta, na mesma linha, como antes.
- Fim da rolagem no cupom com 200 itens e na Despensa em 360 px: o controle fica acima da barra inferior e do "Ler cupom" (`boundingBox` sem sobreposição).
- Paridade pt/en e `no-literal-text`; `tsc` e lint.
