// A made-up account for the Chrome Web Store images: a year in São Paulo, in R$. Nobody's real data.
// The same every time (fixed seed, fixed day), so the images can be made again.
(() => {
  const TODAY = '2026-12-28';
  let seed = 41; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const pick = a => a[Math.floor(rnd() * a.length)], cents = (a, b) => Math.round((a + rnd() * (b - a)) * 100) / 100;
  const all = { contaSaldoDia: true, contaPerformance: true, contaEconomizado: true, contaCustoVida: true, contaDiarioMedio: true };
  const tags = [['sal', '💰 salário', 4], ['free', '💻 freela', 2], ['casa', '🏠 casa', 3], ['merc', '🛒 mercado', 4], ['rest', '🍔 restaurante', 5], ['tran', '🚗 transporte', 7], ['sau', '💊 saúde', 1], ['laz', '🎬 lazer', 6], ['via', '✈️ viagem', 2], ['nu', '💳 cartão', 6], ['itau', '🏦 conta', 8]].map(([id, nome, cor]) => ({ id, nome, cor, ...all }));
  const movs = [], add = (m, d, tipo, valor, tags, descricao) => movs.push({ id: 'd' + movs.length, data: `2026-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`, tipo, valor, tags, descricao });
  const DAY = [['merc', ['Mercado do bairro', 'Hortifruti', 'Padaria', 'Feira livre'], 18, 118], ['tran', ['Corrida de app', 'Metrô', 'Ônibus', 'Estacionamento'], 6, 38], ['laz', ['Cinema', 'Livraria', 'Show'], 25, 80]];
  const CARD = [['rest', ['Delivery', 'Pizzaria', 'Sushi', 'Boteco', 'Café da esquina'], 32, 148], ['merc', ['Supermercado', 'Atacado'], 160, 360], ['tran', ['Posto de gasolina'], 130, 210]];
  const saved = [300, 600, 600, 800, 500, 800, 0, 400, 800, 900, 1900, 1600];
  for (let m = 1; m <= 12; m++) {
    add(m, 5, 'Entrada', 6400, ['sal', 'itau'], 'Salário');
    if ([2, 4, 6, 9, 10].includes(m)) add(m, 18, 'Entrada', cents(500, 1500), ['free', 'itau'], 'Projeto freela');
    if (m === 11) add(m, 30, 'Entrada', 3200, ['sal', 'itau'], '13º salário, 1ª parcela'); if (m === 12) add(m, 18, 'Entrada', 2560, ['sal', 'itau'], '13º salário, 2ª parcela');
    add(m, 10, 'Saida', 2050, ['casa', 'itau'], 'Aluguel'); add(m, 10, 'Saida', 540, ['casa', 'itau'], 'Condomínio');
    add(m, 12, 'Saida', cents(130, 230), ['casa', 'itau'], 'Conta de luz'); add(m, 15, 'Saida', 119.9, ['casa', 'itau'], 'Internet'); add(m, 8, 'Saida', 389, ['sau', 'itau'], 'Plano de saúde');
    if (m === 1) add(m, 20, 'Saida', 1480, ['tran', 'itau'], 'IPVA'); if (m === 8) add(m, 14, 'Saida', 690, ['sau', 'itau'], 'Dentista');
    if (saved[m - 1]) add(m, 6, 'Economia', saved[m - 1], ['nu'], 'Reserva');
    for (let d = 1; d <= 28; d++) { if (m === 7 && d >= 10 && d <= 19) continue;
      if (rnd() < .62) { const [t, n, a, b] = pick(rnd() < .8 ? DAY.slice(0, 2) : DAY.slice(2)); add(m, d, 'Diario', cents(a, b), [t], pick(n)); }
      if (rnd() < .34) { const [t, n, a, b] = CARD[rnd() < .74 ? 0 : 1 + Math.floor(rnd() * 2)]; add(m, d, 'Cartao', cents(a, b), [t, 'nu'], pick(n)); } }
  }
  // the trip: paid before, during and after
  add(5, 11, 'Cartao', 1186.4, ['via', 'nu'], 'Passagens para Salvador'); add(6, 9, 'Cartao', 1340, ['via', 'nu'], 'Pousada em Itacaré');
  [[10, 'Cartao', 96.5, 'Transfer do aeroporto', 'tran'], [11, 'Diario', 74, 'Moqueca na praia', 'rest'], [12, 'Cartao', 460, 'Passeio de barco', 'laz'], [13, 'Diario', 58.9, 'Acarajé e água de coco', 'rest'], [14, 'Cartao', 212.3, 'Jantar no centro', 'rest'], [15, 'Cartao', 980, 'Aluguel do carro', 'tran'], [16, 'Diario', 120, 'Trilha com guia', 'laz'], [17, 'Cartao', 188.7, 'Almoço em família', 'rest'], [18, 'Diario', 145, 'Lembranças', 'laz']].forEach(([d, t, v, n, x]) => add(7, d, t, v, t === 'Cartao' ? ['via', x, 'nu'] : ['via', x], n));
  add(8, 9, 'Cartao', 320, ['via', 'nu'], 'Fotos da viagem');
  globalThis.DEMO = { today: TODAY, previsaoDia: 50, tags, movs: movs.filter(x => x.data <= TODAY || !['Diario', 'Cartao'].includes(x.tipo)).sort((a, b) => a.data < b.data ? -1 : a.data > b.data ? 1 : 0) };
})();
