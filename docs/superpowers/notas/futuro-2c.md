# Fica para depois (pedidos do Pedro após a 2b)

Prioridade sugerida, de cima para baixo. Tudo sem IA, por regras e tabelas locais.

1. **Aprendizado da fala (tabela de rejeitados):** guardar frases apagadas/corrigidas e seus pedaços (1, 2 e 3 palavras); pedaço que só aparece em rejeitados vira "palavra extra" e é removido sozinho; seção "Aprendido" para ver e apagar. Precisa de tabela nova no Supabase (RLS por dono) e SQL que o Pedro roda.
2. **Local novo na compra:** no seletor de local, trocar "Outro" por "Adicionar", que vira um campo de texto ali mesmo (ex.: lanchonete, quitanda, feira) e fica salvo para as próximas vezes.
3. **Aba Produtos mais compacta:** nome com Essencial/Supérfluo e urgência em etiquetas na mesma linha, estimativa de dias menor, "Ver compras" com explicação ou removido.
4. **Prazo falado:** "preciso comprar manteiga amanhã" definir a urgência do produto.
5. **Pergunta "Mesmo que X?"** ainda existe no modal de Confirmar compra e no Cupom; trocar pelo mesmo comportamento da nota rápida (sugestão de um toque).
6. **Duração automática (já funciona):** a compra abre o lote e "Acabou" fecha; a duração e o custo por dia saem sozinhos, mesmo sem marcar essencial/urgência.

## Achados Menores da revisão final (2026-11-30), adiados
- Fala: frase que começa com sem/com/de cola o resto no item anterior sem separar ("leite" + "sem lactose e pão"); "na verdade" no fim apaga o item.
- Toque duplo em "Adicionar à lista" duplica itens (botão não desliga durante a gravação).
- Sugerido duplicado quando a linha vinda do autocomplete não tem produto_id; sugerido dispensado fica só no aparelho (localStorage), reaparece no outro.
- Etiqueta de balança: se a IA puser o total em "preco", o valor sai errado; conferir preço × peso ≈ total. Peso "0,634" sem unidade vira 0,634 g (deveria perguntar ou assumir kg).
- XSS só em nome da lista permanente (updateAC e renderFixos sem escapar); self-XSS, mas escapar.
- Cupom não tira da lista Hoje o que foi comprado (a compra pela aba Comprar tira).
- Nomes de familiares aparecem em testes e docs do repositório público (trocar por nomes fictícios).
