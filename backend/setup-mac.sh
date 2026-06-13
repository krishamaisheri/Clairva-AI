#!/usr/bin/env bash
set -euo pipefail

# setup-mac.sh
# Detect Python 3.10 or 3.11, create a venv at backend/.venv310 and install mac requirements

echo "== Bazinga backend mac setup script =="

PY_BIN=""
for p in python3.10 python3.11 python3.9 python3; do
  if command -v "$p" >/dev/null 2>&1; then
    ver=$($p -c 'import sys;print("{}.{}".format(sys.version_info[0],sys.version_info[1]))')
    major=${ver%%.*}
    minor=${ver##*.}
    if [ "$major" -eq 3 ] && { [ "$minor" -eq 10 ] || [ "$minor" -eq 11 ]; }; then
      PY_BIN=$(command -v "$p")
      echo "Using $PY_BIN (Python $ver)"
      break
    else
      echo "Found $p (Python $ver) but it's not 3.10/3.11 — skipping"
    fi
  fi
done

if [ -z "${PY_BIN}" ]; then
  echo "\nNo suitable Python (3.10 or 3.11) was found on PATH."
  echo "Please install Python 3.10 or 3.11 (python.org, Homebrew, or pyenv), then re-run this script."
  exit 1
fi

VENV_DIR="backend/.venv310"
if [ -d "$VENV_DIR" ]; then
  # Check venv python version to ensure it matches selected interpreter
  VENV_PY="$VENV_DIR/bin/python"
  if [ -x "$VENV_PY" ]; then
    vver=$($VENV_PY -c 'import sys; print("{}.{}".format(sys.version_info[0], sys.version_info[1]))') || true
  else
    vver=""
  fi
  if [ "$vver" = "$major.$minor" ]; then
    echo "Virtualenv $VENV_DIR exists and uses Python $vver — will be reused."
  else
    echo "Virtualenv $VENV_DIR exists but uses Python $vver (expected $major.$minor). Recreating..."
    rm -rf "$VENV_DIR"
    echo "Creating virtualenv at $VENV_DIR"
    "$PY_BIN" -m venv "$VENV_DIR"
  fi
else
  echo "Creating virtualenv at $VENV_DIR"
  "$PY_BIN" -m venv "$VENV_DIR"
fi

# Activate and install
# shellcheck disable=SC1091
source "$VENV_DIR/bin/activate"

echo "Python inside venv: $(python --version)"

pip install --upgrade pip setuptools wheel

echo "Installing mac requirements (this may take a while)..."
pip install -r backend/requirements-mac.txt

echo "\nSetup complete. To activate the environment run:\n  source $VENV_DIR/bin/activate\n"
