# Estrutura de Legendagem e Padronização — Francês com 3 Nativos

Estrutura reutilizável para legendar vídeos e aplicar a identidade visual da página **`@frances_com_tres_nativos`** nos formatos padrão de **Instagram e Facebook** (Stories, Reels e Feed), com tela final animada exibindo a logo, o ícone do Instagram e um dedo apontando para o ícone para incentivar as pessoas a seguirem a página.

## Estrutura de pastas

```text
LegendarVideos/
├── image.png                                   # Logo original (pode ser substituída por versão em alta resolução)
├── WhatsApp Video 2026-12-23 at 05.02.12.mp4   # Vídeo original
├── config/
│   ├── brand.json                              # Padrão da marca (cores, @, fontes, áudio, tela final e formatos)
│   └── legenda_natal.json                      # Legendas e tempos deste vídeo (FR + PT)
├── assets/
│   └── logo_clean.png                          # Versão limpa/transparente da logo gerada automaticamente
├── scripts/
│   ├── render_video.py                         # Motor principal de renderização (vídeo + legenda + áudio + tela final)
│   ├── graphics.py                             # Gráficos em alta definição (ícone Instagram, mão apontando, cartão de legenda)
│   └── novo_video.py                           # Assistente para criar a configuração de novos vídeos
├── output/
│   ├── natal_stories_9x16.mp4                  # 1080×1920 — Instagram Stories/Reels & Facebook Stories/Reels
│   ├── natal_feed_4x5.mp4                      # 1080×1350 — Instagram Feed & Facebook Feed
│   ├── natal_fr.srt                            # Legenda separada em francês
│   ├── natal_pt.srt                            # Legenda separada em português
│   └── natal_bilingue.srt                      # Legenda separada bilíngue (FR + PT)
└── gerar_videos.bat                            # Atalho para gerar novamente com dois cliques
```

## Formatos padronizados (`config/brand.json`)

| Preset | Resolução | Uso recomendado | Enquadramento |
| --- | --- | --- | --- |
| `stories_9x16` | `1080 × 1920` | Instagram Stories/Reels e Facebook Stories/Reels | Tela cheia (`cover`) com áreas seguras para interface |
| `feed_4x5` | `1080 × 1350` | Instagram Feed e Facebook Feed | Vídeo inteiro preservado com fundo desfocado (`blur_pad`) |
| `feed_1x1` | `1080 × 1080` | Feed quadrado opcional | Vídeo inteiro preservado com fundo desfocado (`blur_pad`) |

Todos os MP4s são exportados em **H.264 (`yuv420p`) + AAC 48 kHz (`+faststart`)** com normalização de áudio (`-16 LUFS`), prontos para upload direto no Instagram e no Facebook.

## Como usar neste vídeo

Dê dois cliques em **`gerar_videos.bat`** ou rode no terminal:

```powershell
python scripts/render_video.py --config config/legenda_natal.json
```

Para gerar apenas em francês, apenas em português ou incluir o formato quadrado `1:1`:

```powershell
python scripts/render_video.py --config config/legenda_natal.json --mode fr
python scripts/render_video.py --config config/legenda_natal.json --mode pt
python scripts/render_video.py --config config/legenda_natal.json --presets stories_9x16 feed_4x5 feed_1x1
```

## Como legendar um novo vídeo

1. Copie o novo `.mp4` para a pasta `LegendarVideos/`.
2. Gere o arquivo de configuração base:

```powershell
python scripts/novo_video.py --video "meu_novo_video.mp4" --nome "aula_01"
```

   Se já tiver arquivos `.srt` prontos:

```powershell
python scripts/novo_video.py --video "meu_novo_video.mp4" --nome "aula_01" --srt-fr "aula_01_fr.srt" --srt-pt "aula_01_pt.srt"
```

3. Edite `config/legenda_aula_01.json` com os trechos e tempos desejados (`start`, `end`, `fr`, `pt`).
4. Renderize:

```powershell
python scripts/render_video.py --config config/legenda_aula_01.json
```

## Dicas de personalização

- **Logo mais nítida:** o arquivo `image.png` atual tem `116×127 px`. Se você tiver uma versão em alta resolução (ex.: `800×800 px` ou PNG transparente), basta substituir `image.png` e rodar novamente — a tela final ficará automaticamente mais nítida.
- **Alterar o `@` ou textos da tela final:** edite `instagram_handle`, `cta_pt`, `cta_fr` ou `duration_sec` em `config/brand.json`.
- **Selo discreto `@frances_com_tres_nativos` durante o vídeo:** altere `"show_corner_handle": true` em `config/brand.json`.

## Uso na Web (Vercel)

O repositório agora também inclui um **Studio web estático** (`index.html`, `styles.css`, `app.js` e `vercel.json`), pronto para deploy na Vercel sem etapa de build:

- **Aba "Vídeos Prontos & Downloads":** player e download direto de `natal_stories_9x16.mp4`, `natal_feed_4x5.mp4` e arquivos `.srt`.
- **Aba "Studio — Legendar Novo Vídeo":** envie qualquer vídeo e logo, edite legendas FR/PT (com importação/exportação `.srt` e `.json`), pré-visualize ao vivo a tela final animada em `9:16`, `4:5` ou `1:1`, e exporte o vídeo direto no navegador (MP4/WebM).
