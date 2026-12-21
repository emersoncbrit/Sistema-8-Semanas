"""Adiciona navegação e campos ao calendário já convertido em PDF."""
import sys
from pathlib import Path
import fitz


def go(page, rect, target):
    page.insert_link({'kind':fitz.LINK_GOTO,'from':fitz.Rect(rect),'page':target,'to':fitz.Point(0,0)})


def interactive(source,output):
    with fitz.open(source) as doc:
        count=len(doc)-1
        if count not in (8,12):
            raise ValueError('Confira a paginação após a conversão. Use uma página por semana.')
        doc.set_toc([[1,'Calendário de treinos',1]]+[[1,f'Semana {w}',w+1] for w in range(1,count+1)])
        for w,page in enumerate(doc):
            tables=page.find_tables().tables
            for rect in page.search_for('sistema-8-semanas.vercel.app'):
                page.insert_link({'kind':fitz.LINK_URI,'from':rect,'uri':'https://sistema-8-semanas.vercel.app/'})
            if w==0:
                for i,row in enumerate(tables[0].rows[1:count+1],1):
                    go(page,row.bbox,i)
                if count==8:
                    continue
            else:
                for rect in page.search_for(f'SISTEMA {count} SEMANAS'):
                    go(page,rect,0)
            diary=next(t for t in tables if t.col_count==(4 if w and count==12 else 5))
            values=diary.extract()
            for j,row in enumerate(diary.rows[1:],1):
                for i,box in enumerate(row.cells[1:],1):
                    if values[j][i] or (count==12 and w and i!=3):
                        continue
                    field=fitz.Widget()
                    field.field_type=fitz.PDF_WIDGET_TYPE_TEXT
                    field.field_name=f'semana_{w}_treino_{j}_exercicio_{i}'
                    field.field_label=f'{values[j][0]} - {values[0][i]}' + (' - 3 séries' if count==8 else '')
                    field.text_font='Helv'
                    field.text_fontsize=10
                    field.text_maxlen=16 if w else 7
                    field.text_color=[0.06,0.17,0.31]
                    field.rect=fitz.Rect(box)+(4,3,-4,-3)
                    field.border_width=0
                    page.add_widget(field)
        doc.save(output,deflate=True,garbage=3)


if __name__=='__main__':
    interactive(Path(sys.argv[1]),Path(sys.argv[2]))
