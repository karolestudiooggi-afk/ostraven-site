# Ostraven — A Vigília das Cinzas · site do estúdio Gralha Cinza

Landing page cinematográfica em 3D (Three.js/WebGL). Cena, personagens, fogo, névoa e som ambiente são gerados em tempo real no navegador. Não há backend nem banco de dados: é um site estático.

## Estrutura

```
site/      ← é isto que vai para a VPS (pronto para servir)
  index.html
  favicon.svg
  vendor/three/   ← biblioteca Three.js r170 (licença MIT), servida localmente
fonte/     ← código-fonte para editar
  template.html   ← HTML + CSS + textos do site
  src/10_util.js  ← texturas e materiais procedurais
  src/20_world.js ← céu, lua, ruínas, fogo, partículas, o Rei Velado
  src/30_chars.js ← os quatro personagens
  src/40_main.js  ← câmera, abertura, rolagem, som
  build.py        ← junta tudo em site/index.html
deploy/
  nginx-ostraven.conf ← exemplo de configuração do Nginx
```

## Subir na VPS (pelo seu PC)

Precisa: acesso SSH à VPS e Nginx instalado (`sudo apt install nginx`).

1. **Envie a pasta `site/`** (rode no seu PC, dentro desta pasta):

   Windows (PowerShell), Mac ou Linux:
   ```bash
   scp -r site/* usuario@IP_DA_VPS:/tmp/ostraven/
   ```
   > Se `/tmp/ostraven` não existir, crie antes: `ssh usuario@IP_DA_VPS "mkdir -p /tmp/ostraven"`

2. **Na VPS**, mova para a pasta do site:
   ```bash
   sudo mkdir -p /var/www/ostraven
   sudo cp -r /tmp/ostraven/* /var/www/ostraven/
   sudo chown -R www-data:www-data /var/www/ostraven
   ```

3. **Configure o Nginx** (troque `SEU_DOMINIO.com.br` no arquivo antes):
   ```bash
   sudo cp deploy/nginx-ostraven.conf /etc/nginx/sites-available/ostraven   # envie o arquivo junto com o scp, ou cole o conteúdo
   sudo ln -s /etc/nginx/sites-available/ostraven /etc/nginx/sites-enabled/
   sudo nginx -t && sudo systemctl reload nginx
   ```

4. **HTTPS grátis** (com o domínio já apontando para o IP da VPS):
   ```bash
   sudo apt install certbot python3-certbot-nginx
   sudo certbot --nginx -d SEU_DOMINIO.com.br -d www.SEU_DOMINIO.com.br
   ```

### Alternativa: puxar direto do GitHub na VPS
```bash
cd /var/www && sudo git clone https://github.com/karolestudiooggi-afk/ostraven-site.git
# e no Nginx use:  root /var/www/ostraven-site/site;
# para atualizar depois:  cd /var/www/ostraven-site && sudo git pull
```

> Importante: abra pelo domínio/servidor, não clicando duas vezes no `index.html`. Navegadores bloqueiam módulos JavaScript abertos direto do disco (`file://`). Para testar no PC: `cd site && python -m http.server 8000` e acesse http://localhost:8000

## Editar textos ou a cena

1. Edite `fonte/template.html` (textos, seções, cores) ou os arquivos em `fonte/src/` (3D).
2. Rode `python3 fonte/build.py` (gera `site/index.html` de novo).
3. Envie `site/index.html` para a VPS (ou faça commit e `git pull` na VPS).

`python3 fonte/build.py --cdn` gera uma versão que carrega o Three.js do jsDelivr em vez da pasta `vendor/`.

## O que ainda é provisório

- **Lista de desejos:** o formulário não envia nada. Ligue a um serviço de newsletter (Mailchimp, Brevo, ou um endpoint seu) no `<script>` no fim de `fonte/template.html`.
- **Nomes, datas, plataformas e projetos futuros** são conteúdo provisório (o rodapé avisa).
- **Personagens** são modelados em código. Para realismo de AAA, substitua por modelos `.glb` feitos por artistas 3D (carregar com `GLTFLoader` do Three.js nos mesmos lugares de `buildCharacters()`).

## Créditos e licenças

- Three.js © Three.js authors — licença MIT (`site/vendor/three/LICENSE`).
- Fontes Grenze Gotisch, Grenze e EB Garamond via Google Fonts (SIL Open Font License).
- Cena, personagens, textos e logotipo criados para este projeto.
