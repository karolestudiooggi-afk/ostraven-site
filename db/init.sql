-- Executado só na primeira vez que o volume do Postgres é criado.
CREATE TABLE IF NOT EXISTS lista_desejos (
  id          bigserial PRIMARY KEY,
  email       text        NOT NULL CHECK (length(email) BETWEEN 5 AND 254),
  plataforma  text        NOT NULL DEFAULT 'PC',
  criado_em   timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS lista_desejos_email_unico ON lista_desejos (lower(email));

CREATE TABLE IF NOT EXISTS fase1_conclusoes (
  id          bigserial PRIMARY KEY,
  tempo_seg   integer     NOT NULL CHECK (tempo_seg BETWEEN 10 AND 86400),
  mortes      integer     NOT NULL CHECK (mortes BETWEEN 0 AND 9999),
  criado_em   timestamptz NOT NULL DEFAULT now()
);

-- Conclusões de qualquer fase da demonstração (a API também cria esta tabela ao subir).
CREATE TABLE IF NOT EXISTS fase_conclusoes (
  id          bigserial PRIMARY KEY,
  fase        smallint    NOT NULL CHECK (fase BETWEEN 1 AND 99),
  tempo_seg   integer     NOT NULL CHECK (tempo_seg BETWEEN 10 AND 86400),
  mortes      integer     NOT NULL CHECK (mortes BETWEEN 0 AND 9999),
  assistido   boolean     NOT NULL DEFAULT false,
  criado_em   timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS fase_conclusoes_fase_tempo ON fase_conclusoes (fase, tempo_seg);
