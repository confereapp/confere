"""Ponte JSON por stdin para conferir um arquivo de entrega (PDF/DOCX) contra requisitos."""
import argparse
import json
import re
import sys
from pathlib import Path

from .project_review import bm25_rank, review_files

# Os 93% do teste cego foram medidos com top_k=8; mudar aqui invalida a métrica.
TOP_K = 8


def parse_request(raw):
    if len(raw) > 200000:
        raise ValueError("Entrada excede 200 KB.")
    value = json.loads(raw)
    if not isinstance(value, dict) or not isinstance(value.get("path"), str):
        raise ValueError("Informe path e requirements.")
    requirements = value.get("requirements")
    if not isinstance(requirements, list) or not 1 <= len(requirements) <= 100:
        raise ValueError("Informe de 1 a 100 requisitos.")
    for item in requirements:
        if (not isinstance(item, dict) or not isinstance(item.get("id"), str)
                or not isinstance(item.get("title"), str) or not item["title"].strip()
                or not isinstance(item.get("description") or "", str)):
            raise ValueError("Cada requisito precisa de id e title.")
    return value


def requirement_text(item):
    description = (item.get("description") or "").strip()
    return f"{item['title'].strip()}: {description}" if description else item["title"].strip()


# Fim de frase seguido de maiúscula/número/aspas, ou linha em branco. Números como "1.1." não quebram
# porque o próximo caractere após o ponto não é espaço.
SENTENCE_BREAK = re.compile(r"(?<=[.!?;])\s+(?=[A-ZÀ-Ý0-9\"“(])|\n\s*\n")
MIN_QUOTE = 60
# "O trabalho deve ...", "Os relatórios devem ...": o sujeito e o verbo modal se repetem em toda rubrica
# e puxam frases sem relação (ex.: "Como deve ser a foto?"); só o resto do requisito busca a frase.
BOILERPLATE = re.compile(r"^\s*(?:\S+\s+){1,3}?devem?\s+", re.IGNORECASE)


def sentences(text):
    """Trechos literais (início, fim) de `text`, sem espaços nas pontas."""
    spans, start = [], 0
    for m in [*SENTENCE_BREAK.finditer(text), None]:
        end = m.start() if m else len(text)
        piece = text[start:end]
        if piece.strip():
            left = start + len(piece) - len(piece.lstrip())
            spans.append((left, start + len(piece.rstrip())))
        start = m.end() if m else start
    return spans


def highlight(requirement, evidence):
    """Troca a página inteira pela frase mais parecida com o requisito (BM25 sobre todas as frases das
    evidências), ainda literal na página, e põe primeiro a evidência que contém a melhor frase.
    A decisão do classificador não muda; só a citação mostrada."""
    # Perguntas (FAQ, questionários) quase nunca comprovam um requisito; ficam de fora se houver outra frase.
    pool = [(i, s, e) for i, ev in enumerate(evidence) for s, e in sentences(ev["quote"])
            if not ev["quote"][s:e].endswith("?")] or \
           [(i, s, e) for i, ev in enumerate(evidence) for s, e in sentences(ev["quote"])]
    if not pool:
        return evidence
    order = bm25_rank(BOILERPLATE.sub("", requirement), [evidence[i]["quote"][s:e] for i, s, e in pool])
    best = {}
    for position, index in enumerate(order):
        i, s, e = pool[index]
        best.setdefault(i, (position, s, e))
    out = []
    for i, ev in enumerate(evidence):
        if i not in best:
            out.append((len(pool), ev)); continue
        rank, s, e = best[i]
        spans = sentences(ev["quote"])
        k = spans.index((s, e))
        while e - s < MIN_QUOTE and k + 1 < len(spans):  # frase curta demais (título): junta a seguinte
            k += 1; e = spans[k][1]
        out.append((rank, dict(ev, quote=ev["quote"][s:e])))
    return [ev for _, ev in sorted(out, key=lambda pair: pair[0])]


def summarize(result, requirements):
    """Reduz o resultado ao contrato da API: status e evidências por requisito, na ordem recebida."""
    return dict(
        requirements=[dict(id=item["id"], status=r["status"],
                           evidence=[dict(source_unit=e["source_unit"], quote=e["quote"],
                                          model_status=e["model_status"])
                                     for e in highlight(requirement_text(item), r["evidence"])])
                      for item, r in zip(requirements, result["requirements"])],
        warnings=[w for s in result["sources"] for w in s["warnings"]],
        model=dict(sha256=result["model"]["sha256"], step=result["model"]["step"]),
    )


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--checkpoint", type=Path, required=True)
    parser.add_argument("--device", choices=["auto", "mps", "cpu"], default="auto")
    args = parser.parse_args()
    try:
        request = parse_request(sys.stdin.buffer.read(200001))
        requirements = request["requirements"]
        result = review_files([Path(request["path"])], [requirement_text(r) for r in requirements],
                              args.checkpoint, args.device, top_k=TOP_K)
        print(json.dumps(summarize(result, requirements), ensure_ascii=False))
    except (ValueError, OSError, RuntimeError, KeyError) as error:
        print(f"Erro: {error}", file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main())
