# 15% · Diário alimentar

Abra **Ajustes → 15% · Diário alimentar** em qualquer ciclo, ou acesse `/15/` com a barra final no site publicado. Para instalar, abra esse endereço em uma aba do navegador e use a opção de adicionar à tela inicial. No iPhone, use o menu Compartilhar. O primeiro carregamento precisa de internet. Os treinos continuam no endereço original.

O diário é local e independente do login de treinos. Não há sincronização entre dispositivos ou isolamento entre contas de treino no mesmo perfil de navegador. Use um dispositivo privado. O perfil, as anotações e os registros são armazenados sem criptografia adicional. Apague em Perfil antes de compartilhar o dispositivo. Os nomes dos alimentos foram adaptados da [TACO, 4ª edição](https://nepa.unicamp.br/wp-content/uploads/sites/27/2023/10/taco_4_edicao_ampliada_e_revisada.pdf). Não há indicação de porções, diagnóstico, cálculo corporal ou filtro automático de alergias.

## Teste

Na raiz, após instalar as dependências e o navegador do Playwright, rode `python -m http.server 8173 -d public` e em outro terminal `node diario-test.mjs`. Para testar a compilação use `npm run build` e sirva dist no lugar de public. O diretório public/15 é copiado sem transformação. Ao mudar seus arquivos atualize a versão do cache em sw.js.

## Lembretes

Com o app visível, os avisos locais usam o relógio do aparelho. O envio com o app fechado requer HTTPS, permissão e um serviço persistente. O deploy estático da Vercel sozinho não executa esse processo.

1. Em server15 com Node 24, rode `npm install`, `node test.js` e gere as chaves uma vez com `npx web-push generate-vapid-keys`.
2. Configure no ambiente do processo VAPID_PUBLIC, VAPID_PRIVATE, CONTACT (mailto do operador), APP_ORIGIN (origem HTTPS sem barra final) e DB_PATH (arquivo SQLite privado, persistente e fora do site). Não inclua segredos no Git ou no frontend.
3. Inicie uma instância com `npm start`. Encaminhe /15/api/* na mesma origem ao processo em 127.0.0.1 na porta 8787, preservando o caminho. Limite requisições por IP e tamanho no proxy. Não registre corpos de pedidos. O serviço aceita endpoints de Google, Mozilla e Apple. Valide a entrega em aparelho real antes da publicação.
4. Para renovar a inscrição ou mudar de fuso, salve os lembretes novamente. A inscrição, fuso e horários expiram em 90 dias. Pausar ou excluir online solicita remoção imediata. Se o navegador perder os dados, a inscrição remota pode persistir até expirar. O texto enviado é genérico para preservar a privacidade na tela bloqueada.
