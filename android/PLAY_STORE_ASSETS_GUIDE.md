# Android Play Store Assets Guide

Este guia contém todas as especificações e requisitos para os assets do Google Play Store.

## 📱 Screenshots Necessários

### Phone Screenshots (Obrigatório)
- **Quantidade**: Mínimo 2, máximo 8
- **Formato**: PNG ou JPEG (24-bit, sem alpha)
- **Dimensões**: 
  - Mínimo: 320px
  - Máximo: 3840px
  - Proporção: 16:9 ou 9:16
- **Tamanho**: Máximo 8 MB cada
- **Recomendado**: 1080 x 1920 pixels (Portrait)

### 7-inch Tablet Screenshots (Opcional)
- **Quantidade**: Mínimo 2, máximo 8
- **Formato**: PNG ou JPEG
- **Dimensões**: Similar aos phones
- **Recomendado**: 1200 x 1920 pixels

### 10-inch Tablet Screenshots (Opcional)
- **Quantidade**: Mínimo 2, máximo 8
- **Formato**: PNG ou JPEG
- **Dimensões**: Similar aos phones
- **Recomendado**: 1600 x 2560 pixels

### Wear OS Screenshots (Se aplicável)
- **Quantidade**: Mínimo 2, máximo 8
- **Formato**: PNG ou JPEG
- **Dimensões**: 384 x 384 pixels ou 450 x 450 pixels

## 🎨 Feature Graphic (Obrigatório)

- **Dimensões**: 1024 x 500 pixels (exato)
- **Formato**: PNG ou JPEG (24-bit, sem alpha)
- **Tamanho**: Máximo 1 MB
- **Uso**: Aparece no topo da listagem do app
- **Dicas**:
  - Não inclua texto importante (pode ser cortado)
  - Use cores vibrantes
  - Mantenha elementos importantes no centro
  - Evite bordas brancas

## 🎬 Promo Video (Opcional)

- **Formato**: Link do YouTube
- **Duração**: Recomendado 30 segundos a 2 minutos
- **Conteúdo**: Demonstração do app em uso
- **Dicas**:
  - Mostre features principais
  - Mantenha curto e direto
  - Use legendas (muitos assistem sem som)

## 🖼️ App Icon

- **Dimensões**: 512 x 512 pixels (exato)
- **Formato**: PNG (32-bit, com alpha)
- **Tamanho**: Máximo 1 MB
- **Dicas**:
  - Use transparência se necessário
  - Mantenha simples e reconhecível
  - Teste em diferentes fundos

## 📝 Textos Necessários

### App Name
- **Limite**: 50 caracteres
- **Exemplo**: "MozCodes Marketplace - Digital Products"

### Short Description
- **Limite**: 80 caracteres
- **Exemplo**: "Compre e venda produtos digitais com segurança e facilidade"
- **Dicas**: Deve ser cativante e direto ao ponto

### Full Description
- **Limite**: 4000 caracteres
- **Formatação**: Suporta HTML básico
- **Dicas**:
  - Primeiras 3 linhas são mais importantes
  - Use bullet points
  - Inclua keywords naturalmente
  - Destaque features únicas

## 🏷️ Categorização

### Category (Obrigatória)
Escolha a categoria principal:
- Shopping
- Business
- Productivity
- Finance
- etc.

### Tags (Opcional)
- Máximo 5 tags
- Ajudam na descoberta do app

## 🔞 Content Rating

Complete o questionário IARC:
- Violência
- Conteúdo sexual
- Linguagem
- Drogas
- Jogos de azar
- Discriminação
- Etc.

## 📧 Contact Details

### Email (Obrigatório)
- Email público de contato
- Exemplo: support@mozcodes.space

### Phone (Opcional)
- Número de telefone com código do país

### Website (Opcional)
- URL do site oficial
- Exemplo: https://mozcodes.space

### Privacy Policy (Obrigatório se coleta dados)
- URL da política de privacidade
- Exemplo: https://mozcodes.space/privacy

## 🌍 Store Listing

### Default Language
- Português (Brasil) ou English (United States)

