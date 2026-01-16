# Design Document: Ionic Appflow Integration

## Overview

Este documento descreve a arquitetura técnica para integrar o aplicativo móvel existente (React + Capacitor) com o Ionic Appflow. O Appflow é uma plataforma de CI/CD gerenciada que oferece builds nativos na nuvem, live updates (deploy), testes em dispositivos reais, e distribuição de builds.

O sistema atual já possui:
- Aplicativo React + TypeScript + Vite
- Capacitor configurado para iOS e Android
- CI/CD básico com GitHub Actions
- Builds locais funcionando

A integração com Appflow permitirá:
- Builds na nuvem sem necessidade de Xcode/Android Studio local
- Live updates para corrigir bugs sem aprovação das lojas
- Testes automatizados em dispositivos reais
- Distribuição simplificada para testers

## Architecture

### High-Level Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                    Developer Workflow                        │
│                                                              │
│  ┌──────────┐      ┌──────────┐      ┌──────────┐         │
│  │   Git    │─────▶│  GitHub  │─────▶│ Appflow  │         │
│  │  Commit  │      │   Push   │      │ Webhook  │         │
│  └──────────┘      └──────────┘      └─────┬────┘         │
└────────────────────────────────────────────┼──────────────────┘
                                             │
                    ┌────────────────────────▼────────────────┐
                    │      Ionic Appflow Platform             │
                    │                                          │
                    │  ┌────────────┐    ┌────────────┐      │
                    │  │   Build    │    │   Deploy   │      │
                    │  │  Service   │    │  Service   │      │
                    │  └──────┬─────┘    └──────┬─────┘      │
                    │         │                  │            │
                    │  ┌──────▼─────┐    ┌──────▼─────┐      │
                    │  │   Native   │    │    Live    │      │
                    │  │   Builds   │    │  Updates   │      │
                    │  │ (IPA/AAB)  │    │  (Web)     │      │
                    │  └──────┬─────┘    └──────┬─────┘      │
                    └─────────┼──────────────────┼────────────┘
                              │                  │
                    ┌─────────▼──────────────────▼────────────┐
                    │         Distribution                     │
                    │                                          │
                    │  ┌────────────┐    ┌────────────┐      │
                    │  │ TestFlight │    │   Direct   │      │
                    │  │  (iOS)     │    │  Download  │      │
                    │  └────────────┘    └────────────┘      │
                    │                                          │
                    │  ┌────────────┐    ┌────────────┐      │
                    │  │   Play     │    │  QR Code   │      │
                    │  │  Console   │    │  Install   │      │
                    │  └────────────┘    └────────────┘      │
                    └──────────────────────────────────────────┘
                              │
                    ┌─────────▼──────────────────────────────┐
                    │         Mobile Devices                  │
                    │                                         │
                    │  ┌────────────┐    ┌────────────┐     │
                    │  │  iOS App   │    │ Android App│     │
                    │  │  (Native)  │    │  (Native)  │     │
                    │  └────────────┘    └────────────┘     │
                    └─────────────────────────────────────────┘
