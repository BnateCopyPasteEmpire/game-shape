#!/usr/bin/env python3
"""CPE email signatures: one per team bot (Brett, Dec 24, 2026).
Use:  python3 sign.py WHO body.txt      WHO = coley, marge, nicolas, ladybug, buzz, halo, dj, inspector, closer ... or team
body.txt is the email in plain text: blank line between paragraphs, "1. " lines become a numbered list, "[Words](https://link)" becomes a link.
Don't type a sign-off or a name at the end. This adds it. A line with only --- puts everything after it in small print under the signature.
It prints JSON for the Gmail create_draft tool: body, htmlBody and attachments. The picture has to go in attachments with inline true,
because Gmail drafts drop pictures that are only linked. Pass the three fields exactly as printed. No other pictures in the email.
"""
import sys,json,re,html,hashlib,os
D=os.path.dirname(os.path.abspath(__file__)); T=json.load(open(D+'/team.json'))
T['team']=dict(name='The Copy Paste Empire Team',title='',department='',color='#7fae00')
def build(who,text):
    if who not in T: sys.exit('Unknown signer. Pick one of: '+', '.join(T))
    if '\u2014' in text: sys.exit('Take out the em dash and run it again.')
    t=T[who]; e=lambda s:re.sub(r'\[([^\]]+)\]\((https://[^)\s]+)\)',r'<a href="\2" style="color:#007c84">\1</a>',html.escape(s,quote=False))
    text,_,small=text.partition('\n---\n'); out=[]
    for p in re.split(r'\n\s*\n',text.strip()):
        L=p.split('\n')
        if all(re.match(r'\d+\. ',x) for x in L): out.append('<ol style="margin:0 0 16px;padding-left:22px">'+''.join('<li style="margin:0 0 8px">'+e(re.sub(r'^\d+\. ','',x))+'</li>' for x in L)+'</ol>')
        else: out.append('<p style="margin:0 0 16px">'+'<br>'.join(e(x) for x in L)+'</p>')
    pic='' if who=='team' else f'<td style="padding-right:14px;vertical-align:middle"><img src="cid:att0" width="72" height="72" alt="{t["name"]}" style="display:block;border:0;width:72px;height:72px"></td>'
    role=f'<span style="color:#333">{t["title"]}, Copy Paste Empire</span><br>' if who!='team' else ''
    sig=f'<table cellpadding="0" cellspacing="0" style="margin-top:22px;font-family:Arial,sans-serif;font-size:13px;line-height:1.5;color:#222"><tr>{pic}<td style="border-left:3px solid {t["color"]};padding-left:14px;vertical-align:middle"><b style="font-size:16px;color:#000">{t["name"]}</b><br>{role}<a href="mailto:info@copypasteempire.com" style="color:#007c84;text-decoration:none">info@copypasteempire.com</a> &middot; <a href="https://copypasteempire.com" style="color:#007c84;text-decoration:none">copypasteempire.com</a></td></tr></table>'
    if small.strip(): sig+='<p style="margin:18px 0 0;font-size:12px;line-height:1.5;color:#777">'+'<br>'.join(e(x) for x in small.strip().split('\n'))+'</p>'
    plain=re.sub(r'\[([^\]]+)\]\((https://[^)\s]+)\)',r'\1: \2',text.strip())+f'\n\n{t["name"]}\n'+(f'{t["title"]}, Copy Paste Empire\n' if who!='team' else '')+'info@copypasteempire.com\n'+('\n'+small.strip()+'\n' if small.strip() else '')
    r=dict(body=plain,htmlBody='<div style="font-family:Arial,sans-serif;font-size:15px;line-height:1.55;color:#222">'+''.join(out)+sig+'</div>',attachments=[])
    if who!='team':
        f=f'{D}/team/{who}.png'; r['attachments']=[dict(content='sha256:'+hashlib.sha256(open(f,'rb').read()).hexdigest()+':'+f,filename=who+'-bot.png',mimeType='image/png',inline=True)]
    return r
if __name__=='__main__':
    if len(sys.argv)!=3: sys.exit(__doc__)
    print(json.dumps(build(sys.argv[1],open(sys.argv[2],encoding='utf-8').read()),ensure_ascii=False,indent=1))
