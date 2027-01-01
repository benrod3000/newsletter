"""From dist/, exercise the plugin on a loopback-only WordPress site in CI."""
from pathlib import Path
from urllib.parse import urlparse
from playwright.sync_api import sync_playwright
from zipfile import ZipFile
import json
import os
import secrets
import subprocess
import time
import uuid
import urllib.request

assert os.environ.get("GITHUB_ACTIONS") == "true"
site = "http://127.0.0.1:8877"
plugin = (Path(__file__).resolve().parents[1] / "integrations/wordpress/veloce-forms")
prefix = "veloce-" + uuid.uuid4().hex[:12]
db, wp = prefix + "-db", prefix + "-wp"
password = secrets.token_urlsafe(32)
db_password = secrets.token_urlsafe(32)


def docker(*args, stdin=None, check=True):
    return subprocess.run(["docker", *args], input=stdin, text=True, check=check, timeout=150)


def setup():
    docker("network", "create", prefix)
    docker("run", "-d", "--name", db, "--network", prefix,
           "-e", "MARIADB_RANDOM_ROOT_PASSWORD=1", "-e", "MARIADB_DATABASE=wp",
           "-e", "MARIADB_USER=wp", "-e", "MARIADB_PASSWORD=" + db_password, "mariadb:11.4@sha256:a106fece95d9c406df814614fb6c7922df0687a04b38810c794223e12758eca0")
    docker("run", "-d", "--name", wp, "--network", prefix,
           "-p", "127.0.0.1:8877:80", "-e", "WORDPRESS_DB_HOST=" + db,
           "-e", "WORDPRESS_DB_NAME=wp", "-e", "WORDPRESS_DB_USER=wp",
           "-e", "WORDPRESS_DB_PASSWORD=" + db_password,
           "-e", "WORDPRESS_CONFIG_EXTRA=define('WP_HTTP_BLOCK_EXTERNAL',true);define('DISABLE_WP_CRON',true);"
                 f"define('WP_HOME','{site}');define('WP_SITEURL','{site}');",
           "wordpress:php8.3-apache@sha256:02ef7e6591ddaf2d34d17412c4b2119a49097a125739e59ff4cac4c7866e47e8")
    for _ in range(60):
        try:
            with urllib.request.urlopen(site + "/wp-admin/install.php", timeout=3) as response:
                if response.status == 200:
                    break
        except OSError:
            time.sleep(1)
    else:
        raise RuntimeError("WordPress did not start")
    with ZipFile("assets/veloce-forms-0.2.1.zip") as archive:
        names = ["veloce-forms.php", "editor.js", "view.js", "readme.txt"]
        assert sorted(archive.namelist()) == sorted("veloce-forms/" + name for name in names)
        for name in names:
            assert archive.read("veloce-forms/" + name) == (plugin / name).read_bytes()
        assert b"Version: 0.2.1" in archive.read("veloce-forms/veloce-forms.php")
    docker("exec", "-i", "-u", "www-data", "-e", "TEST_LOGIN=" + password, wp, "php", stdin="""<?php
$_SERVER['HTTP_HOST'] = '127.0.0.1:8877';
$_SERVER['REQUEST_URI'] = '/wp-admin/install.php';
define('WP_INSTALLING', true);
require 'wp-load.php';
require_once ABSPATH . 'wp-admin/includes/upgrade.php';
add_filter('pre_wp_mail', '__return_true');
wp_install('Veloce CI', 'editorfixture', 'editor@example.invalid', false, '', getenv('TEST_LOGIN'));
$author = wp_insert_user(array('user_login'=>'authorfixture', 'user_pass'=>getenv('TEST_LOGIN'),
                               'user_email'=>'author@example.invalid', 'role'=>'author'));
if (is_wp_error($author) || user_can($author, 'unfiltered_html') || user_can($author, 'install_plugins')) {
    exit(1);
}
echo 'WordPress ' . get_bloginfo('version') . ' / PHP ' . PHP_VERSION . PHP_EOL;
""")



