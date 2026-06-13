Setup for backend (macOS Apple Silicon)

This project requires a Python version that is compatible with some ML packages (TensorFlow). Your system Python may be newer (e.g., 3.14) and not supported by these wheels. Follow these steps:

1) Install Python 3.10 (recommended) or 3.11
   - Option A (python.org installer):
     - Download and install Python 3.10.x from https://www.python.org/downloads/macos/
   - Option B (pyenv) — recommended for dev:
     - Install pyenv (https://github.com/pyenv/pyenv) then run:
       pyenv install 3.10.13
       pyenv local 3.10.13

2) Create and activate a virtual environment using that Python:
   # replace python3.10 with the exact path or pyenv-managed python
   python3.10 -m venv .venv310
   source .venv310/bin/activate

3) Upgrade pip and install packages (mac-specific requirements):
   pip install --upgrade pip setuptools wheel
   pip install -r requirements-mac.txt

Notes:
- `requirements-mac.txt` contains `tensorflow-macos` and `tensorflow-metal` which are Apple-specific builds.
- If you're on Linux or another environment, use the original `requirements.txt` instead.
- If you'd like, I can create separate environment setup scripts (bash) or revert changes to `requirements.txt`.
