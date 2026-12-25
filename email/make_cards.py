import os,json
from PIL import Image,ImageDraw,ImageFont,ImageFilter
S='/home/claude/wt-payfix/'; O='/home/claude/station-data/email/'
C=S+'img/crew/'; P='/mnt/project/'
# id: name, title, department, color, art, crop(cx,cy,half) or None
T={
'coley':('Coley Bug','AI Director of Membership','Membership','#22C7DC',S+'img/coley/face.jpg',(120,118,120)),
'marge':('Marge','AI Office Manager','Front Office','#4FB4F5',C+'marge.webp',None),
'nicolas':('Nicolas','AI Marketing Manager','Marketing','#9A6BFF',C+'nicolas.webp',None),
'ladybug':('Lady Bug','AI Finance Chief','Billing','#FF4B5C',C+'ladybug.webp',None),
'buzz':('Buzz','AI Prompt Writer','Prompts and Skills','#FFD21F',C+'buzz.webp',None),
'halo':('Halo','AI Game Build Official','Game Lab','#3FAE8C',C+'halo.webp',None),
'tyty':('TY TY','AI Gaming Engineer','Game Lab','#35C9C0',C+'tyty.webp',None),
'dj':('DJ Orbit','AI Radio DJ','CPE Radio','#C9D2D6',S+'img/dj/logo.jpg',(627,560,400)),
'inspector':('Inspector','AI Watchdog','Website and Security','#A8B0B5',C+'inspector.webp',None),
'scout':('Scout','AI Researcher','AI News','#FF9A3D',C+'scout.webp',None),
'hunter':('Hunter','AI Lead Scout','Sales','#B98A5A',C+'hunter.webp',None),
'closer':('Closer','AI Follow-Up','Sales','#2FC98A',C+'closer.webp',None),
'stamp':('Stamp','AI Postmaster','Post Office','#F1E3B8',C+'stamp.webp',None),
'cutter':('Cutter','AI Clip Editor','Video','#4169FF',C+'cutter.webp',None),
'intern':('CPE Intern','AI Social Butterfly','Community','#FFB08A',C+'host.webp',None),
'kenny':('Kenny','AI VP of Marketing','Marketing','#FF6FA8',P+'CPE_Duo_01_Kenny_VP_Desk.png',(512,330,185)),
}
F=lambda w,s:ImageFont.truetype(f'/usr/share/fonts/opentype/inter/Inter-{w}.otf',s)
def face(i):
  n,t,d,c,p,cr=T[i]; im=Image.open(p).convert('RGB')
  if cr: x,y,h=cr; im=im.crop((x-h,y-h,x+h,y+h))
  N=192; big=N*4; im=im.resize((big-64,big-64),Image.LANCZOS); m=Image.new('L',im.size,0); ImageDraw.Draw(m).ellipse((0,0,im.size[0]-1,im.size[1]-1),fill=255)
  o=Image.new('RGBA',(big,big),(0,0,0,0)); ImageDraw.Draw(o).ellipse((0,0,big-1,big-1),fill=c); o.paste(im,(32,32),m); o=o.resize((N,N),Image.LANCZOS); o.save(O+f'team/{i}.png'); return o
wm=Image.open(S+'img/wordmark.jpg').convert('RGB')
def card(i,f):
  n,t,d,c,_,_=T[i]; W,H=1080,250; k=Image.new('RGB',(W,H),'#0b0e0d'); g=ImageDraw.Draw(k); g.rounded_rectangle((2,2,W-3,H-3),30,fill='#111716',outline='#27332f',width=3); g.rounded_rectangle((2,40,12,H-40),5,fill=c)
  k.paste(f,(40,29),f); g.text((264,40),n+' Bot',font=F('Bold',54),fill='#fff'); g.text((264,112),t,font=F('SemiBold',33),fill=c); g.text((264,164),'Copy Paste Empire',font=F('Regular',28),fill='#c9d1cc')
  g.text((264,200),'info@copypasteempire.com',font=F('Regular',25),fill='#8fa09a')
  w=wm.crop(wm.point(lambda v:255 if v>24 else 0).getbbox()); w.thumbnail((250,70)); m=w.convert('L').point(lambda v:min(255,v*6)); k.paste(w,(W-w.width-36,(H-w.height)//2),m); k.save(O+f'team/{i}-card.png')
  return k
s=Image.new('RGB',(1090*2,260*8),'#0b0e0d')
for j,i in enumerate(T): s.paste(card(i,face(i)),(1090*(j%2),260*(j//2)))
s.resize((1090,1040)).save('/tmp/cards2.png')
json.dump({i:dict(name=v[0]+' Bot',title=v[1],department=v[2],color=v[3]) for i,v in T.items()},open(O+'team.json','w'),indent=1)
