/* 会员空间平台 · 小程序外壳原型 · 交互与帧路由
 * 纯静态，无外部依赖。hash 路由：#/frame/<帧 id>
 * 认证状态为单值 authState ∈ none | reviewing | verified | rejected，各帧与遮罩均由它派生。
 */
(function () {
  'use strict';

  var AUTH_STATES = ['none', 'reviewing', 'verified', 'rejected'];

  var COMPANIES = [
    { id: 'c1', name: '示例科技有限公司（虚构）', meta: '会员企业 · 产业服务' },
    { id: 'c2', name: '示例咨询有限公司（虚构）', meta: '会员企业 · 企业咨询' },
    { id: 'c3', name: '示例物流有限公司（虚构）', meta: '会员企业 · 供应链物流' }
  ];

  var FRAMES = [
    { id: 'splash', name: '启动页', group: '入口' },
    { id: 'login', name: '微信授权登录', group: '入口' },
    { id: 'auth-1', name: '认证步骤 1 · 选择所属会员企业', group: '认证三步' },
    { id: 'auth-2', name: '认证步骤 2 · 填写姓名与职务', group: '认证三步' },
    { id: 'auth-3', name: '认证步骤 3 · 等待企业管理员确认', group: '认证三步', auth: 'reviewing' },
    { id: 'state-none', name: '认证状态 · 未认证', group: '认证四态', auth: 'none', tab: 'me' },
    { id: 'state-reviewing', name: '认证状态 · 审核中', group: '认证四态', auth: 'reviewing', tab: 'me' },
    { id: 'state-verified', name: '认证状态 · 已认证', group: '认证四态', auth: 'verified', tab: 'me' },
    { id: 'state-rejected', name: '认证状态 · 被驳回', group: '认证四态', auth: 'rejected', tab: 'me' },
    { id: 'tab-home', name: 'TabBar · 首页', group: 'TabBar 五项', tab: 'home' },
    { id: 'tab-res', name: 'TabBar · 资源（访客遮罩）', group: 'TabBar 五项', tab: 'res' },
    { id: 'tab-act', name: 'TabBar · 活动', group: 'TabBar 五项', tab: 'act' },
    { id: 'tab-feed', name: 'TabBar · 动态（访客遮罩）', group: 'TabBar 五项', tab: 'feed' },
    { id: 'tab-me', name: 'TabBar · 我的', group: 'TabBar 五项', tab: 'me' },
    { id: 'empty', name: '通用三态 · 列表空态', group: '通用三态', tab: 'res' },
    { id: 'skeleton', name: '通用三态 · 骨架屏加载', group: '通用三态', tab: 'res' },
    { id: 'error', name: '通用三态 · 网络异常整页', group: '通用三态', tab: 'res' },
    { id: 'toast', name: '弱网 Toast', group: '浮层' },
    { id: 'expired', name: '登录过期弹窗', group: '浮层', tab: 'me' }
  ];

  var ICON = {
    back: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5 8 12l7 7" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    home: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 10.5 12 4l8 6.5V20h-5.5v-5.5h-5V20H4z" stroke-linejoin="round"/></svg>',
    res: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="4.5" width="17" height="6" rx="1.5"/><rect x="3.5" y="13.5" width="17" height="6" rx="1.5"/></svg>',
    act: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="5.5" width="17" height="15" rx="2"/><path d="M8 3.5v4M16 3.5v4M3.5 10.5h17" stroke-linecap="round"/></svg>',
    feed: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5.5h16v11H9.5L4 20.5z" stroke-linejoin="round"/><path d="M8 9.5h8M8 12.5h5" stroke-linecap="round"/></svg>',
    me: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="3.6"/><path d="M4.5 20.5c0-3.8 3.4-6 7.5-6s7.5 2.2 7.5 6" stroke-linecap="round"/></svg>',
    search: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6"/><path d="m15.5 15.5 4 4" stroke-linecap="round"/></svg>',
    lock: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="10.5" width="14" height="9.5" rx="2"/><path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5" stroke-linecap="round"/></svg>',
    check: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    clock: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3.5 2" stroke-linecap="round"/></svg>',
    empty: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8.5 12 4l8 4.5v9L12 21l-8-4.5z" stroke-linejoin="round"/><path d="M4 8.5 12 13l8-4.5M12 13v8" stroke-linejoin="round"/></svg>',
    net: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 8.5a14 14 0 0 1 18 0M6 12a9.5 9.5 0 0 1 12 0M9 15.5a5 5 0 0 1 6 0" stroke-linecap="round"/><path d="M12 19.2v.1" stroke-linecap="round" stroke-width="2.4"/></svg>',
    box: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="4.5" width="16" height="15" rx="2"/><path d="M4 9.5h16M9.5 9.5v10" /></svg>',
    doc: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3.5h8l4 4V20.5H6z" stroke-linejoin="round"/><path d="M14 3.5v4h4" stroke-linejoin="round"/></svg>',
    star: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m12 3.5 2.6 5.4 5.9.8-4.3 4.1 1 5.8-5.2-2.8-5.2 2.8 1-5.8L3.5 9.7l5.9-.8z" stroke-linejoin="round"/></svg>',
    gear: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="3"/><path d="M12 3.5v3M12 17.5v3M4.5 12h3M16.5 12h3M6.7 6.7l2.1 2.1M15.2 15.2l2.1 2.1M17.3 6.7l-2.1 2.1M8.8 15.2l-2.1 2.1" stroke-linecap="round"/></svg>'
  };

  var state = {
    agreed: false,
    loggedIn: false,
    authState: 'none',
    draft: { companyId: '', name: '', title: '' },
    tab: 'home',
    dialog: null,
    pendingFrom: ''
  };

  var current = 'splash';
  var staticMode = false;
  var timerId = null;

  function byId(id) { return document.getElementById(id); }

  function frameById(id) {
    for (var i = 0; i < FRAMES.length; i++) { if (FRAMES[i].id === id) return FRAMES[i]; }
    return null;
  }

  function companyName(id) {
    for (var i = 0; i < COMPANIES.length; i++) { if (COMPANIES[i].id === id) return COMPANIES[i].name; }
    return '';
  }

  function setAuth(v) {
    if (AUTH_STATES.indexOf(v) < 0) {
      var err = new Error('INVALID_AUTH_STATE: ' + v + ' (期望 none|reviewing|verified|rejected)');
      err.code = 'INVALID_AUTH_STATE';
      throw err;
    }
    state.authState = v;
  }

  /* ---------------- 通用组件 ---------------- */

  function statusBar() {
    return '<div class="statusbar"><span>9:41</span><span class="sb-right">'
      + '<i class="sb-bar b1"></i><i class="sb-bar b2"></i><i class="sb-bar b3"></i><i class="sb-bar b4"></i>'
      + '<span class="sb-wifi"></span><span class="sb-batt"></span></span></div>';
  }

  function navbar(title, backTarget, rightHtml) {
    var back = backTarget
      ? '<button class="nav-back" data-act="go" data-target="' + backTarget + '" aria-label="返回">' + ICON.back + '</button>'
      : '<span style="width:32px;display:inline-block"></span>';
    return '<div class="navbar">' + back + '<div class="nav-title">' + title + '</div>' + (rightHtml || '') + '</div>';
  }

  function tabbar(active) {
    var items = [
      ['home', '首页', ICON.home],
      ['res', '资源', ICON.res],
      ['act', '活动', ICON.act],
      ['feed', '动态', ICON.feed],
      ['me', '我的', ICON.me]
    ];
    var h = ['<nav class="tabbar">'];
    for (var i = 0; i < items.length; i++) {
      var it = items[i];
      var on = it[0] === active ? ' on' : '';
      var dot = (it[0] === 'me' && state.authState !== 'verified') ? '<span class="dot-red"></span>' : '';
      h.push('<button class="tab-item' + on + '" data-act="tab" data-tab="' + it[0] + '" aria-label="' + it[1] + '">'
        + dot + it[2] + '<span class="tab-label">' + it[1] + '</span></button>');
    }
    h.push('</nav>');
    return h.join('');
  }

  function stepper(active) {
    var labels = ['选择企业', '填写信息', '等待确认'];
    var h = ['<div class="stepper">'];
    for (var i = 1; i <= 3; i++) {
      var cls = i === active ? ' on' : (i < active ? ' done' : '');
      h.push('<div class="step' + cls + '"><span class="dot">' + i + '</span><span class="label">' + labels[i - 1] + '</span></div>');
      if (i < 3) h.push('<span class="line"></span>');
    }
    h.push('</div>');
    return h.join('');
  }

  function maskHtml(kind) {
    var desc = kind === 'feed'
      ? '完成会员认证后可查看会员动态与同行交流'
      : '完成会员认证后可查看并预约会员资源';
    return '<div class="mask" id="mask">'
      + '<div class="lock">' + ICON.lock + '</div>'
      + '<div class="mask-title" id="mask-title">认证后可见</div>'
      + '<div class="mask-desc">' + desc + '</div>'
      + '<button class="btn" data-act="go" data-target="auth-1">去认证</button>'
      + '</div>';
  }

  /* ---------------- 各帧 ---------------- */

  function fSplash() {
    return '<div class="splash" data-act="go" data-target="login" id="splash">'
      + '<div style="position:absolute;left:0;right:0;top:0">' + statusBar() + '</div>'
      + '<div class="logo-box">示例</div>'
      + '<div class="app-name">示例空间</div>'
      + '<div class="app-sub">产业资源连接平台 · 会员端</div>'
      + '<div class="tap-hint">点击任意处进入</div>'
      + '<div class="splash-foot">v0.1.0 交互原型<br>页面内容全部为虚构演示数据</div>'
      + '</div>';
  }

  function fLogin() {
    var disabled = state.agreed ? '' : ' disabled';
    var hint = state.agreed
      ? '<div class="login-hint on" id="login-hint">已同意《用户协议》与《隐私政策》，按钮可点击</div>'
      : '<div class="login-hint" id="login-hint">请先阅读并勾选隐私协议，未勾选时按钮置灰不可点</div>';
    var body = '<div class="login-wrap">'
      + '<div class="brand-block">'
      + '<div class="logo-box">示例</div>'
      + '<div class="brand-name">示例空间</div>'
      + '<div class="brand-sub">会员资源 · 活动 · 动态</div>'
      + '</div>'
      + '<div class="login-title">微信授权登录</div>'
      + '<div class="login-desc">登录后可查看会员资源、活动与同行动态</div>'
      + '<div style="height:28px"></div>'
      + '<button class="btn" id="btn-login" data-act="login"' + disabled + '>手机号快捷登录</button>'
      + '<div class="agree-row">'
      + '<button class="chk" id="chk-agree" role="checkbox" aria-checked="' + (state.agreed ? 'true' : 'false') + '" data-act="agree" aria-label="同意隐私协议">' + ICON.check + '</button>'
      + '<div>我已阅读并同意 <span class="link">《用户协议》</span> 与 <span class="link">《隐私政策》</span>，授权获取本机手机号用于登录</div>'
      + '</div>'
      + hint
      + '<div class="note" style="padding:18px 0 0">本页为交互原型，不会发起真实微信授权，也不会读取真实手机号。</div>'
      + '</div>'
      + '<div class="login-foot">演示数据：示例空间 · 李四（虚构）</div>';
    return statusBar()
      + '<div class="navbar"><div class="nav-title">登录</div></div>'
      + '<div class="screen-body" style="position:relative">' + body + '</div>';
  }

  function fAuth1() {
    var sel = state.draft.companyId;
    var items = [];
    for (var i = 0; i < COMPANIES.length; i++) {
      var c = COMPANIES[i];
      var isSel = c.id === sel ? ' sel' : '';
      items.push('<div class="pick-item' + isSel + '" data-act="set-company" data-company="' + c.id + '" data-name="' + c.name + '">'
        + '<div class="avatar">企</div>'
        + '<div class="pick-main"><div class="pick-name">' + c.name + '</div><div class="pick-meta">' + c.meta + '</div></div>'
        + '<span class="radio"></span>'
        + '</div>');
    }
    var body = '<div class="pad">'
      + '<div class="sec-title">选择所属会员企业</div>'
      + '<div class="sec-desc">认证信息提交后，由该企业的管理员在后台确认</div>'
      + '<div class="search">' + ICON.search + '<input id="in-company" autocomplete="off" aria-label="企业名称"><span class="ph" id="ph-company">请输入企业名称</span></div>'
      + '<div class="pick-list" id="company-list">' + items.join('') + '</div>'
      + '<div class="form-tip">列表内企业与人员均为虚构演示数据，不含任何真实企业信息。</div>'
      + '</div>';
    var footer = '<div class="footer-actions">'
      + '<button class="btn btn-ghost" data-act="go" data-target="tab-me">上一步</button>'
      + '<button class="btn" id="step1-next" data-act="next1"' + (sel ? '' : ' disabled') + '>下一步</button>'
      + '</div>';
    return statusBar()
      + navbar('会员认证', 'tab-me')
      + stepper(1)
      + '<div class="screen-body">' + body + '</div>'
      + footer;
  }

  function fAuth2() {
    var d = state.draft;
    var ready = d.name.length > 0 && d.title.length > 0;
    var body = '<div class="pad">'
      + '<div class="sec-title">填写姓名与职务</div>'
      + '<div class="sec-desc">请填写与企业在册信息一致的姓名与职务，便于管理员核对</div>'
      + '<div class="field"><label>所属会员企业</label><div class="ro" id="ro-company">' + (companyName(d.companyId) || '未选择（返回上一步选择）') + '</div></div>'
      + '<div class="field"><label>姓名</label><input id="in-name" value="' + d.name + '" autocomplete="off" aria-label="姓名"></div>'
      + '<div class="field"><label>职务</label><input id="in-title" value="' + d.title + '" autocomplete="off" aria-label="职务"></div>'
      + '<div class="form-tip">示例：李四（虚构）· 招商经理。姓名与职务仅用于企业管理员核对。</div>'
      + '</div>';
    var footer = '<div class="footer-actions">'
      + '<button class="btn btn-ghost" data-act="go" data-target="auth-1">上一步</button>'
      + '<button class="btn" id="step2-submit" data-act="submit-auth"' + (ready ? '' : ' disabled') + '>提交</button>'
      + '</div>';
    return statusBar()
      + navbar('会员认证', 'auth-1')
      + stepper(2)
      + '<div class="screen-body">' + body + '</div>'
      + footer;
  }

  function fAuth3() {
    var body = '<div class="wait-wrap">'
      + '<div class="wait-icon">' + ICON.clock + '</div>'
      + '<div class="wait-title">已提交，等待企业管理员确认</div>'
      + '<div class="wait-desc">我们已把你的认证信息发送给企业管理员<br>通常 1 个工作日内完成审核</div>'
      + '<div class="info-list">'
      + '<div class="info-row"><span class="k">所属企业</span><span class="v">' + (companyName(state.draft.companyId) || '示例科技有限公司（虚构）') + '</span></div>'
      + '<div class="info-row"><span class="k">姓名</span><span class="v">' + (state.draft.name || '李四（虚构）') + '</span></div>'
      + '<div class="info-row"><span class="k">职务</span><span class="v">' + (state.draft.title || '招商经理') + '</span></div>'
      + '<div class="info-row"><span class="k">提交时间</span><span class="v">2026-12-01 10:20</span></div>'
      + '</div>'
      + '<div class="note" style="padding:16px 0 0">审核期间资源与动态仍显示「认证后可见」，审核通过后自动解除。</div>'
      + '</div>';
    var footer = '<div class="footer-actions">'
      + '<button class="btn" data-act="go" data-target="tab-home" id="btn-back-home">返回首页</button>'
      + '</div>';
    return statusBar()
      + navbar('会员认证', 'tab-me')
      + stepper(3)
      + '<div class="screen-body">' + body + '</div>'
      + footer;
  }

  function badge(kind, text) {
    return '<span class="badge ' + kind + '" id="auth-badge">' + text + '</span>';
  }

  function authCard() {
    var s = state.authState;
    var h = ['<div class="auth-card ' + s + '" id="auth-card">'];
    if (s === 'none') {
      h.push(badge('gray', '未认证'));
      h.push('<div class="auth-title" id="auth-title">你还未完成会员认证</div>');
      h.push('<div class="auth-desc">完成认证后可使用资源对接、活动报名与会员动态。</div>');
      h.push('<div class="auth-actions"><button class="btn btn-sm" id="btn-auth-entry" data-act="go" data-target="auth-1">立即认证</button></div>');
    } else if (s === 'reviewing') {
      h.push(badge('solid', '审核中'));
      h.push('<div class="auth-title" id="auth-title">认证审核中</div>');
      h.push('<div class="auth-desc">提交于 2026-12-01 10:20，等待「示例科技有限公司（虚构）」管理员确认，通常 1 个工作日内完成。</div>');
      h.push('<div class="auth-actions"><button class="btn btn-sm btn-ghost" data-act="refresh-reviewing">刷新状态</button></div>');
    } else if (s === 'verified') {
      h.push(badge('green', '已认证会员'));
      h.push('<div class="auth-title" id="auth-title">已通过会员认证</div>');
      h.push('<div class="auth-kv"><span class="k">所属企业</span><span class="v">示例科技有限公司（虚构）</span></div>');
      h.push('<div class="auth-kv"><span class="k">姓名职务</span><span class="v">李四（虚构）· 招商经理</span></div>');
      h.push('<div class="auth-actions"><button class="btn btn-sm" data-act="go" data-target="tab-res">查看权益</button></div>');
    } else {
      h.push(badge('solid', '认证未通过'));
      h.push('<div class="auth-title" id="auth-title">认证未通过</div>');
      h.push('<div class="auth-desc">管理员已驳回本次认证，请核对信息后重新提交。</div>');
      h.push('<div class="reject-box" id="reject-reason">驳回原因：职务信息与企业管理清单不一致，请核对后重新提交。</div>');
      h.push('<div class="auth-kv"><span class="k">提交时间</span><span class="v">2026-11-28 09:12</span></div>');
      h.push('<div class="auth-actions"><button class="btn btn-sm" id="btn-resubmit" data-act="resubmit">重新提交</button></div>');
    }
    h.push('</div>');
    return h.join('');
  }

  function resumeText() {
    if (state.authState === 'verified') return '示例科技有限公司（虚构）· 招商经理';
    if (state.authState === 'reviewing') return '审核中 · 认证通过后可查看专属资源';
    if (state.authState === 'rejected') return '认证未通过 · 可重新提交认证';
    return '访客 · 完成认证后解锁资源与动态';
  }

  function profileBlock() {
    var name = state.authState === 'none' ? '李四（虚构）' : '李四（虚构）';
    return '<div class="profile">'
      + '<div class="avatar">' + (state.authState === 'verified' ? '李' : '李') + '</div>'
      + '<div><div class="p-name">' + name + '</div><div class="p-sub">' + resumeText() + '</div></div>'
      + '</div>';
  }

  function menuBlock() {
    var rows = [
      [ICON.box, '我的企业'],
      [ICON.star, '我的收藏'],
      [ICON.doc, '我的报名'],
      [ICON.gear, '设置']
    ];
    var h = ['<div class="menu">'];
    for (var i = 0; i < rows.length; i++) {
      h.push('<button class="menu-row" data-act="menu-demo" data-menu="' + rows[i][1] + '">'
        + '<span class="mr-ico">' + rows[i][0] + '</span><span>' + rows[i][1] + '</span><span class="mr-arrow">›</span></button>');
    }
    h.push('</div>');
    return h.join('');
  }

  function demoPanel() {
    return '<div class="demo-panel">'
      + '<div class="dp-title">演示入口（原型专用，不影响真实流程）</div>'
      + '<div class="dp-row">'
      + '<button data-act="toast-weak" id="btn-demo-toast">模拟弱网</button>'
      + '<button data-act="dialog-expired" id="btn-demo-expired">模拟登录过期</button>'
      + '<button data-act="reload-res">模拟资源加载</button>'
      + '<button data-act="reset-demo">重置演示</button>'
      + '</div>'
      + '</div>';
  }

  function fMe(withDemo) {
    var body = profileBlock() + authCard() + menuBlock() + (withDemo ? demoPanel() : '');
    return statusBar()
      + navbar('我的', 'tab-home')
      + '<div class="screen-body grey">' + body + '</div>'
      + tabbar('me');
  }

  function statRow() {
    return '<div class="stat-row">'
      + '<div class="stat"><div class="num">2</div><div class="lbl">本月活动</div></div>'
      + '<div class="stat"><div class="num">6</div><div class="lbl">可用资源</div></div>'
      + '<div class="stat"><div class="num">1</div><div class="lbl">待办事项</div></div>'
      + '</div>';
  }

  function homeBanner() {
    if (state.authState === 'verified') {
      return '<div class="card" style="margin:0 0 10px"><div class="auth-title" style="margin-top:0">会员权益已开通</div>'
        + '<div class="auth-desc">资源预约、活动报名与会员动态均已解锁。</div></div>';
    }
    var map = {
      none: '你还未完成会员认证，资源与动态暂不可见。',
      reviewing: '认证审核中，资源与动态暂不可见。',
      rejected: '认证未通过，请核对信息后重新提交。'
    };
    return '<div class="card" style="margin:0 0 10px">'
      + '<div class="auth-desc" style="margin-top:0" id="home-auth-tip">' + map[state.authState] + '</div>'
      + '<div class="auth-actions" style="margin-top:10px"><button class="btn btn-sm" data-act="go" data-target="auth-1">去认证</button></div>'
      + '</div>';
  }

  function fHome() {
    var verified = state.authState === 'verified';
    var body = '<div class="home-head">'
      + '<div class="home-hi">下午好</div>'
      + '<div class="home-name">' + (verified ? '李四（虚构）' : '访客') + '</div>'
      + '<div class="home-org">' + (verified ? '示例科技有限公司（虚构）· 招商经理' : '登录后可查看专属资源与活动') + '</div>'
      + statRow()
      + '</div>'
      + '<div style="padding:12px 20px 0">' + homeBanner() + '</div>'
      + '<div class="sec-head"><span class="h">快捷入口</span></div>'
      + '<div class="quick-grid">'
      + '<button class="quick" data-act="tab" data-tab="res"><span class="qi">' + ICON.res + '</span><span>资源对接</span></button>'
      + '<button class="quick" data-act="tab" data-tab="act"><span class="qi">' + ICON.act + '</span><span>活动报名</span></button>'
      + '<button class="quick" data-act="tab" data-tab="feed"><span class="qi">' + ICON.feed + '</span><span>会员动态</span></button>'
      + '<button class="quick" data-act="tab" data-tab="me"><span class="qi">' + ICON.box + '</span><span>我的企业</span></button>'
      + '</div>'
      + '<div class="sec-head"><span class="h">近期活动</span><span class="more" data-act="tab" data-tab="act" role="button">全部</span></div>'
      + '<div class="list">'
      + '<div class="row-item"><div class="thumb">' + ICON.act + '</div><div class="row-main">'
      + '<div class="row-title">会员开放日 · 冬季场</div>'
      + '<div class="row-meta">12-12 14:00 · 示例空间 3F 路演厅<br>已报名 24 / 40 人</div>'
      + '<div class="row-tags"><span class="tag">会员活动</span><span class="tag">线下</span></div>'
      + '</div></div>'
      + '<div class="row-item"><div class="thumb">' + ICON.feed + '</div><div class="row-main">'
      + '<div class="row-title">产业链对接会 · 线上</div>'
      + '<div class="row-meta">12-20 10:00 · 线上会议室<br>已报名 18 / 60 人</div>'
      + '<div class="row-tags"><span class="tag">资源对接</span><span class="tag">线上</span></div>'
      + '</div></div>'
      + '</div>';
    return statusBar() + '<div class="screen-body grey">' + body + '</div>' + tabbar('home');
  }

  function resRows() {
    var rows = [
      ['共享会议室 A', '可预约 · 3F · 8 人 · 投影与白板', '会议室'],
      ['路演厅', '可预约 · 3F · 60 人 · 舞台与音响', '场地'],
      ['独立工位（3 个）', '可预约 · 2F 开放区 · 月租', '工位']
    ];
    var h = ['<div class="list">'];
    for (var i = 0; i < rows.length; i++) {
      h.push('<div class="row-item"><div class="thumb">' + ICON.box + '</div><div class="row-main">'
        + '<div class="row-title">' + rows[i][0] + '</div>'
        + '<div class="row-meta">' + rows[i][1] + '</div>'
        + '<div class="row-tags"><span class="tag">' + rows[i][2] + '</span><span class="tag">会员可用</span></div>'
        + '</div></div>');
    }
    h.push('</div>');
    return h.join('');
  }

  function fRes(mode) {
    var guest = state.authState !== 'verified';
    var inner;
    if (mode === 'empty') {
      inner = '<div class="state-block" style="padding-top:40px">'
        + '<div class="state-ico">' + ICON.empty + '</div>'
        + '<div class="state-title" id="state-title">暂无资源，稍后再来看看</div>'
        + '<div class="state-desc">当前筛选条件下没有可预约的资源</div>'
        + '<div class="state-actions"><button class="btn btn-sm btn-ghost" data-act="reload-res" id="btn-empty-refresh">刷新</button></div>'
        + '</div>';
    } else if (mode === 'skeleton') {
      var sk = ['<div class="skeleton-list" id="skeleton-list">'];
      for (var i = 0; i < 4; i++) {
        sk.push('<div class="sk-row"><div class="sk thumb-sk"></div><div style="flex:1">'
          + '<div class="sk sk-line w60" style="margin-bottom:8px"></div>'
          + '<div class="sk sk-line w40" style="margin-bottom:8px"></div>'
          + '<div class="sk sk-line w80"></div>'
          + '</div></div>');
      }
      sk.push('<div class="sk sk-card"></div><div class="sk sk-card" style="height:64px"></div>');
      sk.push('</div>');
      inner = sk.join('');
    } else if (mode === 'error') {
      inner = '<div class="state-block" style="padding-top:60px">'
        + '<div class="state-ico">' + ICON.net + '</div>'
        + '<div class="state-title" id="state-title">网络连接失败</div>'
        + '<div class="state-desc">请检查网络后重试，已提交的认证与报名不受影响</div>'
        + '<div class="state-actions">'
        + '<button class="btn btn-sm" data-act="retry" id="btn-retry">重试</button>'
        + '<button class="btn btn-sm btn-ghost" data-act="go" data-target="tab-home">返回首页</button>'
        + '</div></div>';
    } else {
      inner = resRows();
    }
    var listWrapCls = (guest && mode === 'normal') ? 'list-wrap guest' : 'list-wrap';
    var mask = (guest && mode === 'normal') ? maskHtml('res') : '';
    var body = '<div class="chips"><span class="chip on">全部</span><span class="chip">会议室</span><span class="chip">场地</span><span class="chip">工位</span></div>'
      + '<div class="' + listWrapCls + '" id="res-wrap">' + inner + mask + '</div>';
    var right = '<button class="nav-right" data-act="reload-res" id="btn-res-refresh">刷新</button>';
    return statusBar()
      + navbar('资源', 'tab-home', right)
      + '<div class="screen-body rel">' + body + '</div>'
      + tabbar('res');
  }

  function fAct() {
    var items = [
      ['会员开放日 · 冬季场', '12-12 14:00 · 示例空间 3F 路演厅', '已报名 24 / 40 人', '会员活动'],
      ['产业链对接会 · 线上', '12-20 10:00 · 线上会议室', '已报名 18 / 60 人', '资源对接'],
      ['政策解读沙龙 · 第 6 期', '12-26 15:00 · 示例空间 2F 培训室', '已报名 12 / 30 人', '会员活动']
    ];
    var h = ['<div class="list" style="padding-top:14px">'];
    for (var i = 0; i < items.length; i++) {
      h.push('<div class="row-item" style="align-items:center"><div class="thumb">' + ICON.act + '</div><div class="row-main">'
        + '<div class="row-title">' + items[i][0] + '</div>'
        + '<div class="row-meta">' + items[i][1] + '<br>' + items[i][2] + '</div>'
        + '<div class="row-tags"><span class="tag">' + items[i][3] + '</span></div>'
        + '</div>'
        + '<button class="btn btn-sm btn-ghost" data-act="enroll" data-title="' + items[i][0] + '">报名</button>'
        + '</div>');
    }
    h.push('</div>');
    h.push('<div class="note">活动报名需完成会员认证；未认证时可浏览活动列表。</div>');
    return statusBar()
      + navbar('活动', 'tab-home')
      + '<div class="screen-body grey">' + h.join('') + '</div>'
      + tabbar('act');
  }

  function fFeed() {
    var guest = state.authState !== 'verified';
    var h = ['<div class="list" style="padding-top:10px">'];
    var feeds = [
      ['王五（虚构）', '示例咨询有限公司（虚构）', '12 分钟前', '本周对接了 3 家供应链企业，有做仓储自动化的朋友欢迎交流。'],
      ['赵六（虚构）', '示例物流有限公司（虚构）', '2 小时前', '新到一批冷链仓储资源，有需要的会员可以约时间实地看场地。'],
      ['运营小助手', '示例空间', '昨天', '12 月会员开放日报名已开启，场地有限，先到先得。']
    ];
    for (var i = 0; i < feeds.length; i++) {
      h.push('<div class="row-item"><div class="avatar">' + feeds[i][0].charAt(0) + '</div><div class="row-main">'
        + '<div class="row-title">' + feeds[i][0] + ' <span style="font-weight:400;font-size:11px;color:#8f959e">· ' + feeds[i][1] + '</span></div>'
        + '<div class="row-meta" style="color:#4e5969;font-size:12px">' + feeds[i][3] + '</div>'
        + '<div class="row-meta">' + feeds[i][2] + '</div>'
        + '</div></div>');
    }
    h.push('</div>');
    var inner = h.join('');
    var wrap = guest
      ? '<div class="list-wrap guest" id="feed-wrap">' + inner + maskHtml('feed') + '</div>'
      : '<div class="list-wrap" id="feed-wrap">' + inner + '</div>';
    return statusBar()
      + navbar('动态', 'tab-home')
      + '<div class="screen-body grey rel">' + wrap + '</div>'
      + tabbar('feed');
  }

  function fToast() {
    var html = fRes('normal');
    return html + '<div class="toast-layer" id="toast-live"><div class="toast"><span class="spin"></span><span id="toast-text">网络较慢，正在加载…</span></div></div>';
  }

  function fExpired() {
    var html = fMe(true);
    return html + '<div class="dialog-layer" id="dialog-layer"><div class="dialog">'
      + '<div class="dialog-body">'
      + '<div class="dialog-title" id="dialog-title">登录已过期</div>'
      + '<div class="dialog-desc">为保障账号安全，请重新登录后继续使用资源与动态</div>'
      + '</div>'
      + '<div class="dialog-foot">'
      + '<button data-act="close-dialog" id="btn-dialog-cancel">取消</button>'
      + '<button data-act="relogin" id="btn-relogin">重新登录</button>'
      + '</div></div></div>';
  }

  /* ---------------- 渲染 ---------------- */

  function render(frameId) {
    if (timerId) { clearTimeout(timerId); timerId = null; }
    var f = frameById(frameId) || frameById('splash');
    if (f.auth) setAuth(f.auth);
    if (f.tab) state.tab = f.tab;
    current = f.id;

    var html;
    if (f.id === 'splash') html = fSplash();
    else if (f.id === 'login') html = fLogin();
    else if (f.id === 'auth-1') html = fAuth1();
    else if (f.id === 'auth-2') html = fAuth2();
    else if (f.id === 'auth-3') html = fAuth3();
    else if (f.id === 'state-none') { setAuth('none'); html = fMe(false); }
    else if (f.id === 'state-reviewing') { setAuth('reviewing'); html = fMe(false); }
    else if (f.id === 'state-verified') { setAuth('verified'); html = fMe(false); }
    else if (f.id === 'state-rejected') {
      setAuth('rejected');
      if (!state.draft.companyId) { state.draft = { companyId: 'c1', name: '李四（虚构）', title: '招商经理' }; }
      html = fMe(false);
    }
    else if (f.id === 'tab-home') html = fHome();
    else if (f.id === 'tab-res') html = fRes('normal');
    else if (f.id === 'tab-act') html = fAct();
    else if (f.id === 'tab-feed') html = fFeed();
    else if (f.id === 'tab-me') html = fMe(true);
    else if (f.id === 'empty') html = fRes('empty');
    else if (f.id === 'skeleton') html = fRes('skeleton');
    else if (f.id === 'error') html = fRes('error');
    else if (f.id === 'toast') html = fToast();
    else if (f.id === 'expired') html = fExpired();
    else html = fSplash();

    byId('screen').innerHTML = html;

    if (f.id === 'splash' && !staticMode) {
      if (timerId) clearTimeout(timerId);
      timerId = setTimeout(function () { go('login'); }, 1500);
    }
    if (f.id === 'skeleton' && state.pendingFrom === 'reload') {
      if (timerId) clearTimeout(timerId);
      timerId = setTimeout(function () { state.pendingFrom = ''; go('tab-res'); }, 1500);
    }
    updateChrome(f);
  }

  function updateChrome(f) {
    var sel = byId('frame-select');
    if (sel) sel.value = f.id;
    var tag = byId('frame-tag');
    if (tag) {
      var idx = 0;
      for (var i = 0; i < FRAMES.length; i++) { if (FRAMES[i].id === f.id) idx = i; }
      tag.textContent = (idx + 1) + ' / ' + FRAMES.length + ' · ' + f.name + ' · authState=' + state.authState;
    }
  }

  function go(id) {
    if (current === id) { render(id); }
    else { location.hash = '#/frame/' + id; }
  }

  function frameFromTab(tab) {
    if (tab === 'home') return 'tab-home';
    if (tab === 'res') return 'tab-res';
    if (tab === 'act') return 'tab-act';
    if (tab === 'feed') return 'tab-feed';
    return 'tab-me';
  }

  /* ---------------- 交互 ---------------- */

  function showToast(msg, ms) {
    var old = byId('toast-live');
    if (old && old.parentNode) old.parentNode.removeChild(old);
    var layer = document.createElement('div');
    layer.className = 'toast-layer';
    layer.id = 'toast-live';
    layer.innerHTML = '<div class="toast"><span class="spin"></span><span id="toast-text">' + msg + '</span></div>';
    byId('screen').appendChild(layer);
    if (ms) {
      setTimeout(function () { if (layer.parentNode) layer.parentNode.removeChild(layer); }, ms);
    }
  }

  function refreshDraftButtons() {
    var d = state.draft;
    var s1 = byId('step1-next');
    if (s1) s1.disabled = !d.companyId;
    var s2 = byId('step2-submit');
    if (s2) s2.disabled = !(d.name.length > 0 && d.title.length > 0);
  }

  document.addEventListener('input', function (e) {
    var el = e.target;
    if (!el || !el.id) return;
    if (el.id === 'in-name') { state.draft.name = el.value; refreshDraftButtons(); }
    if (el.id === 'in-title') { state.draft.title = el.value; refreshDraftButtons(); }
    if (el.id === 'in-company') {
      var kw = el.value.trim();
      var ph = document.getElementById('ph-company');
      if (ph) ph.style.display = kw === '' ? '' : 'none';
      var items = document.querySelectorAll('#company-list .pick-item');
      for (var i = 0; i < items.length; i++) {
        var n = items[i].getAttribute('data-name') || '';
        items[i].style.display = (kw === '' || n.indexOf(kw) >= 0) ? '' : 'none';
      }
    }
  });

  document.addEventListener('click', function (e) {
    var el = e.target && e.target.closest ? e.target.closest('[data-act]') : null;
    if (!el) return;
    var act = el.getAttribute('data-act');

    if (act === 'go') {
      var target = el.getAttribute('data-target');
      if (target) go(target);
      return;
    }
    if (act === 'tab') { go(frameFromTab(el.getAttribute('data-tab'))); return; }
    if (act === 'agree') {
      state.agreed = !state.agreed;
      render(current);
      return;
    }
    if (act === 'login') {
      if (!state.agreed) { showToast('请先勾选《用户协议》与《隐私政策》', 2000); return; }
      state.loggedIn = true;
      state.authState = 'none';
      go('tab-home');
      return;
    }
    if (act === 'set-company') {
      state.draft.companyId = el.getAttribute('data-company');
      render(current);
      return;
    }
    if (act === 'next1') {
      if (!state.draft.companyId) { showToast('请先选择所属会员企业', 2000); return; }
      go('auth-2');
      return;
    }
    if (act === 'submit-auth') {
      if (!(state.draft.name && state.draft.title)) { showToast('请填写姓名与职务', 2000); return; }
      state.authState = 'reviewing';
      go('auth-3');
      return;
    }
    if (act === 'resubmit') {
      showToast('已进入重新提交，企业选择与姓名已保留', 2200);
      go('auth-1');
      return;
    }
    if (act === 'refresh-reviewing') {
      showToast('状态已刷新：仍在审核中，通常 1 个工作日内完成', 2200);
      return;
    }
    if (act === 'reload-res') {
      state.pendingFrom = 'reload';
      showToast('网络较慢，正在加载…', 1600);
      go('skeleton');
      return;
    }
    if (act === 'retry') {
      state.pendingFrom = 'reload';
      go('skeleton');
      return;
    }
    if (act === 'toast-weak') { showToast('网络较慢，正在加载…', 2400); return; }
    if (act === 'dialog-expired') { state.dialog = 'expired'; render('expired'); return; }
    if (act === 'close-dialog') { state.dialog = null; go('tab-me'); return; }
    if (act === 'relogin') {
      state.dialog = null;
      state.loggedIn = false;
      state.agreed = false;
      state.authState = 'none';
      go('login');
      return;
    }
    if (act === 'enroll') {
      if (state.authState !== 'verified') {
        showToast('活动报名需先完成会员认证', 2200);
        return;
      }
      showToast('报名成功：' + el.getAttribute('data-title'), 2200);
      return;
    }
    if (act === 'menu-demo') { showToast(el.getAttribute('data-menu') + '：演示入口暂未展开', 2000); return; }
    if (act === 'reset-demo') {
      state.agreed = false;
      state.loggedIn = false;
      state.authState = 'none';
      state.draft = { companyId: '', name: '', title: '' };
      state.dialog = null;
      go('splash');
      return;
    }
  });

  window.addEventListener('hashchange', function () {
    var id = (location.hash || '').replace('#/frame/', '');
    render(id || 'splash');
  });

  /* ---------------- 启动 ---------------- */

  window.__PROTO__ = { state: state, frames: FRAMES, frame: function () { return current; }, go: go, setAuth: setAuth };

  function boot() {
    var qs = new URLSearchParams(location.search);
    if (qs.get('embed') === '1') document.body.classList.add('embed');
    if (qs.get('static') === '1') staticMode = true;
    var authParam = qs.get('auth');
    if (authParam) setAuth(authParam);

    var sel = byId('frame-select');
    if (sel) {
      for (var i = 0; i < FRAMES.length; i++) {
        var o = document.createElement('option');
        o.value = FRAMES[i].id;
        o.textContent = FRAMES[i].name;
        sel.appendChild(o);
      }
      sel.addEventListener('change', function () { go(sel.value); });
    }
    var prev = byId('btn-prev');
    var next = byId('btn-next');
    if (prev) prev.addEventListener('click', function () {
      for (var i = 0; i < FRAMES.length; i++) { if (FRAMES[i].id === current && i > 0) { go(FRAMES[i - 1].id); return; } }
    });
    if (next) next.addEventListener('click', function () {
      for (var i = 0; i < FRAMES.length; i++) { if (FRAMES[i].id === current && i < FRAMES.length - 1) { go(FRAMES[i + 1].id); return; } }
    });
    var hash = (location.hash || '').replace('#/frame/', '');
    render(hash || 'splash');
  }

  boot();
})();
