"""Gera um calendário privado usando o JSON exportado em Ajustes."""
from datetime import date
from io import BytesIO
import json
from pathlib import Path
import subprocess
import sys

import fitz
from docx import Document
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.shared import Pt, RGBColor
from docx.enum.text import WD_ALIGN_PARAGRAPH as Align, WD_TAB_ALIGNMENT
from docx.enum.table import WD_TABLE_ALIGNMENT, WD_CELL_VERTICAL_ALIGNMENT, WD_ROW_HEIGHT_RULE

ROOT = Path(__file__).resolve().parent
BLUE, NAVY, INK, MUTED = '006B94', '102F50', '12263B', '435971'
PALE, GRAY, WHITE, LINE = 'E0F3FB', 'F0F4F7', 'FFFFFF', 'C9D8E2'
MONTHS = 'janeiro fevereiro março abril maio junho julho agosto setembro outubro novembro dezembro'.split()
DOW = ['seg', 'ter', 'qua', 'qui', 'sex', 'sáb', 'dom']
WIDTH = 523
FONT = 'Open Sans'
CENTER = Align.CENTER
WEEKNOTES = [
    ('O primeiro treino', 'Compare a meta com o que conseguiu fazer em cada série. Use a quantidade registrada no aplicativo para acompanhar seu progresso.'),
    ('Ajuste de dificuldade', 'Ao terminar cada exercício, avalie o esforço no app. A resposta pode mudar a meta da semana seguinte.'),
    ('Qualidade das séries', 'Ao concluir o treino, registre se manteve a técnica nas 12 séries. Pare se sentir dor e descanse se precisar.'),
    ('Semana de recuperação', 'O plano usa 50 repetições no total e reduz a duração da prancha. Mantenha as pausas mesmo com a redução.'),
    ('Retomada após a recuperação', 'O sistema retoma a progressão a partir da semana anterior. Se você refez o teste, confira a nova meta em Hoje.'),
    ('Pausas e recuperação', 'Se precisar de mais tempo entre séries, ajuste a pausa em Ajustes. Registre como se sentiu ao concluir a sessão.'),
    ('Preparação para a reavaliação', 'Anote as repetições e o tempo de cada série. Para comparar os testes, mantenha a mesma variação de cada exercício.'),
    ('Reavaliação do ciclo', 'Ao concluir o ciclo, abra Hoje e toque em Refazer teste. Compare os resultados com o quiz inicial. Antes de iniciar outro ciclo, exporte seu histórico em Ajustes.'),
]


def elem(tag, **attrs):
    e = OxmlElement('w:' + tag)
    for k, v in attrs.items():
        e.set(qn('w:' + k), str(v))
    return e


def text(p, value, size=11, color=INK, bold=False):
    r = p.add_run(value)
    r.font.name = FONT
    r.font.size = Pt(size)
    r.font.bold = bold
    r.font.color.rgb = RGBColor.from_string(color)
    return r


def layout(p, align=Align.LEFT, before=0, after=0, leading=None):
    p.alignment = align
    f = p.paragraph_format
    f.space_before, f.space_after = Pt(before), Pt(after)
    f.line_spacing = Pt(leading) if leading else 1.0
    f.widow_control = False
    return p


def paragraph(doc, value, size=11, color=INK, bold=False, before=0, after=0, style=None, leading=None):
    p = layout(doc.add_paragraph(style=style), before=before, after=after, leading=leading)
    text(p, value, size, color, bold)
    return p


def heading(doc, title, before=14):
    return paragraph(doc, title, 14, NAVY, True, before, 5, 'Heading 2')


