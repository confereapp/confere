#!/bin/bash
# Coloca o DOCX de exemplo em "No Meu iPhone" (app Arquivos) do simulador iOS ligado,
# para o seletor de arquivos do fluxo encontrar.
set -euo pipefail
raiz="$(cd "$(dirname "$0")/.." && pwd)"
sim="$(xcrun simctl list devices booted | grep -oE '[0-9A-F-]{36}' | head -1)"
[ -n "$sim" ] || { echo "Nenhum simulador iOS ligado." >&2; exit 1; }
grupos="$HOME/Library/Developer/CoreSimulator/Devices/$sim/data/Containers/Shared/AppGroup"
for g in "$grupos"/*; do
  if plutil -p "$g/.com.apple.mobile_container_manager.metadata.plist" 2>/dev/null \
    | grep -q 'group.com.apple.FileProvider.LocalStorage'; then
    cp "$raiz/ai/data/authored/documents/biblioteca-completo.docx" "$g/File Provider Storage/"
    echo "DOCX copiado para o simulador $sim."
    exit 0
  fi
done
echo "Pasta do app Arquivos não encontrada. Abra o app Arquivos no simulador uma vez e rode de novo." >&2
exit 1
