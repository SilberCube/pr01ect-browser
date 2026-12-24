# Erzeugt formular.pdf fuer die Tests: ein Textfeld, ein Kaestchen, zwei Seiten
import os
from reportlab.pdfgen import canvas
c = canvas.Canvas(os.path.join(os.path.dirname(__file__), 'formular.pdf'), pagesize=(420, 595)); c.setFont('Helvetica', 20); c.drawString(40, 530, 'Zahnradberechnung im Maschinenbau')
c.acroForm.textfield(name='name', x=40, y=440, width=220, height=26, borderWidth=1); c.acroForm.checkbox(name='ja', x=40, y=400, size=20); c.showPage(); c.drawString(40, 500, 'Seite zwei'); c.save()