def table(doc, widths, heights, grid=True):
    assert sum(widths) == WIDTH
    t = doc.add_table(rows=len(heights), cols=len(widths))
    t.alignment = WD_TABLE_ALIGNMENT.CENTER
    t.autofit = False
    prop = t._tbl.tblPr
    borders = elem('tblBorders')
    for part in ('top','bottom','left','right','insideH','insideV'):
        borders.append(elem(part, val='single' if grid or part=='insideH' else 'nil', sz=5, color=LINE))
    prop.append(borders)
    pad = elem('tblCellMar')
    for side in ['left','right','top','bottom']:
        pad.append(elem(side, w=50 if side in ['left','right'] else 0,type='dxa'))
    prop.append(pad)
    for col,width in zip(t.columns,widths):
        col.width = Pt(width)
    for row,height in zip(t.rows,heights):
        row.height, row.height_rule = Pt(height), WD_ROW_HEIGHT_RULE.EXACTLY
        row._tr.get_or_add_trPr().append(elem('cantSplit'))
        for cell, width in zip(row.cells,widths):
            cell.width = Pt(width)
            cell.vertical_alignment = WD_CELL_VERTICAL_ALIGNMENT.CENTER
            layout(cell.paragraphs[0],CENTER)
    return t


def cell(c, value='', bg=WHITE, size=10.5, color=INK, bold=False):
    c._tc.get_or_add_tcPr().append(elem('shd',fill=bg))
    p = layout(c.paragraphs[0], CENTER)
    text(p,value,size,color,bold)
    return p


def header(t,labels):
    for c,label in zip(t.rows[0].cells,labels):
        cell(c,label,NAVY,9.5,WHITE,True)


def number(n):
    return f'{n:,}'.replace(',','.')


def duration(n):
    m,s = divmod(n,60)
    return f'{m} min {s:02} s' if m else f'{s} s'


def amounts(values):
    return [number(v) for v in values[:3]] + [duration(values[3])]


def day(d):
    return date.fromisoformat(d['date'])


def short(d):
    return day(d).strftime('%d/%m')


def week_dates(a,b):
    if a.month==b.month:
        return f'{a.day} a {b.day} de {MONTHS[b.month-1]} de {b.year}'
    left = f'{a.day} de {MONTHS[a.month-1]}' + (f' de {a.year}' if a.year!=b.year else '')
    return f'{left} a {b.day} de {MONTHS[b.month-1]} de {b.year}'


def get_data(path):
    if path=='--modelo-12':
        return json.loads(subprocess.check_output(['node',str(ROOT/'extrair.mjs'),path]))
    with open(path,'rb') as inp:
        return json.loads(subprocess.check_output(['node',str(ROOT/'extrair.mjs')],stdin=inp))


def setup(model):
    doc = Document()
    sec = doc.sections[0]
    sec.page_width,sec.page_height = Pt(595),Pt(842)
    sec.left_margin=sec.right_margin=Pt(36)
    sec.top_margin,sec.bottom_margin=Pt(65),Pt(53)
    sec.header_distance,sec.footer_distance=Pt(23),Pt(22)
    doc.core_properties.title='Calendário de treinos em casa'
    brand=f"Sistema {len(model['weeks'])} Semanas"
    doc.core_properties.author=brand
    for name in ['Normal','Title','Heading 1','Heading 2']:
        s = doc.styles[name]
        s.font.name = FONT
        s.font.size = Pt(11)
        prop = s._element.get_or_add_pPr()
        for x in prop.findall(qn('w:pBdr')):
            prop.remove(x)
    first,last=day(model['weeks'][0]['days'][0]),day(model['weeks'][-1]['days'][-1])
    p=layout(sec.header.paragraphs[0])
    p.style="Normal"
    p.paragraph_format.tab_stops.add_tab_stop(Pt(WIDTH-2),WD_TAB_ALIGNMENT.RIGHT)
    p.add_run().add_picture(str(ROOT.parent.parent/'public/icon-192.png'),width=Pt(18))
    text(p,'   '+brand.upper(),10,NAVY,True)
    text(p,'\t84 dias de treino e descanso' if model.get('blank') else f'\t{first:%d/%m/%Y}   a   {last:%d/%m/%Y}',10,BLUE,True)
    p=layout(sec.footer.paragraphs[0])
    p.style="Normal"
    p.paragraph_format.tab_stops.add_tab_stop(Pt(WIDTH-2),WD_TAB_ALIGNMENT.RIGHT)
    text(p,'sistema-8-semanas.vercel.app',9.5,BLUE,True)
    text(p,'\tCalendário de treino     /     ',9.5,MUTED)
    for field in ['PAGE','NUMPAGES']:
        if field=='NUMPAGES':
            text(p,' de ',9.5,MUTED)
        p._p.append(elem('fldSimple',instr=field))
    return doc


