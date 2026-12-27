# 15% · Diário alimentar

A raiz online abre o diário. Os treinos continuam em `/?treinos=1`. Abra **Ajustes → 15% · Diário alimentar** em qualquer ciclo, ou acesse `/15/` com a barra final no site publicado. Para instalar, abra esse endereço em uma aba do navegador e use a opção de adicionar à tela inicial. No iPhone, use o menu Compartilhar. O primeiro carregamento precisa de internet. 

## Conta e dados

O acesso exige uma sessão do Supabase. Sem internet, é preciso ter uma sessão válida já aberta neste dispositivo. O diário e os treinos compartilham a autenticação, mas os treinos ficam fora do fluxo alimentar. Para importar registros antigos do modo visitante, abra Perfil → Conta e dados depois de entrar. A importação exige confirmação e substitui o diário atual. Exporte uma cópia antes de importar.

O diário sincroniza os registros da conta ao salvar, reconectar e voltar ao app. Quando duas cópias divergem, abra Perfil, exporte o conteúdo local antes de escolher a versão remota e reconcilie os dados. A limpeza do diário mantém uma referência de versão vazia para impedir a restauração acidental por clientes antigos. Excluir a conta exige senha e confirmação e também remove treinos, fotos, medidas e inscrições vinculadas à conta na nuvem. Cópias exportadas, dados de visitante e caches em outros dispositivos devem ser limpos separadamente.

O armazenamento local, incluindo dados de saúde opcionais e arquivos JSON, não tem criptografia adicional. Use um aparelho privado. Na prévia privada, o login compartilha a conta, mas é preciso entrar separadamente em cada domínio. Para recuperação, use a Vercel e configure no Supabase Auth a URL de retorno https://sistema-8-semanas.vercel.app/15/ e o envio de e-mails.

Os nomes dos alimentos foram adaptados da [TACO, 4ª edição](https://nepa.unicamp.br/wp-content/uploads/sites/27/2023/10/taco_4_edicao_ampliada_e_revisada.pdf). Os valores por 100 g vêm da TACO (traços arredondados a zero). Para leite integral, usamos a [referência Italac por 100 ml](https://ean.blendo.com.br/eite-longa-vida/7898080640017-1). Medidas caseiras só entram na soma quando o usuário informa o equivalente total. O resumo exclui refeições puladas. Não há indicação de porções, diagnóstico, cálculo corporal ou filtro automático de alergias.

## Teste

Na raiz, após instalar as dependências e o navegador do Playwright, rode `node preparo-diario.mjs public/15`, depois `python -m http.server 8173 -d public` e em outro terminal `node diario-test.mjs` e `node diario-account-test.mjs` (conta simulada). Para testar a compilação use `npm run build` e sirva dist no lugar de public. O build copia a distribuição UMD do SDK instalado para dist/15. Ao mudar seus arquivos atualize a versão do cache em sw.js.

## Lembretes

A versão publicada usa a função diario-push no Supabase e a tarefa diario15-reminders. A cada minuto o Postgres verifica o fuso de cada inscrição, descarta inscrições vencidas e só chama a função quando há uma entrega pendente. Os dados de autenticação do agendador e as chaves do Web Push ficam no Vault. Os lembretes não compartilham a fila do app de treinos.

Em Perfil → Lembretes, escolha horários e marque Receber com o app fechado. No iPhone, primeiro adicione o app à Tela de Início e abra pelo ícone. O botão de teste exibe uma notificação local. Para testar o percurso remoto, defina um horário alguns minutos à frente, salve com permissão e feche o app. As mensagens são genéricas por privacidade. O modo silencioso cancela o envio. Salve novamente ao mudar de fuso ou em até 90 dias para renovar. Sem push, avisos aparecem com a tela do diário aberta.

O endpoint da inscrição, a prova de controle da inscrição, o fuso, os horários e o controle de envio ficam na tabela protegida diario_devices. O serviço de notificações não recebe o conteúdo das refeições. É necessário acesso à internet para cancelar a inscrição no servidor. Limpar o navegador sem cancelar pode deixar o cadastro remoto até expirar. A pasta server15 contém uma alternativa local de desenvolvimento, sem uso em produção.

## Quiz e porções

Após autenticação, contas sem quiz concluído ou com versão antiga passam pela escolha do modo, preferências, horários, rotina, medidas opcionais, cuidados, favoritos e revisão antes de acessar o diário. Quem já respondeu pode editar em Perfil → Rever respostas do quiz. A data de revisão do plano não estima resultados médicos.

Em Plano, edite os alimentos e porções por refeição. Ao selecionar em Hoje um alimento com porção cadastrada para aquela refeição, o campo recebe essa porção se ainda não foi editado. Os favoritos do quiz e os alimentos frequentes dos últimos 14 registros diários aparecem como atalhos. O histórico não define quantidades. Alterações no registro do dia preservam o modelo do plano. Repetir ontem copia as porções e preserva quantidades já registradas hoje.

## Triagem e filtros

O cadastro exige declaração de maioridade. O quiz v5 exige idade autodeclarada de 18 anos ou mais e uma resposta à pergunta de cuidados, incluindo a opção de não informar. As verificações são feitas pela interface e não verificam identidade. Perfis anteriores passam novamente pelas etapas com suas respostas preservadas. A confirmação e o Plano mostram orientação profissional nas situações sinalizadas. Não há diagnóstico, ajuste de dieta por medidas ou validação clínica.

Os nove filtros ocultam itens identificados na lista, nos favoritos, nas sugestões e ao repetir refeições. O texto livre reconhece alguns nomes e não é um classificador de ingredientes. Os registros anteriores continuam visíveis e os filtros não garantem ausência de alérgenos. Verifique os rótulos e as condições de preparo.
