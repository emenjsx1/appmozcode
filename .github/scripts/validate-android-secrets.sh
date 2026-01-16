#!/bin/bash

# Android GitHub Secrets Validation Script
# This script validates that all required GitHub Secrets are properly configured
# for Android CI/CD pipeline
#
# Usage: ./.github/scripts/validate-android-secrets.sh
#
# Note: This script runs in GitHub Actions and checks for secret availability

set -e

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

echo -e "${BLUE}========================================${NC}"
echo -e "${BLUE}Android Secrets Validation${NC}"
echo -e "${BLUE}========================================${NC}"
echo ""

# Track validation status
VALIDATION_PASSED=true

# Function to check if a secret is set
check_secret() {
    local secret_name=$1
    local secret_value=$2
    local min_length=$3
    
    if [ -z "$secret_value" ]; then
        echo -e "${RED}✗ $secret_name is not set${NC}"
        VALIDATION_PASSED=false
        return 1
    fi
    
    local value_length=${#secret_value}
    if [ $value_length -lt $min_length ]; then
        echo -e "${RED}✗ $secret_name is too short (${value_length} chars, expected at least ${min_length})${NC}"
        VALIDATION_PASSED=false
        return 1
    fi
    
    echo -e "${GREEN}✓ $secret_name is set (${value_length} chars)${NC}"
    return 0
}

# Function to check if a secret contains placeholder text
check_not_placeholder() {
    local secret_name=$1
    local secret_value=$2
    
    if [[ "$secret_value" == *"YOUR_"* ]] || [[ "$secret_value" == *"REPLACE"* ]] || [[ "$secret_value" == *"CHANGE"* ]]; then
        echo -e "${RED}✗ $secret_name contains placeholder text${NC}"
        VALIDATION_PASSED=false
        return 1
    fi
    
    return 0
}

echo -e "${BLUE}Checking Android Signing Secrets...${NC}"
echo ""

# Check ANDROID_KEYSTORE_BASE64
if check_secret "ANDROID_KEYSTORE_BASE64" "$ANDROID_KEYSTORE_BASE64" 1000; then
    # Validate base64 format
    if echo "$ANDROID_KEYSTORE_BASE64" | base64 -d > /dev/null 2>&1; then
        echo -e "${GREEN}  ✓ Valid base64 format${NC}"
        
        # Try to decode and check if it's a valid keystore
        echo "$ANDROID_KEYSTORE_BASE64" | base64 -d > /tmp/test-keystore.keystore
        if file /tmp/test-keystore.keystore | grep -q "Java KeyStore"; then
            echo -e "${GREEN}  ✓ Valid Java KeyStore format${NC}"
        else
            echo -e "${YELLOW}  ⚠ Warning: Decoded file may not be a valid KeyStore${NC}"
        fi
        rm -f /tmp/test-keystore.keystore
    else
        echo -e "${RED}  ✗ Invalid base64 format${NC}"
        VALIDATION_PASSED=false
    fi
fi

# Check ANDROID_KEYSTORE_PASSWORD
if check_secret "ANDROID_KEYSTORE_PASSWORD" "$ANDROID_KEYSTORE_PASSWORD" 6; then
    check_not_placeholder "ANDROID_KEYSTORE_PASSWORD" "$ANDROID_KEYSTORE_PASSWORD"
fi

# Check ANDROID_KEY_PASSWORD
if check_secret "ANDROID_KEY_PASSWORD" "$ANDROID_KEY_PASSWORD" 6; then
    check_not_placeholder "ANDROID_KEY_PASSWORD" "$ANDROID_KEY_PASSWORD"
fi

# Check ANDROID_KEY_ALIAS
if check_secret "ANDROID_KEY_ALIAS" "$ANDROID_KEY_ALIAS" 3; then
    check_not_placeholder "ANDROID_KEY_ALIAS" "$ANDROID_KEY_ALIAS"
fi

echo ""
echo -e "${BLUE}Checking Google Play Console Secrets...${NC}"
echo ""

# Check GOOGLE_PLAY_SERVICE_ACCOUNT_JSON
if check_secret "GOOGLE_PLAY_SERVICE_ACCOUNT_JSON" "$GOOGLE_PLAY_SERVICE_ACCOUNT_JSON" 100; then
    # Validate JSON format
    if echo "$GOOGLE_PLAY_SERVICE_ACCOUNT_JSON" | jq empty > /dev/null 2>&1; then
        echo -e "${GREEN}  ✓ Valid JSON format${NC}"
        
        # Check for required fields
        if echo "$GOOGLE_PLAY_SERVICE_ACCOUNT_JSON" | jq -e '.type' > /dev/null 2>&1; then
            SERVICE_ACCOUNT_TYPE=$(echo "$GOOGLE_PLAY_SERVICE_ACCOUNT_JSON" | jq -r '.type')
            if [ "$SERVICE_ACCOUNT_TYPE" = "service_account" ]; then
                echo -e "${GREEN}  ✓ Valid service account type${NC}"
            else
                echo -e "${RED}  ✗ Invalid service account type: $SERVICE_ACCOUNT_TYPE${NC}"
                VALIDATION_PASSED=false
            fi
        else
            echo -e "${RED}  ✗ Missing 'type' field in JSON${NC}"
            VALIDATION_PASSED=false
        fi
        
        # Check for private_key
        if echo "$GOOGLE_PLAY_SERVICE_ACCOUNT_JSON" | jq -e '.private_key' > /dev/null 2>&1; then
            echo -e "${GREEN}  ✓ Contains private_key${NC}"
        else
            echo -e "${RED}  ✗ Missing 'private_key' field in JSON${NC}"
            VALIDATION_PASSED=false
        fi
        
        # Check for client_email
        if echo "$GOOGLE_PLAY_SERVICE_ACCOUNT_JSON" | jq -e '.client_email' > /dev/null 2>&1; then
            CLIENT_EMAIL=$(echo "$GOOGLE_PLAY_SERVICE_ACCOUNT_JSON" | jq -r '.client_email')
            echo -e "${GREEN}  ✓ Service account email: $CLIENT_EMAIL${NC}"
        else
            echo -e "${RED}  ✗ Missing 'client_email' field in JSON${NC}"
            VALIDATION_PASSED=false
        fi
    else
        echo -e "${RED}  ✗ Invalid JSON format${NC}"
        VALIDATION_PASSED=false
    fi
fi

echo ""
echo -e "${BLUE}Checking Environment Variables...${NC}"
echo ""

# Check VITE_SUPABASE_URL
if check_secret "VITE_SUPABASE_URL" "$VITE_SUPABASE_URL" 10; then
    if [[ "$VITE_SUPABASE_URL" =~ ^https:// ]]; then
        echo -e "${GREEN}  ✓ Valid HTTPS URL${NC}"
    else
        echo -e "${RED}  ✗ URL must start with https://${NC}"
        VALIDATION_PASSED=false
    fi
    
    if [[ "$VITE_SUPABASE_URL" =~ supabase\.co$ ]]; then
        echo -e "${GREEN}  ✓ Valid Supabase domain${NC}"
    else
        echo -e "${YELLOW}  ⚠ Warning: URL doesn't end with supabase.co${NC}"
    fi
fi

# Check VITE_SUPABASE_ANON_KEY
if check_secret "VITE_SUPABASE_ANON_KEY" "$VITE_SUPABASE_ANON_KEY" 100; then
    # Check if it looks like a JWT
    if [[ "$VITE_SUPABASE_ANON_KEY" =~ ^eyJ ]]; then
        echo -e "${GREEN}  ✓ Appears to be a valid JWT token${NC}"
    else
        echo -e "${YELLOW}  ⚠ Warning: Doesn't appear to be a JWT token${NC}"
    fi
fi

# Test keystore signing (if all secrets are available)
if [ "$VALIDATION_PASSED" = true ]; then
    echo ""
    echo -e "${BLUE}Testing Keystore Signing...${NC}"
    echo ""
    
    # Decode keystore
    echo "$ANDROID_KEYSTORE_BASE64" | base64 -d > /tmp/test-keystore.keystore
    
    # Try to list keystore contents
    if keytool -list \
        -keystore /tmp/test-keystore.keystore \
        -storepass "$ANDROID_KEYSTORE_PASSWORD" \
        -alias "$ANDROID_KEY_ALIAS" > /dev/null 2>&1; then
        echo -e "${GREEN}✓ Successfully accessed keystore with provided credentials${NC}"
        
        # Get certificate info
        CERT_INFO=$(keytool -list -v \
            -keystore /tmp/test-keystore.keystore \
            -storepass "$ANDROID_KEYSTORE_PASSWORD" \
            -alias "$ANDROID_KEY_ALIAS" 2>/dev/null)
        
        # Extract validity dates
        VALID_FROM=$(echo "$CERT_INFO" | grep "Valid from:" | sed 's/.*Valid from: //' | sed 's/ until:.*//')
        VALID_UNTIL=$(echo "$CERT_INFO" | grep "Valid from:" | sed 's/.*until: //')
        
        echo -e "${BLUE}Certificate Information:${NC}"
        echo "  Valid from: $VALID_FROM"
        echo "  Valid until: $VALID_UNTIL"
        
        # Check if certificate is still valid
        CURRENT_DATE=$(date +%s)
        EXPIRY_DATE=$(date -d "$VALID_UNTIL" +%s 2>/dev/null || date -j -f "%a %b %d %H:%M:%S %Z %Y" "$VALID_UNTIL" +%s 2>/dev/null || echo "0")
        
        if [ "$EXPIRY_DATE" -gt "$CURRENT_DATE" ]; then
            DAYS_REMAINING=$(( ($EXPIRY_DATE - $CURRENT_DATE) / 86400 ))
            echo -e "${GREEN}  ✓ Certificate is valid for $DAYS_REMAINING more days${NC}"
        else
            echo -e "${RED}  ✗ Certificate has expired!${NC}"
            VALIDATION_PASSED=false
        fi
    else
        echo -e "${RED}✗ Failed to access keystore${NC}"
        echo "  Possible issues:"
        echo "  - Incorrect ANDROID_KEYSTORE_PASSWORD"
        echo "  - Incorrect ANDROID_KEY_ALIAS"
        echo "  - Corrupted keystore file"
        VALIDATION_PASSED=false
    fi
    
    # Cleanup
    rm -f /tmp/test-keystore.keystore
fi

# Final result
echo ""
echo -e "${BLUE}========================================${NC}"
if [ "$VALIDATION_PASSED" = true ]; then
    echo -e "${GREEN}✓ All secrets are properly configured!${NC}"
    echo -e "${GREEN}========================================${NC}"
    exit 0
else
    echo -e "${RED}✗ Validation failed!${NC}"
    echo -e "${RED}========================================${NC}"
    echo ""
    echo "Please review the errors above and update your GitHub Secrets."
    echo "See .github/ANDROID_SECRETS_SETUP.md for detailed instructions."
    exit 1
fi
