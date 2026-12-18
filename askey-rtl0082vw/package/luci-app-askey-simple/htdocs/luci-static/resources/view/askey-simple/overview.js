// SPDX-License-Identifier: MIT
'use strict';
'require view';
'require rpc';
'require ui';
'require poll';

var callGetStatus = rpc.declare({
	object: 'luci.askey_simple',
	method: 'getStatus'
});

var callSetWifi = rpc.declare({
	object: 'luci.askey_simple',
	method: 'setWifi',
	params: ['enabled', 'ssid_5g', 'ssid_2g', 'key', 'channel_5g', 'bw_5g', 'channel_2g', 'bw_2g']
});

var callSetLte = rpc.declare({
	object: 'luci.askey_simple',
	method: 'setLte',
	params: ['action']
});

var callSetProtection = rpc.declare({
	object: 'luci.askey_simple',
	method: 'setProtection',
	params: ['adblock', 'doh', 'flow_offloading']
});

var callSetExpertMode = rpc.declare({
	object: 'luci.askey_simple',
	method: 'setExpertMode',
	params: ['enabled']
});

var callReboot = rpc.declare({
	object: 'luci.askey_simple',
	method: 'reboot'
});

function formatUptime(sec) {
	sec = Number(sec) || 0;
	var d = Math.floor(sec / 86400);
	var h = Math.floor((sec % 86400) / 3600);
	var m = Math.floor((sec % 3600) / 60);
	if (d > 0) return d + 'd ' + h + 'h ' + m + 'm';
	if (h > 0) return h + 'h ' + m + 'm';
	return m + 'm';
}

