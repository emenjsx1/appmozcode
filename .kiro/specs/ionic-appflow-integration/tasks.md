# Implementation Plan: Ionic Appflow Integration

## Overview

Este plano de implementação integra o aplicativo móvel existente com o Ionic Appflow para builds na nuvem, live updates, e distribuição. O plano segue uma abordagem incremental: setup inicial → configuração de builds → deploy (live updates) → automação → testes.

## Tasks

- [ ] 1. Setup inicial do Ionic Appflow
  - [ ] 1.1 Criar conta no Ionic Appflow
    - Acessar https://dashboard.ionicframework.com
    - Criar conta ou fazer login
    - Criar organização se necessário
    - Verificar email
    - _Requirements: 1.1_

  - [ ] 1.2 Conectar repositório Git ao Appflow
    - No dashboard, ir em Apps → New App
    - Conectar conta do GitHub
    - Selecionar repositório do projeto
    - Configurar branch padrão (main)
    - _Requirements: 1.2, 1.5_

  - [ ] 1.3 Configurar app ID e metadados
    - Definir app ID único no Appflow
    - Atualizar ionic.config.json com app ID
    - Configurar nome do app
    - Selecionar plataformas (iOS e Android)
    - _Requirements: 1.3, 1.4_

  - [ ]* 1.4 Write unit test for configuration validation
    - Test ionic.config.json has valid app ID
    - Test platforms are configured
    - _Requirements: 1.3, 1.4_

- [ ] 2. Configurar builds iOS no Appflow
  - [ ] 2.1 Fazer upload de certificados iOS
    - Exportar distribution certificate (.p12) do Keychain
    - Fazer upload no Appflow (Settings → Certificates)
    - Configurar senha do certificado
    - _Requirements: 2.1_

  - [ ] 2.2 Fazer upload de provisioning profiles iOS
    - Baixar App Store provisioning profile do Apple Developer
    - Fazer upload no Appflow (Settings → Provisioning Profiles)
    - Associar com o certificado correto
    - _Requirements: 2.2_

  - [ ] 2.3 Configurar build stack para iOS
    - Selecionar versão do Node.js (18.x)
    - Selecionar versão do Xcode (15.x)
    - Configurar versão do Capacitor
    - _Requirements: 2.4_

  - [ ] 2.4 Definir environment variables para iOS
    - Criar environment "production-ios"
    - Adicionar VITE_SUPABASE_URL
    - Adicionar VITE_SUPABASE_ANON_KEY (marcar como secret)
    - Adicionar outras variáveis necessárias
    - _Requirements: 2.5_

  - [ ]* 2.5 Write property test for environment variable validation
    - **Property 2: Environment Variable Validation**
    - **Validates: Requirements 2.5, 6.5**

- [ ] 3. Configurar builds Android no Appflow
  - [ ] 3.1 Fazer upload de keystore Android
    - Fazer upload do keystore (.jks) no Appflow
    - Configurar keystore password
    - Configurar key alias
    - Configurar key password
    - _Requirements: 2.3_

  - [ ] 3.2 Configurar build stack para Android
    - Selecionar versão do Node.js (18.x)
    - Selecionar versão do Android SDK (34)
    - Configurar versão do Capacitor
    - _Requirements: 2.4_

  - [ ] 3.3 Definir environment variables para Android
    - Criar environment "production-android"
    - Adicionar VITE_SUPABASE_URL
    - Adicionar VITE_SUPABASE_ANON_KEY (marcar como secret)
    - Adicionar outras variáveis necessárias
    - _Requirements: 2.5_

  - [ ]* 3.4 Write property test for configuration completeness
    - **Property 1: Configuration File Completeness**
    - **Validates: Requirements 1.3, 1.4, 2.4, 4.1**