def login(browser, username):
    ctx = browser.new_context(service_workers="block")
    ctx.route("**/*", lambda r: r.continue_() if r.request.url.startswith(site + "/") else r.abort())
    page = ctx.new_page()
    page.set_default_timeout(20000)
    page.goto(site + "/wp-login.php")
    page.locator("#user_login").fill(username)
    page.locator("#user_pass").fill(password)
    page.locator("#wp-submit").click()
    page.wait_for_url("**/wp-admin/**")
    return ctx, page


fixture_button_url = "https://newsletter.brod3000.com/w/fixture-button?source=website"


def restricted_post(browser, button_url=fixture_button_url):
    ctx, page = login(browser, "authorfixture")
    page.goto(site + "/wp-admin/post-new.php")
    ready = """() => window.wp?.blocks?.getBlockType('core/button')
      && wp.data.select('core/editor')?.getCurrentPostId()"""
    page.wait_for_function(ready)
    # Submit the raw embed as this author so the server receives both tags
    # even if Gutenberg also filters them in the browser.
    post_id = page.evaluate("""async url => {
        const embed = '<iframe src="'+url+'"></iframe><script type="application/json"></script>';
        const content = '<!-- wp:paragraph --><p>Tour dates</p><!-- /wp:paragraph -->'
            + '<!-- wp:html -->' + embed + '<!-- /wp:html -->';
        const post = await wp.apiFetch({path:'/wp/v2/posts', method:'POST',
            data:{title:'Tour signup', status:'draft', content}});
        return post.id;
    }""", button_url)
    reopen = site + "/wp-admin/post.php?post=" + str(post_id) + "&action=edit"
    page.goto(reopen)
    page.wait_for_function(ready)
    saved = page.evaluate("""async id => (await wp.apiFetch({
        path:'/wp/v2/posts/'+id+'?context=edit'
    })).content.raw""", post_id)
    assert 'Tour dates' in saved and '<iframe' not in saved and '<script' not in saved, saved
    print("Restricted author draft stripped iframe and script", flush=True)
    published = page.evaluate("""async ([id, url]) => {
        const button = wp.blocks.createBlock('core/button', {text:'Get tour dates', url});
        const content = wp.blocks.serialize([wp.blocks.createBlock('core/buttons', {}, [button])]);
        const post = await wp.apiFetch({path:'/wp/v2/posts/'+id, method:'POST',
            data:{status:'publish', content}});
        return [post.status, post.content.raw];
    }""", [post_id, button_url])
    assert published[0] == 'publish' and button_url in published[1], published
    page.goto(reopen)
    page.wait_for_function(ready)
    page.wait_for_function("() => wp.data.select('core/block-editor').getBlocks().length > 0")
    saved = page.evaluate("""() => {
        const [group] = wp.data.select('core/block-editor').getBlocks();
        const button = group.innerBlocks[0];
        return [group.name, group.isValid, button?.name, button?.isValid, button?.attributes.url];
    }""")
    assert saved == ['core/buttons', True, 'core/button', True, button_url], saved
    ctx.close()
    return site + "/?p=" + str(post_id)