```

### Technology Stack

**Ionic Appflow Services:**
- Build Service - Builds nativos na nuvem
- Deploy Service - Live updates (web content)
- Automation - Workflows automatizados
- Package - Distribuição de builds

**Integration Tools:**
- Ionic CLI - Interface de linha de comando
- Appflow SDK - SDK para live updates no app
- Git Integration - Webhook para builds automáticos

**Build Environments:**
- Node.js (versão configurável)
- Xcode (para iOS builds)
- Android SDK (para Android builds)
- Capacitor CLI

## Components and Interfaces

### 1. Ionic CLI Configuration

**ionic.config.json:**
```json
{
  "name": "marketplace-app",
  "integrations": {
    "capacitor": {}
  },
  "type": "react",
  "id": "app-id-from-appflow"
}
```

### 2. Appflow Configuration

**appflow.config.json:**
```json
{
  "apps": [
    {
      "appId": "your-app-id",
      "root": "."
    }
  ]
}
```

### 3. Build Configuration Interface

```typescript
interface AppflowBuildConfig {
  platform: 'ios' | 'android';
  buildType: 'debug' | 'release';
  environment: string;
  nativeConfig: {
    ios?: {
      buildConfiguration: 'Debug' | 'Release';
      scheme: string;
      certificateId: string;
      provisioningProfileId: string;
    };
    android?: {
      buildType: 'debug' | 'release';
      keystoreId: string;
      keystoreAlias: string;
    };
  };
  buildStack: {
    nodeVersion: string;
    npmVersion?: string;
    capacitorVersion: string;
  };
}
```

### 4. Deploy (Live Update) Configuration

```typescript
interface DeployConfig {
  appId: string;
  channel: 'production' | 'staging' | 'development';
  updateMethod: 'auto' | 'background' | 'none';
  maxVersions: number;
  minBackgroundDuration: number;
}
```

### 5. Deploy Plugin Integration

**capacitor.config.ts additions:**
```typescript
import { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  // ... existing config
  plugins: {
    Deploy: {
      appId: 'your-app-id',
      channel: 'production',
      updateMethod: 'auto',
      maxVersions: 2,
      minBackgroundDuration: 30
    }
  }
};
```

### 6. Deploy Service Interface

**src/services/ionicDeploy.ts:**
```typescript
interface DeployService {
  // Check for available updates
  checkForUpdate(): Promise<UpdateInfo>;
  
  // Download available update
  downloadUpdate(progress?: (percent: number) => void): Promise<boolean>;
  
  // Extract and apply downloaded update
  extractUpdate(progress?: (percent: number) => void): Promise<boolean>;
  
  // Reload app with new update
  reloadApp(): Promise<void>;
  
  // Get current version info
  getCurrentVersion(): Promise<VersionInfo>;
  
  // Get available versions
  getAvailableVersions(): Promise<VersionInfo[]>;
  
  // Delete cached version
  deleteVersionById(versionId: string): Promise<boolean>;
  
  // Sync with deploy server
  sync(options?: SyncOptions): Promise<SyncResult>;
}

interface UpdateInfo {
  available: boolean;
  compatible: boolean;
  incompatibleUpdateAvailable: boolean;
  snapshot?: string;
  url?: string;
  build?: string;
}

interface VersionInfo {
  versionId: string;
  channel: string;
  binaryVersion: string;
  buildId?: string;
}

interface SyncOptions {
  updateMethod?: 'auto' | 'background' | 'none';
}

interface SyncResult {
  snapshot?: string;
  available: boolean;
  compatible: boolean;
}
```

### 7. Automation Configuration

**Appflow Automation YAML:**
```yaml
# .appflow/automation.yml
name: Build and Deploy
on:
  push:
    branches:
      - main
      - develop

jobs:
  build-ios:
    runs-on: macos
    steps:
      - name: Install dependencies
        run: npm ci
      
      - name: Build web assets
        run: npm run build
      
      - name: Sync Capacitor
        run: npx cap sync ios
      
      - name: Build iOS
        platform: ios
        build-type: release
        certificate: ${{ secrets.IOS_CERTIFICATE }}
        provisioning-profile: ${{ secrets.IOS_PROFILE }}
      
      - name: Deploy to TestFlight
        if: branch == 'main'
        run: fastlane ios beta

  build-android:
    runs-on: linux
    steps:
      - name: Install dependencies
        run: npm ci
      
      - name: Build web assets
        run: npm run build
      
      - name: Sync Capacitor
        run: npx cap sync android
      
      - name: Build Android
        platform: android
        build-type: release
        keystore: ${{ secrets.ANDROID_KEYSTORE }}
      
      - name: Deploy to Play Console
        if: branch == 'main'
        run: fastlane android internal

  deploy-web:
    runs-on: linux
    steps:
      - name: Install dependencies
        run: npm ci
      
      - name: Build web assets
        run: npm run build
      
      - name: Deploy to channel
        run: |
          if [ "$BRANCH" == "main" ]; then
            ionic deploy build --channel=production
          elif [ "$BRANCH" == "develop" ]; then
            ionic deploy build --channel=staging
          fi