- [ ] 4. Checkpoint - Testar builds manuais
  - Trigger manual iOS build no Appflow
  - Verificar build completa com sucesso
  - Baixar IPA e testar instalação
  - Trigger manual Android build no Appflow
  - Verificar build completa com sucesso
  - Baixar AAB e testar instalação
  - Ensure all tests pass, ask the user if questions arise.

- [ ] 5. Instalar e configurar Ionic Deploy SDK
  - [ ] 5.1 Instalar pacote do Deploy
    - Executar: npm install @ionic/deploy
    - Executar: npx cap sync
    - Verificar instalação bem-sucedida
    - _Requirements: 4.1_

  - [ ] 5.2 Configurar Deploy no capacitor.config.ts
    - Adicionar configuração do plugin Deploy
    - Definir app ID
    - Definir canal padrão (production)
    - Configurar updateMethod (auto)
    - Configurar maxVersions (2)
    - _Requirements: 4.1_

  - [ ] 5.3 Criar serviço de Deploy
    - Criar src/services/ionicDeploy.ts
    - Implementar checkForUpdate()
    - Implementar downloadUpdate()
    - Implementar extractUpdate()
    - Implementar reloadApp()
    - Implementar getCurrentVersion()
    - _Requirements: 4.3, 4.4_

  - [ ]* 5.4 Write unit tests for Deploy service
    - Test checkForUpdate with mocked Deploy SDK
    - Test downloadUpdate with progress callback
    - Test extractUpdate success
    - Test error handling for network failures
    - _Requirements: 4.3, 4.4_

  - [ ]* 5.5 Write property test for update check on app start
    - **Property 3: Deploy Update Check on App Start**
    - **Validates: Requirements 4.3**

  - [ ]* 5.6 Write property test for update download and apply
    - **Property 4: Deploy Update Download and Apply**
    - **Validates: Requirements 4.4**

- [ ] 6. Integrar Deploy no aplicativo
  - [ ] 6.1 Adicionar verificação de update no App.tsx
    - Importar Deploy service
    - Chamar checkForUpdate() no useEffect de mount
    - Mostrar indicador de loading durante check
    - _Requirements: 4.3_

  - [ ] 6.2 Implementar download e aplicação de updates
    - Se update disponível, iniciar download automaticamente
    - Mostrar progresso do download
    - Extrair update após download
    - Recarregar app após extração
    - _Requirements: 4.4_

  - [ ] 6.3 Adicionar tratamento de erros
    - Tratar erro de rede (retry com backoff)
    - Tratar update incompatível (prompt para atualizar da loja)
    - Tratar falha de extração (continuar com versão atual)
    - Logar erros para monitoramento
    - _Requirements: 4.4_

  - [ ]* 6.4 Write integration tests for Deploy flow
    - Test complete update flow (check → download → extract → reload)
    - Test update flow with network error
    - Test incompatible update handling
    - _Requirements: 4.3, 4.4_

- [ ] 7. Configurar canais de Deploy
  - [ ] 7.1 Criar canal de production
    - No Appflow, ir em Deploy → Channels
    - Criar canal "production"
    - Configurar para auto-update
    - _Requirements: 4.1_

  - [ ] 7.2 Criar canal de staging
    - Criar canal "staging"
    - Configurar para auto-update
    - _Requirements: 4.1_

  - [ ] 7.3 Criar canal de development
    - Criar canal "development"
    - Configurar para auto-update
    - _Requirements: 4.1_

  - [ ]* 7.4 Write unit test for channel configuration
    - Test production channel is configured in capacitor.config.ts
    - Test channel can be changed dynamically
    - _Requirements: 4.1_

- [ ] 8. Checkpoint - Testar Deploy manualmente
  - Fazer build web no Appflow
  - Deploy para canal staging
  - Instalar app com canal staging
  - Verificar app recebe update
  - Verificar update é aplicado corretamente
  - Ensure all tests pass, ask the user if questions arise.

