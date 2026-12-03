# Ostraven — A Vigília das Cinzas · site + Fase 1 jogável

Site do estúdio Gralha Cinza com abertura cinematográfica em 3D (Three.js/WebGL), narração, lista de desejos salva em Postgres e a **Fase 1 jogável no navegador** (`/jogar`).

## Estrutura

Projeto **Vite** multipágina, com módulos JavaScript separados por responsabilidade e rotas limpas (`/` e `/jogar`).

```
index.html                 ← página do site (só a estrutura HTML)
jogar/index.html           ← página da Fase 1 (servida em /jogar)
src/
  motor/                   ← código 3D compartilhado pelo site e pelo jogo
    util.js                  ruído, texturas procedurais, geometria e materiais
    cena.js                  a cena Three.js
    mundo.js                 céu, lua, ruínas, fogo, névoa, partículas, colisões, relevo
    personagens.js           os quatro portadores (modelos procedurais)
    render.js                renderizador, reflexos e pós-processamento cinematográfico
  site/
    main.js                  abertura, câmera guiada pela rolagem, narração e som
    ui.js                    menu do celular, animações dos cartões e lista de desejos
  jogo/
    rig.js                   esqueleto articulado, IK dos braços e poses de combate
    main.js                  lógica da Fase 1: jogadora, IA, combate, braseiros, chefe, HUD, sons
  estilos/
    base.css · site.css · jogo.css
public/                    ← arquivos copiados como estão (narração, og.jpg, favicon)
api/                       ← API Node: lista de desejos e tempos da Fase 1
db/init.sql                ← tabelas do Postgres
deploy/
  web.Dockerfile             compila com Vite e serve com Nginx
  nginx-docker.conf          rotas limpas, cache e proxy da API
docker-compose.yml         ← site + API + Postgres próprio
vite.config.js · package.json
.env.production            ← endereço público (imagem de prévia)
```

O build gera arquivos com hash no nome (`/assets/three-…js`, `/assets/motor-…js` etc.). O Three.js e o motor ficam em arquivos próprios, baixados uma vez e reaproveitados entre o site e o jogo.

## Desenvolvimento

```bash
npm install
npm run dev        # http://localhost:5173  (o jogo fica em /jogar/)
npm run build      # gera dist/
npm run preview    # serve o dist/ localmente
```
Com a API rodando em `localhost:3000`, o `npm run dev` já repassa `/api` para ela.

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

Site: `http://IP_DA_VPS:8080` · Jogo: `http://IP_DA_VPS:8080/jogar`

### Atualizar depois
```bash
cd /var/www/ostraven-site && git pull && docker compose up -d --build
```
O container `web` compila o site sozinho (Node + Vite) e serve só o resultado com o Nginx.

### Lista de desejos
- Baixar em CSV: `http://IP_DA_VPS:8080/api/admin/lista.csv?token=SEU_ADMIN_TOKEN` (o token está no `.env`).
- Ou direto no banco: `docker compose exec db psql -U ostraven -c "select * from lista_desejos order by criado_em desc"`
- Backup: `docker compose exec db pg_dump -U ostraven ostraven > backup_$(date +%F).sql`

### Com domínio e HTTPS
Aponte o domínio para a VPS e coloque um proxy na frente da porta 8080 (Nginx da VPS com Certbot, Caddy, Traefik etc.). Depois troque `VITE_SITE_URL` em `.env.production` pelo domínio novo e rode `docker compose up -d --build`.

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

- Textos e seções do site: `index.html` · visual: `src/estilos/site.css`
- Telas do jogo: `jogar/index.html` · visual: `src/estilos/jogo.css`
- Cena, personagens e combate: arquivos em `src/`
- Rode `npm run dev` para ver na hora; depois `git push` e, na VPS, `git pull && docker compose up -d --build`.

## Créditos e licenças

- Three.js © Three.js authors — MIT (instalado via npm).
- Fontes Grenze Gotisch, Grenze e EB Garamond via Google Fonts — SIL Open Font License.
- Narração: voz sintética Piper “pt-br edresson” (Rhasspy), treinada no TTS-Portuguese Corpus de Edresson Casanova — **CC BY 4.0** (crédito no rodapé do site).
- Cena, personagens, jogo, textos e logotipo criados para este projeto. Nomes, datas e plataformas são conteúdo provisório.