```

### 8. Environment Variables Management

```typescript
interface EnvironmentConfig {
  name: string;
  variables: {
    [key: string]: {
      value: string;
      secret: boolean;
    };
  };
}

// Example environments
const environments: EnvironmentConfig[] = [
  {
    name: 'development',
    variables: {
      API_URL: { value: 'https://dev-api.example.com', secret: false },
      SUPABASE_URL: { value: 'https://dev.supabase.co', secret: false },
      SUPABASE_ANON_KEY: { value: 'dev-key', secret: true }
    }
  },
  {
    name: 'production',
    variables: {
      API_URL: { value: 'https://api.example.com', secret: false },
      SUPABASE_URL: { value: 'https://prod.supabase.co', secret: false },
      SUPABASE_ANON_KEY: { value: 'prod-key', secret: true }
    }
  }
];
```

### 9. Build Notification Configuration

```typescript
interface NotificationConfig {
  email: {
    enabled: boolean;
    recipients: string[];
    events: ('build_success' | 'build_failure' | 'deploy_success' | 'deploy_failure')[];
  };
  slack: {
    enabled: boolean;
    webhookUrl: string;
    channel: string;
    events: ('build_success' | 'build_failure' | 'deploy_success' | 'deploy_failure')[];
  };
}
```

### 10. Testing Configuration

```typescript
interface DeviceTestConfig {
  platform: 'ios' | 'android';
  devices: {
    name: string;
    osVersion: string;
    deviceType: 'phone' | 'tablet';
  }[];
  testDuration: number; // minutes
  captureScreenshots: boolean;
  captureVideo: boolean;
  testScript?: string;
}
```

## Data Models

### Build Model

```typescript
interface Build {
  id: string;
  appId: string;
  platform: 'ios' | 'android';
  buildType: 'debug' | 'release';
  status: 'pending' | 'running' | 'success' | 'failed' | 'canceled';
  commit: {
    sha: string;
    branch: string;
    message: string;
    author: string;
  };
  environment: string;
  startedAt: Date;
  completedAt?: Date;
  duration?: number;
  artifacts: {
    type: 'ipa' | 'apk' | 'aab';
    url: string;
    size: number;
  }[];
  logs: string;
}
```

### Deploy (Snapshot) Model

```typescript
interface Snapshot {
  id: string;
  appId: string;
  channel: string;
  buildId: string;
  commit: {
    sha: string;
    branch: string;
  };
  createdAt: Date;
  deployedAt?: Date;
  status: 'pending' | 'deployed' | 'failed';
  stats: {
    totalDevices: number;
    devicesUpdated: number;
    updateSuccessRate: number;
    averageDownloadTime: number;
  };
}
```

### Device Registration Model

```typescript
interface DeviceRegistration {
  deviceId: string;
  appId: string;
  platform: 'ios' | 'android';
  osVersion: string;
  appVersion: string;
  channel: string;
  currentSnapshotId: string;
  lastCheckIn: Date;
  updateHistory: {
    snapshotId: string;
    updatedAt: Date;
    success: boolean;
  }[];
}
```

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system—essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

### Property Reflection

Após análise dos critérios de aceitação, identificamos que muitos requisitos são sobre funcionalidades do dashboard do Appflow (que não podemos testar automaticamente) ou sobre configuração manual. Os requisitos testáveis focam em:
1. Validação de arquivos de configuração
2. Integração do Deploy SDK no app
3. Validação de variáveis de ambiente
4. Verificação de comunicação HTTPS

Propriedades redundantes foram eliminadas. Por exemplo, várias verificações de configuração podem ser combinadas em uma única propriedade de validação de configuração.

### Property 1: Configuration File Completeness
*For any* required configuration field (app ID, platforms, build stack, deploy channel), the configuration files should contain valid values for that field, or validation should fail with a descriptive error.
**Validates: Requirements 1.3, 1.4, 2.4, 4.1**

### Property 2: Environment Variable Validation
*For any* build environment (development, staging, production), all required environment variables (API_URL, SUPABASE_URL, SUPABASE_ANON_KEY) must be defined, or validation should fail.
**Validates: Requirements 2.5, 6.5**

### Property 3: Deploy Update Check on App Start
*For any* app launch, the Deploy SDK should check for available updates and return update information indicating whether an update is available.
**Validates: Requirements 4.3**

### Property 4: Deploy Update Download and Apply
*For any* available update, downloading and extracting the update should succeed and the new version should be applied on next app reload.
**Validates: Requirements 4.4**

### Property 5: HTTPS Communication
*For any* API call to Appflow services (Deploy API, Build API), the request should use HTTPS protocol.
**Validates: Requirements 12.3**


## Error Handling

### Configuration Errors

**Error Categories:**
1. **Missing Configuration**: Required fields not present in config files
2. **Invalid Values**: Configuration values that don't meet format requirements
3. **Missing Credentials**: Certificates, keystores, or API keys not uploaded
4. **Environment Mismatch**: Wrong environment selected for build

**Handling Strategy:**
```typescript
function validateAppflowConfig(config: AppflowBuildConfig): ValidationResult {
  const errors: string[] = [];
  
  if (!config.appId) {
    errors.push('App ID is required in ionic.config.json');
  }
  
  if (!config.platform) {
    errors.push('Platform (ios/android) must be specified');
  }
  
  if (config.platform === 'ios' && !config.nativeConfig.ios?.certificateId) {
    errors.push('iOS certificate ID is required for iOS builds');
  }
  
  if (config.platform === 'android' && !config.nativeConfig.android?.keystoreId) {
    errors.push('Android keystore ID is required for Android builds');
  }
  
  return {
    valid: errors.length === 0,
    errors
  };
}
```

### Deploy (Live Update) Errors

**Common Issues:**
1. **Update Download Failed**: Network issues or corrupted update
2. **Update Extraction Failed**: Insufficient storage or corrupted archive
3. **Incompatible Update**: Update requires newer native binary
4. **Update Verification Failed**: Checksum mismatch

**Handling Strategy:**
```typescript
async function handleDeployUpdate(): Promise<void> {
  try {
    const update = await Deploy.checkForUpdate();
    
    if (!update.available) {
      console.log('No update available');
      return;
    }
    
    if (!update.compatible) {
      console.warn('Update requires newer app version');
      // Prompt user to update from store
      promptStoreUpdate();
      return;
    }
    
    // Download with retry logic
    let retries = 3;
    while (retries > 0) {
      try {
        await Deploy.downloadUpdate((progress) => {
          console.log(`Download progress: ${progress}%`);
        });
        break;
      } catch (error) {
        retries--;
        if (retries === 0) throw error;
        await sleep(2000); // Wait before retry
      }
    }
    
    // Extract update
    await Deploy.extractUpdate();
    
    // Reload app
    await Deploy.reloadApp();
    
  } catch (error) {
    console.error('Deploy update failed:', error);
    // Log to error tracking service
    logError(error);
    // Continue with current version
  }
}
```

### Build Errors

**Common Issues:**
1. **Build Timeout**: Build takes too long and times out
2. **Dependency Installation Failed**: npm install fails
3. **Compilation Errors**: TypeScript or build errors
4. **Signing Errors**: Invalid certificates or provisioning profiles

**Prevention:**
- Run builds locally before pushing
- Use automation to validate before triggering cloud build
- Keep dependencies up to date
- Test signing configuration locally

### Network Errors

**Handling Strategy:**
```typescript
async function syncWithRetry(maxRetries = 3): Promise<void> {
  let attempt = 0;
  
  while (attempt < maxRetries) {
    try {
      await Deploy.sync();
      return;
    } catch (error) {
      attempt++;
      
      if (error.code === 'NETWORK_ERROR') {
        if (attempt < maxRetries) {
          await sleep(Math.pow(2, attempt) * 1000); // Exponential backoff
          continue;
        }
      }
      
      throw error;
    }
  }
}
```

## Testing Strategy

### Dual Testing Approach

This project requires both **unit tests** and **property-based tests** to ensure comprehensive coverage:

**Unit Tests** verify:
- Specific configuration examples
- Deploy SDK integration with mocked responses
- Error handling for specific scenarios
- Automation workflow configuration
- Environment variable presence

**Property-Based Tests** verify:
- Configuration validation for any input
- Environment variable validation across all environments
- Deploy update flow for any update data
- HTTPS enforcement for any API call

Both testing approaches are complementary and necessary for production readiness.

### Testing Framework

**Property-Based Testing:**
- Use **fast-check** library for TypeScript property-based testing
- Configure each property test to run minimum **100 iterations**
- Tag each test with: `// Feature: ionic-appflow-integration, Property N: [property text]`