def overview(doc,m,labels):
    paragraph(doc,'Calendário de treinos em casa',26,'000000',True,after=6,style='Title')
    off={day(d).weekday() for week in m['weeks'] for d in week['days'] if d['rest']}
    dow=['segunda','terça','quarta','quinta','sexta','sábado','domingo']
    rest=' e '.join(dow[d] for d in sorted(off))
    schedule=f" ({rest})" if len(off)==2 else ""
    paragraph(doc,f"{m['count']} treinos e {56-m['count']} dias de descanso{schedule}. Complete as três séries de cada exercício antes de passar ao próximo. A pausa configurada é de {m['seconds']} segundos.",11,leading=16)
    heading(doc,'Totais por semana')
    done=m['done']
    complete='1 treino concluído' if done==1 else f'{done} treinos concluídos'
    count=m['count']-done
    pending='1 treino em aberto' if count==1 else f'{count} treinos em aberto'
    paragraph(doc,f"Os totais somam os registros de {complete} e as metas de {pending}. As avaliações de dificuldade podem mudar as próximas metas no app.",10.5,MUTED,after=8,leading=15)
    t=table(doc,[73,102,74,88,102,84],[25]+[24]*8+[27])
    header(t,['Semana','Período']+labels)
    for w,week in enumerate(m['weeks']):
        days=week['days']
        row=[str(w+1)+('  •  leve' if week['light'] else ''),short(days[0])+' a '+short(days[-1])]+amounts(week['total'])
        for j,(c,v) in enumerate(zip(t.rows[w+1].cells,row)):
            cell(c,v,PALE if week['light'] else (WHITE if w%2==0 else 'F6F9FB'),10,BLUE if j==0 else INK,j==0)
    for c,v in zip(t.rows[-1].cells,['Total','56 dias']+amounts(m['total'])):
        cell(c,v,NAVY,10,WHITE,True)
    heading(doc,'Ordem e técnica dos exercícios')
    guide=table(doc,[94,429],[50]*4,False)
    for i,move in enumerate(m['moves']):
        c1,c2=guide.rows[i].cells
        with fitz.open(stream=move['svg'].encode(),filetype='svg') as art:
            pix=art[0].get_pixmap(matrix=fitz.Matrix(3,3),alpha=True)
            p=c1.paragraphs[0]
            p.add_run().add_picture(BytesIO(pix.tobytes()),height=Pt(39))
        p=layout(c2.paragraphs[0])
        text(p,f"{i+1}.  {move['name']}",11,NAVY,True)
        text(p,'\n'+'. '.join(move['tips'])+'.',10,MUTED)
    a,b,c,d=m['refs']
    paragraph(doc,f'O plano distribui o total de cada exercício em três séries. A prancha usa o tempo de referência de {d} s. As semanas 4 e 8 são de recuperação.',10,MUTED,before=9,leading=14)
    paragraph(doc,'Confira as metas atualizadas na tela Hoje. Se sentir dor, pare o exercício.',10,BLUE,True,before=5,leading=14)