def edit(browser, inline_id="fixture-inline?source=website"):
    ctx, page = login(browser, "editorfixture")
    page.goto(site + "/wp-admin/plugin-install.php?tab=upload")
    page.locator("#pluginzip").set_input_files("assets/veloce-forms-0.2.1.zip")
    page.locator("#install-plugin-submit").click()
    page.locator('a[href*="action=activate"][href*="veloce-forms"]').first.click()
    page.wait_for_url("**/wp-admin/plugins.php**")
    print("WordPress uploaded and activated the packaged ZIP", flush=True)
    page.goto(site + "/wp-admin/options-general.php?page=veloce-forms")
    assert "Preview submissions are real" in page.locator("body").inner_text()
    for path in ("dashboard/widgets", "signup"):
        target = "https://newsletter.brod3000.com/" + path + "?setup=wordpress"
        assert page.locator('a[href="' + target + '"]').count() == 1
        assert target.encode() in (plugin / "editor.js").read_bytes()
    page.goto(site + "/wp-admin/post-new.php?post_type=page")
    ready = """() => window.wp?.blocks?.getBlockType('veloce/form')
      && wp.data.select('core/editor')?.getCurrentPostId()"""
    page.wait_for_function(ready)
    print("Editor loaded", flush=True)
    # Use Gutenberg's own block serializer, save action and REST persistence.
    post_id = page.evaluate("""async inlineId => {
        const edit = wp.data.dispatch('core/editor');
        const blocks = wp.data.dispatch('core/block-editor');
        const url = 'https://newsletter.brod3000.com/w/fixture-';
        blocks.resetBlocks([
          wp.blocks.createBlock('veloce/form', {url:'https://newsletter.brod3000.com/w/'+inlineId}),
          wp.blocks.createBlock('veloce/form', {url:url+'link',linkOnly:true}),
          wp.blocks.createBlock('core/shortcode',{text:'[veloce_form url="'+url+'classic"]'})
        ]);
        edit.editPost({title:'Veloce fixture',status:'publish'});
        await edit.savePost();
        return wp.data.select('core/editor').getCurrentPostId();
    }""", inline_id)
    assert isinstance(post_id, int)
    print("Saved local page", post_id, flush=True)
    page.goto(site + "/wp-admin/post.php?post=" + str(post_id) + "&action=edit")
    page.wait_for_function(ready)
    page.wait_for_function("() => wp.data.select('core/block-editor').getBlocks().length === 3")
    saved = page.evaluate("""() => wp.data.select('core/block-editor').getBlocks()
      .map(b => [b.name,b.isValid,b.attributes.url,b.attributes.linkOnly])""")
    assert saved[:2] == [["veloce/form",True,"https://newsletter.brod3000.com/w/"+inline_id,False],
                         ["veloce/form",True,"https://newsletter.brod3000.com/w/fixture-link",True]], saved
    assert saved[2][:2] == ["core/shortcode",True]
    ctx.close()
    print("WordPress saved and reopened all three blocks", flush=True)
    return site + "/?page_id=" + str(post_id)


def visitors(browser, url, *, button_only=False):
    for width in (375, 1280):
        context = browser.new_context(viewport={'width':width,'height':820}, service_workers='block')
        posts, hosted = [], []
        def intercept(route):
            req = route.request
            u = urlparse(req.url)
            if req.url.startswith(site + '/'):
                return route.continue_()
            if u.hostname == 'newsletter.brod3000.com':
                if u.path.startswith('/w/fixture-'):
                    hosted.append(u.path)
                    return route.fulfill(path='index.html')
                if u.path.startswith('/assets/') and Path(u.path[1:]).is_file():
                    return route.fulfill(path=u.path[1:])
            if u.hostname == 'preview-api-unconfigured.invalid':
                download = 'fixture-classic' in req.frame.url
                widget = dict(type='lead_magnet' if download else 'newsletter',
                              headline='LA studio', button_text='Get file' if download else 'Join list',
                              subscribe_to_list=not download, success_message='Signup received',
                              collect_location=False, size='large')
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
        page.goto(url)
        if button_only:
            button = page.get_by_role('link', name='Get tour dates', exact=True)
            assert button.get_attribute('href') == fixture_button_url
            assert not page.locator('iframe').count() and not hosted and not posts
            button.focus()
            button.press('Enter')
            page.locator('input[type=email]').fill('tour@example.invalid')
            assert page.url == fixture_button_url and hosted == ['/w/fixture-button'] and not posts
            assert page.locator('html').evaluate('el => el.scrollWidth <= el.clientWidth')
            page.get_by_text('Join list', exact=True).click()
            page.get_by_text('Signup received', exact=True).wait_for()
            assert len(posts) == 1 and posts[0]['email'] == 'tour@example.invalid'
            assert posts[0]['link_source'] == 'website' and posts[0]['displayed_subscription']
            assert posts[0]['analytics_consent'] is False and 'browser_latitude' not in posts[0]
            print('Restricted author Button signup passed', width, flush=True)
            context.close()
            continue
        assert page.locator('iframe').count() == 2
        for index in (0,1):
            element = page.locator('iframe').nth(index)
            element.scroll_into_view_if_needed()
            form = element.content_frame
            email = form.locator('input[type=email]')
            email.wait_for()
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
        # The success view changes the frame's height. Wait for the parent theme
        # to finish reflowing before clicking inside the cross-origin frame.
        link = form.locator('a[href="https://example.invalid/file"]')
        assert link.get_attribute('target') == '_blank'
        element.evaluate("el => el.scrollIntoView({block:'center',behavior:'instant'})")
        page.wait_for_function("""() => {
            const el = document.querySelectorAll('iframe[data-veloce-form]')[1];
            const rect = el.getBoundingClientRect();
            const key = [rect.top,rect.height,window.scrollY].join('/');
            window.stableFrames = key === window.frameKey ? window.stableFrames + 1 : 0;
            window.frameKey = key;
            return window.stableFrames >= 12;
        }""")
        with context.expect_page(timeout=10000) as popup:
            link.click()
        popup.value.get_by_text('Synthetic file').wait_for(timeout=8000)
        assert sorted(hosted) == ['/w/fixture-classic', '/w/fixture-inline'], hosted
        page.locator('a[href$="/fixture-link"]').click()
        page.locator('input[type=email]').wait_for()
        assert hosted[-1] == '/w/fixture-link' and len(hosted) == 3
        assert len(posts) == 2
        page.locator('input[type=email]').fill('link-only@example.invalid')
        page.get_by_text('Join list', exact=True).click()
        page.get_by_text('Signup received', exact=True).wait_for()
        assert len(posts) == 3 and posts[-1]['email'] == 'link-only@example.invalid'
        assert posts[-1]['displayed_subscription'] and not posts[-1]['analytics_consent']
        print('WordPress block, shortcode and hosted fallback passed', width)
        context.close()