**Unit Testing:**
- Use **Vitest** (already compatible with Vite setup)
- Use **@testing-library/react** for component testing
- Mock Ionic Deploy SDK for testing

### Test Categories

**1. Configuration Validation Tests**
```typescript
// Unit test
describe('Appflow Configuration', () => {
  it('should validate ionic.config.json has app ID', () => {
    const config = loadIonicConfig();
    expect(config.id).toBeDefined();
    expect(config.id).toMatch(/^[a-f0-9]{8}$/);
  });
});

// Property test
// Feature: ionic-appflow-integration, Property 1: Configuration File Completeness
fc.assert(
  fc.property(
    fc.record({
      appId: fc.option(fc.string()),
      platform: fc.option(fc.constantFrom('ios', 'android')),
      buildStack: fc.option(fc.record({
        nodeVersion: fc.string()
      }))
    }),
    (config) => {
      const result = validateAppflowConfig(config);
      // If any required field is missing, validation should fail
      if (!config.appId || !config.platform || !config.buildStack) {
        return !result.valid && result.errors.length > 0;
      }
      return result.valid;
    }
  ),
  { numRuns: 100 }
);
```

**2. Environment Variable Tests**
```typescript
// Unit test
describe('Environment Variables', () => {
  it('should have all required variables for production', () => {
    const prodEnv = environments.find(e => e.name === 'production');
    expect(prodEnv.variables.API_URL).toBeDefined();
    expect(prodEnv.variables.SUPABASE_URL).toBeDefined();
    expect(prodEnv.variables.SUPABASE_ANON_KEY).toBeDefined();
  });
});

// Property test
// Feature: ionic-appflow-integration, Property 2: Environment Variable Validation
fc.assert(
  fc.property(
    fc.constantFrom('development', 'staging', 'production'),
    (envName) => {
      const env = environments.find(e => e.name === envName);
      const requiredVars = ['API_URL', 'SUPABASE_URL', 'SUPABASE_ANON_KEY'];
      return requiredVars.every(varName => env.variables[varName] !== undefined);
    }
  ),
  { numRuns: 100 }
);
```

