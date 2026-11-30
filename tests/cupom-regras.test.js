const test = require('node:test');
const assert = require('node:assert');
const { compararCupom } = require('../js/gastos.js');

const app = (nome, subtotal) => ({ nome, subtotal });
const cup = (nome, preco, qtd = 1) => ({ nome, preco, qtd });

test('itens iguais', () => {
  const r = compararCupom([app('Arroz', 20), app('Feijão', 8)], [cup('ARROZ', 20), cup('FEIJAO', 4, 2)]);
  assert.strictEqual(r.iguais.length, 2);
  assert.strictEqual(r.precoDiferente.length, 0);
  assert.strictEqual(r.diferencaTotal, 0);
});
test('preço diferente (promoção que não valeu)', () => {
  const r = compararCupom([app('Biscoito', 5.99)], [cup('BISCOITO', 7.49)]);
  assert.strictEqual(r.precoDiferente.length, 1);
  assert.deepStrictEqual([r.precoDiferente[0].nome, r.precoDiferente[0].app, r.precoDiferente[0].cupom], ['Biscoito', 5.99, 7.49]);
  assert.strictEqual(r.diferencaTotal, 1.5);
});
test('item só no cupom (esquecido no app)', () => {
  const r = compararCupom([app('Arroz', 20)], [cup('Arroz', 20), cup('Sabonete', 3)]);
  assert.deepStrictEqual(r.soNoCupom.map(x => [x.nome, x.subtotal, x.preco, x.qtd]), [['Sabonete', 3, 3, 1]]);
  assert.strictEqual(r.diferencaTotal, 3);
});
test('item só no app, diferença negativa', () => {
  const r = compararCupom([app('Arroz', 20), app('Sal', 4)], [cup('Arroz', 20)]);
  assert.deepStrictEqual(r.soNoApp, [{ nome: 'Sal', subtotal: 4 }]);
  assert.strictEqual(r.diferencaTotal, -4);
});
test('nome de cupom abreviado em caixa alta casa por palavras em comum', () => {
  const r = compararCupom([app('Leite desnatado', 5)], [cup('LEITE UHT DESN 1L', 5)]);
  assert.strictEqual(r.iguais.length, 1);
  assert.strictEqual(r.soNoCupom.length, 0);
});
test('um item do app só casa com um do cupom', () => {
  const r = compararCupom([app('Leite', 5)], [cup('Leite A', 5), cup('Leite B', 5)]);
  assert.strictEqual(r.iguais.length + r.precoDiferente.length, 1);
  assert.strictEqual(r.soNoCupom.length, 1);
});
test('ids do app voltam em preço diferente e só no app', () => {
  const r = compararCupom([{ id: 7, nome: 'Biscoito', subtotal: 5 }, { id: 8, nome: 'Sal', subtotal: 2 }], [cup('BISCOITO', 6)]);
  assert.strictEqual(r.precoDiferente[0].id, 7);
  assert.strictEqual(r.precoDiferente[0].precoCupom, 6);
  assert.strictEqual(r.soNoApp[0].id, 8);
});

const { normalizarCupom, aplicarDescontos, numeroCupom } = require('../js/gastos.js');

test('numeroCupom entende ponto, vírgula e milhar', () => {
  assert.strictEqual(numeroCupom('117,77'), 117.77);
  assert.strictEqual(numeroCupom('R$ 1.117,77'), 1117.77);
  assert.strictEqual(numeroCupom(5.5), 5.5);
  assert.strictEqual(numeroCupom('abc'), 0);
});
test('normalizarCupom aceita lista antiga e objeto novo com local, tipo, data e descontos', () => {
  assert.strictEqual(normalizarCupom([{ nome: 'A', preco: 2, qtd: 1 }]).itens.length, 1);
  const c = normalizarCupom({ local: ' Drogaria X ', tipo: 'Farmácia', data: '2026-11-20', itens: [{ nome: 'Remédio', preco: '140,20', qtd: 1, desconto: '22,43' }], desconto_geral: 0, total: '117,77' });
  assert.deepStrictEqual([c.local, c.tipo, c.data, c.itens[0].preco, c.itens[0].desconto, c.total], ['Drogaria X', 'farmacia', '2026-11-20', 140.2, 22.43, 117.77]);
});
test('normalizarCupom: tipo ou data inválidos viram vazio e item sem preço sai', () => {
  const c = normalizarCupom({ tipo: 'padaria', data: '20/11', itens: [{ nome: 'x', preco: 0 }, { nome: 'y', preco: 1 }] });
  assert.deepStrictEqual([c.tipo, c.data, c.itens.length], ['', '', 1]);
});
test('desconto no item: remédio de 140,20 com desconto de 22,43 custou 117,77', () => {
  const r = aplicarDescontos([{ nome: 'Remédio', preco: 140.2, qtd: 1, desconto: 22.43 }], 0);
  assert.strictEqual(Math.round(r[0].preco * r[0].qtd * 100) / 100, 117.77);
  assert.deepStrictEqual([r[0].precoOriginal, r[0].desconto], [140.2, 22.43]);
});
test('desconto no item com quantidade 2 vale para a linha toda', () => {
  const r = aplicarDescontos([{ nome: 'A', preco: 10, qtd: 2, desconto: 4 }], 0);
  assert.strictEqual(r[0].preco, 8);
});
test('desconto geral sem dono é repartido pelos itens e a soma bate', () => {
  const r = aplicarDescontos([{ nome: 'A', preco: 10, qtd: 1 }, { nome: 'B', preco: 30, qtd: 1 }], 4);
  assert.deepStrictEqual(r.map(x => Math.round(x.preco * x.qtd * 100) / 100), [9, 27]);
});
test('desconto geral com divisão quebrada não perde nem cria centavo', () => {
  const r = aplicarDescontos([{ nome: 'A', preco: 10, qtd: 1 }, { nome: 'B', preco: 10, qtd: 1 }, { nome: 'C', preco: 10, qtd: 1 }], 1);
  const soma = r.reduce((s, x) => s + x.preco * x.qtd, 0);
  assert.strictEqual(Math.round(soma * 100) / 100, 29);
});
test('desconto maior que o item não deixa preço negativo', () => {
  const r = aplicarDescontos([{ nome: 'A', preco: 5, qtd: 1, desconto: 9 }], 0);
  assert.strictEqual(r[0].preco, 0);
});

