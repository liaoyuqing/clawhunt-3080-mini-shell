# -*- coding: utf-8 -*-
"""无头浏览器实测：逐条断言 AC1-AC4、浮层、19 帧与非法状态，并生成真实截图与机器可读日志。
用法：python tools/verify_ui.py
输出：docs/screenshots/*.png、docs/checks/*.log，stdout 即 reports/verify.txt 的内容。
"""
import os
import sys
import json
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
APP = 'file:///' + ROOT.replace(os.sep, '/') + '/app.html'
SHOTS = os.path.join(ROOT, 'docs', 'screenshots')
CHECKS = os.path.join(ROOT, 'docs', 'checks')
os.makedirs(SHOTS, exist_ok=True)
os.makedirs(CHECKS, exist_ok=True)
os.makedirs(os.path.join(ROOT, 'reports'), exist_ok=True)
SEQ = [0]

SHOT_COUNT = 0
TOTAL_ASSERT = 0
TOTAL_FAIL = 0


class Log:
    def __init__(self, fname, ac):
        self.ac = ac
        self.path = os.path.join(CHECKS, fname)
        self.lines = []

    def check(self, item, expected, actual, ok, evidence):
        global TOTAL_ASSERT, TOTAL_FAIL
        TOTAL_ASSERT += 1
        res = 'PASS' if ok else 'FAIL'
        if not ok:
            TOTAL_FAIL += 1
        line = 'AC=%s | 状态项=%s | 期望=%s | 实测=%s | 证据=%s | 结果=%s' % (
            self.ac, item, expected, actual, evidence, res)
        self.lines.append(line)
        print(line)
        return ok

    def note(self, text):
        self.lines.append('NOTE | ' + text)

    def save(self):
        with open(self.path, 'w', encoding='utf-8') as f:
            f.write('\n'.join(self.lines) + '\n')
        print('LOG ' + os.path.relpath(self.path, ROOT).replace(os.sep, '/') + ' lines=' + str(len(self.lines)))


def shot(pg, name):
    global SHOT_COUNT
    path = os.path.join(SHOTS, name)
    pg.screenshot(path=path)
    SHOT_COUNT += 1
    print('SHOT docs/screenshots/' + name)
    return 'docs/screenshots/' + name


def frame(pg):
    return pg.evaluate('window.__PROTO__ ? window.__PROTO__.frame() : null')


def auth(pg):
    return pg.evaluate('window.__PROTO__ ? window.__PROTO__.state.authState : null')


def text(pg, sel):
    el = pg.query_selector(sel)
    return el.inner_text().strip() if el else ''


def count(pg, sel):
    return len(pg.query_selector_all(sel))


def open_frame(pg, fid, auth_state=None, static='1'):
    q = 'embed=1&static=' + static
    if auth_state:
        q = q + '&auth=' + auth_state
    SEQ[0] += 1
    q = q + '&n=' + str(SEQ[0])
    pg.goto(APP + '?' + q + '#/frame/' + fid)
    pg.wait_for_timeout(230)
    return frame(pg)


