#!/bin/bash

# iOS Production Code Signing Validation Script
# This script validates that all required certificates and provisioning profiles are properly configured

set -e

echo "🔍 iOS Production Code Signing Validation"
echo "=========================================="
echo ""

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

ERRORS=0
WARNINGS=0

# Function to print success
print_success() {
    echo -e "${GREEN}✓${NC} $1"
}

# Function to print error
print_error() {
    echo -e "${RED}✗${NC} $1"
    ((ERRORS++))
}

# Function to print warning
print_warning() {
    echo -e "${YELLOW}⚠${NC} $1"
    ((WARNINGS++))
}

# Check 1: Verify Xcode is installed
echo "1. Checking Xcode installation..."
if command -v xcodebuild &> /dev/null; then
    XCODE_VERSION=$(xcodebuild -version | head -n 1)
    print_success "Xcode found: $XCODE_VERSION"
else
    print_error "Xcode is not installed or not in PATH"
fi
echo ""

# Check 2: Verify distribution certificate exists
echo "2. Checking for Distribution Certificate..."
DIST_CERT=$(security find-identity -v -p codesigning | grep "Apple Distribution" || true)
if [ -n "$DIST_CERT" ]; then
    print_success "Distribution certificate found:"
    echo "   $DIST_CERT"
else
    print_error "No Apple Distribution certificate found in keychain"
    echo "   Run: security find-identity -v -p codesigning"
fi
echo ""

# Check 3: Verify provisioning profiles
echo "3. Checking for Provisioning Profiles..."
PROFILE_DIR="$HOME/Library/MobileDevice/Provisioning Profiles"
if [ -d "$PROFILE_DIR" ]; then
    PROFILE_COUNT=$(ls -1 "$PROFILE_DIR"/*.mobileprovision 2>/dev/null | wc -l)
    if [ "$PROFILE_COUNT" -gt 0 ]; then
        print_success "Found $PROFILE_COUNT provisioning profile(s)"
        
        # Check for App Store profile
        APP_STORE_PROFILE=$(grep -l "App Store" "$PROFILE_DIR"/*.mobileprovision 2>/dev/null || true)
        if [ -n "$APP_STORE_PROFILE" ]; then
            print_success "App Store provisioning profile found"
        else
            print_warning "No App Store provisioning profile found"
        fi
    else
        print_error "No provisioning profiles found"
    fi
else
    print_error "Provisioning profiles directory not found"
fi
echo ""

# Check 4: Verify exportOptions.plist configuration
echo "4. Checking exportOptions.plist..."
EXPORT_OPTIONS="ios/App/exportOptions.plist"
if [ -f "$EXPORT_OPTIONS" ]; then
    print_success "exportOptions.plist exists"
    
    # Check for placeholder values
    if grep -q "YOUR_TEAM_ID" "$EXPORT_OPTIONS"; then
        print_error "exportOptions.plist still contains placeholder 'YOUR_TEAM_ID'"
    else
        TEAM_ID=$(/usr/libexec/PlistBuddy -c "Print :teamID" "$EXPORT_OPTIONS" 2>/dev/null || echo "")
        if [ -n "$TEAM_ID" ]; then
            print_success "Team ID configured: $TEAM_ID"
        else
            print_error "Team ID not found in exportOptions.plist"
        fi
    fi
    
    if grep -q "YOUR_PROVISIONING_PROFILE_NAME" "$EXPORT_OPTIONS"; then
        print_error "exportOptions.plist still contains placeholder 'YOUR_PROVISIONING_PROFILE_NAME'"
    else
        PROFILE_NAME=$(/usr/libexec/PlistBuddy -c "Print :provisioningProfiles:space.mozcodes.app" "$EXPORT_OPTIONS" 2>/dev/null || echo "")
        if [ -n "$PROFILE_NAME" ]; then
            print_success "Provisioning profile name configured: $PROFILE_NAME"
        else
            print_error "Provisioning profile name not found in exportOptions.plist"
        fi
    fi
else
    print_error "exportOptions.plist not found at $EXPORT_OPTIONS"
fi
echo ""

# Check 5: Verify Xcode project configuration
echo "5. Checking Xcode project configuration..."
PROJECT_FILE="ios/App/App.xcodeproj/project.pbxproj"
if [ -f "$PROJECT_FILE" ]; then
    print_success "Xcode project file found"
    
    # Check bundle identifier
    BUNDLE_ID=$(grep -o "PRODUCT_BUNDLE_IDENTIFIER = [^;]*" "$PROJECT_FILE" | head -1 | cut -d'=' -f2 | xargs)
    if [ "$BUNDLE_ID" = "space.mozcodes.app" ]; then
        print_success "Bundle ID configured: $BUNDLE_ID"
    else
        print_warning "Bundle ID may not be configured correctly: $BUNDLE_ID"
    fi
else
    print_error "Xcode project file not found"
fi
echo ""

# Check 6: Verify Info.plist
echo "6. Checking Info.plist..."
INFO_PLIST="ios/App/App/Info.plist"
if [ -f "$INFO_PLIST" ]; then
    print_success "Info.plist exists"
    
    # Check for required privacy descriptions
    REQUIRED_KEYS=(
        "NSCameraUsageDescription"
        "NSPhotoLibraryUsageDescription"
        "NSFaceIDUsageDescription"
    )
    
    for KEY in "${REQUIRED_KEYS[@]}"; do
        if /usr/libexec/PlistBuddy -c "Print :$KEY" "$INFO_PLIST" &>/dev/null; then
            print_success "$KEY is configured"
        else
            print_warning "$KEY is missing (may be required for App Store)"
        fi
    done
else
    print_error "Info.plist not found at $INFO_PLIST"
fi
echo ""

# Check 7: Verify certificate can be exported
echo "7. Checking certificate export capability..."
if [ -n "$DIST_CERT" ]; then
    # Extract certificate hash
    CERT_HASH=$(echo "$DIST_CERT" | awk '{print $2}')
    
    # Try to find the certificate in keychain
    if security find-certificate -c "Apple Distribution" -p &>/dev/null; then
        print_success "Certificate is accessible in keychain"
    else
        print_warning "Certificate may not be accessible"
    fi
else
    print_error "Cannot check certificate export (no certificate found)"
fi
echo ""

# Summary
echo "=========================================="
echo "Validation Summary"
echo "=========================================="
if [ $ERRORS -eq 0 ] && [ $WARNINGS -eq 0 ]; then
    echo -e "${GREEN}✓ All checks passed!${NC}"
    echo ""
    echo "Your iOS production code signing is properly configured."
    echo "You can proceed with building and archiving your app."
    exit 0
elif [ $ERRORS -eq 0 ]; then
    echo -e "${YELLOW}⚠ Validation completed with $WARNINGS warning(s)${NC}"
    echo ""
    echo "Your setup is mostly correct, but review the warnings above."
    exit 0
else
    echo -e "${RED}✗ Validation failed with $ERRORS error(s) and $WARNINGS warning(s)${NC}"
    echo ""
    echo "Please fix the errors above before proceeding."
    echo "Refer to PRODUCTION_CODE_SIGNING_SETUP.md for detailed instructions."
    exit 1
fi
