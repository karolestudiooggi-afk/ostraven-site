# Ostraven — A Vigília das Cinzas · site + demonstração jogável (20 fases)

Site do estúdio Gralha Cinza com abertura cinematográfica em 3D (Three.js/WebGL), narração, lista de desejos salva em Postgres e uma **demonstração jogável no navegador com vinte fases em quatro atos e quatro portadores** (`/jogar`, `/jogar#fase-2` … `/jogar#fase-20`).

## Estrutura

Projeto **Vite** multipágina, com módulos JavaScript separados por responsabilidade e rotas limpas (`/` e `/jogar`).

```
index.html                 ← página do site (só a estrutura HTML)
jogar/index.html           ← página do jogo (servida em /jogar; a fase vem do #fase-N)
src/
  motor/                   ← código 3D compartilhado pelo site e pelo jogo
    util.js                  ruído, texturas procedurais, geometria e materiais
    cena.js                  a cena Three.js
    mundo.js                 céu, lua, ruínas, fogo, névoa, partículas, colisões, relevo
    cenarios/                cenários das fases 2 a 5 (ponte, cidadela alagada, cemitério, pico), peças comuns e o gerador.js (monta o mapa das fases 6 em diante a partir de uma receita)
    personagens.js           os quatro portadores (modelos procedurais)
    render.js                renderizador, reflexos e pós-processamento cinematográfico
  site/
    main.js                  abertura, câmera guiada pela rolagem, narração e som
    ui.js                    menu do celular, animações dos cartões e lista de desejos
  jogo/
    main.js                  carrega a fase pedida, luzes, câmera e o laço principal
    estado.js                estado compartilhado e utilidades
    rig.js                   esqueleto articulado, IK dos braços, elmos, armas e poses
    herois.js                os 4 portadores jogáveis: modelo, ficha (atributos, golpes) e números de cada um
    jogadora.js              o portador que você controla: movimento, golpes, esquiva, defesa, cura, morte
    inimigos.js              tipos de inimigo, ataques e a máquina de estados (chefes incluídos)
    modelos.js               modelos sem armadura de inimigos (o Bispo) e o Arauto da Lua
    perigos.js               orbes de brasa, anel de fogo, chuva de cinzas
    efeitos.js               faíscas, penas, anéis de choque, marcas de aviso, colunas de fogo
    fisica.js · entrada.js · audio.js · hud.js · fluxo.js
    fases/                   regras das fases 1 a 5 (um arquivo cada), a fabrica.js e as receitas por ato (ato2.js, ato3.js, ato4.js) + lista e peças comuns
    chefes.js                chefes montados por receita: modelo (armadura, cores, elmo, arma, asas, auréola) + lista de golpes
  estilos/
    base.css · site.css · jogo.css
public/                    ← arquivos copiados como estão (narração, og.jpg, favicon)
api/                       ← API Node: lista de desejos e tempos de conclusão de cada fase
db/init.sql                ← tabelas do Postgres
deploy/
  web.Dockerfile             compila com Vite e serve com Nginx
  nginx-docker.conf          rotas limpas, cache e proxy da API
docker-compose.yml         ← site + API + Postgres próprio
vite.config.js · package.json
.env.production            ← endereço público (imagem de prévia)
```

O build gera arquivos com hash no nome (`/assets/three-…js`, `/assets/motor-…js` etc.). O Three.js e o motor ficam em arquivos próprios, baixados uma vez e reaproveitados entre o site e o jogo. Cada fase é um arquivo separado, baixado só quando é jogada.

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

## A demonstração

Abra `/jogar`, escolha o **portador** e a **fase** na tela inicial (tudo liberado). As fases ficam separadas por ato (abas na tela de escolha). Também dá para ir direto: `/jogar#fase-1` até `/jogar#fase-20`.