**3. Deploy SDK Integration Tests**
```typescript
// Unit test
describe('Deploy SDK', () => {
  it('should check for updates on app start', async () => {
    const mockUpdate = { available: true, compatible: true };
    jest.spyOn(Deploy, 'checkForUpdate').mockResolvedValue(mockUpdate);
    
    await deployService.checkForUpdate();
    
    expect(Deploy.checkForUpdate).toHaveBeenCalled();
  });
});

// Property test
// Feature: ionic-appflow-integration, Property 3: Deploy Update Check on App Start
fc.assert(
  fc.asyncProperty(
    fc.record({
      available: fc.boolean(),
      compatible: fc.boolean(),
      snapshot: fc.option(fc.string())
    }),
    async (updateInfo) => {
      jest.spyOn(Deploy, 'checkForUpdate').mockResolvedValue(updateInfo);
      
      const result = await deployService.checkForUpdate();
      
      return result.available === updateInfo.available &&
             result.compatible === updateInfo.compatible;
    }
  ),
  { numRuns: 100 }
);
```

**4. Deploy Update Flow Tests**
```typescript
// Unit test
describe('Deploy Update Flow', () => {
  it('should download and apply update', async () => {
    jest.spyOn(Deploy, 'downloadUpdate').mockResolvedValue(true);
    jest.spyOn(Deploy, 'extractUpdate').mockResolvedValue(true);
    jest.spyOn(Deploy, 'reloadApp').mockResolvedValue(undefined);
    
    await deployService.applyUpdate();
    
    expect(Deploy.downloadUpdate).toHaveBeenCalled();
    expect(Deploy.extractUpdate).toHaveBeenCalled();
    expect(Deploy.reloadApp).toHaveBeenCalled();
  });
});

// Property test
// Feature: ionic-appflow-integration, Property 4: Deploy Update Download and Apply
fc.assert(
  fc.asyncProperty(
    fc.record({
      snapshotId: fc.string(),
      url: fc.webUrl(),
      size: fc.integer({ min: 1000, max: 10000000 })
    }),
    async (updateData) => {
      jest.spyOn(Deploy, 'downloadUpdate').mockResolvedValue(true);
      jest.spyOn(Deploy, 'extractUpdate').mockResolvedValue(true);
      
      const downloadSuccess = await Deploy.downloadUpdate();
      const extractSuccess = await Deploy.extractUpdate();
      
      return downloadSuccess && extractSuccess;
    }
  ),
  { numRuns: 100 }
);
```