def presale(browser, widget_id):
    """Pass only this disposable form's requests to the parent test over stdio."""
    assert str(uuid.UUID(widget_id)) == widget_id
    button = os.environ.get("RC_PRESALE_BUTTON") == "1"
    target = "https://newsletter.brod3000.com/w/" + widget_id + "?source=website"
    url = restricted_post(browser, target) if button else edit(browser, widget_id)
    context = browser.new_context(viewport={"width":375, "height":820}, service_workers="block")
    path = "/api/public/forms/" + widget_id
    seen = []

    def intercept(route):
        req = route.request
        u = urlparse(req.url)
        if req.url.startswith(site + "/"):
            return route.continue_()
        if u.hostname == "newsletter.brod3000.com":
            if u.path == "/w/" + widget_id:
                return route.fulfill(path="index.html")
            asset = Path(u.path.lstrip("/")).resolve()
            if asset.is_relative_to(Path("assets").resolve()) and asset.is_file():
                return route.fulfill(path=asset)
        if u.hostname == "preview-api-unconfigured.invalid" and u.path in (path, path + "/submit"):
            headers = {"Access-Control-Allow-Origin":"*", "Access-Control-Allow-Headers":"*",
                       "Access-Control-Allow-Methods":"POST,GET,OPTIONS"}
            if req.method == "OPTIONS":
                return route.fulfill(status=204, headers=headers)
            if (req.method, u.path) in (("GET", path), ("POST", path + "/submit")):
                seen.append(req.method)
                print("VELOCE:" + json.dumps([req.method, req.post_data]), flush=True)
                response = json.loads(input())
                return route.fulfill(status=response["status"], json=response["body"], headers=headers)
        return route.abort()

    context.route("**/*", intercept)
    page = context.new_page()
    page.set_default_timeout(15000)
    page.goto(url)
    if button:
        link = page.get_by_role('link', name='Get tour dates', exact=True)
        assert link.get_attribute('href') == target and not seen
        link.press('Enter')
        page.wait_for_url(target)
        frame = page
    else:
        frame = page.locator('iframe[data-veloce-form]').first.content_frame
    frame.locator('input[type=email]').fill('signup@example.invalid')
    frame.get_by_text('Join list', exact=True).click()
    frame.get_by_text('Signup received', exact=True).wait_for()
    assert seen == ["GET","POST"], seen
    context.close()


try:
    setup()
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=os.environ['CHROME_BIN'], args=['--no-sandbox'])
        if os.environ.get("RC_PRESALE_WIDGET"):
            presale(browser, os.environ["RC_PRESALE_WIDGET"])
        else:
            visitors(browser, restricted_post(browser), button_only=True)
            visitors(browser, edit(browser))
        browser.close()
finally:
    docker("rm", "-fv", wp, db, check=False)
    docker("network", "rm", prefix, check=False)