const { diffItens } = require('../js/gastos.js');
const orig = [
  { id: 'a', nome: 'Remédio', preco: 140.2, qtd: 1, subtotal: 140.2, produto_id: 'p1' },
  { id: 'b', nome: 'Sal', preco: 3, qtd: 2, subtotal: 6, produto_id: null },
];
test('diffItens: sem mudança não altera nada', () => {
  const r = diffItens(orig, orig.map(o => ({ ...o })));
  assert.deepStrictEqual([r.alterar.length, r.remover.length, r.adicionar.length, r.total], [0, 0, 0, 146.2]);
});
test('diffItens: preço corrigido muda subtotal e guarda o antes', () => {
  const r = diffItens(orig, [{ ...orig[0], preco: 117.77 }, orig[1]]);
  assert.strictEqual(r.alterar.length, 1);
  assert.deepStrictEqual([r.alterar[0].campos.subtotal, r.alterar[0].antes.subtotal, r.alterar[0].antes.produto_id, r.total], [117.77, 140.2, 'p1', 123.77]);
});
test('diffItens: item tirado vai para remover e item novo para adicionar', () => {
  const r = diffItens(orig, [orig[0], { id: null, nome: 'Água', preco: '2.5', qtd: 2 }, { id: null, nome: '', preco: 5 }]);
  assert.deepStrictEqual(r.remover, ['b']);
  assert.deepStrictEqual(r.adicionar, [{ nome: 'Água', preco: 2.5, qtd: 2, subtotal: 5 }]);
  assert.strictEqual(r.total, 145.2);
});

const { planoLotes } = require('../js/gastos.js');
const compra = [
  { id: 'a', nome: 'Leite', preco: 5, qtd: 1, subtotal: 5, produto_id: 'p1' },
  { id: 'b', nome: 'Leite', preco: 6, qtd: 1, subtotal: 6, produto_id: 'p1' },
  { id: 'c', nome: 'Sal', preco: 3, qtd: 1, subtotal: 3, produto_id: 'p2' },
];
test('planoLotes: mesmo produto em 2 linhas é um lote só (soma 11); editar um item ajusta pela soma', () => {
  const edit = [{ ...compra[0], preco: 7, subtotal: 7 }, compra[1], compra[2]];
  const r = planoLotes(compra, edit, '2026-01-01', '2026-01-01');
  assert.deepStrictEqual(r, [{ produtoId: 'p1', acao: 'ajustar', precoAntigo: 11, novo: { data: '2026-01-01', preco: 13, qtd: 2 } }]);
});
test('planoLotes: tirar uma das duas linhas ajusta para a soma que sobra', () => {
  const r = planoLotes(compra, [compra[0], compra[2]], '2026-01-01', '2026-01-01');
  assert.deepStrictEqual(r, [{ produtoId: 'p1', acao: 'ajustar', precoAntigo: 11, novo: { data: '2026-01-01', preco: 5, qtd: 1 } }]);
});
test('planoLotes: tirar todas as linhas do produto remove o lote; mudar a data move todos', () => {
  const r = planoLotes(compra, [compra[2]], '2026-01-01', '2026-01-01');
  assert.deepStrictEqual(r, [{ produtoId: 'p1', acao: 'remover', precoAntigo: 11 }]);
  const r2 = planoLotes(compra, compra, '2026-01-01', '2026-01-05');
  assert.deepStrictEqual(r2.map(x => [x.produtoId, x.acao, x.novo.data]), [['p1', 'ajustar', '2026-01-05'], ['p2', 'ajustar', '2026-01-05']]);
});
test('planoLotes: apagar a compra inteira remove os lotes pela soma', () => {
  const r = planoLotes(compra, [], '2026-01-01', '2026-01-01');
  assert.deepStrictEqual(r.map(x => [x.produtoId, x.acao, x.precoAntigo]), [['p1', 'remover', 11], ['p2', 'remover', 3]]);
});