**5. HTTPS Communication Tests**
```typescript
// Unit test
describe('HTTPS Communication', () => {
  it('should use HTTPS for Deploy API calls', () => {
    const deployApiUrl = Deploy.getApiUrl();
    expect(deployApiUrl).toMatch(/^https:\/\//);
  });
});

// Property test
// Feature: ionic-appflow-integration, Property 5: HTTPS Communication
fc.assert(
  fc.property(
    fc.constantFrom(
      'checkForUpdate',
      'downloadUpdate',
      'sync',
      'getAvailableVersions'
    ),
    (apiMethod) => {
      const apiUrl = Deploy.getApiUrlForMethod(apiMethod);
      return apiUrl.startsWith('https://');
    }
  ),
  { numRuns: 100 }
);
```

**6. Automation Workflow Tests**
```typescript
// Unit test
describe('Automation Workflow', () => {
  it('should have iOS build job configured', () => {
    const workflow = loadAutomationConfig();
    expect(workflow.jobs['build-ios']).toBeDefined();
    expect(workflow.jobs['build-ios'].platform).toBe('ios');
  });
  
  it('should have Android build job configured', () => {
    const workflow = loadAutomationConfig();
    expect(workflow.jobs['build-android']).toBeDefined();
    expect(workflow.jobs['build-android'].platform).toBe('android');
  });
  
  it('should have deploy job configured', () => {
    const workflow = loadAutomationConfig();
    expect(workflow.jobs['deploy-web']).toBeDefined();
  });
});
```

**7. Integration Testing**

Test complete workflows:
- Push to main branch → Automation triggers → Build succeeds → Deploy to production channel
- Push to develop branch → Automation triggers → Build succeeds → Deploy to staging channel
- App launches → Checks for update → Downloads update → Applies update → Reloads
- Build fails → Notification sent → Team is alerted

### Manual Testing Checklist

**Appflow Dashboard:**
- [ ] Account created and verified
- [ ] Repository connected
- [ ] App configured with correct ID and name
- [ ] iOS certificates uploaded
- [ ] iOS provisioning profiles uploaded
- [ ] Android keystore uploaded
- [ ] Build stack configured (Node, Xcode, Android SDK versions)
- [ ] Environment variables defined for all environments
- [ ] Automation workflows created
- [ ] Notification settings configured (email, Slack)
- [ ] Team members invited with appropriate roles

**Build Testing:**
- [ ] Trigger manual iOS build → Build succeeds → IPA downloadable
- [ ] Trigger manual Android build → Build succeeds → AAB downloadable
- [ ] Push to main branch → Automation triggers → Build succeeds
- [ ] Push to develop branch → Automation triggers → Build succeeds
- [ ] Build with wrong environment → Build fails with clear error
- [ ] Build failure sends notification

**Deploy Testing:**
- [ ] Create web build → Deploy to production channel → Success
- [ ] Create web build → Deploy to staging channel → Success
- [ ] Install app → App checks for update → No update available
- [ ] Deploy new version → App checks for update → Update available
- [ ] Download update → Extract update → Reload app → New version active
- [ ] Deploy incompatible update → App shows "update from store" message
- [ ] Network failure during download → Retry succeeds
- [ ] Rollback to previous version → App receives old version

