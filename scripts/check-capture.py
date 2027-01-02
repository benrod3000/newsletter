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
   page.add_init_script("Object.defineProperty(navigator, 'clipboard', {value:undefined})")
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
   page.get_by_role('button',name='Copy download link').click()
   manual=page.get_by_label('Select and copy the download link')
   manual.click()
   assert manual.input_value()=='https://example.invalid/file'
   assert manual.evaluate('el => el.selectionStart === 0 && el.selectionEnd === el.value.length')
   assert len(posts)==1
   print('Manual download link passed',width,sent)
   assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
   page.screenshot(path=f'../capture-{width}-{sent}.png',full_page=True)
   page.close()
  # Simulate browser completion without input events and loss of the first response.
  page=b.new_page(viewport={'width':width,'height':820},service_workers='block')
  page.set_default_timeout(8000)
  posts=[]
  loads=[]
  def retry(route):
   r=route.request
   if urlparse(r.url).hostname=='preview-api-unconfigured.invalid' and r.method=='GET':
    loads.append(r.url)
    if len(loads)==1:return route.abort('connectionreset')
   if urlparse(r.url).hostname=='preview-api-unconfigured.invalid' and r.method=='POST':
    posts.append(r.post_data_json)
    if len(posts)==1:return route.abort('connectionreset')
    return route.fulfill(headers={'Access-Control-Allow-Origin':'*'},json={'ok':True,'replayed':True})
   return handle(route)
  page.route('**/*',retry)
  page.goto('https://preview.test/w/demo')
  page.get_by_role('button',name='Try again').click()
  email=page.locator('input[type=email]')
  email.wait_for()
  assert len(loads)==2 and loads[0]==loads[1] and not posts
  email.evaluate("(el) => { el.value='fan@example.invalid' }")
  submit=page.get_by_text('Get file',exact=True)
  submit.click()
  page.get_by_text('Keep your answers',exact=False).wait_for()
  assert email.input_value()=='fan@example.invalid'
  assert email.get_attribute('aria-invalid') is None
  submit.click()
  page.get_by_text('We couldn’t confirm email delivery',exact=False).wait_for()
  assert len(posts)==2 and posts[0]==posts[1] and posts[0]['attempt_id']
  assert posts[0]['email']=='fan@example.invalid' and posts[0]['analytics_consent'] is False
  assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
  print('Autofill retry passed',width)
  page.close()
 # Check the layout near the one-row breakpoint and inside a narrow sidebar.
 for width,label,stacked in [(280,'Request resume',True),(400,'Download the complete Los Angeles live recording',True),
                              (416,'ACCESS' * 12,True),(640,'Get file',False)]:
  page=b.new_page(viewport={'width':width,'height':820},service_workers='block')
  page.set_default_timeout(8000)
  submitted=[]
  def slim(route):
   req=route.request
   if urlparse(req.url).hostname!='preview-api-unconfigured.invalid':
    return handle(route)
   if req.method=='POST':submitted.append(req.post_data_json)
   return route.fulfill(headers={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'*','Access-Control-Allow-Methods':'POST,GET,OPTIONS'},
     json={'widget':{'type':'lead_magnet','size':'slim','button_text':label,'collect_location':False,
                     'email_download':True,'subscribe_to_list':False,
                     'styles':{'form_padding':16,'field_gap':12},'success_message':'THANKYOU'*12},
           'ok':True,'email_sent':True,'download_url':'https://example.invalid/file'})
  page.route('**/*',slim)
  page.goto('https://preview.test/w/demo')
  email=page.locator('input[type=email]')
  email.wait_for()
  page.evaluate('async () => { await document.fonts.ready; await Promise.all(document.getAnimations().filter(a => a.effect.getTiming().iterations !== Infinity).map(a => a.finished)) }')
  button=page.locator('button[type=submit]')
  field=email.bounding_box()
  box=button.bounding_box()
  assert (box['y'] >= field['y'] + field['height']) == stacked, (width,field,box)
  assert field['width'] >= 200 and box['height'] >= 44
  if stacked:assert abs(box['width']-field['width']) < 1
  assert button.evaluate('el => el.scrollWidth <= el.clientWidth')
  assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
  email.fill('fan@example.invalid')
  choice=page.get_by_role('checkbox', name='Allow the sender to measure',exact=False)
  assert choice.is_visible() and not choice.is_checked()
  if width==640:choice.check()
  button.click()
  recover=page.get_by_role('button',name='Didn’t get the email?')
  recover.wait_for()
  assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
  recover.click()
  page.get_by_role('link',name='Open your download').wait_for()
  assert len(submitted)==1 and page.evaluate('document.documentElement.scrollWidth <= innerWidth')
  assert submitted[0]['analytics_consent'] is False
  assert submitted[0].get('download_measurement')==('download-v1' if width==640 else None)
  print('Slim layout and download passed',width)
  page.close()
 print('passed')

