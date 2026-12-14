export interface Place { name: string; lat: number; lng: number }

// Local da Fundep (Campus UFMG – Pampulha). Ajustável.
export const FUNDEP: Place = { name: "Fundep", lat: -19.87, lng: -43.965 };

export const PLACES: Place[] = [
  // Pampulha / região da Fundep
  { name: "Pampulha", lat: -19.852, lng: -43.968 }, { name: "São Luiz", lat: -19.856, lng: -43.978 },
  { name: "Castelo", lat: -19.865, lng: -43.999 }, { name: "Ouro Preto", lat: -19.876, lng: -43.985 },
  { name: "Itapoã", lat: -19.848, lng: -43.956 }, { name: "Santa Amélia", lat: -19.857, lng: -43.956 },
  { name: "Liberdade", lat: -19.857, lng: -43.983 }, { name: "Jaraguá", lat: -19.859, lng: -43.956 },
  { name: "Planalto", lat: -19.833, lng: -43.937 }, { name: "Dom Cabral", lat: -19.88, lng: -43.985 },
  { name: "Alípio de Melo", lat: -19.896, lng: -43.979 }, { name: "Caiçara", lat: -19.903, lng: -43.971 },
  { name: "Padre Eustáquio", lat: -19.914, lng: -43.974 }, { name: "Coração Eucarístico", lat: -19.922, lng: -43.956 },
  // Centro-Sul
  { name: "Centro", lat: -19.919, lng: -43.938 }, { name: "Savassi", lat: -19.939, lng: -43.935 },
  { name: "Funcionários", lat: -19.933, lng: -43.937 }, { name: "Lourdes", lat: -19.9335, lng: -43.944 },
  { name: "Santo Agostinho", lat: -19.9265, lng: -43.9505 }, { name: "Santo Antônio", lat: -19.942, lng: -43.93 },
  { name: "Sion", lat: -19.956, lng: -43.93 }, { name: "Serra", lat: -19.94, lng: -43.922 },
  { name: "Anchieta", lat: -19.957, lng: -43.922 }, { name: "Cruzeiro", lat: -19.953, lng: -43.923 },
  { name: "Mangabeiras", lat: -19.95, lng: -43.915 }, { name: "Belvedere", lat: -19.976, lng: -43.941 },
  { name: "Luxemburgo", lat: -19.947, lng: -43.925 }, { name: "Barro Preto", lat: -19.924, lng: -43.948 },
  { name: "Santa Efigênia", lat: -19.926, lng: -43.923 }, { name: "Floresta", lat: -19.912, lng: -43.925 },
  { name: "Santa Tereza", lat: -19.915, lng: -43.919 }, { name: "Lagoinha", lat: -19.904, lng: -43.945 },
  { name: "Cidade Nova", lat: -19.903, lng: -43.923 }, { name: "Sagrada Família", lat: -19.904, lng: -43.919 },
  { name: "Carlos Prates", lat: -19.912, lng: -43.954 },
  // Oeste
  { name: "Prado", lat: -19.925, lng: -43.959 }, { name: "Barroca", lat: -19.934, lng: -43.963 },
  { name: "Gutierrez", lat: -19.944, lng: -43.961 }, { name: "Estoril", lat: -19.96, lng: -43.961 },
  { name: "Buritis", lat: -19.9715, lng: -43.966 }, { name: "Nova Granada", lat: -19.925, lng: -43.981 },
  { name: "Gameleira", lat: -19.925, lng: -43.976 }, { name: "Calafate", lat: -19.931, lng: -43.97 },
  { name: "Betânia", lat: -19.95, lng: -43.988 }, { name: "Cidade Jardim", lat: -19.949, lng: -43.959 },
  { name: "Barreiro", lat: -19.977, lng: -44.023 },
  // Norte
  { name: "Venda Nova", lat: -19.813, lng: -43.95 }, { name: "Ribeiro de Abreu", lat: -19.831, lng: -43.914 },
  // Região metropolitana
  { name: "Contagem", lat: -19.932, lng: -44.054 }, { name: "Betim", lat: -19.967, lng: -44.198 },
  { name: "Ibirité", lat: -20.022, lng: -44.059 }, { name: "Sabará", lat: -19.883, lng: -43.826 },
  { name: "Santa Luzia", lat: -19.77, lng: -43.851 }, { name: "Nova Lima", lat: -19.985, lng: -43.847 },
  { name: "Vespasiano", lat: -19.692, lng: -43.923 }, { name: "Ribeirão das Neves", lat: -19.767, lng: -44.087 },
  { name: "Lagoa Santa", lat: -19.633, lng: -43.894 }, { name: "Justinópolis", lat: -19.8, lng: -43.91 },
].sort((a, b) => a.name.localeCompare(b.name, "pt-BR"));

export const placeByName = (n: string) => PLACES.find((p) => p.name === n);