| Fase | Missão | Inimigos | Chefe |
|---|---|---|---|
| 1 · O Campo dos Juramentos | acender 3 braseiros para abrir o Arco | Ocos | **O Carcereiro do Arco** — varrida, golpe no chão com onda de choque, fúria abaixo de metade da vida |
| 2 · A Ponte dos Enforcados | acender os braseiros dos 2 bastiões para erguer a grade do portão | Ocos, **Escudeiros** (aparam golpe leve de frente; golpe forte quebra o escudo), **Incendiários** (atiram orbes de brasa de longe), Cavaleiro Oco | **A Corva da Forca** — duas lâminas, investida, some em penas e reaparece pelas costas (grito e marca no chão avisam) |
| 3 · A Cidadela Afogada | acender 3 braseiros da nave para abrir as portas do trono | todos os anteriores + **afogados** que sobem da água (bolhas avisam) | **Valdrek, o Rei Velado** — varrida, estocada em investida, golpe no chão com **anel de fogo** (role através dele); com metade da vida a lua sangra, ele chama dois afogados e faz **chover cinzas** (círculos no chão viram colunas de fogo) |
| 4 · O Cemitério dos Reis | acender os braseiros de 3 mausoléus para abrir o portão do ossário | **Lanceiros Ossudos** (estocadas de longe), **Desenterrados** (sobem da terra), Escudeiros, Incendiários | **O Bispo Ossário** — orbes fantasmas que perseguem, espinhos de osso no chão, teleporte para longe; com metade da vida os sinos tocam e ele chama três desenterrados |
| 5 · O Pico da Lua Rachada | acender 3 faróis na trilha nevada para desfazer a barreira de luar | todos, com o Cavaleiro Oco no fim da trilha | **O Arauto da Lua** (fim do Ato I) — estocadas e investida de lança, **salto** que cai onde você estava (círculo dourado avisa), feixes de luar; com metade da vida a lua se parte |

**Ato II — As Terras Baixas**

| Fase | Missão | Inimigos | Chefe |
|---|---|---|---|
| 6 · O Pântano das Velas | acender 3 braseiros na trilha sobre o lodo; **poças de veneno** ferem quem pisa | **Afogados** (alguns sobem do lodo), Ocos, Lanceiros, Incendiários, Escudeiro | **A Matriarca do Lodo** — orbes verdes que perseguem, colunas de veneno, teleporte para longe; com metade da vida chama três afogados |
| 7 · A Floresta de Lanças | acender 3 fogueiras de vigia para abrir a paliçada | **Sombras** (rápidas e frágeis), Lanceiros, Escudeiro, Incendiário, Cavaleiro Oco | **O Caçador Sem Rosto** — estocadas, **investidas** em linha reta, some e volta pelas costas; com metade da vida chama duas sombras |
| 8 · As Minas de Ferro Negro | acender 3 forjas da galeria para erguer a grade da fundição | **Mineradores** (machado lento e pesado), Ocos, Incendiário, Escudeiro, Cavaleiro Oco | **O Capataz** — martelada com onda de choque, **anel de fogo**, varrida, chuva de brasas |
| 9 · O Mosteiro do Silêncio | acender 3 lamparinas do claustro nevado | **Monges Gélidos** (orbes de gelo de longe), Ocos, Lanceiros, Escudeiro | **A Abadessa Cega** — quatro orbes de gelo, teleporte, pilares de gelo; com metade da vida o sino maior toca |
| 10 · A Muralha Partida | subir a brecha em chamas e acender 3 faróis | **Cavaleiros da Muralha** (escudo: use o golpe forte), Lanceiros, Incendiários, Ocos | **O Senhor da Muralha** (fim do Ato II) — combo de espada, investida de escudo, golpe no chão e **salto** |

**Ato III — O Mar de Cinzas**

| Fase | Missão | Inimigos | Chefe |
|---|---|---|---|
| 11 · O Porto Afundado | acender 3 lanternas do cais entre navios encalhados | **Arpoadores Afogados**, Afogados (sobem da água), Incendiário, Escudeiro, Cavaleiro Oco | **O Capitão Afogado** — combos rápidos, estocada, investida e anel de água fria |
| 12 · O Deserto de Cinza | acender 3 fogueiras da caravana | Ocos que sobem da areia, Sombras, Lanceiros, Incendiário | **O Peregrino de Areia** — varrida, some na areia e volta pelas costas, colunas de areia, salto |
| 13 · O Jardim de Vidro | acender 3 lâmpadas entre cristais | **Estilhaços** (rápidos e frágeis), Monges Gélidos, Escudeiro, Lanceiro | **A Jardineira de Vidro** — combo, quatro orbes, teleporte, pilares de vidro |
| 14 · A Biblioteca Queimada | acender 3 candelabros entre estantes em chamas | **Copistas Queimados** (brasas de longe), Ocos, Sombra, Escudeiro | **O Escriba** — cinco orbes de fogo, teleporte, chuva de brasas |
| 15 · A Torre do Relógio | subir a trilha em zigue-zague e acender 3 faróis | **Autômatos de Latão** (postura alta: use o golpe forte), Lanceiros, Incendiário | **O Relojoeiro** (fim do Ato III) — varrida, combo, salto, anel e feixes de luz |

**Ato IV — A Coroa da Noite**

