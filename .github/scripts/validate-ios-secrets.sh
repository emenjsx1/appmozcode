#!/bin/bash

# GitHub Secrets Validation Script for iOS
# This script helps verify that all required secrets are configured
# Note: This script cannot access actual secret values, but provides a checklist

set -e

echo "🔐 iOS GitHub Secrets Validation Checklist"
echo "==========================================="
echo ""
echo "This script provides a checklist to verify all required secrets are configured."
echo "You must manually verify each secret in GitHub Settings → Secrets and variables → Actions"
echo ""

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Required secrets
REQUIRED_SECRETS=(
    "APPLE_ID"
    "APPLE_APP_SPECIFIC_PASSWORD"
    "APPLE_TEAM_ID"
    "APPLE_CERTIFICATES_P12"
    "APPLE_CERTIFICATES_PASSWORD"
    "APPLE_PROVISIONING_PROFILE"
    "APPLE_PROVISIONING_PROFILE_NAME"
    "KEYCHAIN_PASSWORD"
    "VITE_SUPABASE_URL"
    "VITE_SUPABASE_ANON_KEY"
)

echo -e "${BLUE}Required GitHub Secrets:${NC}"
echo ""

for SECRET in "${REQUIRED_SECRETS[@]}"; do
    echo "  [ ] $SECRET"
done

echo ""
echo "==========================================="
echo ""
echo -e "${YELLOW}Manual Verification Steps:${NC}"
echo ""
echo "1. Go to your GitHub repository"
echo "2. Click Settings → Secrets and variables → Actions"
echo "3. Verify each secret above is listed"
echo "4. Check that secret values are correct (you cannot view them, but can update)"
echo ""
echo "==========================================="
echo ""
echo -e "${BLUE}Secret Validation Checklist:${NC}"
echo ""

# Provide validation guidance for each secret
echo "APPLE_ID:"
echo "  ✓ Format: email address (e.g., developer@mozcodes.space)"
echo "  ✓ Must be valid Apple Developer account"
echo ""

echo "APPLE_APP_SPECIFIC_PASSWORD:"
echo "  ✓ Format: xxxx-xxxx-xxxx-xxxx (16 characters with dashes)"
echo "  ✓ Generated from appleid.apple.com"
echo "  ✓ Not your Apple ID password"
echo ""

echo "APPLE_TEAM_ID:"
echo "  ✓ Format: 10-character alphanumeric (e.g., ABCD123456)"
echo "  ✓ Found in Apple Developer Portal → Membership"
echo ""

echo "APPLE_CERTIFICATES_P12:"
echo "  ✓ Format: Base64-encoded string (very long, ~3000+ characters)"
echo "  ✓ Generated from: base64 -i Certificates.p12"
echo "  ✓ Must be complete (no truncation)"
echo ""

echo "APPLE_CERTIFICATES_PASSWORD:"
echo "  ✓ Format: Strong password"
echo "  ✓ Password used when exporting .p12 from Keychain"
echo ""

echo "APPLE_PROVISIONING_PROFILE:"
echo "  ✓ Format: Base64-encoded string (long, ~1000+ characters)"
echo "  ✓ Generated from: base64 -i profile.mobileprovision"
echo "  ✓ Must be complete (no truncation)"
echo ""

echo "APPLE_PROVISIONING_PROFILE_NAME:"
echo "  ✓ Format: Exact profile name (e.g., 'MozCodes App Store')"
echo "  ✓ Must match name in Apple Developer Portal"
echo "  ✓ Must match name in exportOptions.plist"
echo ""

echo "KEYCHAIN_PASSWORD:"
echo "  ✓ Format: Strong random password"
echo "  ✓ Used for temporary build keychain"
echo "  ✓ Can be any secure password"
echo ""

echo "VITE_SUPABASE_URL:"
echo "  ✓ Format: https://[project-id].supabase.co"
echo "  ✓ Found in Supabase Dashboard → Settings → API"
echo ""

echo "VITE_SUPABASE_ANON_KEY:"
echo "  ✓ Format: JWT token (long string starting with eyJ...)"
echo "  ✓ Found in Supabase Dashboard → Settings → API"
echo "  ✓ Use 'anon' key, not 'service_role' key"
echo ""

echo "==========================================="
echo ""
echo -e "${BLUE}Testing the Configuration:${NC}"
echo ""
echo "After verifying all secrets are configured:"
echo ""
echo "1. Trigger a test build:"
echo "   git checkout develop"
echo "   git commit --allow-empty -m 'Test iOS build'"
echo "   git push origin develop"
echo ""
echo "2. Monitor the build:"
echo "   - Go to GitHub → Actions tab"
echo "   - Watch the 'iOS Build and Deploy' workflow"
echo "   - Check for any errors in the logs"
echo ""
echo "3. Verify success:"
echo "   - All steps complete with green checkmarks"
echo "   - IPA artifact is uploaded"
echo "   - No code signing errors"
echo ""

echo "==========================================="
echo ""
echo -e "${GREEN}Quick Reference:${NC}"
echo ""
echo "Documentation:"
echo "  - .github/IOS_SECRETS_SETUP.md (detailed setup guide)"
echo "  - ios/App/CI_CD_SETUP.md (CI/CD overview)"
echo "  - ios/App/PRODUCTION_CODE_SIGNING_SETUP.md (certificate setup)"
echo ""
echo "Validation:"
echo "  - bash ios/App/scripts/validate-code-signing.sh (local setup)"
echo "  - bash .github/scripts/validate-ios-secrets.sh (this script)"
echo ""

echo "==========================================="
echo ""
echo -e "${YELLOW}⚠️  Security Reminders:${NC}"
echo ""
echo "  - Never commit secrets to git"
echo "  - Never log secret values in workflows"
echo "  - Rotate app-specific passwords every 6 months"
echo "  - Update certificates before expiration (1 year)"
echo "  - Store passwords in a secure password manager"
echo ""

echo "==========================================="
echo ""
echo "For detailed instructions, see: .github/IOS_SECRETS_SETUP.md"
echo ""
