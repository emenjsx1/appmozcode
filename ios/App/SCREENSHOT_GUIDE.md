# Guia para Criação de Screenshots

## 📸 Como Capturar Screenshots

### Método 1: Usando o Simulador do Xcode

1. **Abra o projeto no Xcode**
   ```bash
   open ios/App/App.xcworkspace
   ```

2. **Selecione o dispositivo desejado**
   - iPhone 14 Pro Max (6.7")
   - iPhone 11 Pro Max (6.5")
   - iPad Pro 12.9"

3. **Execute o app**
   - Cmd + R ou clique no botão Play

4. **Navegue até a tela desejada**

5. **Capture o screenshot**
   - Cmd + S (salva na área de trabalho)
   - Ou: File > New Screen Shot

### Método 2: Usando Fastlane Snapshot (Automatizado)

```bash
# Instalar Fastlane
sudo gem install fastlane

# Configurar snapshot
fastlane snapshot init

# Capturar screenshots
fastlane snapshot
```

### Método 3: Dispositivo Real

1. Conecte o iPhone/iPad
2. Execute o app no dispositivo
3. Pressione Volume Up + Power Button
4. Transfira as imagens para o Mac via AirDrop ou cabo

## 🎨 Screenshots Recomendados

### 1. Tela Inicial / Home (Obrigatório)
**O que mostrar:**
- Logo do app
- Navegação principal
- Produtos em destaque
- Categorias principais

**Texto sugerido:**
"Descubra milhares de produtos digitais"

### 2. Navegação de Produtos (Obrigatório)
**O que mostrar:**
- Lista de produtos
- Filtros e busca
- Categorias
- Preços e avaliações

**Texto sugerido:**
"Encontre exatamente o que você precisa"

### 3. Detalhes do Produto (Obrigatório)
**O que mostrar:**
- Imagem do produto
- Descrição completa
- Preço e botão de compra
- Avaliações de usuários

**Texto sugerido:**
"Informações detalhadas de cada produto"

### 4. Carrinho de Compras
**O que mostrar:**
- Produtos no carrinho
- Total da compra
- Botão de checkout

**Texto sugerido:**
"Checkout rápido e seguro"

### 5. Perfil do Usuário
**O que mostrar:**
- Informações do usuário
- Histórico de pedidos
- Configurações
- Favoritos

**Texto sugerido:**
"Gerencie suas compras e preferências"

### 6. Modo Escuro (Opcional)
**O que mostrar:**
- Qualquer tela em modo escuro
- Contraste e legibilidade

**Texto sugerido:**
"Interface adaptável ao seu estilo"

## 📐 Especificações Técnicas

### Tamanhos Necessários

| Dispositivo | Resolução | Orientação |
|------------|-----------|------------|
| iPhone 6.7" | 1290 x 2796 | Portrait |
| iPhone 6.5" | 1242 x 2688 | Portrait |
| iPhone 5.5" | 1242 x 2208 | Portrait |
| iPad Pro 12.9" | 2048 x 2732 | Portrait |

### Formato
- **Tipo**: PNG ou JPEG
- **Qualidade**: Máxima (sem compressão visível)
- **Cor**: RGB (não CMYK)
- **Transparência**: Não permitida

## 🎨 Design de Screenshots Promocionais

### Ferramentas Recomendadas

1. **Figma** (Gratuito)
   - Template: [App Store Screenshot Template](https://www.figma.com/community)
   - Adicione device frames
   - Adicione texto descritivo
   - Exporte em alta resolução

2. **Sketch** (Pago)
   - Plugins para device frames
   - Símbolos reutilizáveis

3. **Canva** (Freemium)
   - Templates prontos
   - Fácil de usar
   - Exportação em alta qualidade

### Elementos de Design

**Device Frame:**
- Use frames oficiais da Apple
- Mantenha proporções corretas
- Não distorça a imagem

**Texto Descritivo:**
- Fonte legível (mínimo 24pt)
- Alto contraste com fundo
- Máximo 2-3 linhas por screenshot
- Alinhamento consistente

**Cores:**
- Use a paleta de cores do app
- Mantenha consistência visual
- Evite cores muito vibrantes que cansam

**Composição:**
- Regra dos terços
- Espaço em branco adequado
- Hierarquia visual clara

## 📝 Template de Texto para Screenshots

### Screenshot 1 - Home
```
Título: "Descubra Produtos Digitais"
Subtítulo: "Milhares de opções em um só lugar"
```

### Screenshot 2 - Busca
```
Título: "Encontre Rapidamente"
Subtítulo: "Busca inteligente e filtros avançados"
```

### Screenshot 3 - Produto
```
Título: "Informações Completas"
Subtítulo: "Tudo que você precisa saber antes de comprar"
```

### Screenshot 4 - Carrinho
```
Título: "Checkout Seguro"
Subtítulo: "Compre com confiança e receba instantaneamente"
```

### Screenshot 5 - Perfil
```
Título: "Seu Espaço Pessoal"
Subtítulo: "Gerencie compras, favoritos e muito mais"
```

## 🔧 Pós-Processamento

### Otimização de Imagens

```bash
# Usando ImageOptim (Mac)
# Arraste as imagens para o app

# Ou usando linha de comando
pngquant --quality=90-100 screenshot.png
```

### Verificação de Qualidade

Antes de fazer upload, verifique:
- [ ] Resolução correta
- [ ] Sem pixelização
- [ ] Texto legível
- [ ] Cores corretas
- [ ] Sem informações sensíveis
- [ ] Sem bugs visíveis
- [ ] Sem placeholders
- [ ] Marca d'água removida (se houver)

## 📤 Upload para App Store Connect

1. Acesse [App Store Connect](https://appstoreconnect.apple.com)
2. Selecione seu app
3. Vá para "App Store" > "Screenshots"
4. Arraste e solte as imagens
5. Organize a ordem
6. Adicione legendas (opcional)
7. Salve as alterações

## 💡 Dicas Profissionais

### Do's ✅
- Use imagens reais do app
- Mostre o app em uso
- Destaque features únicas
- Mantenha consistência visual
- Use texto mínimo e impactante
- Teste em diferentes tamanhos
- Peça feedback antes de publicar

### Don'ts ❌
- Não use mockups genéricos
- Não mostre outras plataformas
- Não use preços (podem mudar)
- Não mostre bugs
- Não use muito texto
- Não distorça proporções
- Não use imagens de baixa qualidade

## 🎬 App Preview Video (Opcional)

### Especificações
- **Duração**: 15-30 segundos
- **Formato**: .mov, .m4v, .mp4
- **Resolução**: Mesma dos screenshots
- **Orientação**: Portrait
- **Tamanho**: Máximo 500 MB

### Estrutura Sugerida
1. **0-3s**: Logo e nome do app
2. **3-10s**: Feature principal em ação
3. **10-20s**: Outras features importantes
4. **20-25s**: Call to action
5. **25-30s**: Logo final

### Ferramentas
- **QuickTime**: Grave a tela
- **iMovie**: Edição básica
- **Final Cut Pro**: Edição profissional
- **Adobe Premiere**: Edição profissional

## 📊 Checklist Final

Antes de submeter:
- [ ] 3-10 screenshots para iPhone 6.7"
- [ ] 3-10 screenshots para iPhone 6.5"
- [ ] 3-10 screenshots para iPad Pro 12.9"
- [ ] Todas as imagens em alta resolução
- [ ] Texto legível e sem erros
- [ ] Cores consistentes
- [ ] Sem informações sensíveis
- [ ] Ordem lógica das screenshots
- [ ] Preview video (se aplicável)
- [ ] Testado em diferentes dispositivos

## 🆘 Problemas Comuns

### "Screenshot rejeitado - resolução incorreta"
**Solução**: Verifique as dimensões exatas. Use ferramentas como Preview (Mac) para confirmar.

### "Screenshot rejeitado - conteúdo inadequado"
**Solução**: Remova qualquer conteúdo que viole as diretrizes da Apple.

### "Screenshot rejeitado - não representa o app"
**Solução**: Use apenas imagens reais do app, não mockups ou designs conceituais.

### "Texto ilegível"
**Solução**: Aumente o tamanho da fonte ou melhore o contraste.

---

**Última atualização**: Janeiro 2025
