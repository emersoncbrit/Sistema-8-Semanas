# Sistema 12 Semanas para Android

Abra Sistema-12-Semanas.apk no Android 7 ou posterior. Use um navegador atualizado compatível com Trusted Web Activity, como o Chrome. A primeira abertura requer internet. A versão do conteúdo é a publicada em https://sistema-8-semanas.vercel.app/. O APK usa a sessão e o armazenamento do navegador escolhido. As notificações são gerenciadas pelo navegador. Os treinos usam registro manual e cronômetro. A barra de endereço pode aparecer se o navegador não validar o domínio ou não suportar TWA.

O certificado de assinatura deve corresponder à impressão digital em public/.well-known/assetlinks.json. Publique a pasta dist com esse arquivo acessível por HTTPS, sem redirecionamento. A chave privada fica fora do Git. Para uma atualização do APK use a mesma chave e aumente versionCode no manifesto.

Para compilar em Debian com JDK 21, curl, zip, unzip e Android SDK 35 com Build Tools 35.0.0, defina ANDROID_HOME e S8_SIGNING_DIR (caminho absoluto da pasta privada com release.p12, alias sistema8, e password). Execute ./android/build.sh. Os componentes de comunicação Custom Tabs vêm de AndroidX Browser 1.8.0, licença Apache 2.0.
