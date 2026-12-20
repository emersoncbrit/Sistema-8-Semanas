# Sistema 8 Semanas · V8
React, Tailwind, Vite e Supabase Auth. Node 22.12 ou posterior. Use npm ci, npm run dev e npm run build. A compilação gera dist/index.html. Para testar, sirva dist em localhost:8077 e execute node test.mjs, node estados.mjs, node resize.mjs e node account-test.mjs com Chromium em /usr/bin/chromium. O último teste simula o servidor de autenticação.

## Contas
O cadastro usa confirmação por e-mail. Antes da publicação defina Site URL no painel Authentication do Supabase para o endereço HTTPS final. Após confirmar, volte ao app e entre. O modo convidado mantém o treino local. O perfil de cada conta usa uma chave local diferente e sincroniza o plano e as séries por conta. O último envio vence, portanto evite editar em dois dispositivos simultaneamente. O modo convidado não é importado para a conta. Se a rede falhar, reabra no mesmo navegador para reenviar dados pendentes.

Fotos e medidas permanecem no navegador, inclusive após sair. Evite dispositivos compartilhados. A exportação JSON inclui as fotos locais. Exporte antes de iniciar novo ciclo. O código usa apenas a chave publicável. schema.sql já foi aplicado ao projeto de São Paulo com políticas por proprietário. Nunca inclua senhas, chaves de serviço ou exportações pessoais no Git.

## Treino
Quatro exercícios sem equipamentos. Os valores padrão dos testes opcionais são 6, 8, 10 e 15 segundos para o último. As metas são editáveis. Descanso preserva a sequência. Radar normalizado por 600 repetições combinadas de flexões e agachamentos, 300 de costas, 1800 segundos de prancha, 40 treinos e melhor sequência de 56 dias. Esses valores são apenas escalas visuais. Veja public/exercicios/README.md para mídia alternativa.

## V8 · Instalação e lembretes
Para publicar, em Settings → Pages selecione Deploy from a branch → main → /docs → Save. Após a publicação, abra https://emersoncbrit.github.io/Sistema-8-Semanas/ em HTTPS. No iOS 16.4 ou superior, use Safari → Compartilhar → Adicionar à Tela de Início e abra pelo ícone. No Android, use o menu Instalar aplicativo do Chrome ou Ajustes no app. Após o primeiro acesso online, o service worker mantém uma cópia da interface offline. O login e a sincronização dependem de rede.

Para lembretes, entre na conta, abra Ajustes, defina o horário e toque em Ativar notificações. Autorize o navegador. O dispositivo registra o endereço de entrega, horário e fuso. Ao viajar, atualize o horário. Desative no mesmo aparelho antes de trocar de conta. O servidor ignora descansos e treinos já sincronizados como concluídos. O sistema operacional pode atrasar ou silenciar alertas. Não há envio de fotos ou medidas. O alerta de ativação é local.

O projeto Supabase já recebeu push.sql e a função training-push. A função entrega a chave pública por GET. O POST de agendamento requer o token de serviço específico gerado no Vault. As chaves privadas não fazem parte do repositório. Para outro ambiente, adapte a URL em push.sql, use o projeto correto no config.js e publique a função com autenticação interna. Configure o endereço de confirmação de e-mail no Supabase Auth para o site definitivo.

Para atualizar o Pages, execute npm run build e copie dist para docs antes do commit. Execute node pwa-test.mjs com dist servido em localhost:8077 para testar a interface offline e um evento push sintético.