# Markup rendered by WordPress draft 6 and the bundled Veloce Forms 0.2.1 listener.
# Refresh these fixtures when the plugin markup or listener changes.
host = """<!doctype html><meta name="viewport" content="width=device-width">
<div class="wp-block-veloce-form"><iframe data-veloce-form title="Veloce signup form" src="https://newsletter.brod3000.com/w/fixture-inline?source=website" width="100%" height="420" style="display:block;border:0;max-width:100%" loading="lazy" referrerpolicy="no-referrer"></iframe><a href="https://newsletter.brod3000.com/w/fixture-inline?source=website">Open signup form</a></div>
<div class="wp-block-veloce-form"><a href="https://newsletter.brod3000.com/w/fixture-link">Open signup form</a></div>
<div class="wp-block-veloce-form"><iframe data-veloce-form title="Veloce signup form" src="https://newsletter.brod3000.com/w/fixture-classic" width="100%" height="420" style="display:block;border:0;max-width:100%" loading="lazy" referrerpolicy="no-referrer"></iframe><a href="https://newsletter.brod3000.com/w/fixture-classic">Open signup form</a></div>

<script>
window.addEventListener('message', function (event) {
  if (event.origin !== 'https://newsletter.brod3000.com' || !event.source ||
      !event.data || event.data.type !== 'veloce:height') return;
  const height = event.data.height;
  if (!Number.isFinite(height) || height <= 0) return;
  for (const frame of document.querySelectorAll('iframe[data-veloce-form]')) {
    if (frame.contentWindow === event.source) {
      frame.style.height = Math.min(6000, Math.ceil(height)) + 'px';
      break;
    }
  }
});
</script>"""
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.environ['CHROME_BIN'], args=['--no-sandbox'])
    for width in (375, 1280):
        context = browser.new_context(viewport={'width':width,'height':820}, service_workers='block')
        posts = []
        def intercept(route):
            req = route.request
            u = urlparse(req.url)
            if u.hostname == 'wordpress.test':
                return route.fulfill(content_type='text/html', body=host)
            if u.hostname == 'newsletter.brod3000.com':
                if u.path.startswith('/w/fixture-'):
                    return route.fulfill(path='index.html')
                if u.path.startswith('/assets/') and Path(u.path[1:]).is_file():
                    return route.fulfill(path=u.path[1:])
            if u.hostname == 'preview-api-unconfigured.invalid':
                download = 'fixture-classic' in req.frame.url
                widget = dict(type='lead_magnet' if download else 'newsletter',
                              headline='LA studio', button_text='Get file' if download else 'Join list',
                              subscribe_to_list=not download, email_download=download, success_message='Signup received',
                              collect_location=True, fields={'email':{'required':True},'device_location':{'enabled':False}},
                              styles={'borderless':download,'form_padding':4,'field_gap':12}, size='slim' if download else 'large')
                if req.method == 'POST':
                    posts.append(req.post_data_json)
                result = dict(widget=widget, ok=True, email_sent=False)
                if download and req.method == 'POST':
                    result['download_url']='https://example.invalid/file'
                return route.fulfill(headers={'Access-Control-Allow-Origin':'*',
                    'Access-Control-Allow-Headers':'*','Access-Control-Allow-Methods':'POST,GET,OPTIONS'},json=result)
            if req.url == 'https://example.invalid/file':
                return route.fulfill(content_type='text/plain', body='Synthetic file')
            route.abort()
        context.route('**/*', intercept)
        page = context.new_page()
        page.set_default_timeout(8000)
        page.goto('https://wordpress.test/')
        assert page.locator('iframe').count() == 2
        for index in (0,1):
            element = page.locator('iframe').nth(index)
            element.scroll_into_view_if_needed()
            form = element.content_frame
            email = form.locator('input[type=email]')
            email.wait_for()
            form.get_by_text('IP address', exact=False).wait_for()
            assert not form.get_by_text('Use my precise location').count()
            spacing = form.locator('form').evaluate("el => [getComputedStyle(el.parentElement).paddingLeft, getComputedStyle(el).gap]")
            assert spacing == ['4px','12px'], spacing
            frame_style = form.locator('[data-form-frame]').evaluate("el => [getComputedStyle(el).borderTopWidth, getComputedStyle(el).boxShadow]")
            if index:
                assert frame_style == ['0px','none'], frame_style
                assert email.evaluate("el => parseFloat(getComputedStyle(el).borderTopWidth) > 0")
                assert form.get_by_role('button',name='Get file').evaluate("el => parseFloat(getComputedStyle(el).borderTopWidth) > 0")
            else:
                assert frame_style[0] != '0px', frame_style
            page.wait_for_function("i => document.querySelectorAll('iframe')[i].style.height !== ''",arg=index)
            assert form.locator('html').evaluate('el => el.scrollWidth <= el.clientWidth')
            assert not form.locator('a[href="https://example.invalid/file"]').count()
            email.fill('fan@example.invalid')
            form.get_by_text('Get file' if index else 'Join list',exact=True).click()
            form.get_by_text('Open your download' if index else 'Signup received',exact=True).wait_for()
            assert len(posts) == index+1
            assert posts[-1].get('link_source') == ('website' if index == 0 else None)
            assert posts[-1]['displayed_subscription'] == (index == 0)
            assert posts[-1]['analytics_consent'] is False
            assert 'browser_latitude' not in posts[-1]
        # The desktop slim row grows into a taller download panel. Check the
        # actual iframe viewport after the host processes its resize message.
        download_link = form.locator('a[href="https://example.invalid/file"]')
        download_link.evaluate("""el => new Promise((resolve, reject) => {
          const start = performance.now();
          function fit() {
            const rect = el.getBoundingClientRect();
            if (Math.abs(document.body.getBoundingClientRect().height - innerHeight) <= 1 &&
                rect.top >= 0 && rect.bottom <= innerHeight) return resolve(true);
            if (performance.now() - start > 5000) return reject(new Error('Download does not fit resized frame'));
            requestAnimationFrame(fit);
          }
          document.fonts.ready.then(() => requestAnimationFrame(fit));
        })""")
        with context.expect_page(timeout=8000) as popup:
            download_link.click()
        popup.value.get_by_text('Synthetic file').wait_for(timeout=8000)
        page.locator('a[href$="/fixture-link"]').click()
        page.locator('input[type=email]').wait_for()
        assert len(posts)==2
        print('WordPress block, shortcode and hosted fallback passed', width)
        context.close()
    browser.close()