- [ ] 9. Criar workflows de automação
  - [ ] 9.1 Criar arquivo de automação
    - Criar .appflow/automation.yml
    - Definir estrutura básica do workflow
    - _Requirements: 3.1_

  - [ ] 9.2 Configurar job de build iOS
    - Adicionar job "build-ios"
    - Configurar trigger (push to main)
    - Adicionar steps: install, build, sync, build iOS
    - Configurar certificado e provisioning profile
    - _Requirements: 3.1, 3.2_

  - [ ] 9.3 Configurar job de build Android
    - Adicionar job "build-android"
    - Configurar trigger (push to main)
    - Adicionar steps: install, build, sync, build Android
    - Configurar keystore
    - _Requirements: 3.1, 3.2_

  - [ ] 9.4 Configurar job de deploy web
    - Adicionar job "deploy-web"
    - Configurar trigger (push to main, develop)
    - Adicionar steps: install, build
    - Configurar deploy para canal apropriado (production ou staging)
    - _Requirements: 4.2_

  - [ ]* 9.5 Write unit tests for automation configuration
    - Test automation.yml has iOS build job
    - Test automation.yml has Android build job
    - Test automation.yml has deploy job
    - Test jobs have correct triggers
    - _Requirements: 3.1, 4.2_

- [ ] 10. Configurar notificações
  - [ ] 10.1 Configurar notificações por email
    - No Appflow, ir em Settings → Notifications
    - Adicionar emails dos membros da equipe
    - Selecionar eventos (build_success, build_failure, deploy_success, deploy_failure)
    - _Requirements: 8.1, 8.3_

  - [ ] 10.2 Configurar integração com Slack (opcional)
    - Criar webhook do Slack
    - Adicionar webhook no Appflow
    - Configurar canal do Slack
    - Selecionar eventos para notificar
    - _Requirements: 8.2, 8.3_

  - [ ]* 10.3 Write unit test for notification configuration
    - Test email notifications are configured
    - Test notification events are defined
    - _Requirements: 8.1, 8.3_

- [ ] 11. Configurar distribuição de builds
  - [ ] 11.1 Configurar distribuição iOS via TestFlight
    - Adicionar step no automation workflow
    - Configurar fastlane para upload para TestFlight
    - Testar upload automático
    - _Requirements: 9.2_

  - [ ] 11.2 Configurar distribuição Android via Play Console
    - Adicionar step no automation workflow
    - Configurar fastlane para upload para Play Console Internal Testing
    - Testar upload automático
    - _Requirements: 9.3_

  - [ ]* 11.3 Write unit tests for distribution configuration
    - Test TestFlight deployment is configured in automation
    - Test Play Console deployment is configured in automation
    - _Requirements: 9.2, 9.3_

- [ ] 12. Implementar validação de segurança
  - [ ] 12.1 Verificar variáveis secretas estão marcadas
    - Revisar todas as environment variables
    - Marcar API keys e tokens como secret
    - Verificar secrets não aparecem em logs
    - _Requirements: 12.2_

  - [ ] 12.2 Verificar comunicação HTTPS
    - Verificar Deploy SDK usa HTTPS
    - Verificar API calls ao Appflow usam HTTPS
    - _Requirements: 12.3_

  - [ ]* 12.3 Write property test for HTTPS communication
    - **Property 5: HTTPS Communication**
    - **Validates: Requirements 12.3**

  - [ ]* 12.4 Write unit test for secret variables
    - Test sensitive variables are marked as secret
    - Test secrets are not logged
    - _Requirements: 12.2_

- [ ] 13. Checkpoint - Testar automação end-to-end
  - Push código para branch main
  - Verificar automation trigger automaticamente
  - Verificar builds iOS e Android completam
  - Verificar deploy web completa
  - Verificar notificações são enviadas
  - Verificar builds são distribuídos (TestFlight, Play Console)
  - Ensure all tests pass, ask the user if questions arise.

