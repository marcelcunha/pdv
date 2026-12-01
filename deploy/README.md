# Deploy

O workflow [`.github/workflows/ci.yml`](../.github/workflows/ci.yml) roda em todo push e pull request:

1. **lint**: roda `pint` e `npm run check:fix`. Se algo mudar, o `github-actions[bot]` faz commit na própria branch. Em PR vindo de fork, o job só falha e mostra o diff.
2. **tests**: roda `composer ci:check` (lint em modo check, `tsc`, phpstan e PHPUnit) sobre o commit já corrigido.
3. **deploy**: só em push na `main` e com os dois jobs anteriores verdes. Gera o pacote de produção no CI (`composer --no-dev` + `npm run build`), envia por SSH e executa [`remote-deploy.sh`](remote-deploy.sh) no servidor.

O deploy não precisa de Node, Composer nem git no servidor, só de PHP.

## Estrutura no servidor

```
$DEPLOY_PATH/
├── current -> releases/20261201120000-abc1234   # raiz do Nginx: current/public
├── releases/                                    # últimas 5 releases
└── shared/
    ├── .env                                     # criado à mão, uma vez
    ├── storage/
    ├── database/database.sqlite
    └── backups/                                 # backup do SQLite antes de cada migrate (últimos 10)
```

A cada deploy, o script:

1. extrai a release;
2. liga `.env`, `storage` e o SQLite de `shared/`;
3. faz backup do banco;
4. roda `migrate --force` e `optimize`;
5. troca o symlink `current` de forma atômica;
6. recarrega o PHP-FPM (opcional).

Para fazer rollback, aponte `current` para uma release anterior. Se a migration mudou dados, restaure também um arquivo de `shared/backups/`.

## Servidor atual (`ssh oracle`)

- **Máquina:** Oracle Cloud, Ubuntu 24.04, PHP 8.5 FPM e Nginx do sistema. Divide espaço com `hf` e `nf`.
- **Site:** `https://pdv.mcdesenvolvimento.com.br`. A config do Nginx está em [`nginx/pdv.conf`](nginx/pdv.conf) e o certificado é do certbot, com renovação automática.
- **Diretório:** `/var/www/pdv`, como `ubuntu:www-data` com setgid (mesmo padrão do `nf`).
- **`shared/.env`:** criado no servidor com `APP_ENV=production`, `APP_DEBUG=false` e SQLite. A `APP_KEY` foi gerada lá e não está no repositório.
- **Acesso do CI:** entra como `ubuntu` com uma chave dedicada (`github-actions-pdv-deploy` no `authorized_keys`). Para revogar, remova essa linha.
- **Usuário dos comandos:** o `artisan` roda como `www-data` (`ARTISAN_AS`), para que o cache, os logs e o SQLite fiquem com o dono do PHP-FPM.
- **Swap:** a VM tem `/swapfile` de 2 GB (1 GB de RAM), com swappiness 10.

## Configuração no GitHub

**Settings → Secrets and variables → Actions:**

| Secret            | Valor                                            |
| ----------------- | ------------------------------------------------ |
| `SSH_HOST`        | `140.238.185.133`                                |
| `SSH_USER`        | `ubuntu`                                         |
| `SSH_PRIVATE_KEY` | chave privada `pdv_deploy` (gerada só para o CI) |
| `SSH_KNOWN_HOSTS` | saída de `ssh-keyscan 140.238.185.133`           |
| `DEPLOY_PATH`     | `/var/www/pdv`                                   |

| Variable          | Valor        |
| ----------------- | ------------ |
| `PHP_FPM_SERVICE` | `php8.5-fpm` |
| `ARTISAN_AS`      | `www-data`   |

O ambiente `production` é criado no primeiro deploy. Em **Settings → Environments** dá para exigir aprovação manual.

**Commit automático do lint:** se a `main` tiver branch protection exigindo PR, o push do bot é recusado. Nesse caso, libere o `github-actions[bot]` ou trabalhe por PR.

## Montar outro servidor do zero

1. Instale PHP 8.5 (com `pdo_sqlite`, `mbstring`, `xml` e `curl`), PHP-FPM, Nginx, certbot e sqlite3.
2. Crie `/var/www/pdv/shared/` com dono `<usuario>:www-data`, `chmod -R g+ws`, e o `shared/.env` como descrito acima.
3. Instale `nginx/pdv.conf` (ajuste `server_name`), rode `nginx -t`, recarregue e emita o certificado com `certbot --nginx -d <dominio> --redirect`.
4. O usuário do SSH precisa de `sudo -n` para `systemctl reload php8.5-fpm` e para `sudo -u www-data php`.
