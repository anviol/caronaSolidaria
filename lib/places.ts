export interface Place { name: string; lat: number; lng: number; region: string }

// Local da Fundep (Campus UFMG – Pampulha). Ajustável.
export const FUNDEP = { name: "Fundep", lat: -19.87, lng: -43.965 };

type T = [string, number, number];
const G = (region: string, items: T[]): Place[] => items.map(([name, lat, lng]) => ({ name, lat, lng, region }));

// Coordenadas aproximadas (centro do bairro). A tolerância do match é de 3 km.
const ALL: Place[] = [
  ...G("BH · Pampulha", [
    ["Pampulha", -19.852, -43.968], ["São Luiz", -19.856, -43.978], ["Castelo", -19.865, -43.999], ["Ouro Preto", -19.876, -43.985],
    ["Itapoã", -19.848, -43.956], ["Santa Amélia", -19.857, -43.956], ["Liberdade", -19.857, -43.983], ["Jaraguá", -19.859, -43.956],
    ["São José (Pampulha)", -19.8365, -43.966], ["São Francisco", -19.886, -43.954], ["Santa Rosa", -19.878, -43.951],
    ["Bandeirantes", -19.84, -43.975], ["Braúnas", -19.846, -43.989], ["Engenho Nogueira", -19.888, -43.961], ["Universitário", -19.872, -43.971],
    ["Trevo", -19.859, -43.9695], ["Garças", -19.842, -43.991], ["Indaiá", -19.861, -43.993], ["Aeroporto", -19.851, -43.96],
    ["Copacabana", -19.831, -43.971], ["Santa Branca", -19.826, -43.974], ["Mantiqueira", -19.807, -43.975], ["Paquetá", -19.846, -43.948],
    ["Santa Mônica", -19.842, -43.917], ["Itatiaia", -19.848, -43.978], ["Dona Clara", -19.886, -43.964], ["Jardim Alvorada", -19.838, -43.99],
    ["Cidade Universitária (UFMG)", -19.869, -43.964], ["Dom Cabral", -19.88, -43.985], ["Alípio de Melo", -19.896, -43.979],
    ["Caiçara", -19.903, -43.971], ["Padre Eustáquio", -19.914, -43.974], ["Coração Eucarístico", -19.922, -43.956],
    ["Planalto", -19.833, -43.937], ["Ouro Minas", -19.846, -43.935], ["Castanheiras", -19.866, -44.0],
  ]),
  ...G("BH · Venda Nova", [
    ["Venda Nova", -19.813, -43.95], ["Céu Azul", -19.796, -43.979], ["Jardim Leblon", -19.813, -43.984], ["Candelária", -19.803, -43.956],
    ["Rio Branco", -19.8, -43.94], ["Piratininga", -19.802, -43.965], ["Serra Verde", -19.808, -43.985], ["Jardim dos Comerciários", -19.823, -43.98],
    ["Letícia", -19.785, -43.968], ["Minas Caixa", -19.814, -43.961], ["Lagoa (Venda Nova)", -19.797, -43.928], ["Santa Mônica (Venda Nova)", -19.815, -43.935],
    ["Jardim Europa", -19.79, -43.95], ["Copacabana (Venda Nova)", -19.826, -43.965], ["Maria Helena", -19.801, -43.95],
  ]),
  ...G("BH · Norte", [
    ["Ribeiro de Abreu", -19.831, -43.914], ["Jaqueline", -19.84, -43.935], ["Guarani", -19.857, -43.933], ["Tupi", -19.839, -43.922],
    ["Primeiro de Maio", -19.848, -43.919], ["Heliópolis", -19.86, -43.923], ["Floramar", -19.852, -43.948], ["Providência", -19.877, -43.939],
    ["Aarão Reis", -19.883, -43.934], ["São Bernardo", -19.866, -43.944], ["Solimões", -19.853, -43.933], ["Jardim Felicidade", -19.826, -43.91],
    ["Nova Floresta", -19.9, -43.93],
  ]),
  ...G("BH · Nordeste", [
    ["Ipiranga", -19.899, -43.918], ["São Paulo", -19.889, -43.915], ["Cachoeirinha", -19.892, -43.921], ["Concórdia", -19.901, -43.933],
    ["Silveira", -19.879, -43.91], ["Renascença", -19.9, -43.911], ["Alto Vera Cruz", -19.919, -43.901], ["Horto", -19.908, -43.906],
    ["Esplanada", -19.917, -43.907], ["Saudade", -19.914, -43.915], ["União", -19.894, -43.92], ["Colégio Batista", -19.908, -43.93],
    ["Goiânia", -19.898, -43.904], ["Novo São Lucas", -19.892, -43.904], ["São Gabriel", -19.874, -43.936], ["Sagrada Família", -19.904, -43.919],
    ["Cidade Nova", -19.903, -43.923], ["Santa Inês", -19.913, -43.904], ["Belmonte", -19.887, -43.925], ["Capitão Eduardo", -19.879, -43.904],
    ["Maria Goretti", -19.903, -43.935],
  ]),
  ...G("BH · Leste", [
    ["Santa Efigênia", -19.926, -43.923], ["Floresta", -19.912, -43.925], ["Santa Tereza", -19.915, -43.919], ["Boa Vista", -19.907, -43.904],
    ["Mariano de Abreu", -19.917, -43.913], ["Pompéia", -19.917, -43.913], ["Taquaril", -19.933, -43.883], ["Granja de Freitas", -19.93, -43.888],
    ["São Geraldo", -19.915, -43.922], ["Baleia", -19.927, -43.911], ["Casa Branca", -19.936, -43.919], ["Paraíso", -19.921, -43.908],
    ["Horto Florestal", -19.911, -43.906], ["Sion", -19.956, -43.93], ["Saudade (Leste)", -19.914, -43.915], ["Nova Vista", -19.924, -43.9],
    ["Alto Barroca", -19.9, -43.96],
  ]),
  ...G("BH · Centro-Sul", [
    ["Centro", -19.919, -43.938], ["Savassi", -19.939, -43.935], ["Funcionários", -19.933, -43.937], ["Lourdes", -19.9335, -43.944],
    ["Santo Agostinho", -19.9265, -43.9505], ["Santo Antônio", -19.942, -43.93], ["Serra", -19.94, -43.922], ["Anchieta", -19.957, -43.922],
    ["Cruzeiro", -19.953, -43.923], ["Mangabeiras", -19.95, -43.915], ["Belvedere", -19.976, -43.941], ["Luxemburgo", -19.947, -43.925],
    ["Barro Preto", -19.924, -43.948], ["Carmo", -19.95, -43.933], ["Coração de Jesus", -19.938, -43.925], ["Vila Paris", -19.957, -43.944],
    ["Santa Lúcia", -19.958, -43.95], ["Comiteco", -19.96, -43.948], ["Vila da Serra", -19.974, -43.943], ["Grajaú", -19.946, -43.956],
    ["São Pedro", -19.94, -43.929], ["São Bento", -19.954, -43.936], ["Boa Viagem", -19.927, -43.934], ["Gutierrez", -19.944, -43.961],
    ["Cidade Jardim", -19.949, -43.959], ["Sion (Centro-Sul)", -19.956, -43.93], ["Funcionários (Praça da Liberdade)", -19.931, -43.938],
    ["Prado", -19.925, -43.959], ["Barroca", -19.934, -43.963], ["Calafate", -19.931, -43.97], ["Nova Suíssa", -19.928, -43.964],
    ["Estoril", -19.96, -43.961], ["Buritis", -19.9715, -43.966], ["Havaí", -19.95, -43.962], ["Jardim América", -19.952, -43.965],
    ["Salgado Filho", -19.955, -43.979], ["Nova Cintra", -19.956, -43.983], ["Lagoinha", -19.904, -43.945], ["Carlos Prates", -19.912, -43.954],
    ["Santa Efigênia (Centro-Sul)", -19.926, -43.923], ["Sagrada Família (Centro-Sul)", -19.904, -43.919],
  ]),
  ...G("BH · Oeste", [
    ["Betânia", -19.95, -43.988], ["Cinquentenário", -19.944, -43.987], ["Vista Alegre", -19.957, -43.989], ["Palmeiras", -19.946, -43.98],
    ["Nova Granada", -19.925, -43.981], ["Gameleira", -19.925, -43.976], ["Cabana do Pai Tomás", -19.933, -43.986], ["Ermelinda", -19.921, -43.992],
    ["Jardim Montanhês", -19.9, -43.981], ["Califórnia", -19.906, -43.99], ["Dom Bosco", -19.885, -44.0], ["Jardim Atlântico", -19.87, -44.005],
    ["Santa Cruz", -19.88, -44.004], ["Santa Maria", -19.93, -43.99], ["Vila Antena", -19.94, -43.99], ["Barreiro de Cima", -19.968, -44.012],
    ["Estrela do Oriente", -19.945, -43.995], ["Grotinha", -19.935, -43.99], ["Álvaro Camargos", -19.89, -43.99],
  ]),
  ...G("BH · Noroeste", [
    ["Bonfim", -19.904, -43.957], ["Pedro II", -19.903, -43.96], ["Santo André", -19.908, -43.983], ["Alto dos Pinheiros", -19.916, -43.986],
    ["Glória", -19.898, -43.966], ["Santa Terezinha", -19.913, -43.979], ["Aparecida", -19.896, -43.955], ["Sinimbu", -19.91, -43.97],
    ["Monte Castelo", -19.9, -43.975], ["Nova Cachoeirinha", -19.89, -43.95], ["Padre Eustáquio (Noroeste)", -19.914, -43.974],
    ["Jardim dos Comerciários (Noroeste)", -19.895, -43.99],
  ]),
  ...G("BH · Barreiro", [
    ["Barreiro", -19.977, -44.023], ["Tirol", -19.97, -44.0], ["Milionários", -19.958, -44.026], ["Diamante", -19.989, -44.015],
    ["Olhos d'Água", -19.969, -43.999], ["Barreiro de Baixo", -19.974, -44.018], ["Jatobá", -19.984, -44.039], ["Flávio Marques Lisboa", -19.985, -44.027],
    ["Teixeira Dias", -19.983, -44.014], ["Miramar", -19.982, -44.03], ["Vale do Jatobá", -19.99, -44.045], ["Bonsucesso", -19.99, -44.0],
    ["Cardoso", -19.994, -44.025],
  ]),
  ...G("Contagem", [
    ["Contagem (Centro)", -19.932, -44.054], ["Eldorado (Contagem)", -19.939, -44.065], ["Cidade Industrial (Contagem)", -19.96, -44.07],
    ["Novo Eldorado", -19.948, -44.075], ["Industrial (Contagem)", -19.92, -44.035], ["Ressaca", -19.917, -44.09], ["Vila Sesc", -19.935, -44.045],
    ["Nova Contagem", -19.87, -44.09], ["Parque Industrial (Contagem)", -19.93, -44.08],
  ]),
  ...G("Betim", [
    ["Betim (Centro)", -19.967, -44.198], ["Teresópolis (Betim)", -19.957, -44.183], ["PTB (Betim)", -19.99, -44.19], ["Citrolândia", -19.99, -44.23],
    ["Jardim Alterosa", -19.97, -44.15], ["Imbiruçu", -19.915, -44.16],
  ]),
  ...G("Região Metropolitana", [
    ["Ibirité", -20.022, -44.059], ["Sabará", -19.883, -43.826], ["Santa Luzia", -19.77, -43.851], ["Nova Lima", -19.985, -43.847],
    ["Vespasiano", -19.692, -43.923], ["Ribeirão das Neves", -19.767, -44.087], ["Lagoa Santa", -19.633, -43.894], ["Justinópolis (Ribeirão das Neves)", -19.8, -43.91],
    ["Pedro Leopoldo", -19.627, -44.045], ["Sarzedo", -20.037, -44.145], ["Mário Campos", -20.064, -44.187], ["Raposos", -19.965, -43.803],
    ["Confins", -19.634, -43.986], ["São José da Lapa", -19.7, -43.958], ["Rio Acima", -20.087, -43.787], ["Caeté", -19.9, -43.67],
    ["Esmeraldas", -19.764, -44.313], ["Brumadinho", -20.143, -44.2], ["Lourdes (Nova Lima)", -19.977, -43.866], ["Alphaville (Nova Lima)", -19.995, -43.9],
    ["Honório Bicalho", -20.0, -43.82],
  ]),
];

// remove duplicatas de nome mantendo a primeira
const seen = new Set<string>();
export const PLACES: Place[] = ALL.filter((p) => (seen.has(p.name) ? false : (seen.add(p.name), true)));
export const REGIONS = [...new Set(PLACES.map((p) => p.region))];

const norm = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
export const COMMUNITY_REGION = "Cadastrados pelos usuários";
const byNorm = new Map(PLACES.map((p) => [norm(p.name), p]));
let custom: Place[] = [];
export function setCustomPlaces(list: Place[]) { custom = list; }
export const allPlaces = (): Place[] => [...PLACES, ...custom];
export const allRegions = (): string[] => (custom.length ? [...REGIONS, COMMUNITY_REGION] : REGIONS);
export const normPlace = norm;
export const placeByName = (n: string) => byNorm.get(norm(n)) ?? custom.find((c) => norm(c.name) === norm(n));