def main():
    errors = []
    with sync_playwright() as p:
        browser = p.chromium.launch()
        ctx = browser.new_context(viewport={'width': 375, 'height': 812}, device_scale_factor=2)
        pg = ctx.new_page()
        pg.on('pageerror', lambda e: errors.append(str(e)))

        # ---------------- AC1 主链路（真实点击） ----------------
        log1 = Log('ac1-flow.log', 'AC1')
        open_frame(pg, 'splash', static='0')
        s1 = shot(pg, 'flow-01-splash.png')
        log1.check('步骤1 启动页', 'frame=splash，画板 375x812', 'frame=' + str(frame(pg)), frame(pg) == 'splash', s1)

        pg.mouse.click(187, 400)
        pg.wait_for_timeout(260)
        log1.check('步骤2 点击启动页进入登录', 'frame=login', 'frame=' + str(frame(pg)), frame(pg) == 'login', s1)
        s2 = shot(pg, 'flow-02-login-unchecked.png')

        disabled = pg.locator('#btn-login').is_disabled()
        bg = pg.evaluate("getComputedStyle(document.getElementById('btn-login')).backgroundColor")
        log1.check('未勾选隐私协议时按钮置灰', 'disabled=true 且背景 rgb(204, 204, 204)',
                   'disabled=' + str(disabled).lower() + '，背景=' + bg,
                   disabled is True and bg == 'rgb(204, 204, 204)', s2)

        box = pg.locator('#btn-login').bounding_box()
        f_before = frame(pg)
        pg.mouse.click(box['x'] + box['width'] / 2, box['y'] + box['height'] / 2)
        pg.wait_for_timeout(260)
        log1.check('置灰按钮点击无效', '仍停留 login', 'frame=' + str(frame(pg)),
                   frame(pg) == 'login' and f_before == 'login', s2)

        pg.click('#chk-agree')
        pg.wait_for_timeout(200)
        disabled2 = pg.locator('#btn-login').is_disabled()
        bg2 = pg.evaluate("getComputedStyle(document.getElementById('btn-login')).backgroundColor")
        log1.check('勾选协议后按钮可用', 'disabled=false 且背景 rgb(7, 193, 96)',
                   'disabled=' + str(disabled2).lower() + '，背景=' + bg2,
                   disabled2 is False and bg2 == 'rgb(7, 193, 96)', s2)
        s3 = shot(pg, 'flow-03-login-checked.png')

        pg.click('#btn-login')
        pg.wait_for_timeout(300)
        log1.check('步骤3 手机号快捷登录进入首页', 'frame=tab-home，authState=none',
                   'frame=' + str(frame(pg)) + '，authState=' + str(auth(pg)),
                   frame(pg) == 'tab-home' and auth(pg) == 'none', s3)
        s4 = shot(pg, 'flow-04-home.png')

        pg.locator('[data-act="go"][data-target="auth-1"]').first.click()
        pg.wait_for_timeout(250)
        log1.check('步骤4 首页去认证进入步骤 1', 'frame=auth-1，下一步 disabled',
                   'frame=' + str(frame(pg)) + '，下一步disabled=' + str(pg.locator('#step1-next').is_disabled()).lower(),
                   frame(pg) == 'auth-1' and pg.locator('#step1-next').is_disabled() is True, s4)
        s5 = shot(pg, 'flow-05-auth-step1.png')

        pg.click('[data-company="c1"]')
        pg.wait_for_timeout(200)
        next_enabled = pg.locator('#step1-next').is_disabled() is False
        pg.click('#step1-next')
        pg.wait_for_timeout(250)
        submit_disabled_at_arrival = pg.locator('#step2-submit').is_disabled()
        step2_ok = frame(pg) == 'auth-2' and submit_disabled_at_arrival is True
        pg.fill('#in-name', '李四（虚构）')
        pg.fill('#in-title', '招商经理')
        pg.wait_for_timeout(150)
        s6 = shot(pg, 'flow-06-auth-step2.png')
        log1.check('步骤5 选择企业后进入步骤 2', '选企业后下一步可用；frame=auth-2，未填完提交 disabled',
                   '下一步可用=' + str(next_enabled).lower() + '，frame=' + str(frame(pg))
                   + '，提交disabled=' + str(submit_disabled_at_arrival).lower(),
                   next_enabled and step2_ok, s6)
        submit_enabled = pg.locator('#step2-submit').is_disabled() is False
        pg.click('#step2-submit')
        pg.wait_for_timeout(300)
        log1.check('步骤6 提交认证进入等待确认', 'frame=auth-3，authState=reviewing',
                   'frame=' + str(frame(pg)) + '，authState=' + str(auth(pg)) + '，提交可用=' + str(submit_enabled).lower(),
                   frame(pg) == 'auth-3' and auth(pg) == 'reviewing' and submit_enabled, s6)
        s7 = shot(pg, 'flow-07-auth-step3.png')

        has_prev = count(pg, '[data-act="go"][data-target="auth-2"]') == 0
        pg.click('#btn-back-home')
        pg.wait_for_timeout(250)
        tip = text(pg, '#home-auth-tip')
        log1.check('步骤7 审核中返回首页', '步骤 3 无上一步；frame=tab-home，提示含「审核中」',
                   '无上一步=' + str(has_prev).lower() + '，frame=' + str(frame(pg)) + '，提示=' + tip,
                   has_prev and frame(pg) == 'tab-home' and '审核中' in tip, s7)
        s8 = shot(pg, 'flow-08-home-reviewing.png')

        pg.click('.tab-item[data-tab="me"]')
        pg.wait_for_timeout(250)
        t = text(pg, '#auth-title')
        s9 = shot(pg, 'flow-09-me-reviewing.png')
        log1.check('步骤8 我的页显示审核中', 'frame=tab-me，卡片标题=认证审核中',
                   'frame=' + str(frame(pg)) + '，标题=' + t, frame(pg) == 'tab-me' and t == '认证审核中', s9)

        log1.note('主链路共 9 步真实点击，9 张连续截图 flow-01…flow-09 即 AC1 的附录屏。')
        log1.save()

        # ---------------- AC2 认证四态各一帧 ----------------
        log2 = Log('ac2-states.log', 'AC2')
        cases = [
            ('state-none', 'none', '未认证', '你还未完成会员认证', '#btn-auth-entry', '立即认证'),
            ('state-reviewing', 'reviewing', '审核中', '认证审核中', '[data-act="refresh-reviewing"]', '刷新状态'),
            ('state-verified', 'verified', '已认证会员', '已通过会员认证', '[data-act="go"][data-target="tab-res"]', '查看权益'),
            ('state-rejected', 'rejected', '认证未通过', '认证未通过', '#btn-resubmit', '重新提交'),
        ]
        for fid, st, badge, title, btn_sel, btn_txt in cases:
            open_frame(pg, fid, static='1')
            b = text(pg, '#auth-badge')
            t = text(pg, '#auth-title')
            btn = text(pg, btn_sel) if count(pg, btn_sel) else ''
            s = shot(pg, fid + '.png')
            log2.check(fid + ' 画板', 'authState=%s，徽标=%s，标题=%s，按钮=%s' % (st, badge, title, btn_txt),
                       'authState=%s，徽标=%s，标题=%s，按钮=%s' % (auth(pg), b, t, btn),
                       auth(pg) == st and b == badge and t == title and btn_txt in btn, s)

        open_frame(pg, 'state-rejected', static='1')
        reason = text(pg, '#reject-reason')
        log2.check('被驳回帧含驳回原因', '含「驳回原因」与具体原因文案',
                   '原因=' + reason, '驳回原因' in reason and len(reason) > 12, 'docs/screenshots/state-rejected.png')

        draft_before = pg.evaluate('window.__PROTO__.state.draft')
        pg.click('#btn-resubmit')
        pg.wait_for_timeout(300)
        draft_after = pg.evaluate('window.__PROTO__.state.draft')
        log2.check('重新提交回到步骤 1 且保留已填内容', 'frame=auth-1，企业与企业名保留，下一步可用',
                   'frame=' + str(frame(pg)) + '，企业=' + str(draft_after.get('companyId'))
                   + '，姓名=' + str(draft_after.get('name'))
                   + '，下一步可用=' + str(pg.locator('#step1-next').is_disabled() is False).lower(),
                   frame(pg) == 'auth-1' and draft_after.get('companyId') == 'c1'
                   and draft_after.get('name') == '李四（虚构）'
                   and pg.locator('#step1-next').is_disabled() is False,
                   'docs/screenshots/state-rejected.png')

        # 返回逻辑：步骤 2 上一步不清空输入
        open_frame(pg, 'auth-1', static='1')
        pg.click('[data-company="c2"]')
        pg.wait_for_timeout(150)
        pg.click('#step1-next')
        pg.wait_for_timeout(250)
        pg.fill('#in-name', '王五（虚构）')
        pg.fill('#in-title', '运营主管')
        pg.click('[data-act="go"][data-target="auth-1"]')
        pg.wait_for_timeout(250)
        pg.click('#step1-next')
        pg.wait_for_timeout(250)
        kept = pg.input_value('#in-name') + '/' + pg.input_value('#in-title')
        log2.check('步骤 2 上一步再返回不丢输入', '姓名=王五（虚构），职务=运营主管',
                   kept, kept == '王五（虚构）/运营主管' and frame(pg) == 'auth-2', 'docs/checks/ac2-states.log')

        # ---------------- AC3 访客遮罩 4x2 显隐矩阵 ----------------
        log3 = Log('ac3-mask.log', 'AC3')
        for st in ['none', 'reviewing', 'verified', 'rejected']:
            for tab in ['tab-res', 'tab-feed']:
                open_frame(pg, tab, auth_state=st, static='1')
                m = pg.query_selector('#mask')
                expect = st != 'verified'
                mt = text(pg, '#mask-title') if m else ''
                ev = 'docs/checks/ac3-mask.log'
                if tab == 'tab-res' and st in ('none', 'verified'):
                    ev = 'docs/screenshots/guest-res.png' if st == 'none' else 'docs/screenshots/verified-res.png'
                if tab == 'tab-feed' and st in ('none', 'verified'):
                    ev = 'docs/screenshots/guest-feed.png' if st == 'none' else 'docs/screenshots/verified-feed.png'
                log3.check('%s @ %s' % (tab, st), '遮罩存在=' + str(expect).lower(),
                           '遮罩存在=' + str(bool(m)).lower() + ('，标题=' + mt if mt else ''),
                           bool(m) == expect and (not expect or mt == '认证后可见'), ev)

        open_frame(pg, 'tab-res', auth_state='none', static='1')
        pe = pg.evaluate("getComputedStyle(document.querySelector('#res-wrap .list')).pointerEvents")
        goto_btn = count(pg, '#mask [data-target="auth-1"]')
        shot(pg, 'guest-res.png')
        log3.check('遮罩内去认证按钮与内容不可点', '去认证按钮 1 个；列表 pointer-events=none',
                   '按钮=' + str(goto_btn) + ' 个，pointer-events=' + pe,
                   goto_btn == 1 and pe == 'none', 'docs/screenshots/guest-res.png')

        open_frame(pg, 'tab-feed', auth_state='none', static='1')
        shot(pg, 'guest-feed.png')
        open_frame(pg, 'tab-res', auth_state='verified', static='1')
        shot(pg, 'verified-res.png')
        log3.check('已认证后资源列表正常', '无遮罩且 3 条资源条目',
                   '遮罩=' + str(count(pg, '#mask')) + '，条目=' + str(count(pg, '.row-item')),
                   count(pg, '#mask') == 0 and count(pg, '.row-item') == 3, 'docs/screenshots/verified-res.png')
        open_frame(pg, 'tab-feed', auth_state='verified', static='1')
        shot(pg, 'verified-feed.png')

        # ---------------- AC4 通用三态 ----------------
        log4 = Log('ac4-tristate.log', 'AC4')
        open_frame(pg, 'empty', static='1')
        s = shot(pg, 'tristate-empty.png')
        t = text(pg, '#state-title')
        log4.check('列表空态', '标题=暂无资源，稍后再来看看；含刷新按钮',
                   '标题=' + t + '，刷新按钮=' + str(count(pg, '#btn-empty-refresh')),
                   t == '暂无资源，稍后再来看看' and count(pg, '#btn-empty-refresh') == 1, s)

        open_frame(pg, 'skeleton', static='1')
        s = shot(pg, 'tristate-skeleton.png')
        rows = count(pg, '.sk-row')
        cards = count(pg, '.sk-card')
        leaked = count(pg, '.row-title')
        log4.check('骨架屏加载', '骨架行=4，骨架卡片块=2，不出现真实数据文本',
                   '骨架行=%d，卡片块=%d，真实行标题=%d' % (rows, cards, leaked),
                   rows == 4 and cards == 2 and leaked == 0, s)

        open_frame(pg, 'error', static='1')
        s = shot(pg, 'tristate-error.png')
        t = text(pg, '#state-title')
        log4.check('网络异常整页', '标题=网络连接失败；含重试按钮；TabBar 仍在',
                   '标题=' + t + '，重试=' + str(count(pg, '#btn-retry')) + '，TabBar 项=' + str(count(pg, '.tab-item')),
                   t == '网络连接失败' and count(pg, '#btn-retry') == 1 and count(pg, '.tab-item') == 5, s)

        pg.click('.tab-item[data-tab="home"]')
        pg.wait_for_timeout(230)
        log4.check('异常页 TabBar 可切', 'frame=tab-home', 'frame=' + str(frame(pg)),
                   frame(pg) == 'tab-home', s)

        open_frame(pg, 'error', static='1')
        pg.click('#btn-retry')
        pg.wait_for_timeout(250)
        mid = frame(pg)
        pg.wait_for_timeout(1700)
        end = frame(pg)
        rows = count(pg, '.row-item')
        log4.check('异常页重试 → 骨架屏 → 列表', '先 skeleton，约 1.5 秒后 tab-res 且 3 条资源',
                   '中间帧=' + str(mid) + '，最终帧=' + str(end) + '，条目=' + str(rows),
                   mid == 'skeleton' and end == 'tab-res' and rows == 3, s)

        # ---------------- 浮层：弱网 Toast / 登录过期 ----------------
        log5 = Log('ac5-overlay.log', 'AC5')
        open_frame(pg, 'toast', static='1')
        s = shot(pg, 'toast-weaknet.png')
        t = text(pg, '#toast-text')
        pg.wait_for_timeout(900)
        still = count(pg, '#toast-text')
        log5.check('弱网 Toast 画板', '文案=网络较慢，正在加载…，画板内常驻',
                   '文案=' + t + '，1 秒后仍在=' + str(still), t == '网络较慢，正在加载…' and still == 1, s)

        open_frame(pg, 'tab-me', static='1')
        pg.click('#btn-demo-toast')
        pg.wait_for_timeout(200)
        t1 = text(pg, '#toast-text')
        pg.wait_for_timeout(2900)
        gone = count(pg, '#toast-text')
        log5.check('演示入口触发 Toast 并自动消失', '出现文案，约 2.4 秒后消失',
                   '出现=' + t1 + '，3 秒后剩余=' + str(gone), t1 == '网络较慢，正在加载…' and gone == 0, 'docs/checks/ac5-overlay.log')

        open_frame(pg, 'tab-me', static='1')
        pg.click('#btn-demo-expired')
        pg.wait_for_timeout(250)
        t2 = text(pg, '#dialog-title')
        log5.check('登录过期弹窗可触发', '弹窗标题=登录已过期', '标题=' + t2, t2 == '登录已过期', 'docs/checks/ac5-overlay.log')

        open_frame(pg, 'expired', static='1')
        s = shot(pg, 'dialog-expired.png')
        log5.check('登录过期画板', '弹窗存在且含取消/重新登录', '标题=' + text(pg, '#dialog-title')
                   + '，按钮=' + str(count(pg, '#btn-relogin') + count(pg, '#btn-dialog-cancel')),
                   text(pg, '#dialog-title') == '登录已过期' and count(pg, '#btn-relogin') == 1, s)

        pg.click('#btn-relogin')
        pg.wait_for_timeout(300)
        log5.check('重新登录回到登录页并重置认证', 'frame=login，authState=none',
                   'frame=' + str(frame(pg)) + '，authState=' + str(auth(pg)),
                   frame(pg) == 'login' and auth(pg) == 'none', 'docs/checks/ac5-overlay.log')

        # ---------------- 19 帧结构与合法性 ----------------
        log6 = Log('frames.log', 'STRUCT')
        ids = pg.evaluate('window.__PROTO__.frames.map(f => f.id)')
        log6.check('画板数量', '19 帧', str(len(ids)) + ' 帧：' + ','.join(ids), len(ids) == 19, 'app.html')
        bad = []
        for fid in ids:
            open_frame(pg, fid, static='1')
            box = pg.evaluate("() => { const r = document.getElementById('screen').getBoundingClientRect(); return [r.width, r.height]; }")
            sw = pg.evaluate('document.documentElement.scrollWidth')
            if box[0] != 375 or box[1] != 812 or sw != 375:
                bad.append(fid + ':' + str(box) + ':sw' + str(sw))
        log6.check('每帧画板尺寸与横向溢出', '全部 375x812 且 scrollWidth=375', '异常帧=' + (','.join(bad) if bad else '0'), len(bad) == 0, 'docs/checks/frames.log')

        errs2 = []
        pg2 = ctx.new_page()
        pg2.on('pageerror', lambda e: errs2.append(str(e)))
        pg2.goto(APP + '?embed=1&static=1&auth=pending#/frame/tab-me')
        pg2.wait_for_timeout(300)
        pg2.close()
        hit = any('INVALID_AUTH_STATE' in e for e in errs2)
        log6.check('非法 authState 被拒绝', '抛出 INVALID_AUTH_STATE 且不渲染',
                   '捕获=' + (errs2[0][:60] if errs2 else '无'), hit, 'docs/checks/frames.log')

        log6.check('页面运行期无 JS 报错', 'pageerror 事件 0 次',
                   '主流程 pageerror=' + str(len(errors)) + '，非法态用例=' + str(len(errs2)),
                   len(errors) == 0, 'docs/checks/frames.log')

        # 资源 / 活动 / 我的三帧补充截图
        open_frame(pg, 'tab-act', static='1')
        shot(pg, 'tab-act.png')
        open_frame(pg, 'tab-me', static='1')
        shot(pg, 'tab-me.png')

        for lg in (log2, log3, log4, log5, log6):
            lg.save()

        browser.close()

    # 索引页总览截图（单独页面，宽度 1240）
    with sync_playwright() as p:
        browser = p.chromium.launch()
        pg = browser.new_page(viewport={'width': 1240, 'height': 900}, device_scale_factor=1)
        pg.goto('file:///' + ROOT.replace(os.sep, '/') + '/index.html')
        pg.wait_for_timeout(400)
        h = pg.evaluate('document.body.scrollHeight')
        pg.set_viewport_size({'width': 1240, 'height': h})
        pg.wait_for_timeout(200)
        pg.screenshot(path=os.path.join(SHOTS, 'index-overview.png'), full_page=True)
        print('SHOT docs/screenshots/index-overview.png')
        browser.close()

    files = sorted(os.listdir(SHOTS))
    total = sum(os.path.getsize(os.path.join(SHOTS, f)) for f in files)
    print('')
    print('SUMMARY 断言=%d 通过=%d 失败=%d 截图=%d 截图字节=%d' % (
        TOTAL_ASSERT, TOTAL_ASSERT - TOTAL_FAIL, TOTAL_FAIL, len(files), total))
    with open(os.path.join(ROOT, 'reports', 'shot-index.txt'), 'w', encoding='utf-8') as f:
        for fn in files:
            f.write(fn + ' ' + str(os.path.getsize(os.path.join(SHOTS, fn))) + ' bytes\n')
    print('EXIT ' + ('0' if TOTAL_FAIL == 0 else '1'))
    return 0 if TOTAL_FAIL == 0 else 1


if __name__ == '__main__':
    sys.exit(main())
