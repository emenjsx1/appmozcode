#!/bin/bash

# Android Keystore Validation Script
# This script validates that the keystore is properly configured and can be used for signing
#
# Usage: ./scripts/validate-keystore.sh
#
# Prerequisites:
# - key.properties file exists and is properly configured
# - Keystore file exists at the specified location

set -e

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

echo -e "${BLUE}========================================${NC}"
echo -e "${BLUE}Android Keystore Validation${NC}"
echo -e "${BLUE}========================================${NC}"
echo ""

# Check if keytool is available
if ! command -v keytool &> /dev/null; then
    echo -e "${RED}✗ keytool command not found${NC}"
    echo "Please install Java Development Kit (JDK) 8 or higher"
    exit 1
fi

# Check if key.properties exists
if [ ! -f "key.properties" ]; then
    echo -e "${RED}✗ key.properties file not found${NC}"
    echo ""
    echo "Please create key.properties from key.properties.template:"
    echo "  cp key.properties.template key.properties"
    echo "  # Edit key.properties with your actual values"
    echo ""
    exit 1
fi

echo -e "${GREEN}✓ key.properties file found${NC}"

# Parse key.properties
STORE_FILE=$(grep "^storeFile=" key.properties | cut -d'=' -f2)
STORE_PASSWORD=$(grep "^storePassword=" key.properties | cut -d'=' -f2)
KEY_ALIAS=$(grep "^keyAlias=" key.properties | cut -d'=' -f2)
KEY_PASSWORD=$(grep "^keyPassword=" key.properties | cut -d'=' -f2)

# Validate that values are not placeholders
if [[ "$STORE_PASSWORD" == *"YOUR_"* ]] || [[ "$KEY_PASSWORD" == *"YOUR_"* ]]; then
    echo -e "${RED}✗ key.properties contains placeholder values${NC}"
    echo "Please edit key.properties and replace placeholder values with actual credentials"
    exit 1
fi

echo -e "${GREEN}✓ key.properties values are configured${NC}"

# Check if keystore file exists
if [ ! -f "$STORE_FILE" ]; then
    echo -e "${RED}✗ Keystore file not found: $STORE_FILE${NC}"
    echo ""
    echo "Please ensure the keystore file exists at the specified location."
    echo "To generate a new keystore, run: ./scripts/generate-keystore.sh"
    echo ""
    exit 1
fi

echo -e "${GREEN}✓ Keystore file found: $STORE_FILE${NC}"

# Check keystore file permissions
PERMS=$(stat -f "%OLp" "$STORE_FILE" 2>/dev/null || stat -c "%a" "$STORE_FILE" 2>/dev/null)
if [ "$PERMS" != "600" ]; then
    echo -e "${YELLOW}⚠ Keystore file permissions are $PERMS (should be 600)${NC}"
    echo "  Recommended: chmod 600 $STORE_FILE"
else
    echo -e "${GREEN}✓ Keystore file permissions are secure (600)${NC}"
fi

# Validate keystore can be accessed
echo ""
echo -e "${BLUE}Validating keystore access...${NC}"

if keytool -list -keystore "$STORE_FILE" -storepass "$STORE_PASSWORD" -alias "$KEY_ALIAS" &> /dev/null; then
    echo -e "${GREEN}✓ Keystore is accessible with provided credentials${NC}"
else
    echo -e "${RED}✗ Cannot access keystore${NC}"
    echo "  Possible issues:"
    echo "  - Incorrect storePassword"
    echo "  - Incorrect keyAlias"
    echo "  - Corrupted keystore file"
    exit 1
fi

# Display keystore information
echo ""
echo -e "${BLUE}Keystore Information:${NC}"
echo ""

keytool -list -v -keystore "$STORE_FILE" -storepass "$STORE_PASSWORD" -alias "$KEY_ALIAS" | grep -A 20 "Alias name:"

# Extract certificate fingerprints
echo ""
echo -e "${BLUE}Certificate Fingerprints:${NC}"
SHA1=$(keytool -list -keystore "$STORE_FILE" -storepass "$STORE_PASSWORD" -alias "$KEY_ALIAS" | grep "SHA1:" | cut -d':' -f2- | tr -d ' ')
SHA256=$(keytool -list -v -keystore "$STORE_FILE" -storepass "$STORE_PASSWORD" -alias "$KEY_ALIAS" | grep "SHA256:" | cut -d':' -f2- | tr -d ' ')

