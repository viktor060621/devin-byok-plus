#!/bin/bash

# Color definitions
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
CYAN='\033[0;36m'
NC='\033[0m' # No Color

echo -e "${CYAN}🚀 Starting Devin BYOK Plus packaging...${NC}\n"

# Check Node.js
if ! command -v node &> /dev/null; then
    echo -e "${RED}✗ Node.js not found, please install Node.js first${NC}"
    exit 1
fi

# Run packaging script
node scripts/package.js

exit_code=$?

if [ $exit_code -eq 0 ]; then
    echo -e "\n${GREEN}✓ Packaging complete!${NC}"
else
    echo -e "\n${RED}✗ Packaging failed, exit code: $exit_code${NC}"
fi

exit $exit_code
