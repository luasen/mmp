# Integração Google AdMob Rewarded Ads — Moeda Max Play 📱

Este diretório contém a estrutura de arquivos prontos e códigos necessários para configurar e compilar o aplicativo nativo Android do **Moeda Max Play** integrado com **Google AdMob Rewarded Ads** e sincronização automática em tempo real com o **Google Firebase Firestore**.

---

## 📂 Visão Geral da Estrutura de Arquivos Criados

1. **`build.gradle.kts`** (`/android/app/build.gradle.kts`)
   - Declaração de dependências do Google Mobile Ads SDK atualizado (`com.google.android.gms:play-services-ads:23.0.0`) e Firebase BOM.

2. **`AndroidManifest.xml`** (`/android/app/src/main/AndroidManifest.xml`)
   - Permissões de Internet e aceleração gráfica por hardware ativada.
   - ID de teste global do AdMob configurado: `ca-app-pub-3940256099942544~3347511713`.

3. **`AdMobRewardManager.kt`** (`/android/app/src/main/java/com/moedamax/play/AdMobRewardManager.kt`)
   - Gerenciador do ciclo de vida dos anúncios premiados (Inicialização, Pré-carregamento e Exibição).
   - ID do bloco de anúncio premiado de teste: `ca-app-pub-3940256099942544/5224354917`.
   - Implementação do `OnUserEarnedRewardListener` que incrementa automaticamente o saldo `coinsApproved` diretamente no Firestore em tempo real utilizando operadores de concorrência (`FieldValue.increment`).

4. **`MainActivity.kt`** (`/android/app/src/main/java/com/moedamax/play/MainActivity.kt`)
   - Atividade principal com suporte ao WebView híbrido para carregar seu aplicativo React/Vite.
   - Ponte JavaScript segura (`AndroidBridge`) que vincula o clique do botão na Web à chamada Kotlin interna do AdMob de forma 100% responsiva.

---

## 🌉 Como funciona a Ponte Web-para-Nativo (Hybrid WebApp)

Quando o usuário clica no botão **"Assistir Anúncio"** no aplicativo React:
1. O React detecta se existe o objeto nativo `window.AndroidBridge`.
2. Se estiver no app Android, chama `AndroidBridge.startRewardedAd(userId)`.
3. O Android Kotlin exibe o anúncio premiado em tela cheia de forma sobreposta.
4. Quando o vídeo termina, a classe `AdMobRewardManager`:
   - Concede as moedas diretamente no banco de dados Firestore do usuário.
   - Envia um sinal JavaScript de volta para o WebView para notificação visual imediata.
   - Graças aos listeners em tempo real (`onSnapshot`) já ativos na sua aplicação React, a interface do usuário se atualiza dinamicamente e exibe o novo saldo em segundos!
5. Se estiver no computador ou visualizador da Web padrão (fora do app nativo), o sistema roda o fluxo padrão de demonstração web sem quebrar as campanhas ou o checkout de transações.

---

## 🚀 Como Testar no Android Studio

1. Abra o seu projeto Android existente ou importe esta pasta `/android` no **Android Studio**.
2. Certifique-se de baixar seu arquivo `google-services.json` do painel do Firebase Console e colocá-lo no diretório `/android/app/google-services.json`.
3. Altere o endereço do WebView em `MainActivity.kt` de `https://moedamaxplay.web.app` para a URL do seu app publicado ou para o IP local do seu servidor Vite de desenvolvimento durante os testes.
4. Execute em um emulador ou dispositivo físico e clique em assistir anúncios!