def weekly(doc,m,w,labels):
    week=m['weeks'][w]
    days=week['days']
    training=[d for d in days if not d['rest']]
    title=f'Semana {w+1}'
    h=paragraph(doc,title,24,NAVY,True,style='Heading 1',after=2)
    h.paragraph_format.page_break_before=True
    if week["light"]:
        text(h,"    RECUPERAÇÃO",11,BLUE,True)
    period=week_dates(day(days[0]),day(days[-1]))
    paragraph(doc,f"{period}    •    Dias {days[0]['day']:02} a {days[-1]['day']:02}",11,BLUE,True,after=10)
    paragraph(doc,f"Em negrito, veja quantas séries fazer e a meta de cada uma. Abaixo, veja o total do dia. Descanse {m['seconds']} segundos entre séries ou mais se precisar.",10.5,after=9,leading=15)
    t=table(doc,[36,74,56,79,83,105,90],[26]+[28 if d['rest'] else 43 for d in days])
    header(t,['Dia','Data','Treino']+labels)
    for j,d in enumerate(days):
        c=t.rows[j+1].cells
        bg=GRAY if d['rest'] else (WHITE if j%2==0 else 'F5FAFE')
        cell(c[0],f"{d['day']:02}",bg,10,MUTED,True)
        cell(c[1],DOW[day(d).weekday()]+' '+short(d),bg,10,INK,True)
        if d['rest']:
            cell(c[2].merge(c[-1]),'Descanso     •     Caminhada leve opcional',GRAY,10,MUTED,True)
            continue
        cell(c[2],f"{d['number']:02}",PALE,11,BLUE,True)
        for i,g in enumerate(d['goal']):
            split=f'3 × {g[0]}' if len(set(g))==1 else '+'.join(map(str,g))
            p=cell(c[3+i],split+(' s' if i==3 else ''),bg,10,NAVY,True)
            text(p,f'\n{sum(g)} '+('s' if i==3 else 'rep.'),9.5,MUTED)
    heading(doc,'Registro das séries',13)
    paragraph(doc,'Separe as três séries com barras (5 / 5 / 5). Para a prancha, anote os segundos.',10,MUTED,after=6,leading=14)
    diary=table(doc,[69,106,113,126,109],[24]+[29]*len(training))
    header(diary,['Data']+labels)
    for j,d in enumerate(training):
        cells=diary.rows[j+1].cells
        cell(cells[0],short(d),PALE if d['done'] else GRAY,10,NAVY,True)
        for i,sets in enumerate(d['sets']):
            cell(cells[i+1],' / '.join(map(str,sets)),PALE if d['done'] else WHITE,10,INK,True)
    label,note=WEEKNOTES[w]
    if w==0 and days[0]['done']:
        sums=amounts(days[0]['total'])
        note=f"Em {short(days[0])}, você registrou {sums[0]} flexões, {sums[1]} repetições de {labels[1]}, {sums[2]} agachamentos e {sums[3]} de prancha. A tabela superior mostra as metas originais."
    heading(doc,label,15)
    paragraph(doc,note,10.5,MUTED,leading=15)