### Translations
- Adicione traduções para outros idiomas
- Cada idioma precisa de:
  - Título
  - Descrição curta
  - Descrição completa
  - Screenshots (opcional, mas recomendado)

## 📋 Checklist de Preparação

### Antes de Submeter:
- [ ] Mínimo 2 screenshots de phone criados
- [ ] Feature graphic criado (1024 x 500)
- [ ] App icon criado (512 x 512)
- [ ] Título dentro do limite (50 caracteres)
- [ ] Descrição curta criada (80 caracteres)
- [ ] Descrição completa criada (4000 caracteres)
- [ ] Categoria selecionada
- [ ] Content rating completado
- [ ] Email de contato configurado
- [ ] Privacy policy URL configurada
- [ ] Build AAB gerado e testado
- [ ] Keystore configurado para release

### Screenshots Recomendados:
1. **Tela inicial** - Primeira impressão
2. **Navegação de produtos** - Catálogo
3. **Detalhes do produto** - Informações
4. **Carrinho/Checkout** - Processo de compra
5. **Perfil do usuário** - Personalização
6. **Features únicas** - Diferenciais

### Dicas para Screenshots:
- Use device frames (opcional no Play Store)
- Adicione texto descritivo
- Mantenha consistência visual
- Use imagens de alta qualidade
- Mostre o app em uso real
- Evite muito texto
- Use cores que chamam atenção

## 🎨 Design Guidelines

### Feature Graphic
- **Proporção**: 2:1 (1024 x 500)
- **Elementos importantes**: No centro
- **Texto**: Mínimo, legível
- **Cores**: Vibrantes, mas não exageradas
- **Branding**: Logo e nome do app

### Screenshots
- **Qualidade**: Alta resolução
- **Conteúdo**: App real, não mockups
- **Texto**: Legível e em contraste
- **Branding**: Consistente

### App Icon
- **Estilo**: Flat ou material design
- **Cores**: Vibrantes
- **Simplicidade**: Fácil de reconhecer
- **Tamanho**: Legível em pequeno

## 📱 Ferramentas Úteis

### Para Screenshots:
- **Android Studio Emulator** - Capture screenshots
- **Fastlane Screengrab** - Automatize screenshots
- **Device Art Generator** - Adicione device frames
- **Figma/Sketch** - Design de screenshots

### Para Feature Graphic:
- **Canva** - Templates prontos
- **Figma** - Design profissional
- **Adobe Photoshop** - Edição avançada

### Para Otimização:
- **TinyPNG** - Comprima imagens
- **ImageOptim** - Otimize sem perder qualidade
- **Play Console** - Preview da listagem

## 🌍 Localização

Para múltiplos países:
- Traduza todos os textos
- Crie screenshots localizados (recomendado)
- Adapte keywords para cada idioma
- Considere diferenças culturais
- Use tradutor profissional se possível

## ⚠️ Avisos Importantes

1. **Não mencione outras plataformas** (iOS, web, etc.)
2. **Não use preços nos screenshots** (podem mudar)
3. **Não mostre bugs ou placeholders**
4. **Não use marcas registradas sem permissão**
5. **Não faça promessas que o app não cumpre**
6. **Não use screenshots de versões antigas**
7. **Não inclua informações enganosas**
8. **Não use emojis excessivamente no título**

## 📊 Diferenças entre Play Store e App Store

| Aspecto | Play Store | App Store |
|---------|-----------|-----------|
| Screenshots mínimos | 2 | 3 |
| Feature graphic | Obrigatório | Não existe |
| Descrição curta | 80 caracteres | 30 caracteres (subtitle) |
| Título | 50 caracteres | 30 caracteres |
| Promo video | YouTube link | Upload direto |
| HTML na descrição | Sim (básico) | Não |

## 📞 Suporte

Se tiver dúvidas:
- [Play Console Help](https://support.google.com/googleplay/android-developer/)
- [Launch Checklist](https://developer.android.com/distribute/best-practices/launch/launch-checklist)
- [Material Design Guidelines](https://material.io/design)

---

**Última atualização**: Janeiro 2025
