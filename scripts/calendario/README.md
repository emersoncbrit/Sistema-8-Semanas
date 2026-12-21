# Calendário de treinos em casa

O gerador detecta o plano ativo no arquivo de **Ajustes → Exportar dados**. No ciclo de 12 semanas, o documento traz 13 páginas com os 84 dias, as metas por fase, o estado de cada sessão e as avaliações registradas. As metas usam o nível e o descanso salvos no início do treino ou, se ainda não tiver sido iniciado, os ajustes atuais. O PDF disponível dentro do app em Ajustes é o modelo padrão sem dados pessoais, de segunda a domingo.

Para criar o modelo sem datas, use `--modelo-12` no lugar do caminho do JSON. A versão com datas segue o dia de ativação da pessoa.

No ciclo clássico, o gerador lê um arquivo de **Ajustes → Exportar dados** e cria um documento pessoal de 9 páginas, com os 56 dias do ciclo. Usa a função `meta` do aplicativo, as variações de exercício, a pausa, as avaliações e os dias de descanso do plano salvo. A primeira tabela de cada semana mostra as metas. A segunda preserva os registros disponíveis. Os totais representam o calendário completo, incluindo metas em aberto mesmo em datas passadas. O app pode recalcular as metas após novos registros.

## Gerar localmente

Use Node.js 20 ou mais recente com as dependências do projeto instaladas (`npm ci`), Python 3.10 ou mais recente, a fonte Open Sans e LibreOffice. Execute os comandos abaixo na raiz do repositório. Substitua o caminho do JSON pelo arquivo exportado. O diretório de saída fica fora do repositório.

```sh
python -m pip install python-docx 'PyMuPDF>=1.24'
destino="$HOME/treinos-privados"
mkdir -p "$destino/base"
python scripts/calendario/documento.py "$HOME/Downloads/treino.json" "$destino/Calendario.docx"
soffice --headless --convert-to pdf --outdir "$destino/base" "$destino/Calendario.docx"
python scripts/calendario/preencher.py "$destino/base/Calendario.pdf" "$destino/Calendario.pdf"
```

O PDF aceita registros nas células vazias. O preenchimento fica no próprio arquivo. Se o leitor não salvar formulários, abra a versão Word. O processo roda localmente e mantém o app e o banco inalterados.

O JSON pode conter fotos e medidas. Guarde o arquivo e os documentos gerados em uma pasta privada. O gerador de calendário só inclui dados do treino.
