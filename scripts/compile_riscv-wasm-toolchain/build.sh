
#!/usr/bin/env bash

set -euo pipefail
rm -rf riscv-wasm-toolchain
REPO="https://github.com/NoNamedCat/riscv-wasm-toolchain.git"
DIR="${1:-riscv-wasm-toolchain}"

echo "Cloning repository..."

if [ -e "$DIR" ]; then
    echo "Error: directory '$DIR' already exists."
    exit 1
fi

git clone --depth 1 "$REPO" "$DIR"

SCRIPT="$DIR/build-riscv-wasm.sh"

if [ ! -f "$SCRIPT" ]; then
    echo "Error: build-riscv-wasm.sh not found."
    exit 1
fi

echo "Modifying build-riscv-wasm.sh..."

python3 - "$SCRIPT" <<'PY'
import sys
from pathlib import Path

path = Path(sys.argv[1])
content = path.read_text()

# Change the default ISA from RV32IMC to RV32IM.
old_arch = 'ARCH="rv32imc"'
new_arch = 'ARCH="rv32im"'

if content.count(old_arch) != 1:
    raise SystemExit("Error: expected ARCH configuration not found.")

content = content.replace(old_arch, new_arch, 1)

# Update the descriptive comment.
content = content.replace(
    "for RISC-V (rv32imc)",
    "for RISC-V (rv32im)"
)

# Disable multilib and remove the RV32EC/RV32IMAC/RV32IMAFC variants.
old_multilib = (
    '--with-multilib-generator='
    '"rv32ec-ilp32e--;rv32imac-ilp32--;rv32imafc-ilp32f--"'
)

if content.count(old_multilib) != 1:
    raise SystemExit("Error: multilib configuration not found.")

content = content.replace(
    old_multilib,
    '--disable-multilib',
    1
)

path.write_text(content)

# Validate the modifications.
assert 'ARCH="rv32im"' in content
assert '--disable-multilib' in content
assert 'ARCH="rv32imc"' not in content
assert '--with-multilib-generator=' not in content

print("Configuration successfully modified:")
print("  Architecture: RV32IM")
print("  ABI: ILP32")
print("  Multilib: disabled")
print("  Compressed instructions: disabled")
PY

echo
echo "======================================"
echo "Repository successfully prepared!"
echo "======================================"
echo
echo "Directory: $DIR"
echo "Build script: $SCRIPT"
echo
echo "To start building:"
echo "  cd $DIR"
echo "  chmod +x build-riscv-wasm.sh"
echo "  ./build-riscv-wasm.sh"

cd riscv-wasm-toolchain
source /opt/emsdk/emsdk_env.sh
./build-riscv-wasm.sh