function makeStyle() {
	return E('style', {}, `
		body.askey-simple-active header,
		body.askey-simple-active #mainmenu,
		body.askey-simple-active .main-left,
		body.askey-simple-active footer { display: none !important; }
		body.askey-simple-active .main-right,
		body.askey-simple-active #maincontent {
			margin: 0 !important;
			width: 100% !important;
			max-width: 100% !important;
			padding: 0 !important;
		}
		.as-wrap {
			--as-bg: #f2f4f8;
			--as-card: #ffffff;
			--as-text: #111827;
			--as-muted: #6b7280;
			--as-border: #e5e7eb;
			--as-blue: #007aff;
			--as-green: #16a34a;
			--as-amber: #d97706;
			--as-red: #dc2626;
			font-family: -apple-system, BlinkMacSystemFont, "SF Pro Text", "Segoe UI", Roboto, sans-serif;
			background: var(--as-bg);
			color: var(--as-text);
			padding: 20px;
			border-radius: 16px;
			max-width: 980px;
			margin: 0 auto;
		}
		.as-topbar {
			display: flex;
			flex-wrap: wrap;
			align-items: center;
			justify-content: space-between;
			gap: 12px;
			margin-bottom: 18px;
		}
		.as-title h2 { margin: 0; font-size: 22px; font-weight: 700; letter-spacing: -0.02em; }
		.as-title p { margin: 2px 0 0; font-size: 13px; color: var(--as-muted); }
		.as-seg {
			display: inline-flex;
			background: #e5e7eb;
			padding: 3px;
			border-radius: 12px;
		}
		.as-seg button {
			border: none;
			background: transparent;
			padding: 7px 14px;
			border-radius: 9px;
			font-size: 13px;
			font-weight: 600;
			color: #374151;
			cursor: pointer;
			transition: all 0.15s ease;
		}
		.as-seg button.active {
			background: #ffffff;
			color: #111827;
			box-shadow: 0 1px 3px rgba(0,0,0,0.12);
		}
		.as-pills {
			display: grid;
			grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
			gap: 12px;
			margin-bottom: 18px;
		}
		.as-pill {
			background: var(--as-card);
			border: 1px solid var(--as-border);
			border-radius: 14px;
			padding: 12px 14px;
		}
		.as-pill-label { font-size: 11px; text-transform: uppercase; letter-spacing: 0.05em; color: var(--as-muted); font-weight: 600; }
		.as-pill-val { font-size: 16px; font-weight: 700; margin-top: 4px; display: flex; align-items: center; gap: 6px; }
		.as-dot { width: 9px; height: 9px; border-radius: 50%; display: inline-block; flex-shrink: 0; }
		.as-dot.ok { background: var(--as-green); }
		.as-dot.warn { background: var(--as-amber); }
		.as-dot.err { background: var(--as-red); }
		.as-grid {
			display: grid;
			grid-template-columns: repeat(auto-fit, minmax(310px, 1fr));
			gap: 16px;
		}
		.as-card {
			background: var(--as-card);
			border: 1px solid var(--as-border);
			border-radius: 18px;
			padding: 18px;
			box-shadow: 0 2px 8px rgba(15, 23, 42, 0.04);
		}
		.as-card-head {
			display: flex;
			align-items: center;
			justify-content: space-between;
			margin-bottom: 14px;
		}
		.as-card-head h3 { margin: 0; font-size: 17px; font-weight: 700; }
		.as-row {
			display: flex;
			align-items: center;
			justify-content: space-between;
			padding: 10px 0;
			border-top: 1px solid #f3f4f6;
			gap: 12px;
		}
		.as-row:first-of-type { border-top: none; padding-top: 0; }
		.as-row-title { font-size: 14px; font-weight: 600; }
		.as-row-sub { font-size: 12px; color: var(--as-muted); margin-top: 2px; }
		.as-field { margin-bottom: 11px; }
		.as-field label { display: block; font-size: 12px; font-weight: 600; color: #374151; margin-bottom: 4px; }
		.as-field input, .as-field select {
			width: 100%;
			box-sizing: border-box;
			padding: 9px 11px;
			border: 1px solid #d1d5db;
			border-radius: 10px;
			font-size: 14px;
			background: #f9fafb;
		}
		.as-cols2 { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
		.as-switch {
			position: relative;
			display: inline-block;
			width: 48px;
			height: 28px;
			flex-shrink: 0;
		}
		.as-switch input { opacity: 0; width: 0; height: 0; }
		.as-slider {
			position: absolute; cursor: pointer; inset: 0;
			background: #d1d5db; border-radius: 28px; transition: .2s;
		}
		.as-slider:before {
			content: ""; position: absolute; height: 22px; width: 22px;
			left: 3px; bottom: 3px; background: white; border-radius: 50%;
			transition: .2s; box-shadow: 0 1px 3px rgba(0,0,0,0.25);
		}
		.as-switch input:checked + .as-slider { background: var(--as-green); }
		.as-switch input:checked + .as-slider:before { transform: translateX(20px); }
		.as-btn {
			display: inline-flex;
			align-items: center;
			justify-content: center;
			gap: 6px;
			border: none;
			border-radius: 11px;
			padding: 10px 15px;
			font-size: 14px;
			font-weight: 600;
			cursor: pointer;
			background: var(--as-blue);
			color: #fff;
		}
		.as-btn.secondary { background: #e5e7eb; color: #111827; }
		.as-btn.danger { background: #fee2e2; color: #b91c1c; }
		.as-btn:disabled { opacity: 0.55; cursor: wait; }
		.as-clients { width: 100%; border-collapse: collapse; font-size: 13px; }
		.as-clients th { text-align: left; color: var(--as-muted); font-weight: 600; padding: 6px 4px; border-bottom: 1px solid var(--as-border); }
		.as-clients td { padding: 8px 4px; border-bottom: 1px solid #f3f4f6; }
		.as-expert-bar {
			margin-top: 16px;
			background: var(--as-card);
			border: 1px solid var(--as-border);
			border-radius: 14px;
			padding: 14px 18px;
			display: flex;
			flex-wrap: wrap;
			align-items: center;
			justify-content: space-between;
			gap: 10px;
		}
		.as-links { display: flex; flex-wrap: wrap; gap: 8px; }
		.as-links a {
			text-decoration: none;
			font-size: 13px;
			font-weight: 600;
			color: var(--as-blue);
			background: #eff6ff;
			padding: 6px 11px;
			border-radius: 8px;
		}
	`);
}