**Device Testing:**
- [ ] Test on iOS device with production channel
- [ ] Test on iOS device with staging channel
- [ ] Test on Android device with production channel
- [ ] Test on Android device with staging channel
- [ ] Test update flow on slow network
- [ ] Test update flow with app in background
- [ ] Test update flow with app closed

### CI/CD Integration

```yaml
# .github/workflows/appflow-integration.yml
name: Appflow Integration Tests

on: [push, pull_request]

jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - uses: actions/setup-node@v3
        with:
          node-version: '18'
      
      - name: Install dependencies
        run: npm ci
      
      - name: Run configuration validation tests
        run: npm run test:appflow:config
      
      - name: Run Deploy SDK integration tests
        run: npm run test:appflow:deploy
      
      - name: Validate automation workflows
        run: npm run test:appflow:automation
```

## Implementation Notes

### Setup Workflow

1. **Create Appflow Account**
   - Sign up at https://dashboard.ionicframework.com
   - Verify email
   - Create organization if needed

2. **Connect Repository**
   - Go to Apps → New App
   - Connect GitHub repository
   - Select repository and branch
   - Configure app ID and name

3. **Upload Signing Credentials**
   - iOS: Upload distribution certificate (.p12) and provisioning profile (.mobileprovision)
   - Android: Upload keystore (.jks) and configure alias/passwords

4. **Configure Build Stack**
   - Select Node.js version (match local development)
   - Select Xcode version for iOS builds
   - Select Android SDK version for Android builds

5. **Define Environments**
   - Create development environment with dev API URLs
   - Create staging environment with staging API URLs
   - Create production environment with production API URLs
   - Mark sensitive variables as secret

6. **Create Automation Workflows**
   - Create workflow for main branch (production builds)
   - Create workflow for develop branch (staging builds)
   - Configure build triggers (push, pull request, manual)
   - Add test steps before build
   - Add deployment steps after build

7. **Install Deploy SDK**
   ```bash
   npm install @ionic/deploy
   npx cap sync
   ```

8. **Configure Deploy in App**
   - Update capacitor.config.ts with Deploy plugin config
   - Initialize Deploy SDK in App.tsx
   - Implement update check on app start
   - Implement update download and apply logic

9. **Test Integration**
   - Trigger manual build in Appflow
   - Verify build succeeds and artifacts are available
   - Deploy web build to channel
   - Test app receives and applies update

### Key Considerations

**Cost Management:**
- Appflow has usage-based pricing (builds, storage, bandwidth)
- Monitor build minutes and storage usage
- Use caching to speed up builds and reduce costs
- Consider build frequency (every push vs. manual)

**Build Optimization:**
- Cache node_modules between builds
- Use npm ci instead of npm install
- Minimize dependencies
- Use build caching for native dependencies

**Deploy Strategy:**
- Use channels for different environments (production, staging, development)
- Test updates in staging before deploying to production
- Use gradual rollouts for production updates (start with 10%, then 50%, then 100%)
- Monitor update success rate
- Keep rollback option available

**Security:**
- Never commit certificates or keystores to Git
- Use Appflow's secure storage for credentials
- Mark all sensitive environment variables as secret
- Enable 2FA for Appflow account
- Regularly rotate signing credentials

**Team Workflow:**
- Assign appropriate roles to team members
- Use automation for consistent builds
- Document build and deploy processes
- Set up notifications for build failures
- Regular review of build logs

### Limitations

**What Appflow Cannot Do:**
- Cannot test native plugin functionality (requires physical devices)
- Cannot fully test push notifications (requires real APNs/FCM)
- Cannot test in-app purchases (requires real store environment)
- Cannot test deep linking from external sources (requires published app)

**When to Use Local Builds:**
- During active development (faster iteration)
- When testing native plugin changes
- When debugging build issues
- When testing signing configuration

**When to Use Appflow Builds:**
- For release builds (consistent environment)
- For team collaboration (everyone uses same build)
- For automated builds (CI/CD)
- For distribution to testers (easy download links)