- [ ] 14. Adicionar membros da equipe
  - [ ] 14.1 Convidar membros da equipe
    - No Appflow, ir em Settings → Team
    - Convidar membros por email
    - Definir roles apropriados (Admin, Developer, Viewer)
    - _Requirements: 7.1, 7.2_

  - [ ] 14.2 Documentar processo de colaboração
    - Criar documento explicando como usar Appflow
    - Documentar como trigger builds manuais
    - Documentar como fazer deploy para canais
    - Documentar como visualizar logs de builds
    - _Requirements: 7.1_

- [ ] 15. Configurar monitoramento
  - [ ] 15.1 Configurar alertas de uso
    - Configurar alerta quando se aproximar do limite de builds
    - Configurar alerta de uso de armazenamento
    - _Requirements: 11.3_

  - [ ] 15.2 Revisar analytics de Deploy
    - Verificar dashboard de Deploy mostra dispositivos por versão
    - Verificar taxa de sucesso de updates
    - Configurar alertas para falhas de update
    - _Requirements: 10.1, 10.2, 10.3_

- [ ] 16. Testes finais e validação
  - [ ] 16.1 Testar fluxo completo de release
    - Fazer mudança no código
    - Push para branch main
    - Verificar builds automáticos completam
    - Verificar deploy para production channel
    - Instalar app e verificar recebe update
    - _Requirements: 3.1, 4.2, 4.3, 4.4_

  - [ ] 16.2 Testar fluxo de staging
    - Fazer mudança no código
    - Push para branch develop
    - Verificar builds automáticos completam
    - Verificar deploy para staging channel
    - Instalar app com staging channel e verificar recebe update
    - _Requirements: 3.1, 4.2, 4.3, 4.4_

  - [ ] 16.3 Testar rollback
    - Deploy versão com bug para staging
    - Verificar app recebe update
    - Fazer rollback no Appflow
    - Verificar app recebe versão anterior
    - _Requirements: 4.4_

  - [ ] 16.4 Testar em diferentes dispositivos
    - Testar update flow em iPhone
    - Testar update flow em iPad
    - Testar update flow em Android phone
    - Testar update flow em Android tablet
    - _Requirements: 4.3, 4.4_

  - [ ] 16.5 Testar cenários de erro
    - Testar update com rede lenta
    - Testar update com rede intermitente
    - Testar update incompatível
    - Verificar app continua funcionando após falhas
    - _Requirements: 4.4_

- [ ] 17. Documentação final
  - [ ] 17.1 Criar guia de uso do Appflow
    - Documentar como fazer builds manuais
    - Documentar como fazer deploys
    - Documentar como gerenciar environments
    - Documentar como visualizar logs
    - Documentar troubleshooting comum
    - _Requirements: All_

  - [ ] 17.2 Criar guia de manutenção
    - Documentar como atualizar certificados iOS
    - Documentar como atualizar keystore Android
    - Documentar como adicionar novos environments
    - Documentar como modificar automation workflows
    - _Requirements: All_

## Notes

- Tasks marcadas com `*` são opcionais e podem ser puladas para MVP mais rápido
- Cada task referencia requisitos específicos para rastreabilidade
- Checkpoints garantem validação incremental
- Property tests validam propriedades universais de correção
- Unit tests validam exemplos específicos e casos de erro
- Testes manuais são essenciais para validar integração com Appflow
- Automação reduz trabalho manual e garante consistência

## Estimated Timeline

- Setup inicial (Tasks 1-4): 1-2 dias
- Deploy SDK (Tasks 5-8): 2-3 dias
- Automação (Tasks 9-11): 2-3 dias
- Segurança e validação (Tasks 12-13): 1 dia
- Testes finais (Tasks 14-17): 2-3 dias

**Total estimado: 8-12 dias**

## Prerequisites

- Conta Apple Developer (para certificados iOS)
- Conta Google Play Developer (para keystore Android)
- Repositório Git no GitHub
- Aplicativo móvel já configurado com Capacitor
- Certificados e keystores já gerados localmente
