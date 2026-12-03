CREATE TABLE clientes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  nome TEXT NOT NULL,
  telefone TEXT NOT NULL
);

CREATE TABLE ordens_servico (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  cliente_id INTEGER NOT NULL,
  aparelho TEXT NOT NULL,
  defeito TEXT NOT NULL,
  valor REAL NOT NULL CHECK (valor >= 0),
  status TEXT NOT NULL CHECK (status IN ('Aberta', 'Em Conserto', 'Pronta')),
  FOREIGN KEY (cliente_id) REFERENCES clientes(id)
);