| Fase | Missão | Inimigos | Chefe |
|---|---|---|---|
| 16 · O Labirinto de Espelhos | acender 3 lâmpadas entre espelhos | Sombras, Estilhaços, **Juramentados Caídos**, Escudeiro | **O Reflexo** — uma cópia do portador que você escolheu, com combo, investida e sumiço pelas costas |
| 17 · A Ponte das Estrelas | atravessar a ponte sobre o céu e acender 3 faróis | Lanceiros, Monges Gélidos, Juramentados, Sombras | **A Sentinela Estelar** — estocada, investida, salto, orbes e colunas de luz |
| 18 · O Salão dos Juramentos Quebrados | acender 3 candelabros do salão | Juramentados, Cavaleiro da Muralha, Escudeiro, Lanceiro | **O Primeiro Juramentado** — entra com **dois Juramentados de guarda**; combo, golpe no chão, investida e anel violeta |
| 19 · O Coração da Cinza | descer até a fornalha do mundo; poças de brasa ferem | Incendiários, Mineradores, Juramentado, Cavaleiros Ocos | **A Cinza Viva** — usa de tudo: varrida, golpe, anel, salto, orbes e chuva de fogo |
| 20 · O Trono da Lua | acender 3 braseiros do último portão | Juramentados, Cavaleiros da Muralha, Autômato, Lanceiros | **O Rei Colosso** (chefe final) — gigante e lento: varrida longa, golpe no chão, anel, salto e feixes de luz |

As fases 6 em diante saem da fábrica de fases: cada uma é uma receita em `src/jogo/fases/ato2.js`, `ato3.js` ou `ato4.js` (tipo de mapa — campo, trilha ou salão —, bioma e adereços, cores do céu e das luzes, inimigos pelo caminho, falas e o chefe). Para criar outra, copie uma receita, troque o que quiser e acrescente a fase em `src/jogo/fases/lista.js`.

### Os portadores

A tela inicial mostra cada um em 3D, com ficha (história, atributos, arma, golpes e habilidade). Setas ← → trocam de portador. A escolha fica salva no navegador. Quem você escolhe não aparece como NPC: no lugar dele fica a Dama Ysolt, com as mesmas dicas.

| Portador | Arma | Estilo | Golpe leve | Golpe forte | Esquiva | Habilidade |
|---|---|---|---|---|---|---|
| **Dama Ysolt** · A Juramentada | montante | equilibrada (fácil) | 2 cortes | golpe de cima, quebra escudo | rolamento | defender gasta menos fôlego |
| **Hrolf** · O Carrasco Arrependido | machado de carrasco | pesado | machadadas que quebram escudo | **Golpe do Cadafalso**: tremor em área, não é interrompido | rolamento curto | 140 de vida |
| **Irmão Oderic** · O Portador da Lanterna | cajado com lanterna | rápido | 3 golpes (o último é estocada) | **Lanterna Ardente**: explosão de fogo ao redor | rolamento longo | frascos curam mais e ele carrega 4 |
| **Maeve** · A Vidente de Osso | cajado de cristal | à distância | fragmentos de chama fria que perseguem o alvo | **Presságio**: marca o chão e explode | **Passo de Névoa** (teleporte curto) | ataca de longe sem mirar |

### Controles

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
| Mostrar/esconder teclas | H | View | — |

No controle (Xbox ou compatível) tudo funciona sem mouse: na escolha, **LB/RB** ou o direcional para os lados trocam o portador, **para cima/baixo** escolhe a fase, **A** começa e **Y** liga o modo assistido; na pausa, **A** ou **Menu** voltam ao jogo; no fim, **A** vai para a próxima fase. **L3** liga a corrida, **LT** também defende, e o controle vibra nos golpes. As dicas da tela passam a mostrar os botões do controle assim que ele é usado.

**Para quem está começando:**
- **Brilho** ajustável na tela inicial e na pausa (no controle: LT/RT na escolha, LB/RB na pausa).
- Cada inimigo em luta mostra uma **barra de vida** sobre a cabeça (com nome nos mais fortes).
- Todo inimigo mostra um **losango vermelho** sobre a cabeça enquanto prepara o golpe: é a hora de rolar.
- **Modo assistido** (tela inicial ou pausa, vale na hora): metade do dano, golpes inimigos mais lentos, esquiva mais generosa, fôlego volta mais rápido, 2 frascos de cura a mais e mira automática no chefe.
- Depois de uma queda, o chefe volta ao centro da arena e espera você se aproximar.

Mecânicas: fôlego (ataques, esquivas e defesa gastam), brasas de cura recarregadas nos braseiros, braseiros viram ponto de retorno, a névoa fica mais densa a cada queda e recua a cada braseiro aceso, chefes com postura que quebra. O melhor tempo de cada fase fica salvo no navegador e o servidor registra as conclusões (`POST /api/fase`).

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
