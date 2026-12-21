# Sistema 12 Semanas

[Aplicativo](https://sistema-8-semanas.vercel.app/) · [Android 2.0](android/Sistema-12-Semanas.apk) · [Calendário preenchível](public/Treinos-12-Semanas.pdf) · [Guia](DESCRICAO.md)

O plano de 12 semanas começa no dia da ativação. Para mudar do clássico, use **Ajustes → Plano de 12 semanas → Iniciar 12 semanas**. O seletor aparece no primeiro acesso de novos usuários. A data original do clássico continua valendo. As duas agendas têm progresso independente.

A programação em `trimestre.mjs` inclui força A e B, circuito C, boxe sem contato e sábado opcional. São 84 dias, três fases, 48 treinos principais e 24 dias de recuperação. As variações de parede e solo dispensam pesos, barras e móveis. A intensidade leve reduz séries e metas. O modo avançado usa a parte superior das faixas de repetições quando disponíveis. A câmera aparece nos movimentos já calibrados. Os demais têm registro manual ou cronômetro.

O plano clássico mantém os campos originais. `active12` seleciona o ciclo e `twelve` guarda o início, os ajustes, as avaliações de desempenho e os registros por dia. O reinício de um trimestre concluído mantém seu histórico na exportação JSON. Fotos e medidas usam chaves próprias de ciclo e permanecem fora de `workouts`. A função de lembretes lê o plano ativo e exclui os sábados opcionais. A migração de lembretes pressupõe que o esquema de `push.sql` já exista.

Execute `npm test` para testar o calendário e os cálculos. Com o build disponível em localhost:8077, `node quarter-browser.mjs` testa o ciclo, a retomada e os cronômetros. `node account-test.mjs` testa a troca de planos em uma conta simulada. Veja [o gerador de calendários](scripts/calendario/README.md) para personalizar o PDF.

## Vercel
Importe a branch main na raiz do projeto com o preset Vite e Node 22.12 ou superior. O vercel.json define npm run build e a saída dist. A pasta docs é a cópia estática para GitHub Pages. Nenhum segredo é necessário na Vercel. Use apenas a chave publicável já incluída. No Supabase, configure Authentication → URL Configuration → Site URL com o endereço HTTPS definitivo para o retorno da confirmação de e-mail.

## Câmera e batalha no plano clássico
Ative Modo batalha em Hoje. Toque em Começar treino e depois Usar câmera. Permita a câmera frontal no navegador, com o celular apoiado e o corpo inteiro visível de lado. Para o anjo reverso e o Superman, use ângulo elevado e mantenha braços e tronco visíveis. Use o modo manual se não houver posição segura para o aparelho. O processamento é local com o MediaPipe. O primeiro uso baixa o detector e o modelo (cerca de 15 MB). Não há gravação nem transmissão do vídeo. Use Ajustar manualmente para revisar e Feito para confirmar. A câmera desliga ao sair. Os pontos estimam os movimentos, não atestam técnica. O contador é limitado à meta da série. Cada repetição ou segundo de prancha reduz um ponto do inimigo. Em modo manual, a barra acompanha o valor digitado. O modo de batalha não modifica a meta. O radar inclui pernas e separa as flexões dos agachamentos, com escala de 300 para cada.

Testes adicionais: node tracking-test.mjs para movimentos sintéticos e node camera-test.mjs para uma câmera simulada em Chromium com o build servido em localhost:8077. Após publicar, valide permissões e desempenho em celulares reais.
React, Tailwind, Vite e Supabase Auth. Node 22.12 ou posterior. Use npm ci, npm run dev e npm run build. A compilação gera dist/index.html. Para testar, sirva dist em localhost:8077 e execute node test.mjs, node estados.mjs, node resize.mjs e node account-test.mjs com Chromium em /usr/bin/chromium. O último teste simula o servidor de autenticação.

## Contas
O cadastro usa confirmação por e-mail. Antes da publicação defina Site URL no painel Authentication do Supabase para o endereço HTTPS final. Após confirmar, volte ao app e entre. O modo convidado mantém o treino local. O perfil de cada conta usa uma chave local diferente e sincroniza o plano e as séries por conta. O último envio vence, portanto evite editar em dois dispositivos simultaneamente. O modo convidado não é importado para a conta. Se a rede falhar, reabra no mesmo navegador para reenviar dados pendentes.

Por padrão, fotos e medidas permanecem no navegador, inclusive após sair. A sincronização privada é opcional. Evite dispositivos compartilhados. A exportação JSON inclui as fotos locais. Exporte antes de iniciar novo ciclo. O código usa apenas a chave publicável. schema.sql já foi aplicado ao projeto de São Paulo com políticas por proprietário. Nunca inclua senhas, chaves de serviço ou exportações pessoais no Git.

## Treino clássico
Quatro exercícios sem equipamentos. Os valores padrão dos testes opcionais são 6, 8, 10 e 15 segundos para o último. As metas são editáveis. Descanso preserva a sequência. Radar normalizado por 300 flexões, 300 agachamentos, 300 de costas, 1800 segundos de prancha, 40 treinos e melhor sequência de 56 dias. Esses valores são apenas escalas visuais. Veja public/exercicios/README.md para mídia alternativa.

## V8 · Instalação e lembretes
Para publicar, em Settings → Pages selecione Deploy from a branch → main → /docs → Save. Após a publicação, abra https://emersoncbrit.github.io/Sistema-8-Semanas/ em HTTPS. No iOS 16.4 ou superior, use Safari → Compartilhar → Adicionar à Tela de Início e abra pelo ícone. No Android, use o menu Instalar aplicativo do Chrome ou Ajustes no app. Após o primeiro acesso online, o service worker mantém uma cópia da interface offline. O login e a sincronização dependem de rede.

Para lembretes, entre na conta, abra Ajustes, defina o horário e toque em Ativar notificações. Autorize o navegador. O dispositivo registra o endereço de entrega, horário e fuso. Ao viajar, atualize o horário. Desative no mesmo aparelho antes de trocar de conta. O servidor ignora descansos e treinos já sincronizados como concluídos. O sistema operacional pode atrasar ou silenciar alertas. Não há envio de fotos ou medidas. O alerta de ativação é local.

O projeto Supabase já recebeu push.sql e a função training-push. A função entrega a chave pública por GET. O POST de agendamento requer o token de serviço específico gerado no Vault. As chaves privadas não fazem parte do repositório. Para outro ambiente, adapte a URL em push.sql, use o projeto correto no config.js e publique a função com autenticação interna. Configure o endereço de confirmação de e-mail no Supabase Auth para o site definitivo.

Para atualizar o Pages, execute npm run build e copie dist para docs antes do commit. Execute node pwa-test.mjs com dist servido em localhost:8077 para testar a interface offline e um evento push sintético.

[Descrição dos planos](DESCRICAO.md)

V10 · Para testar a preservação dos dados entre versões, rode node update-test.mjs com o histórico Git completo e dist servido em localhost:8077. O teste usa um perfil temporário do Chromium.
V11 · Rode node quiz-test.mjs para testar quiz, reabertura e comparação final com respostas parciais.

### Fotos e medidas privadas
Aplique a migração em supabase/migrations em novos projetos. A tabela private_progress usa RLS por proprietário e guarda um registro por conta, com JPEG compacto em base64, medidas e comparativos em JSONB (limite de 8 MB). Não usa buckets públicos. A sincronização é opcional por dispositivo em Ajustes. Ative na conta de origem e aguarde a confirmação antes de ativar no destino. O modo convidado é independente. O app verifica a revisão antes de substituir o registro. Se os ciclos forem diferentes, exporte as cópias antes de reconciliar os dados.

A sincronização ocorre ao abrir o app, ao editar, ao voltar à rede e em Sincronizar agora. Excluir uma foto com sincronização ativa remove a foto da cópia sincronizada. Pausar conserva a cópia na nuvem. Sair mantém o cache local. Não use em dispositivos compartilhados.
