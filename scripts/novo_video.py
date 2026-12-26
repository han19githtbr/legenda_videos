"""Helper script to scaffold a new video subtitle JSON (with optional SRT import).

Examples:
    python scripts/novo_video.py --video "meu_video.mp4" --nome "aula_01"
    python scripts/novo_video.py --video "meu_video.mp4" --nome "aula_01" --srt-fr "aula_01_fr.srt" --srt-pt "aula_01_pt.srt"
"""

from __future__ import annotations

import argparse
import json
import re
from pathlib import Path

PROJECT_ROOT = Path(__file__).resolve().parent.parent


def parse_srt_time(ts: str) -> float:
    m = re.match(r"(\d+):(\d+):(\d+)[,.](\d+)", ts.strip())
    if not m:
        raise ValueError(f"Timestamp SRT inválido: {ts}")
    h, mn, s, ms = map(int, m.groups())
    return h * 3600 + mn * 60 + s + ms / 1000.0


def parse_srt(path: Path) -> list[dict]:
    raw = path.read_text(encoding="utf-8-sig").replace("\r\n", "\n")
    blocks = [b.strip() for b in re.split(r"\n\s*\n", raw) if b.strip()]
    items = []
    for block in blocks:
        lines = block.splitlines()
        ts_idx = 0
        if "-->" not in lines[0] and len(lines) > 1 and "-->" in lines[1]:
            ts_idx = 1
        if "-->" not in lines[ts_idx]:
            continue
        start_s, end_s = lines[ts_idx].split("-->")
        text = " ".join(l.strip() for l in lines[ts_idx + 1 :] if l.strip())
        items.append({"start": round(parse_srt_time(start_s), 2), "end": round(parse_srt_time(end_s), 2), "text": text})
    return items


def main() -> None:
    parser = argparse.ArgumentParser(description="Criar configuração JSON para um novo vídeo.")
    parser.add_argument("--video", required=True, help="Caminho do vídeo .mp4")
    parser.add_argument("--nome", required=True, help="Nome curto do projeto (sem espaços)")
    parser.add_argument("--mode", default="bilingual", choices=["bilingual", "fr", "pt"])
    parser.add_argument("--srt-fr", help="Arquivo SRT em francês (opcional)")
    parser.add_argument("--srt-pt", help="Arquivo SRT em português (opcional)")
    args = parser.parse_args()

    segments = []
    if args.srt_fr:
        fr_items = parse_srt(Path(args.srt_fr))
        pt_items = parse_srt(Path(args.srt_pt)) if args.srt_pt else []
        for i, item in enumerate(fr_items):
            pt_text = pt_items[i]["text"] if i < len(pt_items) else ""
            segments.append({"start": item["start"], "end": item["end"], "fr": item["text"], "pt": pt_text})
    elif args.srt_pt:
        for item in parse_srt(Path(args.srt_pt)):
            segments.append({"start": item["start"], "end": item["end"], "fr": "", "pt": item["text"]})
    else:
        segments = [
            {"start": 0.5, "end": 3.5, "fr": "Bonjour à tous !", "pt": "Olá a todos!"},
            {"start": 3.8, "end": 7.0, "fr": "Écrivez votre phrase ici.", "pt": "Escreva sua frase aqui."},
        ]

    cfg = {
        "project_name": args.nome,
        "input_video": args.video,
        "subtitle_mode": args.mode,
        "trim_start": 0.0,
        "trim_end": None,
        "presets": ["stories_9x16", "feed_4x5"],
        "segments": segments,
    }

    out_path = PROJECT_ROOT / "config" / f"legenda_{args.nome}.json"
    out_path.parent.mkdir(parents=True, exist_ok=True)
    out_path.write_text(json.dumps(cfg, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"Criado: {out_path}")
    print(f"Para renderizar: python scripts/render_video.py --config config/{out_path.name}")


if __name__ == "__main__":
    main()
