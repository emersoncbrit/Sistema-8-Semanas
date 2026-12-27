# 15% · Diário alimentar

A raiz online abre o diário. Os treinos continuam em `/?treinos=1`. Abra **Ajustes → 15% · Diário alimentar** em qualquer ciclo, ou acesse `/15/` com a barra final no site publicado. Para instalar, abra esse endereço em uma aba do navegador e use a opção de adicionar à tela inicial. No iPhone, use o menu Compartilhar. O primeiro carregamento precisa de internet. 

O diário é local e independente do login de treinos. Não há sincronização entre dispositivos ou isolamento entre contas de treino no mesmo perfil de navegador. Use um dispositivo privado. O perfil, as anotações e os registros são armazenados sem criptografia adicional. Apague em Perfil antes de compartilhar o dispositivo. Os nomes dos alimentos foram adaptados da [TACO, 4ª edição](https://nepa.unicamp.br/wp-content/uploads/sites/27/2023/10/taco_4_edicao_ampliada_e_revisada.pdf). Não há indicação de porções, diagnóstico, cálculo corporal ou filtro automático de alergias.

## Teste

Na raiz, após instalar as dependências e o navegador do Playwright, rode `python -m http.server 8173 -d public` e em outro terminal `node diario-test.mjs`. Para testar a compilação use `npm run build` e sirva dist no lugar de public. O diretório public/15 é copiado sem transformação. Ao mudar seus arquivos atualize a versão do cache em sw.js.

## Lembretes

A versão publicada usa a função diario-push no Supabase e a tarefa diario15-reminders. A cada minuto o Postgres verifica o fuso de cada inscrição, descarta inscrições vencidas e só chama a função quando há uma entrega pendente. Os dados de autenticação do agendador e as chaves do Web Push ficam no Vault. Os lembretes não compartilham a fila do app de treinos.

Em Perfil → Meus lembretes, escolha horários e marque Receber com o app fechado. No iPhone, primeiro adicione o app à Tela de Início e abra pelo ícone. O botão de teste exibe uma notificação local. Para testar o percurso remoto, defina um horário alguns minutos à frente, salve com permissão e feche o app. As mensagens são genéricas por privacidade. O modo silencioso cancela o envio. Salve novamente ao mudar de fuso ou em até 90 dias para renovar. Sem push, avisos aparecem com a tela do diário aberta.

O endpoint da inscrição, a prova de controle da inscrição, o fuso, os horários e o controle de envio ficam na tabela protegida diario_devices. Os registros do diário não são transmitidos. É necessário acesso à internet para cancelar a inscrição no servidor. Limpar o navegador sem cancelar pode deixar o cadastro remoto até expirar. A pasta server15 contém uma alternativa local de desenvolvimento, sem uso em produção.

## Quiz e porções

O primeiro acesso à nova versão oferece o quiz, inclusive a quem já tinha registros. Em Perfil, use Refazer quiz inicial para mudar o foco, o modo ou a data de revisão. O contador informa quando revisar o plano. Não estima composição corporal ou resultados médicos.

Em Plano, edite os alimentos e porções por refeição. O modo Plano do nutricionista preenche o editor de uma refeição vazia de hoje. Confirme para registrar. Em Diário livre, use o botão Usar porções do plano quando quiser. Alterações no registro do dia preservam o modelo do plano. Repetir ontem copia as porções e preserva quantidades já registradas hoje.