function makeSwitch(id, checked, onChange) {
	var inp = E('input', { type: 'checkbox', id: id });
	inp.checked = !!checked;
	inp.addEventListener('change', function() { onChange(inp.checked, inp); });
	return E('label', { 'class': 'as-switch' }, [ inp, E('span', { 'class': 'as-slider' }) ]);
}

return view.extend({
	load: function() {
		return callGetStatus();
	},

	applyBodyMode: function(expertMode) {
		if (expertMode)
			document.body.classList.remove('askey-simple-active');
		else
			document.body.classList.add('askey-simple-active');
	},

	render: function(data) {
		var self = this;
		this.state = data || {};
		this.expertMode = !!(this.state.system && this.state.system.expert_mode);
		this.applyBodyMode(this.expertMode);

		var root = E('div', { 'class': 'as-wrap' }, [ makeStyle() ]);

		var btnSimple = E('button', {
			'class': this.expertMode ? '' : 'active',
			'click': function() { self.toggleExpert(false, btnSimple, btnExpert, expertBar); }
		}, _('Einfach'));

		var btnExpert = E('button', {
			'class': this.expertMode ? 'active' : '',
			'click': function() { self.toggleExpert(true, btnSimple, btnExpert, expertBar); }
		}, _('Experten-Modus'));

		root.appendChild(E('div', { 'class': 'as-topbar' }, [
			E('div', { 'class': 'as-title' }, [
				E('h2', {}, (this.state.system?.hostname || 'Askey-OpenWrt')),
				E('p', {}, (this.state.system?.model || 'Askey RTL0082VW') + ' · Kernel ' + (this.state.system?.kernel || ''))
			]),
			E('div', { 'class': 'as-seg' }, [ btnSimple, btnExpert ])
		]));

		this.pillsEl = E('div', { 'class': 'as-pills' });
		root.appendChild(this.pillsEl);

		var grid = E('div', { 'class': 'as-grid' });

		// 1. Wi-Fi Card
		var w = this.state.wifi || {};
		var wifiEnabledEl = makeSwitch('as-wifi-en', w.enabled !== false, function() {});
		var ssid5El = E('input', { type: 'text', value: w.ssid_5g || 'Askey-OpenWrt-5G', maxlength: 32 });
		var ch5El = E('select', {}, ['36','40','44','48','52','100','116'].map(function(c) {
			return E('option', { value: c, selected: (w.channel_5g == c) ? 'selected' : null }, 'Kanal ' + c);
		}));
		var bw5El = E('select', {}, ['20','40','80'].map(function(b) {
			return E('option', { value: b, selected: (w.bw_5g == b) ? 'selected' : null }, b + ' MHz');
		}));
		var ssid2El = E('input', { type: 'text', value: w.ssid_2g || 'Askey-OpenWrt-2G', maxlength: 32 });
		var ch2El = E('select', {}, ['1','2','3','4','5','6','7','8','9','10','11','12','13'].map(function(c) {
			return E('option', { value: c, selected: (w.channel_2g == c) ? 'selected' : null }, 'Kanal ' + c);
		}));
		var bw2El = E('select', {}, ['20','40'].map(function(b) {
			return E('option', { value: b, selected: (w.bw_2g == b) ? 'selected' : null }, b + ' MHz');
		}));
		var keyEl = E('input', { type: 'password', value: w.key || '', maxlength: 63 });
		var showKeyBtn = E('button', {
			type: 'button',
			'class': 'as-btn secondary',
			style: 'padding: 6px 10px; font-size: 12px;',
			click: function() {
				keyEl.type = (keyEl.type === 'password') ? 'text' : 'password';
				showKeyBtn.textContent = (keyEl.type === 'password') ? _('Anzeigen') : _('Verbergen');
			}
		}, _('Anzeigen'));

		var saveWifiBtn = E('button', {
			type: 'button',
			'class': 'as-btn',
			style: 'width: 100%; margin-top: 6px;',
			click: function() {
				var en = wifiEnabledEl.querySelector('input').checked;
				saveWifiBtn.disabled = true;
				callSetWifi(en, ssid5El.value, ssid2El.value, keyEl.value, ch5El.value, bw5El.value, ch2El.value, bw2El.value)
					.then(function(res) {
						saveWifiBtn.disabled = false;
						if (res && res.ok)
							ui.addNotification(null, E('p', {}, _('WLAN-Einstellungen gespeichert und angewendet.')), 'info');
						else
							ui.addNotification(null, E('p', {}, (res && res.error) || _('Fehler beim Speichern.')), 'error');
					}).catch(function(err) {
						saveWifiBtn.disabled = false;
						ui.addNotification(null, E('p', {}, String(err)), 'error');
					});
			}
		}, _('WLAN speichern & anwenden'));

		grid.appendChild(E('div', { 'class': 'as-card' }, [
			E('div', { 'class': 'as-card-head' }, [ E('h3', {}, _('WLAN (Wi-Fi 6)')), wifiEnabledEl ]),
			E('div', { 'class': 'as-field' }, [ E('label', {}, _('5 GHz Netzwerkname (SSID)')), ssid5El ]),
			E('div', { 'class': 'as-cols2' }, [
				E('div', { 'class': 'as-field' }, [ E('label', {}, _('5 GHz Kanal')), ch5El ]),
				E('div', { 'class': 'as-field' }, [ E('label', {}, _('5 GHz Breite')), bw5El ])
			]),
			E('div', { 'class': 'as-field' }, [ E('label', {}, _('2,4 GHz Netzwerkname (SSID)')), ssid2El ]),
			E('div', { 'class': 'as-cols2' }, [
				E('div', { 'class': 'as-field' }, [ E('label', {}, _('2,4 GHz Kanal')), ch2El ]),
				E('div', { 'class': 'as-field' }, [ E('label', {}, _('2,4 GHz Breite')), bw2El ])
			]),
			E('div', { 'class': 'as-field' }, [
				E('div', { style: 'display:flex; justify-content:space-between; align-items:center; margin-bottom:4px;' }, [
					E('label', { style: 'margin:0;' }, _('WLAN-Passwort (WPA2)')), showKeyBtn
				]),
				keyEl
			]),
			saveWifiBtn
		]));

		// 2. LTE & Protection Card
		var lte = this.state.lte || {};
		var prot = this.state.protection || {};
		this.lteMetaEl = E('div', { 'class': 'as-row-sub' });

		var lteSwitch = makeSwitch('as-lte-en', lte.enabled, function(val) {
			callSetLte(val ? 'on' : 'off').then(function() {
				ui.addNotification(null, E('p', {}, val ? _('LTE wird aktiviert...') : _('LTE wird deaktiviert...')), 'info');
			});
		});
		var forceSwitch = makeSwitch('as-lte-force', lte.force_lte, function() {
			callSetLte('toggle_force').then(function() {
				ui.addNotification(null, E('p', {}, _('Force-LTE Priorität umgeschaltet.')), 'info');
			});
		});
		var adblockSwitch = makeSwitch('as-adblock', prot.adblock, function(val) {
			callSetProtection(val, null, null).then(function() {
				ui.addNotification(null, E('p', {}, val ? _('AdBlock-Fast aktiviert.') : _('AdBlock-Fast deaktiviert.')), 'info');
			});
		});
		var dohSwitch = makeSwitch('as-doh', prot.doh, function(val) {
			callSetProtection(null, val, null).then(function() {
				ui.addNotification(null, E('p', {}, val ? _('DNS-over-HTTPS aktiviert.') : _('DNS-over-HTTPS deaktiviert.')), 'info');
			});
		});
		var flowSwitch = makeSwitch('as-flow', prot.flow_offloading, function(val) {
			callSetProtection(null, null, val).then(function() {
				ui.addNotification(null, E('p', {}, val ? _('Flow Offloading aktiviert.') : _('Flow Offloading deaktiviert.')), 'info');
			});
		});

		var apnBtn = E('button', {
			type: 'button',
			'class': 'as-btn secondary',
			click: function() {
				callSetLte('auto_apn').then(function() {
					ui.addNotification(null, E('p', {}, _('Auto-APN Erkennung gestartet.')), 'info');
				});
			}
		}, _('Auto-APN prüfen'));

		var rebootBtn = E('button', {
			type: 'button',
			'class': 'as-btn danger',
			click: function() {
				if (confirm(_('Router wirklich neu starten?'))) {
					callReboot();
					ui.addNotification(null, E('p', {}, _('Router startet neu...')), 'info');
				}
			}
		}, _('Neustart'));

		grid.appendChild(E('div', { 'class': 'as-card' }, [
			E('div', { 'class': 'as-card-head' }, [ E('h3', {}, _('LTE & Schutz')) ]),
			E('div', { 'class': 'as-row' }, [
				E('div', {}, [ E('div', { 'class': 'as-row-title' }, _('LTE-Modem (MDM9635)')), this.lteMetaEl ]),
				lteSwitch
			]),
			E('div', { 'class': 'as-row' }, [
				E('div', {}, [
					E('div', { 'class': 'as-row-title' }, _('LTE bevorzugen (Force-LTE)')),
					E('div', { 'class': 'as-row-sub' }, _('Erzwingt Mobilfunk als primären Uplink'))
				]),
				forceSwitch
			]),
			E('div', { 'class': 'as-row' }, [
				E('div', {}, [
					E('div', { 'class': 'as-row-title' }, _('AdBlock-Fast')),
					E('div', { 'class': 'as-row-sub' }, _('DNS-Werbeblocker für das ganze Netz'))
				]),
				adblockSwitch
			]),
			E('div', { 'class': 'as-row' }, [
				E('div', {}, [
					E('div', { 'class': 'as-row-title' }, _('DNS-over-HTTPS (DoH)')),
					E('div', { 'class': 'as-row-sub' }, _('Verschlüsseltes DNS (Cloudflare & Google)'))
				]),
				dohSwitch
			]),
			E('div', { 'class': 'as-row' }, [
				E('div', {}, [
					E('div', { 'class': 'as-row-title' }, _('Hardware Flow Offloading')),
					E('div', { 'class': 'as-row-sub' }, _('Beschleunigtes NAT-Routing'))
				]),
				flowSwitch
			]),
			E('div', { style: 'display:flex; gap:10px; margin-top:12px; flex-wrap:wrap;' }, [ apnBtn, rebootBtn ])
		]));

		root.appendChild(grid);

		// 3. Connected Devices Card
		this.clientsBody = E('tbody');
		root.appendChild(E('div', { 'class': 'as-card', style: 'margin-top: 16px;' }, [
			E('div', { 'class': 'as-card-head' }, [ E('h3', {}, _('Verbundene Geräte')) ]),
			E('table', { 'class': 'as-clients' }, [
				E('thead', {}, E('tr', {}, [
					E('th', {}, _('Gerät')),
					E('th', {}, _('IP-Adresse')),
					E('th', {}, _('MAC')),
					E('th', {}, _('Status'))
				])),
				this.clientsBody
			])
		]));

		// 4. Expert Links Bar
		var expertBar = E('div', {
			'class': 'as-expert-bar',
			style: this.expertMode ? '' : 'display:none;'
		}, [
			E('strong', {}, _('Experten-Bereiche:')),
			E('div', { 'class': 'as-links' }, [
				E('a', { href: L.url('admin/status/overview') }, _('System-Übersicht')),
				E('a', { href: L.url('admin/network/network') }, _('Schnittstellen')),
				E('a', { href: L.url('admin/network/firewall') }, _('Firewall')),
				E('a', { href: L.url('admin/services/adblock-fast') }, _('AdBlock Details')),
				E('a', { href: L.url('admin/system/system') }, _('System'))
			])
		]);
		root.appendChild(expertBar);

		this.updateDynamicUI(this.state);

		poll.add(function() {
			return callGetStatus().then(function(fresh) {
				if (fresh) self.updateDynamicUI(fresh);
			}).catch(function() {});
		}, 10);

		return root;
	},

	toggleExpert: function(enable, btnSimple, btnExpert, expertBar) {
		this.expertMode = enable;
		this.applyBodyMode(enable);
		btnSimple.className = enable ? '' : 'active';
		btnExpert.className = enable ? 'active' : '';
		expertBar.style.display = enable ? 'flex' : 'none';
		callSetExpertMode(enable).catch(function() {});
	},

	updateDynamicUI: function(s) {
		var w = s.wifi || {};
		var live = w.live || {};
		var lte = s.lte || {};
		var sys = s.system || {};

		var w5up = live.wifi5g_status === 'Up';
		var w2up = live.wifi2g_status === 'Up';

		this.pillsEl.innerHTML = '';
		this.pillsEl.appendChild(E('div', { 'class': 'as-pill' }, [
			E('div', { 'class': 'as-pill-label' }, _('Laufzeit')),
			E('div', { 'class': 'as-pill-val' }, [
				E('span', { 'class': 'as-dot ok' }), formatUptime(sys.uptime)
			])
		]));
		this.pillsEl.appendChild(E('div', { 'class': 'as-pill' }, [
			E('div', { 'class': 'as-pill-label' }, _('5 GHz WLAN')),
			E('div', { 'class': 'as-pill-val' }, [
				E('span', { 'class': 'as-dot ' + (w5up ? 'ok' : 'warn') }),
				w5up ? ('Up · Ch ' + (live.wifi5g_channel || w.channel_5g)) : (live.wifi5g_status || 'Starting')
			])
		]));
		this.pillsEl.appendChild(E('div', { 'class': 'as-pill' }, [
			E('div', { 'class': 'as-pill-label' }, _('2,4 GHz WLAN')),
			E('div', { 'class': 'as-pill-val' }, [
				E('span', { 'class': 'as-dot ' + (w2up ? 'ok' : 'warn') }),
				w2up ? ('Up · Ch ' + (live.wifi2g_channel || w.channel_2g)) : (live.wifi2g_status || 'Starting')
			])
		]));
		this.pillsEl.appendChild(E('div', { 'class': 'as-pill' }, [
			E('div', { 'class': 'as-pill-label' }, _('Mobilfunk / LTE')),
			E('div', { 'class': 'as-pill-val' }, [
				E('span', { 'class': 'as-dot ' + (lte.up ? 'ok' : (lte.sim_result === 'NO_SIM' ? 'warn' : 'err')) }),
				lte.up ? (lte.ip || 'Verbunden') : (lte.sim_result || 'Offline')
			])
		]));

		this.lteMetaEl.textContent = [
			'SIM: ' + (lte.sim_result || '—'),
			lte.operator ? ('Netz: ' + lte.operator) : null,
			lte.active_apn ? ('APN: ' + lte.active_apn) : null
		].filter(Boolean).join(' · ');

		this.clientsBody.innerHTML = '';
		var clients = s.clients || [];
		if (clients.length === 0) {
			this.clientsBody.appendChild(E('tr', {}, E('td', { colspan: 4, style: 'color:#6b7280;' }, _('Keine verbundenen Geräte gefunden.'))));
		} else {
			clients.forEach(function(c) {
				this.clientsBody.appendChild(E('tr', {}, [
					E('td', {}, c.hostname || 'Gerät'),
					E('td', {}, c.ip || '—'),
					E('td', { style: 'font-family:monospace; font-size:12px;' }, c.mac || '—'),
					E('td', {}, c.online ? _('Aktiv') : _('Bekannt'))
				]));
			}, this);
		}
	},

	handleSaveApply: null,
	handleSave: null,
	handleReset: null
});