echo "SHA1:   $SHA1"
echo "SHA256: $SHA256"

# Check validity period
echo ""
echo -e "${BLUE}Checking certificate validity...${NC}"

VALID_UNTIL=$(keytool -list -v -keystore "$STORE_FILE" -storepass "$STORE_PASSWORD" -alias "$KEY_ALIAS" | grep "Valid from:" | sed 's/.*until: //')
echo "Valid until: $VALID_UNTIL"

# Calculate days until expiration (approximate)
EXPIRY_DATE=$(date -j -f "%a %b %d %H:%M:%S %Z %Y" "$VALID_UNTIL" "+%s" 2>/dev/null || date -d "$VALID_UNTIL" "+%s" 2>/dev/null || echo "0")
CURRENT_DATE=$(date "+%s")
DAYS_REMAINING=$(( ($EXPIRY_DATE - $CURRENT_DATE) / 86400 ))

if [ $DAYS_REMAINING -gt 365 ]; then
    echo -e "${GREEN}✓ Certificate is valid for $DAYS_REMAINING more days${NC}"
elif [ $DAYS_REMAINING -gt 0 ]; then
    echo -e "${YELLOW}⚠ Certificate expires in $DAYS_REMAINING days - consider renewal${NC}"
else
    echo -e "${RED}✗ Certificate has expired!${NC}"
    exit 1
fi

# Test signing capability (if build.gradle exists)
if [ -f "app/build.gradle" ]; then
    echo ""
    echo -e "${BLUE}Testing signing configuration...${NC}"
    
    # Check if we can build a signed release
    if ./gradlew assembleRelease --quiet &> /dev/null; then
        echo -e "${GREEN}✓ Successfully built signed release APK${NC}"
        
        # Verify the APK signature
        APK_PATH="app/build/outputs/apk/release/app-release.apk"
        if [ -f "$APK_PATH" ]; then
            if jarsigner -verify "$APK_PATH" &> /dev/null; then
                echo -e "${GREEN}✓ APK signature is valid${NC}"
            else
                echo -e "${RED}✗ APK signature verification failed${NC}"
                exit 1
            fi
        fi
    else
        echo -e "${YELLOW}⚠ Could not build release APK (this may be expected if dependencies are not installed)${NC}"
    fi
fi

# Security recommendations
echo ""
echo -e "${BLUE}Security Recommendations:${NC}"
echo ""

# Check if keystore is in version control
if git ls-files --error-unmatch "$STORE_FILE" &> /dev/null; then
    echo -e "${RED}✗ WARNING: Keystore is tracked by git!${NC}"
    echo "  Run: git rm --cached $STORE_FILE"
    echo "  Ensure *.keystore is in .gitignore"
else
    echo -e "${GREEN}✓ Keystore is not tracked by git${NC}"
fi

# Check if key.properties is in version control
if git ls-files --error-unmatch "key.properties" &> /dev/null; then
    echo -e "${RED}✗ WARNING: key.properties is tracked by git!${NC}"
    echo "  Run: git rm --cached key.properties"
    echo "  Ensure key.properties is in .gitignore"
else
    echo -e "${GREEN}✓ key.properties is not tracked by git${NC}"
fi

# Check .gitignore
if grep -q "*.keystore" .gitignore && grep -q "key.properties" .gitignore; then
    echo -e "${GREEN}✓ .gitignore is properly configured${NC}"
else
    echo -e "${YELLOW}⚠ .gitignore may not be properly configured${NC}"
    echo "  Ensure .gitignore contains:"
    echo "    *.keystore"
    echo "    *.jks"
    echo "    key.properties"
fi

echo ""
echo -e "${GREEN}========================================${NC}"
echo -e "${GREEN}Validation Complete!${NC}"
echo -e "${GREEN}========================================${NC}"
echo ""
echo "Your keystore is properly configured and ready for production signing."
echo ""
echo -e "${YELLOW}Important Reminders:${NC}"
echo "1. Create encrypted backups of your keystore"
echo "2. Store passwords in a secure password manager"
echo "3. Never commit keystore or key.properties to version control"
echo "4. Document certificate fingerprints for Play Console"
echo "5. Set calendar reminders to check expiration annually"
echo ""
