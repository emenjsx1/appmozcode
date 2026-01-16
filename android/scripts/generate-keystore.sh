#!/bin/bash

# Android Production Keystore Generation Script
# This script guides you through generating a production keystore for Android app signing
# 
# Usage: ./scripts/generate-keystore.sh
# 
# Prerequisites:
# - Java Development Kit (JDK) 8 or higher
# - keytool command available in PATH

set -e

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Configuration
KEYSTORE_NAME="mozcodes-release.keystore"
KEY_ALIAS="mozcodes-release"
KEY_ALGORITHM="RSA"
KEY_SIZE="2048"
VALIDITY_DAYS="10000"

echo -e "${BLUE}========================================${NC}"
echo -e "${BLUE}Android Production Keystore Generator${NC}"
echo -e "${BLUE}========================================${NC}"
echo ""

# Check if keytool is available
if ! command -v keytool &> /dev/null; then
    echo -e "${RED}ERROR: keytool command not found${NC}"
    echo "Please install Java Development Kit (JDK) 8 or higher"
    echo "Download from: https://adoptium.net/"
    exit 1
fi

# Check if keystore already exists
if [ -f "$KEYSTORE_NAME" ]; then
    echo -e "${YELLOW}WARNING: Keystore file '$KEYSTORE_NAME' already exists${NC}"
    read -p "Do you want to overwrite it? (yes/no): " overwrite
    if [ "$overwrite" != "yes" ]; then
        echo "Aborting. Existing keystore preserved."
        exit 0
    fi
    echo -e "${YELLOW}Creating backup of existing keystore...${NC}"
    cp "$KEYSTORE_NAME" "${KEYSTORE_NAME}.backup.$(date +%Y%m%d_%H%M%S)"
fi

echo -e "${GREEN}This script will generate a production keystore for Android app signing.${NC}"
echo ""
echo -e "${YELLOW}IMPORTANT SECURITY NOTES:${NC}"
echo "1. Choose a STRONG password (20+ characters recommended)"
echo "2. Store passwords in a secure password manager"
echo "3. Create multiple encrypted backups of the keystore"
echo "4. NEVER commit the keystore to version control"
echo "5. If you lose the keystore, you CANNOT update your app"
echo ""
read -p "Press Enter to continue or Ctrl+C to abort..."
echo ""

# Collect Distinguished Name information
echo -e "${BLUE}Distinguished Name Information${NC}"
echo "This information will be embedded in the certificate."
echo ""

read -p "First and Last Name (or Company Name): " cn
read -p "Organizational Unit (e.g., Engineering): " ou
read -p "Organization (e.g., MozCodes): " o
read -p "City or Locality: " l
read -p "State or Province: " st
read -p "Two-letter Country Code (e.g., US): " c

echo ""
echo -e "${BLUE}Review Information:${NC}"
echo "CN=$cn, OU=$ou, O=$o, L=$l, ST=$st, C=$c"
echo ""
read -p "Is this correct? (yes/no): " confirm

if [ "$confirm" != "yes" ]; then
    echo "Aborting. Please run the script again."
    exit 0
fi

echo ""
echo -e "${GREEN}Generating keystore...${NC}"
echo ""

# Generate the keystore
keytool -genkey -v \
    -keystore "$KEYSTORE_NAME" \
    -alias "$KEY_ALIAS" \
    -keyalg "$KEY_ALGORITHM" \
    -keysize "$KEY_SIZE" \
    -validity "$VALIDITY_DAYS" \
    -dname "CN=$cn, OU=$ou, O=$o, L=$l, ST=$st, C=$c"

if [ $? -eq 0 ]; then
    echo ""
    echo -e "${GREEN}✓ Keystore generated successfully!${NC}"
    echo ""
    
    # Display keystore information
    echo -e "${BLUE}Keystore Information:${NC}"
    keytool -list -v -keystore "$KEYSTORE_NAME" | head -n 30
    
    echo ""
    echo -e "${GREEN}Next Steps:${NC}"
    echo "1. ${YELLOW}SECURE THE KEYSTORE:${NC}"
    echo "   - Move to secure location: mkdir -p ~/.android-keystores && mv $KEYSTORE_NAME ~/.android-keystores/"
    echo "   - Set restrictive permissions: chmod 600 ~/.android-keystores/$KEYSTORE_NAME"
    echo ""
    echo "2. ${YELLOW}CREATE BACKUPS:${NC}"
    echo "   - Encrypted cloud storage (Google Drive, Dropbox)"
    echo "   - Encrypted USB drive in safe"
    echo "   - Company password manager"
    echo ""
    echo "3. ${YELLOW}DOCUMENT DETAILS:${NC}"
    echo "   - Store passwords in password manager"
    echo "   - Save certificate fingerprints (SHA1, SHA256)"
    echo "   - Document backup locations"
    echo ""
    echo "4. ${YELLOW}CONFIGURE BUILD:${NC}"
    echo "   - Copy key.properties.template to key.properties"
    echo "   - Fill in actual values in key.properties"
    echo "   - Set permissions: chmod 600 key.properties"
    echo ""
    echo "5. ${YELLOW}TEST SIGNING:${NC}"
    echo "   - Run: ./gradlew assembleRelease"
    echo "   - Verify: jarsigner -verify -verbose -certs app/build/outputs/apk/release/app-release.apk"
    echo ""
    echo -e "${YELLOW}For detailed instructions, see: PRODUCTION_KEYSTORE_SETUP.md${NC}"
    
else
    echo ""
    echo -e "${RED}✗ Keystore generation failed${NC}"
    echo "Please check the error messages above and try again."
    exit 1
fi