def twelve_weeks(doc,model):
    weeks=model['weeks']
    blank=model['blank']
    paragraph(doc,'Plano de 12 semanas em casa',26,'000000',True,after=6,style='Title')
    paragraph(doc,'São 48 treinos principais em 84 dias. Faça três sessões de força e uma de boxe sem contato por semana. O sábado é opcional. Reserve a quarta para recuperação leve e o domingo para descansar.',11,leading=16)
    heading(doc,'Calendário das três fases')
    paragraph(doc,'Selecione uma semana no PDF para ver os exercícios e registrar o treino de cada dia.',10.5,MUTED,after=7)
    t=table(doc,[74,149,186,114],[24]+[24]*12)
    header(t,['Semana','Dias' if blank else 'Período','Fase','Concluídos'])
    for i,w in enumerate(weeks):
        ds=w['days']
        period=f"{ds[0]['day']} a {ds[-1]['day']}" if blank else short(ds[0])+' a '+short(ds[-1])
        total=sum(d['status']=='Concluído' and d['kind'] in ['a','b','c','boxing'] for d in ds)
        for j,v in enumerate([str(i+1),period,w['phase'],'___ / 4' if blank else f'{total} / 4']):
            cell(t.cell(i+1,j),v,PALE if j==0 else GRAY if i%2 else WHITE,10,BLUE if j==0 else INK,j==0)
    heading(doc,'Como usar o plano')
    paragraph(doc,'O plano padrão divide 50, 80 e 100 repetições por exercício nas três fases. Some os dois lados em movimentos unilaterais. A prancha e os intervalos usam tempo. Registre menos repetições se precisar e pare se sentir dor.',10.5,leading=15)
    heading(doc,'Avaliações opcionais')
    paragraph(doc,'Compare o mesmo movimento em cada avaliação. Registre apenas as repetições e os segundos que conseguiu manter com boa técnica.',10.5,MUTED,after=6,leading=15)
    t=table(doc,[183,85,85,85,85],[24,23,23,23])
    header(t,['Teste','Início','Semana 4','Semana 8','Semana 12'])
    for j,label in enumerate(['Flexões seguidas','Agachamentos em 1 min','Prancha em segundos']):
        cell(t.cell(j+1,0),label,PALE,10,NAVY,True)
        for k,stamp in enumerate([0,4,8,12]):
            values=model.get('checks',{}).get(str(stamp),[])
            cell(t.cell(j+1,k+1),str(values[j] or '') if j<len(values) else '')
    for w,week in enumerate(weeks):
        doc.add_page_break()
        ds=week['days']
        paragraph(doc,f"Semana {w+1}",24,NAVY,True,after=3,style='Heading 1')
        period=f"Dias {ds[0]['day']} a {ds[-1]['day']}" if blank else week_dates(day(ds[0]),day(ds[-1]))
        paragraph(doc,week['phase']+'   /   '+period,11,BLUE,True,after=10)
        t=table(doc,[88,132,197,106],[24]+[23]*7)
        header(t,['Dia','Sessão','Atividade','Meu registro'])
        for i,d in enumerate(ds):
            when=DOW[day(d).weekday()]+'  '+(str(d['day']) if blank else short(d))
            for j,v in enumerate([when,d['name'],d['target'],d['status']]):
                cell(t.cell(i+1,j),v,PALE if not j else GRAY if i%2 else WHITE,9.5,INK,j==0)
        aa,bb,cc=[next(d for d in ds if d['kind']==kind) for kind in ['a','b','c']]
        heading(doc,'Exercícios de força',10)
        paragraph(doc,'Aqueça por 5 min. Em A e B, termine as séries de cada exercício antes de trocar. Em C, faça uma série de cada exercício por volta e descanse 15 s entre os movimentos.',10.5,after=6,leading=15)
        t=table(doc,[174,175,174],[24]+[32]*7)
        header(t,['Força A','Força B','Circuito C'])
        for j,d in enumerate([aa,bb,cc]):
            for i in range(7):
                if i<len(d['exercises']):
                    name,qty=d['exercises'][i]
                    par=cell(t.cell(i+1,j),name,WHITE if i%2==0 else GRAY,9.5,NAVY,True)
                    text(par,'\n'+qty,9.5,BLUE)
                else:
                    cell(t.cell(i+1,j),f"Pausa de {max(60 if w<4 or j==2 else 45,d['pause'])} s\nentre "+('voltas' if j==2 else 'séries'),PALE,9.5,MUTED,True)
        tip=['Priorize a técnica e uma amplitude confortável.','No agachamento de A, desça em 3 segundos.','Desça devagar. Use uma perna por vez na elevação pélvica de B e na panturrilha de A apenas se estiver confortável.'][w//4]
        paragraph(doc,tip,10,MUTED,before=6,leading=14)
        heading(doc,'Boxe e sábado opcional',8)
        paragraph(doc,'Aqueça por 3 min. No boxe, alterne golpes no ar, esquivas, joelhadas, sprawl sem salto e corda imaginária com passos leves. Descanse 1 min entre os rounds.',10,leading=14)
        paragraph(doc,f"Se escolher Tabata, faça {week['tabata']} "+('ciclo' if week['tabata']==1 else 'ciclos')+" de 8 intervalos de 20 s de movimento e 10 s de pausa. Alterne agachamento, escalador, polichinelo sem salto e sprawl. Descanse 90 s entre ciclos.",10,before=4,leading=14)


def make_doc(m,path):
    doc=setup(m)
    if m.get('twelve'):
        twelve_weeks(doc,m)
        doc.save(path)
        return
    labels=['Flexões','Superman' if m['moves'][1]['id']==1 else 'Anjo reverso','Agachamento','Prancha']
    overview(doc,m,labels)
    for w in range(8):
        weekly(doc,m,w,labels)
    doc.save(path)


if __name__=='__main__':
    make_doc(get_data(sys.argv[1]),sys.argv[2])
