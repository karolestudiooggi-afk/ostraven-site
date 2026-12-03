# Ostraven — A Vigília das Cinzas · site + Fase 1 jogável

Site do estúdio Gralha Cinza com abertura cinematográfica em 3D (Three.js/WebGL), narração, lista de desejos salva em Postgres e a **Fase 1 jogável no navegador** (`/jogar/`).

## Estrutura

```
site/                 ← tudo que o navegador recebe (servido pelo Nginx)
  index.html          ← landing page cinematográfica
  jogar/index.html    ← Fase 1: O Campo dos Juramentos
  audio/              ← narração da abertura (MP3)
  og.jpg              ← imagem de prévia para WhatsApp/redes
  vendor/three/       ← Three.js r170 (MIT), servido localmente
api/                  ← API Node pequena: lista de desejos e tempos da Fase 1
db/init.sql           ← tabelas do Postgres (criadas na primeira subida)
docker-compose.yml    ← site + API + Postgres próprio, isolados
deploy/               ← config do Nginx (container e versão sem Docker)
fonte/                ← código-fonte para editar
  template.html       ← HTML/CSS/textos do site
  jogo.html           ← HUD e menus do jogo
  src/                ← mundo, materiais e personagens (compartilhado)
  jogo/               ← esqueleto articulado, combate, IA, fase
  build.py            ← gera site/index.html e site/jogar/index.html
  url.txt             ← endereço público (usado na imagem de prévia)
```

## Subir com Docker (recomendado)

Tudo roda isolado: o Postgres do projeto **não expõe porta** e não conflita com outro Postgres que já exista na VPS.

```bash
# 1) Docker instalado? (se "docker compose version" falhar)
curl -fsSL https://get.docker.com | sh

# 2) Código
cd /var/www && git clone https://github.com/karolestudiooggi-afk/ostraven-site.git   # ou: cd /var/www/ostraven-site && git pull
cd /var/www/ostraven-site

# 3) Senhas (gera um .env com valores aleatórios)
printf "POSTGRES_PASSWORD=%s\nADMIN_TOKEN=%s\nWEB_PORT=8080\n" "$(openssl rand -hex 24)" "$(openssl rand -hex 16)" > .env

# 4) Se o site estava no Nginx da própria VPS na porta 8080, libere a porta
sudo rm -f /etc/nginx/sites-enabled/ostraven && sudo systemctl reload nginx

# 5) Subir
docker compose up -d --build
docker compose ps
curl -s localhost:8080/api/health     # deve responder {"ok":true}
```

Site: `http://IP_DA_VPS:8080` · Jogo: `http://IP_DA_VPS:8080/jogar/`

### Atualizar depois
```bash
cd /var/www/ostraven-site && git pull
docker compose up -d --build   # só é necessário rebuild se mudou algo em api/
```
O site (`site/`) é montado direto no container, então mudanças nele valem logo após o `git pull`.

### Lista de desejos
- Baixar em CSV: `http://IP_DA_VPS:8080/api/admin/lista.csv?token=SEU_ADMIN_TOKEN` (o token está no `.env`).
- Ou direto no banco: `docker compose exec db psql -U ostraven -c "select * from lista_desejos order by criado_em desc"`
- Backup: `docker compose exec db pg_dump -U ostraven ostraven > backup_$(date +%F).sql`

### Com domínio e HTTPS
Aponte o domínio para a VPS e coloque um proxy na frente da porta 8080 (Nginx da VPS com Certbot, Caddy, Traefik etc.). Depois rode `python3 fonte/build.py --url https://seu-dominio.com.br/` para a imagem de prévia usar o endereço novo (ou edite `fonte/url.txt`).

## A Fase 1

Missão: acender os três braseiros do Campo dos Juramentos e derrotar o Carcereiro do Arco.

| Ação | Teclado/mouse | Controle | Celular |
|---|---|---|---|
| Andar / correr | WASD / Shift | analógico esquerdo (empurrar até o fim corre) | arrastar à esquerda |
| Câmera | mouse | analógico direito | arrastar à direita |
| Atacar / golpe forte | clique / F | RB / RT | botões |
| Defender | botão direito (segurar) | LB | botão |
| Esquivar | Espaço | B | botão |
| Curar (brasa) | R | X | botão |
| Acender braseiro | E | A | botão contextual |
| Mirar no inimigo | Q | R3 | botão |

Mecânicas: fôlego (ataques, esquivas e defesa gastam), 3 brasas de cura recarregadas nos braseiros, braseiros viram ponto de retorno, a névoa fica mais densa a cada queda e recua a cada braseiro aceso, chefe com postura que quebra e fúria abaixo de metade da vida.

## Editar

1. Edite `fonte/template.html` (site), `fonte/jogo.html` (telas do jogo) ou os `.js` em `fonte/src/` e `fonte/jogo/`.
2. Rode `python3 fonte/build.py`.
3. `git commit` e `git pull` na VPS.

Para testar no PC: `cd site && python -m http.server 8000` → http://localhost:8000 (a lista de desejos só salva com a API rodando via Docker).

## Créditos e licenças

- Three.js © Three.js authors — MIT (`site/vendor/three/LICENSE`).
- Fontes Grenze Gotisch, Grenze e EB Garamond via Google Fonts — SIL Open Font License.
- Narração: voz sintética Piper “pt-br edresson” (Rhasspy), treinada no TTS-Portuguese Corpus de Edresson Casanova — **CC BY 4.0** (crédito no rodapé do site).
- Cena, personagens, jogo, textos e logotipo criados para este projeto. Nomes, datas e plataformas são conteúdo provisório.
