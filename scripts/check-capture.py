from playwright.sync_api import sync_playwright
from pathlib import Path
from urllib.parse import urlparse
import os
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ['CHROME_BIN'],args=['--no-sandbox'])
 for width in [375,1280]:
  for sent in [False,True]:
   page=b.new_page(viewport={'width':width,'height':820},service_workers='block')
   page.set_default_timeout(8000)
   posts=[]
   def handle(route):
    r=route.request
    u=urlparse(r.url)
    path=u.path
    if path.startswith('/assets/') and Path(path[1:]).is_file():return route.fulfill(path=path[1:])
    if path=='/w/demo':return route.fulfill(path='index.html')
    if u.hostname=='preview-api-unconfigured.invalid':
     if r.method=='POST':posts.append(r.post_data_json)
     return route.fulfill(headers={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'*','Access-Control-Allow-Methods':'POST,GET,OPTIONS'},json={'widget':{'type':'lead_magnet','size':'large','headline':'Los Angeles live session','description':'Request a live recording.','button_text':'Get file','success_message':'Check your inbox!','collect_location':True},'ok':True,'email_sent':sent,'download_url':'https://example.invalid/file'})
    if path.startswith('/assets'):print(path)
    route.abort()
   page.route('**/*',handle)
   page.on('pageerror',lambda e:print(str(e)[:120]))
   page.goto('https://preview.test/w/demo?source=instagram-story')
   page.locator('input[type=email]').wait_for()
   print(width,sent,page.locator('body').inner_text()[:145])
   assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
   page.screenshot(path=f'../capture-{width}-form.png',full_page=True)
   page.locator('input[type=email]').fill('fan@example.invalid')
   page.get_by_text('Get file',exact=True).click()
   page.get_by_text('Check your inbox!' if sent else 'Open your download',exact=True).wait_for()
   assert len(posts)==1 and posts[0]['link_source']=='instagram-story' and 'browser_latitude' not in posts[0]
   assert page.locator('a[href="https://example.invalid/file"]').count()==int(not sent)
   if sent:
    page.get_by_role('button',name='Didn’t get the email?').click()
    page.get_by_role('link',name='Open your download').wait_for()
    assert len(posts)==1
    assert page.locator('a[href="https://example.invalid/file"]').count()==1
    print('Download recovery passed',width)
   assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
   page.screenshot(path=f'../capture-{width}-{sent}.png',full_page=True)
   page.close()
  # Simulate browser completion without input events and loss of the first response.
  page=b.new_page(viewport={'width':width,'height':820},service_workers='block')
  page.set_default_timeout(8000)
  posts=[]
  def retry(route):
   r=route.request
   if urlparse(r.url).hostname=='preview-api-unconfigured.invalid' and r.method=='POST':
    posts.append(r.post_data_json)
    if len(posts)==1:return route.abort('connectionreset')
    return route.fulfill(headers={'Access-Control-Allow-Origin':'*'},json={'ok':True,'replayed':True})
   return handle(route)
  page.route('**/*',retry)
  page.goto('https://preview.test/w/demo')
  email=page.locator('input[type=email]')
  email.evaluate("(el) => { el.value='fan@example.invalid' }")
  submit=page.get_by_text('Get file',exact=True)
  submit.click()
  page.get_by_text('Keep your answers',exact=False).wait_for()
  assert email.input_value()=='fan@example.invalid'
  submit.click()
  page.get_by_text('We couldn’t confirm email delivery',exact=False).wait_for()
  assert len(posts)==2 and posts[0]==posts[1] and posts[0]['attempt_id']
  assert posts[0]['email']=='fan@example.invalid' and posts[0]['analytics_consent'] is False
  assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
  print('Autofill retry passed',width)
  page.close()
 print('passed')
